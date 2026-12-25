import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { seriousViolations } from '../utils/axe';
import { labUploadsHost } from '../utils/pdf-lab';

// Org pain suite, a11y (QUALITY §3): axe-core on our screen, no serious or critical violation.
// Only #wpbody-content is checked: WordPress core's chrome is not ours.
const SCREEN = '/wp-admin/options-general.php?page=performant-pdf-viewer';

test.describe( 'Org pain suite: accessibility of Settings → PDF Viewer', () => {
	test( 'no serious or critical violation in three states', async ( { page }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		const found: string[] = [];

		// The status line as it is by default.
		await page.goto( SCREEN );
		await expect( page.locator( '.perfpdf-status' ) ).toBeVisible();
		found.push( ...( await seriousViolations( page, info, '#wpbody-content', 'default' ) ) );

		// The amber uploads line: the uploads URL on another host (the PDF lab's switch).
		labUploadsHost( 'uploads.example.test' );
		try {
			await page.goto( SCREEN );
			await expect( page.locator( '.perfpdf-status' ) ).toBeVisible();
			found.push( ...( await seriousViolations( page, info, '#wpbody-content', 'uploads on another host' ) ) );
		} finally {
			labUploadsHost( null );
		}

		// The refused save, with its error shown.
		await page.goto( SCREEN );
		await page.locator( '#perfpdf-height' ).fill( '5px' );
		await page.getByRole( 'button', { name: 'Save Changes' } ).click();
		await expect( page.locator( '#setting-error-perfpdf_height' ) ).toBeVisible();
		found.push( ...( await seriousViolations( page, info, '#wpbody-content', 'refused save' ) ) );

		expect( found ).toEqual( [] );
	} );
} );
