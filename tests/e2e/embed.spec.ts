import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf } from './utils/pdf-lab';
import { wpCli } from './utils/debug-log';

// SPEC F2: the shortcode works in the classic editor and in Elementor's Shortcode widget.
const installed = ( slug: string ) => wpCli( 'plugin list --field=name' ).split( '\n' ).includes( slug );

async function expectReady( page: any, url: string ) {
	await page.goto( url, { waitUntil: 'domcontentloaded' } );
	await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
	await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
}

test.describe( 'SPEC F2 builders', () => {
	test.afterAll( () => {
		for ( const slug of [ 'classic-editor', 'elementor' ] ) {
			if ( installed( slug ) ) {
				wpCli( `plugin deactivate ${ slug }` );
			}
		}
	} );

	test( 'chrome: the shortcode reaches ready in a post edited with the Classic Editor', async ( { page, admin, requestUtils }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		test.skip( ! installed( 'classic-editor' ), 'Classic Editor is not in this stack: checked by hand at the release gate (issue #52)' );
		wpCli( 'plugin activate classic-editor' );
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		const post = await requestUtils.rest( {
			method: 'POST',
			path: '/wp/v2/posts',
			data: { status: 'publish', title: 'Classic', content: `[performant_pdf_viewer id="${ pdf.id }"]` },
		} );
		// A published post shows on the home page, where org/frontend-zero.spec.ts counts queries on
		// pages with no PDF, so the post goes when the test ends.
		try {
			await admin.visitAdminPage( 'post.php', `post=${ post.id }&action=edit` );
			await expect( page.locator( '#content' ) ).toBeAttached();
			await expectReady( page, post.link );
		} finally {
			await requestUtils.rest( { method: 'DELETE', path: `/wp/v2/posts/${ post.id }`, params: { force: true } } );
		}
	} );

	test( 'chrome: the shortcode reaches ready in Elementor\'s Shortcode widget', async ( { page, requestUtils }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		test.skip( ! installed( 'elementor' ), 'Elementor is not in this stack: checked by hand at the release gate (issue #52)' );
		wpCli( 'plugin activate elementor' );
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		const data = JSON.stringify( [
			{
				id: 'a1b2c3d',
				elType: 'section',
				settings: {},
				elements: [
					{
						id: 'e4f5a6b',
						elType: 'column',
						settings: { _column_size: 100 },
						elements: [ { id: 'c7d8e9f', elType: 'widget', widgetType: 'shortcode', settings: { shortcode: `[performant_pdf_viewer id="${ pdf.id }"]` }, elements: [] } ],
					},
				],
			},
		] );
		const page_ = await requestUtils.rest( {
			method: 'POST',
			path: '/wp/v2/pages',
			data: { status: 'publish', title: 'Elementor', content: '', meta: {} },
		} );
		wpCli( `post meta update ${ page_.id } _elementor_edit_mode builder` );
		wpCli( `post meta update ${ page_.id } _elementor_data '${ data }'` );
		await expectReady( page, page_.link );
	} );
} );
