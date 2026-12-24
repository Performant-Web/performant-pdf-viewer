import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { testsCli, wpCli } from '../utils/debug-log';
import { mainFlow, OUR_SCREEN } from '../utils/main-flow';

// Org pain suite, no-email (QUALITY §3, SPEC §9 and §13): SPEC names no email, so the main flow, a save
// of our settings and `wp performant-pdf status` make no wp_mail() call. The test-only mu-plugin
// tests/e2e/fixtures/wp-mail-logger.php short-circuits wp_mail() on pre_wp_mail and logs each call.
const FIXTURE = 'wp-content/plugins/performant-pdf-viewer/tests/e2e/fixtures/wp-mail-logger.php';
const LOG = 'wp-content/perfpdf-mail.jsonl';

const mailLog = (): string[] =>
	testsCli( `cat ${ LOG } 2>/dev/null || true` ).split( '\n' ).filter( ( line ) => line.trim() );

test.describe( 'Org pain suite: no email', () => {
	test.describe.configure( { timeout: 300_000 } );

	test.beforeAll( () => {
		testsCli( `mkdir -p wp-content/mu-plugins && cp ${ FIXTURE } wp-content/mu-plugins/perfpdf-mail.php && rm -f ${ LOG }` );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		testsCli( `rm -f wp-content/mu-plugins/perfpdf-mail.php ${ LOG }; wp option delete perfpdf_lab_send_mail` );
		await requestUtils.deleteAllPages();
	} );

	test( 'the main flow, a settings save and the CLI status send no email', async ( { browser, page, admin, editor, requestUtils } ) => {
		await mainFlow( { browser, page, admin, editor, requestUtils } );

		await page.goto( OUR_SCREEN ?? '/wp-admin/options-general.php?page=performant-pdf-viewer' );
		await page.locator( '#submit, input[type="submit"][name="submit"]' ).first().click();
		await expect( page.locator( '#setting-error-settings_updated, .notice-success' ).first() ).toBeVisible();

		wpCli( 'performant-pdf status' );

		expect( mailLog(), 'wp_mail() calls (SPEC names none)' ).toEqual( [] );
	} );
} );
