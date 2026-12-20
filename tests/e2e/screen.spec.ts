import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf } from './utils/pdf-lab';

// F6, the screen's main flow as the administrator.
const SCREEN = '/wp-admin/options-general.php?page=performant-pdf-viewer';

test.describe( 'Settings → PDF Viewer', () => {
	test( 'opens from Settings with the status line; a bad height is refused', async ( { admin, page } ) => {
		await admin.visitAdminPage( 'options-general.php' );
		await page.locator( '#adminmenu a', { hasText: 'PDF Viewer' } ).click();
		// The dev stack has no PDF.js files, so its line is red; the green text is covered by StatusTest.
		await expect( page.locator( '.perfpdf-status' ) ).toBeVisible();

		const requests: string[] = [];
		page.on( 'request', ( r ) => requests.push( r.url() ) );
		await page.goto( SCREEN );
		await page.getByLabel( 'Height' ).fill( '5px' );
		await page.getByRole( 'button', { name: 'Save Changes' } ).click();
		await expect( page.locator( '#setting-error-perfpdf_height' ) ).toContainText( 'Enter a height from 200px to 3000px, or from 20vh to 100vh.' );
		await page.reload();
		await expect( page.getByLabel( 'Height' ) ).toHaveValue( '80vh' );

		const host = new URL( page.url() ).host;
		expect( requests.filter( ( u ) => new URL( u ).host !== host && ! u.includes( 'gravatar.com' ) ), 'requests to another host (the admin bar avatar aside)' ).toEqual( [] );
		expect( requests.filter( ( u ) => /\.js(\?|$)/.test( u ) && /performant-pdf-viewer/.test( u ) ), 'scripts of ours' ).toEqual( [] );
	} );

	test( 'the diagnostics hold no titles; Download Hide is the site default', async ( { admin, page, requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		const text = await ( async () => {
			await page.goto( SCREEN );
			return page.locator( 'textarea[readonly]' ).inputValue();
		} )();
		expect( text ).toContain( 'plugin_version:' );
		expect( text ).not.toContain( 'Annual report 2026' );

		try {
			await page.locator( 'input[name="perfpdf_settings[download]"][value="no"]' ).check();
			await page.getByRole( 'button', { name: 'Save Changes' } ).click();
			await expect( page.locator( '#setting-error-settings_updated' ) ).toBeVisible();

			const plain = await requestUtils.rest( { method: 'POST', path: '/wp/v2/pages', data: { status: 'publish', title: 'Default', content: `[performant_pdf_viewer id="${ pdf.id }"]` } } );
			const yes = await requestUtils.rest( { method: 'POST', path: '/wp/v2/pages', data: { status: 'publish', title: 'Yes', content: `[performant_pdf_viewer id="${ pdf.id }" download="yes"]` } } );
			const attr = async ( link: string ) => ( await ( await page.request.get( link ) ).text() ).match( /data-perfpdf="([^"]*)"/ )?.[ 1 ] ?? '';
			expect( await attr( plain.link ) ).toContain( '&quot;download&quot;:false' );
			expect( await attr( yes.link ) ).toContain( '&quot;download&quot;:true' );
		} finally {
			await page.goto( SCREEN );
			await page.locator( 'input[name="perfpdf_settings[download]"][value="yes"]' ).check();
			await page.getByRole( 'button', { name: 'Save Changes' } ).click();
		}
	} );
} );
