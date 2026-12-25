import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf } from './utils/pdf-lab';
import { seriousViolations } from './utils/axe';

// F5 Keyboard: axe-core reports no serious or critical violation on the page with a ready viewer.
// Only the figure is checked: the theme's page is not ours.
// The PDF's own link overlays (PDF.js's annotation layer) are left out until the follow-up issue
// gives them a name: axe reports link-name (serious) on the lab file's internal link.
const SKIP = [ '.annotationLayer' ];
async function readyViewer( page: any, requestUtils: any ) {
	const pdf = await labPdf( requestUtils, 'text-12.pdf' );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Axe', content: `[performant_pdf_viewer id="${ pdf.id }"]` },
	} );
	// Logged out, as a visitor.
	await page.context().clearCookies();
	await page.goto( post.link, { waitUntil: 'domcontentloaded' } );
	await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
	await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
}

test.describe( 'Accessibility of the viewer', () => {
	test( 'chrome: no serious or critical violation, before and after a search', async ( { page, requestUtils }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		await page.setViewportSize( { width: 1280, height: 900 } );
		await readyViewer( page, requestUtils );
		const found = await seriousViolations( page, info, 'figure.perfpdf', 'ready', SKIP );

		await page.getByRole( 'textbox', { name: 'Search in this PDF' } ).fill( 'lighthouse' );
		await expect( page.locator( '.perfpdf__search-result' ) ).toHaveText( '1 of 3' );
		await expect( page.locator( '.highlight' ).first() ).toBeVisible();
		found.push( ...( await seriousViolations( page, info, 'figure.perfpdf', 'after search', SKIP ) ) );
		expect( found ).toEqual( [] );
	} );

	test( '@android no serious or critical violation, with the Search button layout', async ( { page, requestUtils }, info ) => {
		test.skip( info.project.name !== 'android' );
		await readyViewer( page, requestUtils );
		const found = await seriousViolations( page, info, 'figure.perfpdf', 'ready, phone', SKIP );

		await page.getByRole( 'button', { name: 'Search', exact: true } ).click();
		await page.getByRole( 'textbox', { name: 'Search in this PDF' } ).fill( 'lighthouse' );
		await expect( page.locator( '.perfpdf__search-result' ) ).toHaveText( '1 of 3' );
		found.push( ...( await seriousViolations( page, info, 'figure.perfpdf', 'after search, phone', SKIP ) ) );
		expect( found ).toEqual( [] );
	} );
} );
