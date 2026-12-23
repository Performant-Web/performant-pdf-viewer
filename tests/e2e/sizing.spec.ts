import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf, logs } from './utils/pdf-lab';

// F3: the stage is sized to the column, and with scripts off only the plain link shows (SPEC §12 P3).
async function viewerPage( requestUtils: any, attrs = '' ) {
	const pdf = await labPdf( requestUtils, 'report.pdf' );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Sizing', content: `Text in the column.\n\n[performant_pdf_viewer id="${ pdf.id }" ${ attrs }]` },
	} );
	return post.link as string;
}

test.describe( 'Sizing', () => {
	test( 'the figure fills its column at three widths', async ( { page, requestUtils } ) => {
		const link = await viewerPage( requestUtils );
		const seen = logs( page );
		for ( const width of [ 320, 768, 1280 ] ) {
			await page.setViewportSize( { width, height: 800 } );
			await page.goto( link, { waitUntil: 'domcontentloaded' } );
			const figure = page.locator( 'figure.perfpdf' );
			const box = await figure.boundingBox();
			const column = ( await page.locator( '.entry-content > p, .wp-block-post-content > p' ).first().boundingBox() )!.width;
			expect( Math.abs( box!.width - column ) ).toBeLessThanOrEqual( 1 );
		}
		const site = new URL( link ).host;
		// The theme may load its own avatar; what the viewer puts on the page (our files, the PDF) stays on the site.
		const ours = seen.requests.filter( ( r ) => /performant-pdf-viewer|\.pdf/.test( r.url ) );
		expect( ours.length ).toBeGreaterThan( 0 );
		expect( ours.every( ( r ) => r.host === site ) ).toBe( true );
	} );

	test( 'default height is 80vh and height="600px" is 600 pixels', async ( { page, requestUtils } ) => {
		await page.setViewportSize( { width: 1280, height: 800 } );
		// viewer.js is not shipped yet, so its import fails and the stage gives up its height (SPEC F4 states 7 to 9).
		// Hold the request so the stage keeps the reserved height while it is measured, however fast the loader runs.
		let release!: () => void;
		const held = new Promise< void >( ( resolve ) => ( release = resolve ) );
		await page.route( ( url ) => url.href.includes( 'viewer.js' ), async ( route ) => {
			await held;
			await route.abort().catch( () => {} );
		} );
		await page.goto( await viewerPage( requestUtils ), { waitUntil: 'domcontentloaded' } );
		const stage = page.locator( '.perfpdf__stage' );
		expect( Math.abs( ( await stage.boundingBox() )!.height - 640 ) ).toBeLessThanOrEqual( 1 );

		await page.goto( await viewerPage( requestUtils, 'height="600px"' ), { waitUntil: 'domcontentloaded' } );
		expect( Math.abs( ( await page.locator( '.perfpdf__stage' ).boundingBox() )!.height - 600 ) ).toBeLessThanOrEqual( 1 );
		release();
	} );

	test.describe( 'scripts off', () => {
		test.use( { javaScriptEnabled: false } );
		test( 'the stage has no height and the link is shown', async ( { page, requestUtils } ) => {
			await page.goto( await viewerPage( requestUtils ), { waitUntil: 'domcontentloaded' } );
			const box = await page.locator( '.perfpdf__stage' ).boundingBox();
			expect( box === null || box.height === 0 ).toBe( true );
			await expect( page.locator( '.perfpdf__link a' ) ).toBeVisible();
		} );
	} );
} );
