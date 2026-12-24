import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { answer, block, labPdf } from './utils/pdf-lab';

// F4 states 7 to 9: each failure shows its text, keeps the plain link, and raises no uncaught error.
async function open( page: any, requestUtils: any, file: string ) {
	const pdf = await labPdf( requestUtils, file );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Errors', content: `[performant_pdf_viewer id="${ pdf.id }"]` },
	} );
	await page.goto( post.link, { waitUntil: 'load' } );
	return page.locator( 'figure.perfpdf' );
}

test.describe( 'Error states', () => {
	let errors: Error[];
	test.beforeEach( ( { page } ) => {
		errors = [];
		page.on( 'pageerror', ( e ) => errors.push( e ) );
	} );
	test.afterEach( () => expect( errors ).toEqual( [] ) );

	test( 'a 404 gives error-load with the link', async ( { page, requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		await answer( page, new URL( pdf.url ).pathname.split( '/' ).pop()!, 404 );
		const figure = await open( page, requestUtils, 'report.pdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-load' );
		await expect( figure.locator( '[role="status"]' ) ).toContainText( /could not be shown/i );
		await expect( figure.locator( '.perfpdf__link a' ) ).toBeVisible();
	} );

	test( 'a password PDF gives error-password and no field', async ( { page, requestUtils } ) => {
		const figure = await open( page, requestUtils, 'password.pdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-password' );
		await expect( figure.locator( '[role="status"]' ) ).toContainText( /needs a password/i );
		await expect( page.locator( 'input[type="password"]' ) ).toHaveCount( 0 );
	} );

	test( 'a broken PDF gives error-load', async ( { page, requestUtils } ) => {
		const figure = await open( page, requestUtils, 'broken.pdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-load' );
	} );

	test( 'a blocked worker gives error-load and the link works', async ( { page, requestUtils } ) => {
		await block( page, 'pdf.worker' );
		const figure = await open( page, requestUtils, 'report.pdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-load' );
		await expect( figure.locator( '.perfpdf__link a' ) ).toBeVisible();
	} );

	test( 'a blocked viewer.js gives error-library', async ( { page, requestUtils } ) => {
		await block( page, 'viewer.js' );
		const figure = await open( page, requestUtils, 'report.pdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-library' );
	} );
} );
