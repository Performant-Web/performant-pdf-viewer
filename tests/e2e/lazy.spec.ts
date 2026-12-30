import { test, expect, isPhone } from './utils/test';
import { block, labPdf, logs } from './utils/pdf-lab';

// F4 steps 1 and 2: nothing of PDF.js or the PDF loads until a viewer is near view.
async function pageWith( requestUtils: any, before: string, after = '', file = 'report.pdf', attrs = '' ) {
	const pdf = await labPdf( requestUtils, file );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Lazy', content: `${ before }[performant_pdf_viewer id="${ pdf.id }"${ attrs }]${ after }` },
	} );
	return post.link as string;
}

const spacer = '<div style="height:3000px"></div>';
const heavy = ( r: { url: string } ) => /viewer\.js|assets\/vendor\/pdfjs\/|report\.pdf/.test( r.url );

test.describe( 'Lazy loading', () => {
	test( 'nothing heavy loads until the stage is near view', async ( { page, requestUtils } ) => {
		const link = await pageWith( requestUtils, `${ spacer }\n\n` );
		const errors: Error[] = [];
		page.on( 'pageerror', ( e ) => errors.push( e ) );
		const seen = logs( page );
		await page.goto( link, { waitUntil: 'load' } );
		expect( seen.requests.some( ( r ) => r.url.includes( 'loader.js' ) ) ).toBe( true );
		expect( seen.requests.some( ( r ) => r.url.includes( 'viewer.css' ) ) ).toBe( true );
		expect( seen.requests.filter( heavy ) ).toHaveLength( 0 );

		await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
		await expect.poll( () => seen.requests.filter( ( r ) => r.url.includes( 'viewer.js' ) ).length ).toBeGreaterThan( 0 );
		const viewer = seen.requests.find( ( r ) => r.url.includes( 'viewer.js' ) )!;
		expect( viewer.host ).toBe( new URL( link ).host );
		expect( errors ).toEqual( [] );
	} );

	test( 'a pop-up viewer near view requests only loader.js and viewer.css', async ( { page, requestUtils } ) => {
		const link = await pageWith( requestUtils, `${ spacer }\n\n`, '', 'report.pdf', ' display="popup"' );
		const seen = logs( page );
		await page.goto( link, { waitUntil: 'load' } );
		const button = page.locator( 'figure.perfpdf[data-perfpdf-state="popup"] button' );
		await button.scrollIntoViewIfNeeded();
		// The loader unhides the button only after it has run, so visibility is the signal to wait for.
		await expect( button ).toBeVisible();
		await expect.poll( () => seen.requests.some( ( r ) => r.url.includes( 'loader.js' ) ) ).toBe( true );
		await expect.poll( () => seen.requests.some( ( r ) => r.url.includes( 'viewer.css' ) ) ).toBe( true );
		expect( seen.requests.filter( heavy ) ).toHaveLength( 0 );
	} );

	test( 'a blocked viewer.js gives error-library and keeps the link', async ( { page, requestUtils } ) => {
		const errors: Error[] = [];
		page.on( 'pageerror', ( e ) => errors.push( e ) );
		await block( page, 'viewer.js' );
		await page.goto( await pageWith( requestUtils, '' ), { waitUntil: 'load' } );
		const figure = page.locator( 'figure.perfpdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-library' );
		await expect( figure.locator( '[role="status"]' ) ).toContainText( /could not start/i );
		await expect( figure.locator( '.perfpdf__link a' ) ).toBeVisible();
		expect( errors ).toEqual( [] );
	} );

	test( 'a hidden viewer reaches ready at Fit width once shown', async ( { page, requestUtils } ) => {
		await page.goto( await pageWith( requestUtils, '<div id="box" style="display:none">', '</div>', 'text-12.pdf' ), { waitUntil: 'load' } );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveClass( /perfpdf--js/ );
		await page.evaluate( () => ( document.getElementById( 'box' )!.style.display = 'block' ) );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		await expect
			.poll( async () =>
				page.evaluate( () => {
					const area = document.querySelector( '.perfpdf__pages' ) as HTMLElement;
					return Math.abs( ( area.querySelector( '.page' ) as HTMLElement ).getBoundingClientRect().width - area.clientWidth );
				} )
			)
			.toBeLessThanOrEqual( 40.5 );
	} );

	test( 'a hidden viewer loads nothing until it is shown', async ( { page, requestUtils } ) => {
		const errors: Error[] = [];
		page.on( 'pageerror', ( e ) => errors.push( e ) );
		const seen = logs( page );
		await page.goto( await pageWith( requestUtils, '<div id="box" style="display:none">', '</div>' ), { waitUntil: 'load' } );
		// The loader has run once it marks the figure; two frames then let the observer deliver its first callback.
		// Shown able to fail: without the `isIntersecting` filter in loader.js a hidden stage imports at once and the request count below is 1.
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveClass( /perfpdf--js/ );
		await page.evaluate( () => new Promise( ( r ) => requestAnimationFrame( () => requestAnimationFrame( r ) ) ) );
		expect( seen.requests.filter( ( r ) => r.url.includes( 'viewer.js' ) ) ).toHaveLength( 0 );
		await page.evaluate( () => ( document.getElementById( 'box' )!.style.display = 'block' ) );
		await expect.poll( () => seen.requests.filter( ( r ) => r.url.includes( 'viewer.js' ) ).length ).toBeGreaterThan( 0 );
		expect( errors ).toEqual( [] );
	} );

	test( 'report.pdf reaches ready from the site only', async ( { page, requestUtils } ) => {
		const errors: Error[] = [];
		page.on( 'pageerror', ( e ) => errors.push( e ) );
		const seen = logs( page );
		const link = await pageWith( requestUtils, `${ spacer }\n\n` );
		await page.goto( link, { waitUntil: 'load' } );
		await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		const ours = seen.requests.filter( ( r ) => /viewer\.js|assets\/vendor\/pdfjs\/|report\.pdf/.test( r.url ) );
		expect( ours.length ).toBeGreaterThan( 4 );
		expect( ours.every( ( r ) => r.host === new URL( link ).host ) ).toBe( true );
		expect( errors ).toEqual( [] );
	} );

	test( 'two viewers request each PDF.js file once', async ( { page, requestUtils } ) => {
		const second = await labPdf( requestUtils, 'text-12.pdf' );
		const seen = logs( page );
		const link = await pageWith( requestUtils, '', `[performant_pdf_viewer id="${ second.id }"]` );
		await page.goto( link, { waitUntil: 'load' } );
		const figures = page.locator( 'figure.perfpdf' );
		await expect( figures ).toHaveCount( 2 );
		await expect( figures.nth( 0 ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		await expect( figures.nth( 1 ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		for ( const part of [ 'viewer.js', 'pdf.min.mjs', 'pdf.worker.min.mjs', 'pdf_viewer.mjs', 'pdf_viewer.css' ] ) {
			const hits = seen.requests.filter( ( r ) => new URL( r.url ).pathname.endsWith( '/' + part ) );
			expect( hits, part ).toHaveLength( 1 );
			expect( hits[ 0 ].url, part ).toContain( '?ver=' );
		}
	} );

	test( 'Fit width in a 1,000 pixel viewer', async ( { page, requestUtils } ) => {
		const link = await pageWith( requestUtils, '<div style="width:1000px">', '</div>', 'text-12.pdf' );
		await page.setViewportSize( { width: 1200, height: 900 } );
		await page.goto( link, { waitUntil: 'load' } );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		await expect
			.poll( async () =>
				page.evaluate( () => {
					const area = document.querySelector( '.perfpdf__pages' ) as HTMLElement;
					const first = area.querySelector( '.page' ) as HTMLElement;
					return Math.abs( first.getBoundingClientRect().width - area.clientWidth );
				} )
			)
			.toBeLessThanOrEqual( 40.5 );
	} );

	test( 'the start page opens at the top, and is kept inside the document', async ( { page, requestUtils }, info ) => {
		await page.goto( await pageWith( requestUtils, '', '', 'text-12.pdf', ' page="5"' ), { waitUntil: 'load' } );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		const offset = ( n: number ) =>
			page.evaluate( ( num ) => {
				const area = document.querySelector( '.perfpdf__pages' ) as HTMLElement;
				const el = area?.querySelector( `.page[data-page-number="${ num }"]` ) as HTMLElement | null;
				if ( ! area || ! el ) {
					return 9999;
				}
				return el.getBoundingClientRect().top - area.getBoundingClientRect().top;
			}, n );
		await expect.poll( async () => Math.abs( await offset( 5 ) ) ).toBeLessThan( 10 );
		await page.goto( await pageWith( requestUtils, '', '', 'text-12.pdf', ' page="40"' ), { waitUntil: 'load' } );
		if ( ! isPhone( info.project.name ) ) {
			await expect.poll( async () => Math.abs( await offset( 12 ) ) ).toBeLessThan( 10 );
			return;
		}
		// Page 12 is the last page (SPEC F3, start page row: "above the page count opens the last page"). On a
		// phone it either reaches the top, or, when the pages area is shorter than the page, the viewer is scrolled
		// to the end of the document. Either way the toolbar must show 12 as the current page.
		const atEnd = () =>
			page.evaluate( () => {
				const area = document.querySelector( '.perfpdf__pages' ) as HTMLElement | null;
				return !! area && area.scrollTop >= area.scrollHeight - area.clientHeight - 1;
			} );
		const shownOnPage12 = () =>
			page.evaluate( () => {
				const field = document.querySelector( '.perfpdf__page-field' ) as HTMLInputElement | null;
				return field?.value === '12';
			} );
		// The measurement is kept on the test's annotations when the poll fails, so the report shows the three numbers.
		let measured = 'not measured';
		try {
			await expect
				.poll( async () => {
					const m = await page.evaluate( () => {
						const area = document.querySelector( '.perfpdf__pages' ) as HTMLElement | null;
						const el = area?.querySelector( '.page[data-page-number="12"]' ) as HTMLElement | null;
						if ( ! area || ! el ) {
							return { offset: 9999, scrollTop: 0, room: 0 };
						}
						const top = el.getBoundingClientRect().top - area.getBoundingClientRect().top;
						return { offset: top, scrollTop: area.scrollTop, room: area.scrollHeight - area.clientHeight };
					} );
					measured = `page 12 offset ${ m.offset } / scrollTop ${ m.scrollTop } / scrollHeight − clientHeight ${ m.room }`;
					return ( ( Math.abs( await offset( 12 ) ) < 10 ) || ( await atEnd() ) ) && ( await shownOnPage12() );
				} )
				.toBe( true );
		} catch ( error ) {
			info.annotations.push( { type: 'measurement', description: measured } );
			throw error;
		}
	} );

	test( 'once the start page is at the top, drawing more pages does not scroll the pages area', async ( { page, requestUtils } ) => {
		await page.goto( await pageWith( requestUtils, '', '', 'long-200.pdf', ' page="12"' ), { waitUntil: 'load' } );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		const offset12 = () =>
			page.evaluate( () => {
				const area = document.querySelector( '.perfpdf__pages' ) as HTMLElement;
				const el = area.querySelector( '.page[data-page-number="12"]' ) as HTMLElement;
				return Math.abs( el.getBoundingClientRect().top - area.getBoundingClientRect().top );
			} );
		await expect.poll( offset12 ).toBeLessThan( 10 );

		// No input from here on: any scroll is the viewer's own doing. The viewer draws only the pages in view
		// (3 canvases at the top of long-200.pdf, not 10 more), so the wait is for the drawing to settle:
		// the canvas count is the same over two frames, and at least one page is drawn.
		const canvases = () => page.evaluate( () => document.querySelectorAll( '.perfpdf__pages .page canvas' ).length );
		await page.evaluate( () => {
			const area = document.querySelector( '.perfpdf__pages' ) as HTMLElement;
			( window as any ).__perfpdfScrolls = 0;
			area.addEventListener( 'scroll', () => ( ( window as any ).__perfpdfScrolls += 1 ), { passive: true } );
		} );
		await expect.poll( canvases ).toBeGreaterThan( 0 );
		await expect
			.poll( () =>
				page.evaluate(
					() =>
						new Promise< boolean >( ( resolve ) => {
							const count = () => document.querySelectorAll( '.perfpdf__pages .page canvas' ).length;
							const before = count();
							requestAnimationFrame( () => requestAnimationFrame( () => resolve( before === count() ) ) );
						} )
				)
			)
			.toBe( true );

		expect( await page.evaluate( () => ( window as any ).__perfpdfScrolls ) ).toBe( 0 );
		expect( await offset12() ).toBeLessThan( 10 );
	} );

	test( 'a CJK PDF reaches ready with its cMap from the site', async ( { page, requestUtils } ) => {
		const seen = logs( page );
		const link = await pageWith( requestUtils, '', '', 'cjk.pdf' );
		await page.goto( link, { waitUntil: 'load' } );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		const cmaps = seen.requests.filter( ( r ) => r.url.includes( '/cmaps/' ) );
		expect( cmaps.length ).toBeGreaterThan( 0 );
		expect( cmaps.every( ( r ) => r.host === new URL( link ).host ) ).toBe( true );
	} );
} );
