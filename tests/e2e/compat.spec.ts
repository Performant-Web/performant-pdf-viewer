import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf } from './utils/pdf-lab';
import { testsCli, wpCli } from './utils/debug-log';

// SPEC §11 compatibility: a strict Content-Security-Policy, and LiteSpeed Cache's JavaScript delay.
const MU = 'wp-content/mu-plugins/perfpdf-csp.php';
const installed = ( slug: string ) => wpCli( 'plugin list --field=name' ).split( '\n' ).includes( slug );

async function show( requestUtils: any, id: number ) {
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Compat', content: `[performant_pdf_viewer id="${ id }"]` },
	} );
	return post.link as string;
}

test.describe( 'SPEC §11 compatibility', () => {
	test.afterAll( () => {
		testsCli( `rm -f ${ MU }` );
		if ( installed( 'litespeed-cache' ) ) {
			wpCli( 'plugin deactivate litespeed-cache' );
		}
	} );

	for ( const name of [ 'text-12.pdf', 'report.pdf' ] ) {
		test( `chrome: with script-src 'self'; worker-src 'self', ${ name } reaches ready with no violation of ours`, async ( { page, requestUtils }, info ) => {
			test.skip( info.project.name !== 'chrome' );
			testsCli( `mkdir -p wp-content/mu-plugins && cp wp-content/plugins/performant-pdf-viewer/tests/e2e/fixtures/csp.php ${ MU }` );
			await page.addInitScript( () => {
				( window as any ).__violations = [];
				document.addEventListener( 'securitypolicyviolation', ( e ) => ( window as any ).__violations.push( e.blockedURI + ' ' + e.violatedDirective ) );
			} );
			const response = page.waitForResponse( ( r ) => r.request().resourceType() === 'document' && !! r.headers()[ 'content-security-policy' ] );
			await page.goto( await show( requestUtils, ( await labPdf( requestUtils, name ) ).id ), { waitUntil: 'domcontentloaded' } );
			expect( ( await response ).headers()[ 'content-security-policy' ] ).toContain( "worker-src 'self'" );
			await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
			await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
			// Core and the theme may print inline scripts the policy refuses; those aren't ours. An inline
			// script that runs is ours only if it mentions the plugin (our JSON data block never runs; Query Monitor is dev-only). Everything else is judged by its URL.
			const ours = await page.evaluate( () => {
				const mine = Array.from( document.querySelectorAll( 'script:not([src]):not([type="application/json"]):not(#query-monitor-inline-data)' ) ).filter( ( s ) => /perfpdf|performant-pdf/i.test( s.textContent ?? '' ) );
				const list = ( ( window as any ).__violations as string[] ).filter( ( v ) => ( v.startsWith( 'inline ' ) ? mine.length > 0 : /performant-pdf-viewer|blob:|worker/i.test( v ) ) );
				return [ ...list, ...mine.map( ( s ) => s.outerHTML.slice( 0, 300 ) ) ];
			} );
			expect( ours ).toEqual( [] );
		} );
	}

	test( 'chrome: with LiteSpeed JavaScript delay, the link shows first and the viewer starts at the first click', async ( { page, requestUtils }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		test.skip( ! installed( 'litespeed-cache' ), 'LiteSpeed Cache is not in this stack: checked by hand at the release gate (issue #52)' );
		wpCli( 'plugin activate litespeed-cache' );
		wpCli( 'option update litespeed.conf.optm-js_defer 2' );
		const url = await show( requestUtils, ( await labPdf( requestUtils, 'report.pdf' ) ).id );
		await page.goto( url, { waitUntil: 'domcontentloaded' } );
		await expect( page.locator( '.perfpdf__link a' ) ).toBeVisible();
		// The first click lands on the empty end of the link's own line: not a link, so the page stays.
		// (5, 5) was the admin bar's WordPress logo for the logged-in test user, which left the page.
		const line = page.locator( '.perfpdf__link' );
		const box = await line.boundingBox();
		await line.click( { position: { x: ( box?.width ?? 2 ) - 2, y: ( box?.height ?? 2 ) / 2 } } );
		await expect( page ).toHaveURL( url );
		await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
		await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
	} );
} );
