import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { submitLoginForm } from './utils/login';

// F6: the screen's refusals.
const SCREEN = '/wp-admin/options-general.php?page=performant-pdf-viewer';

test.describe( 'Settings → PDF Viewer permissions', () => {
	test( 'a subscriber is refused', async ( { browser, requestUtils } ) => {
		const login = `perfpdf_sub_${ Date.now() }`;
		await requestUtils.createUser( { username: login, email: `${ login }@example.test`, password: 'subscriber-pass-1', roles: [ 'subscriber' ] } );
		const context = await browser.newContext( { storageState: { cookies: [], origins: [] } } );
		const page = await context.newPage();
		await submitLoginForm( page, login, 'subscriber-pass-1' );
		await page.goto( SCREEN );
		await expect( page.locator( 'body' ) ).toContainText( 'Sorry, you are not allowed to access this page.' );
		await context.close();
	} );

	test( 'a save without the nonce changes nothing', async ( { page } ) => {
		const response = await page.request.post( '/wp-admin/options.php', {
			form: { option_page: 'perfpdf', action: 'update', 'perfpdf_settings[height]': '600px' },
			failOnStatusCode: false,
		} );
		expect( response.status() ).toBe( 403 );
		await page.goto( SCREEN );
		await expect( page.getByLabel( 'Height' ) ).toHaveValue( '80vh' );
	} );
} );
