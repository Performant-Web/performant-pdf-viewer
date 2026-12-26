import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import type { Page } from '@playwright/test';
import { labPdf } from './utils/pdf-lab';

// F7 Toolbar position and visibility.
const F5_NAMES = [ 'Previous page', 'Next page', 'Page number', 'Zoom out', 'Zoom in', 'Zoom', 'Search in this PDF', 'Download the PDF', 'Print the PDF', 'Full screen' ];

async function open( page: Page, requestUtils: any, attributes: string, width = 1000 ) {
	const pdf = await labPdf( requestUtils, 'text-12.pdf' );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Bars', content: `[performant_pdf_viewer id="${ pdf.id }" ${ attributes }]` },
	} );
	await page.setViewportSize( { width, height: 900 } );
	await page.goto( post.link, { waitUntil: 'domcontentloaded' } );
	await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
	await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
}

const bars = ( page: Page ) => page.locator( '.perfpdf__toolbar' );

test.describe( 'F7 toolbar', () => {
	test.beforeEach( ( {}, info ) => {
		test.skip( info.project.name !== 'chrome' );
	} );

	test( 'bottom: the bar is below the pages, after them in the tab order, with every control once', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'toolbar="bottom"' );
		await expect( bars( page ) ).toHaveCount( 1 );
		const pagesBox = await page.locator( '.perfpdf__pages' ).boundingBox();
		const barBox = await bars( page ).boundingBox();
		expect( barBox!.y ).toBeGreaterThanOrEqual( pagesBox!.y + pagesBox!.height - 2 );
		const order = await page.evaluate( () => {
			const pages = document.querySelector( '.perfpdf__pages' )!;
			const bar = document.querySelector( '.perfpdf__toolbar' )!;
			return pages.compareDocumentPosition( bar ) & Node.DOCUMENT_POSITION_FOLLOWING;
		} );
		expect( order ).toBeTruthy();
		for ( const name of F5_NAMES ) {
			await expect( bars( page ).getByLabel( name, { exact: true } ) ).toHaveCount( 1 );
		}
	} );

	test( 'both: Search, Download, Print and Full screen above; navigation and zoom below; none twice', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'toolbar="both"' );
		await expect( bars( page ) ).toHaveCount( 2 );
		const top = bars( page ).first();
		const bottom = bars( page ).last();
		for ( const name of [ 'Search in this PDF', 'Download the PDF', 'Print the PDF', 'Full screen' ] ) {
			await expect( top.getByLabel( name, { exact: true } ) ).toHaveCount( 1 );
			await expect( bottom.getByLabel( name, { exact: true } ) ).toHaveCount( 0 );
		}
		for ( const name of [ 'Previous page', 'Next page', 'Page number', 'Zoom out', 'Zoom in', 'Zoom' ] ) {
			await expect( bottom.getByLabel( name, { exact: true } ) ).toHaveCount( 1 );
			await expect( top.getByLabel( name, { exact: true } ) ).toHaveCount( 0 );
		}
	} );

	test( 'none: no toolbar; the pages area keeps its keys; the plain link stays', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'toolbar="none"' );
		await expect( page.locator( '[role="toolbar"], .perfpdf__toolbar' ) ).toHaveCount( 0 );
		const pages = page.locator( '.perfpdf__pages' );
		await pages.focus();
		await page.keyboard.press( 'ArrowDown' );
		await expect.poll( () => pages.evaluate( ( el ) => el.scrollTop ) ).toBeGreaterThan( 0 );
		await page.keyboard.press( 'End' );
		await expect.poll( () => pages.evaluate( ( el ) => el.scrollTop ) ).toBeGreaterThan( 1000 );
		await expect( page.locator( '.perfpdf__link a' ) ).toBeVisible();
	} );

	test( 'hover: the bar is transparent until the pointer is over the viewer or focus is in it, and nothing moves', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'toolbar_show="hover"' );
		const opacity = () => bars( page ).evaluate( ( el ) => getComputedStyle( el ).opacity );
		const firstTop = async () => ( await page.locator( '.perfpdf__pages .page' ).first().boundingBox() )!.y;
		await page.mouse.move( 2, 2 );
		await expect.poll( opacity ).toBe( '0' );
		const before = await firstTop();
		await page.locator( '.perfpdf__pages' ).hover();
		await expect.poll( opacity ).toBe( '1' );
		expect( await firstTop() ).toBe( before );
		await page.mouse.move( 2, 2 );
		await expect.poll( opacity ).toBe( '0' );
		await page.locator( '.perfpdf__button--next' ).focus();
		await expect.poll( opacity ).toBe( '1' );
	} );

	test( 'top-left is the same as top', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'toolbar="top-left"' );
		await expect( bars( page ) ).toHaveCount( 1 );
		const pagesBox = await page.locator( '.perfpdf__pages' ).boundingBox();
		const barBox = await bars( page ).boundingBox();
		expect( barBox!.y ).toBeLessThan( pagesBox!.y );
	} );

	test( 'both at 320 pixels wide: the bars wrap and nothing overflows', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, 'toolbar="both"', 320 );
		for ( const bar of await bars( page ).all() ) {
			expect( await bar.evaluate( ( el ) => el.scrollWidth <= el.clientWidth ) ).toBe( true );
		}
	} );
} );

test( '@android hover shows the bar as always', async ( { page, requestUtils }, info ) => {
	test.skip( info.project.name !== 'android' );
	const pdf = await labPdf( requestUtils, 'text-12.pdf' );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Bars phone', content: `[performant_pdf_viewer id="${ pdf.id }" toolbar_show="hover"]` },
	} );
	await page.goto( post.link, { waitUntil: 'domcontentloaded' } );
	await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
	const noHover = await page.evaluate( () => matchMedia( '(hover: none)' ).matches );
	test.skip( ! noHover, 'This project does not report (hover: none); left to the iPhone project (#53).' );
	expect( await page.locator( '.perfpdf__toolbar' ).evaluate( ( el ) => getComputedStyle( el ).opacity ) ).toBe( '1' );
} );
