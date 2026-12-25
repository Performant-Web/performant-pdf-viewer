import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { clearDebugLog, ourLogLines, readDebugLog, testsCli } from '../utils/debug-log';
import { labPdf } from '../utils/pdf-lab';
import { OUR_SCREEN } from '../utils/main-flow';

// Org pain suite, textdomain (QUALITY §3): with a non-English site locale, our screen and a front-end
// page with a viewer load without a _load_textdomain_just_in_time notice (or any notice from our
// files), and our screen's heading passes through __() with our text domain. No language pack is
// downloaded (SPEC §13): tests/e2e/fixtures/performant-pdf-viewer-de_DE.l10n.php, copied into
// wp-content/languages/plugins, stands in for one, so WordPress really loads our domain just in time.
// tests/e2e/fixtures/de_DE.l10n.php, empty, is the core file WordPress needs before it accepts de_DE.
const FIXTURES = 'wp-content/plugins/performant-pdf-viewer/tests/e2e/fixtures';
const CORE_FILE = 'wp-content/languages/de_DE.l10n.php';
const LANGUAGE_FILE = 'wp-content/languages/plugins/performant-pdf-viewer-de_DE.l10n.php';

test.describe( 'Org pain suite: text domain', () => {
	let postId = 0;
	let link = '';

	test.beforeAll( async ( { requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		const post = await requestUtils.createPage( { title: 'Textdomain page', content: `[performant_pdf_viewer id="${ pdf.id }"]`, status: 'publish' } );
		postId = post.id;
		link = post.link;
		testsCli(
			`mkdir -p wp-content/languages/plugins && cp ${ FIXTURES }/de_DE.l10n.php ${ CORE_FILE } && ` +
				`cp ${ FIXTURES }/performant-pdf-viewer-de_DE.l10n.php ${ LANGUAGE_FILE } && wp option update WPLANG de_DE`
		);
	} );

	test.afterAll( async ( { requestUtils } ) => {
		testsCli( `wp option delete WPLANG; rm -f ${ CORE_FILE } ${ LANGUAGE_FILE }` );
		await requestUtils.rest( { method: 'DELETE', path: `/wp/v2/pages/${ postId }`, params: { force: true } } );
	} );

	test( 'our screen and a viewer page load in de_DE without early text-domain loading', async ( { page } ) => {
		expect( testsCli( 'wp option get WPLANG' ).trim() ).toBe( 'de_DE' );
		clearDebugLog();

		const response = await page.goto( OUR_SCREEN ?? '/wp-admin/options-general.php?page=performant-pdf-viewer' );
		expect( response?.status(), 'our screen loads' ).toBe( 200 );
		await expect( page.locator( 'html' ) ).toHaveAttribute( 'lang', /^de/ );
		await expect( page.getByRole( 'heading', { level: 1, name: 'PDF-Betrachter' } ) ).toBeVisible();

		await page.goto( link, { waitUntil: 'load' } );
		await expect( page.locator( 'figure.perfpdf' ) ).toBeAttached();

		const log = readDebugLog();
		expect( log, 'no early text-domain loading' ).not.toContain( '_load_textdomain_just_in_time' );
		expect( ourLogLines( log ), 'notices from our files' ).toEqual( [] );
	} );
} );
