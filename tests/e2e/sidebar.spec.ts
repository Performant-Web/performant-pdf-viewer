import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import type { Page } from '@playwright/test';
import { labPdf, block } from './utils/pdf-lab';
import { testsCli } from './utils/debug-log';

// F8 Page thumbnails (the Pages list). The phone case is a 412 px viewport; the Arabic-site case is the right-to-left describe below.
async function open( page: Page, requestUtils: any, attributes: string, width = 1000, fixture = 'text-12.pdf' ) {
	const pdf = await labPdf( requestUtils, fixture );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Sidebar', content: `[performant_pdf_viewer id="${ pdf.id }" ${ attributes }]` },
	} );
	await page.setViewportSize( { width, height: 900 } );
	await page.goto( post.link, { waitUntil: 'domcontentloaded' } );
	await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
	await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
	return pdf;
}

const sidebarButton = ( page: Page ) => page.getByRole( 'button', { name: 'Sidebar', exact: true } );
const thumbs = ( page: Page ) => page.locator( '.perfpdf__thumb' );

test.describe( 'F8 sidebar: pages', () => {
	test.beforeEach( ( {}, info ) => {
		test.skip( info.project.name !== 'chrome' );
	} );

	test( 'closed: sidebar.js is requested once, on the first press; 12 buttons; Page 1 is current; Page 7 goes there', async ( { page, requestUtils } ) => {
		const requests: string[] = [];
		page.on( 'request', ( r ) => requests.push( r.url() ) );
		await open( page, requestUtils, 'sidebar="closed"' );
		expect( requests.filter( ( u ) => u.includes( 'sidebar.js' ) ) ).toHaveLength( 0 );
		await sidebarButton( page ).click();
		await expect( thumbs( page ) ).toHaveCount( 12 );
		expect( requests.filter( ( u ) => u.includes( 'sidebar.js' ) ) ).toHaveLength( 1 );
		await expect( page.getByRole( 'button', { name: 'Page 1', exact: true } ) ).toHaveAttribute( 'aria-current', 'page' );

		await page.getByRole( 'button', { name: 'Page 7', exact: true } ).click();
		await expect( page.locator( '.perfpdf__live' ) ).toHaveText( 'Page 7 of 12' );
		await expect.poll( async () => {
			const top = ( await page.locator( '.perfpdf__pages' ).boundingBox() )!.y;
			return Math.abs( ( await page.locator( '.page[data-page-number="7"]' ).boundingBox() )!.y - top );
		} ).toBeLessThan( 10 );
	} );

	test( 'long-200: never more than 20 canvases, none wider than 160 px', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'sidebar="open"', 1000, 'long-200.pdf' );
		let most = 0;
		let widest = 0;
		for ( let i = 0; i < 40; i++ ) {
			await page.locator( '.perfpdf__thumbs' ).evaluate( ( el, n ) => ( el.scrollTop = ( el.scrollHeight / 40 ) * n ), i + 1 );
			// Sample once every thumbnail in view has its picture, so the count is the settled one.
			await expect.poll( () => page.locator( '.perfpdf__thumbs' ).evaluate( ( list ) => {
				const box = list.getBoundingClientRect();
				return [ ...list.querySelectorAll( '.perfpdf__thumb' ) ]
					.filter( ( b ) => {
						const r = b.getBoundingClientRect();
						return r.bottom > box.top && r.top < box.bottom;
					} )
					.every( ( b ) => b.querySelector( 'canvas' ) !== null );
			} ) ).toBe( true );
			const seen = await page.locator( '.perfpdf__thumb canvas' ).evaluateAll( ( list ) => list.map( ( c ) => c.getBoundingClientRect().width ) );
			most = Math.max( most, seen.length );
			widest = Math.max( widest, ...seen );
		}
		expect( most ).toBeLessThanOrEqual( 20 );
		expect( widest ).toBeLessThanOrEqual( 160 );
	} );

	test( 'open: open at 1,000 px, closed at 412 px; Escape closes the covering panel', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'sidebar="open"' );
		await expect( page.locator( '.perfpdf__sidebar' ) ).toBeVisible();
		// Fit is worked out from the pages area beside the open panel (SPEC F8): the page fits it, and grows when the panel closes.
		const pageWidth = () => page.locator( '.page[data-page-number="1"]' ).evaluate( ( el ) => el.getBoundingClientRect().width );
		const paneWidth = () => page.locator( '.perfpdf__pages' ).evaluate( ( el ) => el.clientWidth );
		await expect.poll( async () => ( await pageWidth() ) <= ( await paneWidth() ) ).toBe( true );
		const beside = await pageWidth();
		await sidebarButton( page ).click();
		await expect( page.locator( '.perfpdf__sidebar' ) ).toBeHidden();
		await expect.poll( pageWidth ).toBeGreaterThan( beside );
		await open( page, requestUtils, 'sidebar="open"', 412 );
		await expect( page.locator( '.perfpdf__sidebar' ) ).toBeHidden();
		await sidebarButton( page ).click();
		await expect( page.locator( '.perfpdf__sidebar' ) ).toBeVisible();
		const panel = ( await page.locator( '.perfpdf__sidebar' ).boundingBox() )!;
		const pages = ( await page.locator( '.perfpdf__pages' ).boundingBox() )!;
		expect( panel.width ).toBeGreaterThanOrEqual( pages.width - 2 );
		await page.keyboard.press( 'Escape' );
		await expect( page.locator( '.perfpdf__sidebar' ) ).toBeHidden();
		await expect( sidebarButton( page ) ).toBeFocused();
	} );

	test( 'hide, and toolbar none: no button and no request', async ( { page, requestUtils } ) => {
		const requests: string[] = [];
		page.on( 'request', ( r ) => requests.push( r.url() ) );
		await open( page, requestUtils, 'sidebar="hide"' );
		await expect( sidebarButton( page ) ).toHaveCount( 0 );
		await open( page, requestUtils, 'toolbar="none" sidebar="open"' );
		await expect( sidebarButton( page ) ).toHaveCount( 0 );
		expect( requests.filter( ( u ) => u.includes( 'sidebar.js' ) ) ).toHaveLength( 0 );
	} );

	test( 'sidebar.js blocked: the live region says so and the state stays ready', async ( { page, requestUtils } ) => {
		const errors: string[] = [];
		page.on( 'pageerror', ( e ) => errors.push( e.message ) );
		await block( page, 'sidebar.js' );
		const pdf = await open( page, requestUtils, 'sidebar="closed"' );
		await sidebarButton( page ).click();
		await expect( page.locator( '.perfpdf__live' ) ).toHaveText( 'The sidebar could not be opened.' );
		await expect( sidebarButton( page ) ).toBeDisabled();
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		// SPEC F4: the plain link always works, so the file stays one click away.
		const link = page.locator( 'figure.perfpdf' ).locator( '.perfpdf__link a' );
		await expect( link ).toBeVisible();
		await expect( link ).toHaveAttribute( 'href', pdf.url );
		expect( errors ).toHaveLength( 0 );
	} );

	test( 'one page: one thumbnail', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'sidebar="open"', 1000, 'one-page.pdf' );
		await expect( thumbs( page ) ).toHaveCount( 1 );
	} );

	test( 'contents-12: Contents is present; Chapter 2 shows page 9', async ( { page, requestUtils }, testInfo ) => {
		await open( page, requestUtils, 'sidebar="open"', 1000, 'contents-12.pdf' );
		await expect( page.locator( '.perfpdf__outline' ) ).toHaveCount( 1 );
		await expect( page.locator( '.perfpdf__outline li' ) ).toHaveCount( 0 );
		await page.getByRole( 'button', { name: 'Contents', exact: true } ).click();
		await expect( page.locator( '.perfpdf__outline li' ) ).toHaveCount( 4 );
		// Evidence for the Playwright report, not a visual comparison: the figure with the Contents list open.
		await testInfo.attach( 'contents-open', { body: await page.locator( 'figure.perfpdf' ).screenshot(), contentType: 'image/png' } );
		await page.getByRole( 'button', { name: 'Chapter 2', exact: true } ).click();
		await expect
			.poll( async () => {
				const top = ( await page.locator( '.page[data-page-number="9"]' ).boundingBox() )!.y;
				return Math.abs( top - ( await page.locator( '.perfpdf__pages' ).boundingBox() )!.y );
			} )
			.toBeLessThan( 10 );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
	} );

	test( 'report: no Contents button, the Pages list works', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'sidebar="open"', 1000, 'report.pdf' );
		await expect( thumbs( page ) ).toHaveCount( 3 );
		await expect( page.getByRole( 'button', { name: 'Contents', exact: true } ) ).toBeHidden();
	} );

	test( 'outline-2000: the list is not in the DOM until Contents is pressed', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'sidebar="open"', 1000, 'outline-2000.pdf' );
		await expect( page.locator( '.perfpdf__outline-entry' ) ).toHaveCount( 0 );
		await page.getByRole( 'button', { name: 'Contents', exact: true } ).click();
		await expect( page.locator( '.perfpdf__outline-entry' ) ).toHaveCount( 2000 );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
	} );
} );

test.describe( 'F8 sidebar: right to left', () => {
	test.beforeEach( ( {}, info ) => {
		test.skip( info.project.name !== 'chrome' );
	} );
	// A leftover perfpdf-rtl.php would make every later spec right to left, so the cleanup is checked here, not assumed.
	test.afterAll( () => {
		testsCli( 'rm -f wp-content/mu-plugins/perfpdf-rtl.php' );
		testsCli( 'test ! -e wp-content/mu-plugins/perfpdf-rtl.php' );
	} );

	test( 'the panel is on the right and the Sidebar button is mirrored with the toolbar', async ( { page, requestUtils } ) => {
		testsCli( 'mkdir -p wp-content/mu-plugins && cp wp-content/plugins/performant-pdf-viewer/tests/e2e/fixtures/rtl.php wp-content/mu-plugins/perfpdf-rtl.php' );
		await open( page, requestUtils, 'sidebar="open"' );
		const panel = ( await page.locator( '.perfpdf__sidebar' ).boundingBox() )!;
		const figure = ( await page.locator( 'figure.perfpdf' ).boundingBox() )!;
		const pages = ( await page.locator( '.perfpdf__pages' ).boundingBox() )!;
		expect( Math.abs( panel.x + panel.width - ( figure.x + figure.width ) ) ).toBeLessThanOrEqual( 2 );
		expect( pages.x + pages.width ).toBeLessThanOrEqual( panel.x + 2 );
		const first = ( await page.getByRole( 'button', { name: 'Previous page' } ).boundingBox() )!;
		expect( ( await sidebarButton( page ).boundingBox() )!.x ).toBeGreaterThan( first.x );
		// SPEC F8: the Sidebar button is the first control of the first bar, so it is first in DOM order too.
		await expect( page.locator( '.perfpdf__toolbar' ).first().locator( 'button' ).first() ).toHaveClass( /perfpdf__button--sidebar/ );
	} );
} );
