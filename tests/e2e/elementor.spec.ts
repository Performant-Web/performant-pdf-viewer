import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf } from './utils/pdf-lab';
import { wpCli } from './utils/debug-log';

// SPEC F11: the PDF Viewer widget in Elementor, alone and beside the shortcode in Elementor's Shortcode widget.
const installed = ( slug: string ) => wpCli( 'plugin list --field=name' ).split( '\n' ).includes( slug );

function elementorData( widgets: object[] ) {
	return JSON.stringify( [
		{
			id: 'a1b2c3d',
			elType: 'section',
			settings: {},
			elements: [ { id: 'e4f5a6b', elType: 'column', settings: { _column_size: 100 }, elements: widgets } ],
		},
	] );
}

async function elementorPage( requestUtils: any, title: string, widgets: object[] ) {
	const page_ = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title, content: '' },
	} );
	wpCli( `post meta update ${ page_.id } _elementor_edit_mode builder` );
	wpCli( `post meta update ${ page_.id } _elementor_data '${ elementorData( widgets ) }'` );
	return page_.link as string;
}

const widget = ( id: string, pdf: { id: number; url?: string } ) => ( {
	id,
	elType: 'widget',
	widgetType: 'performant_pdf_viewer',
	settings: { pdf: { id: pdf.id, url: pdf.url ?? '' }, height: 'custom', height_value: 600, height_unit: 'px' },
	elements: [],
} );

test.describe( 'SPEC F11 Elementor widget', () => {
	test.beforeEach( ( {}, info ) => {
		test.skip( info.project.name !== 'chrome' );
		test.skip( ! installed( 'elementor' ), 'Elementor is not in this stack: checked by hand at the release gate (SPEC §11)' );
		wpCli( 'plugin activate elementor' );
	} );

	test.afterAll( () => {
		if ( installed( 'elementor' ) ) {
			wpCli( 'plugin deactivate elementor' );
		}
	} );

	test( 'chrome: a page built with the widget reaches ready', async ( { page, requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		const url = await elementorPage( requestUtils, 'Elementor widget', [ widget( 'f1a2b3c', pdf ) ] );

		await page.goto( url, { waitUntil: 'domcontentloaded' } );
		const figure = page.locator( 'figure.perfpdf' );
		await figure.scrollIntoViewIfNeeded();
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'ready', { timeout: 30_000 } );
	} );

	test( 'chrome: the widget and the Shortcode widget on one page both reach ready', async ( { page, requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		const url = await elementorPage( requestUtils, 'Elementor widget and shortcode', [
			widget( 'f1a2b3c', pdf ),
			{ id: 'c7d8e9f', elType: 'widget', widgetType: 'shortcode', settings: { shortcode: `[performant_pdf_viewer id="${ pdf.id }"]` }, elements: [] },
		] );

		await page.goto( url, { waitUntil: 'domcontentloaded' } );
		const figures = page.locator( 'figure.perfpdf' );
		await expect( figures ).toHaveCount( 2 );
		for ( const figure of await figures.all() ) {
			await figure.scrollIntoViewIfNeeded();
			await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'ready', { timeout: 30_000 } );
		}
	} );
} );
