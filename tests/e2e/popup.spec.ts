import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { answer, block, labPdf, logs, noShowModal } from './utils/pdf-lab';

// F10: the pop-up (state 11) and its dialog.
let names: string[] = [];

async function pageWith( requestUtils: any, files: string[], title = 'Popup' ): Promise< string > {
	let content = '';
	names = [];
	for ( const file of files ) {
		const pdf = await labPdf( requestUtils, file );
		names.push( new URL( pdf.url ).pathname.split( '/' ).pop()! );
		content += `[performant_pdf_viewer id="${ pdf.id }" display="popup"]\n\n`;
	}
	const post = await requestUtils.rest( { method: 'POST', path: '/wp/v2/pages', data: { status: 'publish', title, content } } );
	return post.link;
}

const dialog = ( page: any ) => page.locator( 'dialog.perfpdf-popup' );

test.describe( 'The pop-up', () => {
	test( 'opens a named modal dialog with Close first, loads each file once, and Escape returns focus', async ( { page, requestUtils } ) => {
		const seen = logs( page );
		await page.goto( await pageWith( requestUtils, [ 'report.pdf' ] ), { waitUntil: 'load' } );
		const button = page.locator( 'figure[data-perfpdf-state="popup"] button' );
		await button.click();
		const box = dialog( page );
		await expect( box ).toBeVisible();
		await expect( box ).toHaveAttribute( 'aria-label', 'PDF: Annual report 2026' );
		await expect( box.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		await expect( box.locator( 'button, a, input' ).first() ).toHaveText( 'Close' );
		await expect( box.locator( '.perfpdf__button--fullscreen' ) ).toHaveCount( 0 );
		await expect( page.locator( 'html' ) ).toHaveCSS( 'overflow', 'hidden' );
		for ( const part of [ 'popup.js', 'viewer.js', 'vendor/pdfjs/legacy/build/pdf.min.mjs', 'pdf.worker.min.mjs', 'pdf_viewer.mjs', 'pdf_viewer.css' ] ) {
			expect( seen.requests.filter( ( r ) => r.url.includes( part ) ), part ).toHaveLength( 1 );
		}
		// The PDF itself may arrive in several range requests, all from the site's host.
		const file = seen.requests.filter( ( r ) => r.url.includes( names[ 0 ] ) );
		expect( file.length ).toBeGreaterThan( 0 );
		expect( file.every( ( r ) => r.host === 'localhost:8888' ) ).toBe( true );
		// Tab may pass through the browser's own chrome (the active element is then the body), never the page behind.
		for ( let i = 0; i < 25; i++ ) {
			await page.keyboard.press( 'Tab' );
			expect( await page.evaluate( () => !! document.activeElement?.closest( 'dialog' ) || document.activeElement === document.body ) ).toBe( true );
		}
		// Leave the viewer on page 2 so that reopening has to start again at the first page.
		await box.locator( '.perfpdf__page-field' ).fill( '2' );
		await box.locator( '.perfpdf__page-field' ).press( 'Enter' );
		await expect( box.locator( '.perfpdf__page-field' ) ).toHaveValue( '2' );
		await page.keyboard.press( 'Escape' );
		await expect( box ).toBeHidden();
		await expect( button ).toBeFocused();
		await expect( page.locator( 'html' ) ).not.toHaveCSS( 'overflow', 'hidden' );
		const before = seen.requests.length;
		await button.click();
		await expect( box.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		await expect( box.locator( '.perfpdf__page-field' ) ).toHaveValue( '1' );
		expect( seen.requests.slice( before ).filter( ( r ) => /\.(m?js)\b/.test( r.url ) ) ).toHaveLength( 0 );
		await box.getByRole( 'button', { name: 'Close' } ).click();
		await expect( box ).toBeHidden();
	} );

	test( 'the first Escape in a search field with text clears it; the second closes', async ( { page, requestUtils } ) => {
		await page.goto( await pageWith( requestUtils, [ 'report.pdf' ] ), { waitUntil: 'load' } );
		await page.locator( 'figure[data-perfpdf-state="popup"] button' ).click();
		const box = dialog( page );
		await expect( box.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		const field = box.locator( '.perfpdf__search-field' );
		if ( ! ( await field.isVisible() ) ) {
			await box.locator( 'button[aria-expanded]' ).click();
		}
		await field.fill( 'lighthouse' );
		await field.press( 'Escape' );
		await expect( field ).toHaveValue( '' );
		await expect( box ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( box ).toBeHidden();
	} );

	test( 'two pop-ups share one dialog', async ( { page, requestUtils } ) => {
		await page.goto( await pageWith( requestUtils, [ 'report.pdf', 'text-12.pdf' ] ), { waitUntil: 'load' } );
		const buttons = page.locator( 'figure[data-perfpdf-state="popup"] > p > button' );
		await buttons.nth( 0 ).click();
		await expect( dialog( page ).locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		await page.keyboard.press( 'Escape' );
		await buttons.nth( 1 ).click();
		await expect( dialog( page ).locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		await expect( dialog( page ) ).toHaveAttribute( 'aria-label', 'PDF: text-12' );
		await expect( dialog( page ) ).toHaveCount( 1 );
	} );

	test( 'without showModal the button stays hidden', async ( { page, requestUtils } ) => {
		await noShowModal( page );
		await page.goto( await pageWith( requestUtils, [ 'report.pdf' ] ), { waitUntil: 'load' } );
		await expect( page.locator( 'figure[data-perfpdf-state="popup"] button' ) ).toBeHidden();
		await expect( page.locator( 'figure.perfpdf .perfpdf__link a' ) ).toBeVisible();
	} );

	test( 'a 404 shows error-load with the link, and Close works', async ( { page, requestUtils } ) => {
		const link = await pageWith( requestUtils, [ 'report.pdf' ] );
		await answer( page, names[ 0 ], 404 );
		await page.goto( link, { waitUntil: 'load' } );
		await page.locator( 'figure[data-perfpdf-state="popup"] button' ).click();
		const box = dialog( page );
		await expect( box.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'error-load' );
		await expect( box ).toContainText( 'could not be shown here' );
		await expect( box.locator( '.perfpdf__link a' ) ).toBeVisible();
		await box.getByRole( 'button', { name: 'Close' } ).click();
		await expect( box ).toBeHidden();
	} );

	test( 'a blocked viewer.js in the dialog gives error-load', async ( { page, requestUtils } ) => {
		await block( page, 'viewer.js' );
		await page.goto( await pageWith( requestUtils, [ 'report.pdf' ] ), { waitUntil: 'load' } );
		await page.locator( 'figure[data-perfpdf-state="popup"] button' ).click();
		await expect( dialog( page ).locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'error-load' );
	} );

	test( 'a password PDF shows the form with focus in the field', async ( { page, requestUtils } ) => {
		await page.goto( await pageWith( requestUtils, [ 'password.pdf' ] ), { waitUntil: 'load' } );
		await page.locator( 'figure[data-perfpdf-state="popup"] button' ).click();
		await expect( dialog( page ).getByLabel( 'Password' ) ).toBeFocused();
	} );
} );
