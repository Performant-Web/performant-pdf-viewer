import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { block, labPdf, logs } from './utils/pdf-lab';

// F9: a PDF that needs a password (state 10). The fixture's user password is set in tests/fixtures/pdfs/make.mjs.
const RIGHT = 'perfpdf';
// Appears nowhere else on the page or in any address.
const WRONG = 'zq7-wrong-9f3k';

async function open( page: any, requestUtils: any, file = 'password.pdf' ) {
	const pdf = await labPdf( requestUtils, file );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Password', content: `[performant_pdf_viewer id="${ pdf.id }"]` },
	} );
	await page.goto( post.link, { waitUntil: 'load' } );
	return page.locator( 'figure.perfpdf' );
}

test.describe( 'A PDF that needs a password', () => {
	test( 'shows the form with the plain link under it', async ( { page, requestUtils } ) => {
		const figure = await open( page, requestUtils );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'password' );
		await expect( figure ).toContainText( 'This PDF needs a password.' );
		await expect( figure.getByLabel( 'Password' ) ).toHaveAttribute( 'type', 'password' );
		await expect( figure.getByLabel( 'Password' ) ).toHaveAttribute( 'autocomplete', 'off' );
		await expect( figure.getByRole( 'button', { name: 'Open the PDF' } ) ).toBeVisible();
		await expect( figure.locator( '.perfpdf__link a' ) ).toBeVisible();
	} );

	test( 'a wrong password is announced and keeps focus in the field; the right one opens the PDF', async ( { page, requestUtils } ) => {
		const figure = await open( page, requestUtils );
		const field = figure.getByLabel( 'Password' );
		await field.fill( WRONG );
		await figure.getByRole( 'button', { name: 'Open the PDF' } ).click();
		await expect( figure.locator( '[role="status"]' ) ).toHaveText( "That password didn't work. Try again." );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'password' );
		await expect( field ).toBeFocused();
		await field.fill( RIGHT );
		await field.press( 'Enter' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		await expect( figure.locator( '.page' ).first() ).toBeVisible();
		await expect( figure.locator( 'input[type="password"]' ) ).toHaveCount( 0 );
	} );

	test( 'an empty field announces "Enter the password."', async ( { page, requestUtils } ) => {
		const figure = await open( page, requestUtils );
		await figure.getByRole( 'button', { name: 'Open the PDF' } ).click();
		await expect( figure.locator( '[role="status"]' ) ).toHaveText( 'Enter the password.' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'password' );
	} );

	test( 'the password is in no request, storage or console message', async ( { page, requestUtils } ) => {
		const seen = logs( page );
		const messages: string[] = [];
		page.on( 'console', ( m ) => messages.push( m.text() ) );
		const bodies: string[] = [];
		page.on( 'request', ( r ) => bodies.push( r.url() + ( r.postData() ?? '' ) ) );
		const figure = await open( page, requestUtils );
		await figure.getByLabel( 'Password' ).fill( WRONG );
		await figure.getByRole( 'button', { name: 'Open the PDF' } ).click();
		await expect( figure.locator( '[role="status"]' ) ).toContainText( 'try again' , { ignoreCase: true } );
		expect( bodies.join( '\n' ) ).not.toContain( WRONG );
		expect( messages.join( '\n' ) ).not.toContain( WRONG );
		const stored = await seen.storage();
		expect( JSON.stringify( stored ) ).not.toContain( WRONG );
		// The test is logged in as admin, so cookies exist; none of them holds the password.
		expect( JSON.stringify( await page.context().cookies() ) ).not.toContain( WRONG );
		expect( await page.evaluate( () => document.documentElement.outerHTML ) ).not.toContain( WRONG );
	} );

	test( 'a blocked worker gives error-load', async ( { page, requestUtils } ) => {
		await block( page, 'pdf.worker' );
		const figure = await open( page, requestUtils );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-load' );
		await expect( figure.locator( '.perfpdf__link a' ) ).toBeVisible();
	} );

	test( 'a blocked password.js gives error-load and the link works', async ( { page, requestUtils } ) => {
		await block( page, 'password.js' );
		const figure = await open( page, requestUtils );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-load' );
		await expect( figure.locator( '.perfpdf__link a' ) ).toBeVisible();
	} );

	test( 'a broken PDF gives error-load, not password', async ( { page, requestUtils } ) => {
		const figure = await open( page, requestUtils, 'broken.pdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-load' );
	} );
} );
