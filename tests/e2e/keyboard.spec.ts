import { test, expect, isPhone } from './utils/test';
import { labPdf } from './utils/pdf-lab';

// F5 Keyboard: Tab order, accessible names and the focus outline.
test( 'Tab reaches the controls in order, then the pages, then the plain link', async ( { page, requestUtils }, info ) => {
	test.skip( isPhone( info.project.name ), 'Tab order runs on the three desktop projects (SPEC §11)' );
	const pdf = await labPdf( requestUtils, 'text-12.pdf' );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Keys', content: `<a id="before" href="#before">Before</a>\n\n[performant_pdf_viewer id="${ pdf.id }"]` },
	} );
	await page.setViewportSize( { width: 1000, height: 900 } );
	await page.goto( post.link, { waitUntil: 'domcontentloaded' } );
	await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
	await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
	await expect( page.getByRole( 'region', { name: /^PDF: / } ) ).toBeVisible();

	await page.locator( '#before' ).focus();
	// The order of SPEC F5's table, after F8's Sidebar button. Previous page is disabled on page 1, and so are Previous and Next
	// match before a search, so Tab skips them.
	const names = [ 'Sidebar', 'Next page', 'Page number', 'Zoom out', 'Zoom in', 'Zoom', 'Search in this PDF', 'Download the PDF', 'Print the PDF', 'Full screen', 'Pages' ];
	for ( const name of names ) {
		await page.keyboard.press( 'Tab' );
		const focused = page.locator( ':focus' );
		await expect( focused ).toHaveAccessibleName( name );
		if ( name !== 'Pages' ) {
			expect( await focused.evaluate( ( el ) => getComputedStyle( el ).outlineWidth ) ).toBe( '2px' );
		}
	}
	// The PDF's own links (the lab file has two) are tab stops inside the pages; the plain link follows them.
	for ( let i = 0; i < 4; i++ ) {
		await page.keyboard.press( 'Tab' );
		if ( await page.locator( '.perfpdf__link a:focus' ).count() ) {
			break;
		}
		expect( await page.locator( '.perfpdf__pages :focus' ).count() ).toBe( 1 );
	}
	await expect( page.locator( '.perfpdf__link a' ) ).toBeFocused();
} );
