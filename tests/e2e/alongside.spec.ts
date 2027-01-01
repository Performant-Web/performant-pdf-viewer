import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf } from './utils/pdf-lab';
import { clearDebugLog, ourLogLines, readDebugLog, wpCli } from './utils/debug-log';

/*
 * The conflict set (QUALITY §6, SPEC §11): popular plugins active alongside ours. The set is the factory's,
 * as performant-broken-link-checker's bin/dev names it (CONFLICT_SET), which bin/dev installs here, plus
 * SPEC §11's own cases. Which test covers which:
 *
 *   classic-editor   this file
 *   wordpress-seo    this file
 *   elementor        elementor.spec.ts (widget; widget beside the Shortcode widget)
 *   litespeed-cache  compat.spec.ts (JavaScript delay on: link first, viewer at the first click)
 *   strict CSP       compat.spec.ts (script-src 'self'; worker-src 'self')
 *   foreign pdfjsLib / pdfjsWorker globals   isolation.spec.ts (one test each)
 */
const installed = ( slug: string ) => wpCli( 'plugin list --field=name' ).split( '\n' ).includes( slug );

for ( const slug of [ 'classic-editor', 'wordpress-seo' ] ) {
	test.describe( `Alongside ${ slug }`, () => {
		test.beforeEach( ( {}, info ) => {
			test.skip( info.project.name !== 'chrome' );
		} );

		test.afterAll( () => {
			wpCli( `plugin deactivate ${ slug }` );
		} );

		test( `chrome: the block and the shortcode reach ready, with no page error and no notice of ours`, async ( { page, requestUtils } ) => {
			expect( installed( slug ), `${ slug } is installed (bin/dev installs it)` ).toBe( true );
			wpCli( `plugin activate ${ slug }` );
			clearDebugLog();
			const pdf = await labPdf( requestUtils, 'report.pdf' );
			const block = `<!-- wp:performant/pdf-viewer {"id":${ pdf.id }} --><figure class="wp-block-performant-pdf-viewer"><a href="${ pdf.url }">Annual report 2026</a></figure><!-- /wp:performant/pdf-viewer -->`;
			const contents = { block, shortcode: `[performant_pdf_viewer id="${ pdf.id }"]` };
			const errors: string[] = [];
			page.on( 'pageerror', ( e ) => errors.push( e.message ) );

			for ( const [ kind, content ] of Object.entries( contents ) ) {
				const created = await requestUtils.rest( {
					method: 'POST',
					path: '/wp/v2/pages',
					data: { status: 'publish', title: `Alongside ${ slug } ${ kind }`, content },
				} );
				await page.goto( created.link, { waitUntil: 'domcontentloaded' } );
				const figure = page.locator( 'figure.perfpdf' );
				await figure.scrollIntoViewIfNeeded();
				await expect( figure, kind ).toHaveAttribute( 'data-perfpdf-state', 'ready', { timeout: 30_000 } );
			}

			expect( errors ).toEqual( [] );
			expect( ourLogLines( readDebugLog() ) ).toEqual( [] );
		} );
	} );
}
