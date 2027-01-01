import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import type { BrowserContext, Page } from '@playwright/test';
import type { RequestUtils } from '@wordpress/e2e-test-utils-playwright';
import { testsCli } from './debug-log';

// The PDF lab (SPEC §12): fixture files in the Media Library, a server-side uploads-host switch,
// and browser-side switches and logs. Nothing here calls a live service (QUALITY §4).
const FIXTURES = join( __dirname, '..', '..', 'fixtures', 'pdfs' );
// Generated into the temp directory: the repo's tree may be read-only where the specs run.
const OUT = join( tmpdir(), 'perfpdf-lab-pdfs' );

export type LabPdf = { id: number; url: string; title: string };
const uploaded = new Map< string, Promise< LabPdf > >();

/** Run the generator once per run if out/ lacks the file. */
export function ensureFixture( name: string ): string {
	const file = join( OUT, name );
	if ( ! existsSync( file ) ) {
		execFileSync( process.execPath, [ join( FIXTURES, 'make.mjs' ), '--out', OUT, ...( name === 'big-100.pdf' ? [ '--big' ] : [] ) ], { stdio: 'ignore' } );
	}
	return file;
}

/** A fixture as a Media Library item; repeated calls in one run reuse the upload. */
export function labPdf( requestUtils: RequestUtils, name: string, title?: string ): Promise< LabPdf > {
	const wanted = title ?? ( name === 'report.pdf' ? 'Annual report 2026' : name.replace( /\.pdf$/, '' ) );
	const key = `${ name }|${ wanted }`;
	if ( ! uploaded.has( key ) ) {
		uploaded.set(
			key,
			( async () => {
				const media = await requestUtils.uploadMedia( ensureFixture( name ) );
				await requestUtils.rest( { method: 'POST', path: `/wp/v2/media/${ media.id }`, data: { title: wanted } } );
				return { id: media.id, url: media.source_url, title: wanted };
			} )()
		);
	}
	return uploaded.get( key ) as Promise< LabPdf >;
}

/** Server side: put the uploads URL on another host (null puts it back). */
export function labUploadsHost( host: string | null ): void {
	if ( host === null ) {
		testsCli( 'wp option delete perfpdf_lab_uploads_host; rm -f wp-content/mu-plugins/perfpdf-pdf-lab.php' );
		return;
	}
	testsCli( 'mkdir -p wp-content/mu-plugins && cp wp-content/plugins/performant-pdf-viewer/tests/e2e/fixtures/pdf-lab.php wp-content/mu-plugins/perfpdf-pdf-lab.php' );
	testsCli( `wp option update perfpdf_lab_uploads_host '${ host.replace( /[^a-z0-9.-]/gi, '' ) }'` );
}

const fileMatcher = ( fileName: string ) => ( url: URL ) => basename( url.pathname ) === fileName;

/** Answer a file's requests with a status (404 or 500). */
export async function answer( page: Page, fileName: string, status: 404 | 500 ): Promise< void > {
	await page.route( fileMatcher( fileName ), ( route ) => route.fulfill( { status, contentType: 'text/plain', body: 'lab' } ) );
}

/** Abort every request whose URL contains `urlPart` (the worker, or viewer.js). */
export async function block( page: Page, urlPart: string ): Promise< void > {
	await page.route( ( url ) => url.href.includes( urlPart ), ( route ) => route.abort() );
}

/** Serve the whole file with 200 and no Accept-Ranges, whatever range was asked for. */
export async function refuseRanges( page: Page, fileName: string ): Promise< void > {
	await page.route( fileMatcher( fileName ), async ( route ) => {
		const { range, ...asked } = route.request().headers();
		const response = await route.fetch( { headers: asked } );
		void range;
		const headers = { ...response.headers() };
		delete headers[ 'accept-ranges' ];
		delete headers[ 'content-range' ];
		await route.fulfill( { response, status: 200, headers } );
	} );
}

/** Record calls to a frame's print() in window.__perfpdfLab.prints, instead of printing. */
export async function stubPrint( page: Page ): Promise< void > {
	await page.addInitScript( () => {
		const lab = ( ( window as any ).__perfpdfLab ??= { prints: [] } );
		const stub = function ( this: Window ) {
			lab.prints.push( { href: String( this.location.href ), src: String( this.frameElement?.getAttribute( 'src' ) ?? '' ) } );
		};
		const define = ( win: Window ) => Object.defineProperty( win, 'print', { configurable: true, value: stub.bind( win ) } );
		define( window );
		// Frames made by our code: stub their print as soon as they have a window.
		new MutationObserver( ( records ) => {
			for ( const r of records ) {
				r.addedNodes.forEach( ( n ) => {
					if ( n instanceof HTMLIFrameElement && n.contentWindow ) define( n.contentWindow );
				} );
			}
		} ).observe( document, { childList: true, subtree: true } );
	} );
}

/** Set navigator.pdfViewerEnabled before our code runs. */
export async function pdfViewerEnabled( page: Page, enabled: boolean ): Promise< void > {
	await page.addInitScript( ( value ) => Object.defineProperty( navigator, 'pdfViewerEnabled', { configurable: true, get: () => value } ), enabled );
}

/** A browser without the dialog's showModal (SPEC F10). */
export async function noShowModal( page: Page ): Promise< void > {
	await page.addInitScript( () => {
		delete ( HTMLDialogElement.prototype as any ).showModal;
	} );
}

/** document.fullscreenEnabled false, as on an iPhone. */
export async function noFullscreen( page: Page ): Promise< void > {
	await page.addInitScript( () => Object.defineProperty( document, 'fullscreenEnabled', { configurable: true, get: () => false } ) );
}

/** An intercepted external link answers with an empty 200 page (no request leaves the machine). */
export async function interceptExternal( context: BrowserContext, siteHost: string ): Promise< void > {
	await context.route( ( url ) => url.hostname !== siteHost && /^https?:$/.test( url.protocol ), ( route ) =>
		route.fulfill( { status: 200, contentType: 'text/html', body: '<!doctype html><title>lab</title>' } )
	);
}

export type LabRequest = { method: string; url: string; host: string; type: string };
export type StorageSnapshot = { cookies: string[]; localStorage: string[]; sessionStorage: string[]; indexedDB: string[] };

/** A live request log, and a cookie and storage snapshot on demand. */
export function logs( page: Page ) {
	const requests: LabRequest[] = [];
	page.on( 'request', ( r ) => requests.push( { method: r.method(), url: r.url(), host: new URL( r.url() ).host, type: r.resourceType() } ) );
	return {
		requests,
		hosts: () => [ ...new Set( requests.filter( ( r ) => /^https?:/.test( r.url ) ).map( ( r ) => r.host ) ) ],
		async storage(): Promise< StorageSnapshot > {
			const inPage = await page.evaluate( async () => ( {
				localStorage: Object.keys( localStorage ),
				sessionStorage: Object.keys( sessionStorage ),
				indexedDB: ( await indexedDB.databases() ).map( ( d ) => String( d.name ) ),
			} ) );
			const cookies = ( await page.context().cookies() ).map( ( c ) => c.name );
			return { cookies, ...inPage };
		},
	};
}

/** The calls the print stub recorded. */
export function recordedPrints( page: Page ): Promise< { href: string; src: string }[] > {
	return page.evaluate( () => ( window as any ).__perfpdfLab?.prints ?? [] );
}

