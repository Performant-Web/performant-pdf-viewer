import { test, expect, isPhone } from './utils/test';
import { labPdf } from './utils/pdf-lab';

// F5: Full screen, the fill-the-window fallback and the phone canvas cap.
async function open( page: any, requestUtils: any, file: string ) {
	const pdf = await labPdf( requestUtils, file );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Phones', content: `[performant_pdf_viewer id="${ pdf.id }"]` },
	} );
	await page.goto( post.link, { waitUntil: 'domcontentloaded' } );
	await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
	await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
	return page.locator( 'figure.perfpdf' );
}

test.describe( 'Full screen and phones', () => {
	test( 'Full screen and Escape', async ( { page, requestUtils }, info ) => {
		test.skip( isPhone( info.project.name ), 'Phones fill the window instead (SPEC §12)' );
		const figure = await open( page, requestUtils, 'report.pdf' );
		// At Fit width the first page follows the pages area's width (the ResizeObserver path in viewer.js).
		const fit = () =>
			figure.evaluate( ( el ) => {
				const area = el.querySelector( '.perfpdf__pages' ) as HTMLElement;
				const first = el.querySelector( '.page[data-page-number="1"]' ) as HTMLElement;
				return { area: area.clientWidth, page: first.getBoundingClientRect().width };
			} );
		await expect( figure.locator( '.page[data-page-number="1"][data-loaded="true"]' ) ).toBeVisible();
		const start = await fit();
		const margin = start.area - start.page;
		const button = page.getByRole( 'button', { name: 'Full screen' } );
		await button.click();
		await expect.poll( () => page.evaluate( () => document.fullscreenElement?.classList.contains( 'perfpdf' ) ) ).toBe( true );
		await expect.poll( async () => ( await fit() ).area ).toBeGreaterThan( start.area + 50 );
		await expect.poll( async () => {
			const now = await fit();
			return Math.abs( now.area - now.page - margin );
		} ).toBeLessThanOrEqual( 2 );
		const exit = page.getByRole( 'button', { name: 'Exit full screen' } );
		await expect( exit ).toHaveAttribute( 'aria-pressed', 'true' );
		await page.evaluate( () => document.exitFullscreen() );
		await expect.poll( () => page.evaluate( () => document.fullscreenElement === null ) ).toBe( true );
		await expect( page.getByRole( 'button', { name: 'Full screen' } ) ).toHaveAttribute( 'aria-pressed', 'false' );
		await expect( page.getByRole( 'button', { name: 'Full screen' } ) ).toBeFocused();
		await expect.poll( async () => Math.abs( ( await fit() ).page - start.page ) ).toBeLessThanOrEqual( 2 );
	} );

	test( '@android fill the window', async ( { page, requestUtils } ) => {
		const figure = await open( page, requestUtils, 'text-12.pdf' );
		await page.getByRole( 'button', { name: 'Full screen' } ).click();
		await expect( figure ).toHaveClass( /perfpdf--fill/ );
		const box = ( await figure.boundingBox() )!;
		const view = page.viewportSize()!;
		expect( box.width ).toBeGreaterThanOrEqual( view.width - 1 );
		expect( box.height ).toBeGreaterThanOrEqual( view.height - 100 );
		const before = await page.evaluate( () => window.scrollY );
		// Not mouse.wheel: mobile WebKit has none, and a script scroll is stopped the same way when the page is locked.
		await page.evaluate( () => window.scrollBy( 0, 400 ) );
		expect( await page.evaluate( () => window.scrollY ) ).toBe( before );

		// Tab from the last control returns to the first.
		const first = await figure.evaluate( ( el ) => ( el.querySelector( 'button:not([disabled]), input, select' ) as HTMLElement ).className );
		await figure.evaluate( ( el ) => {
			const items = Array.from( el.querySelectorAll< HTMLElement >( 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]' ) ).filter( ( i ) => i.getClientRects().length );
			items[ items.length - 1 ].focus();
		} );
		await page.keyboard.press( 'Tab' );
		expect( await page.evaluate( () => document.activeElement?.className ) ).toBe( first );

		// Escape in the search field clears it first, then leaves.
		const field = page.getByRole( 'textbox', { name: 'Search in this PDF' } );
		if ( ! ( await field.isVisible() ) ) {
			await page.getByRole( 'button', { name: 'Search', exact: true } ).click();
		}
		await field.fill( 'lighthouse' );
		await field.press( 'Escape' );
		await expect( field ).toHaveValue( '' );
		await expect( figure ).toHaveClass( /perfpdf--fill/ );
		await field.press( 'Escape' );
		await expect( figure ).not.toHaveClass( /perfpdf--fill/ );
		await page.getByRole( 'button', { name: 'Full screen' } ).click();
		await page.getByRole( 'button', { name: 'Exit full screen' } ).click();
		await expect( page.getByRole( 'button', { name: 'Full screen' } ) ).toBeFocused();
	} );

	test( '@android long-200.pdf keeps canvases small and few', async ( { page, requestUtils } ) => {
		const figure = await open( page, requestUtils, 'long-200.pdf' );
		const sample = () =>
			figure.evaluate( ( el ) => {
				const canvases = Array.from( el.querySelectorAll( 'canvas' ) );
				return { count: canvases.length, biggest: Math.max( 0, ...canvases.map( ( c ) => c.width * c.height ) ) };
			} );
		const field = page.getByRole( 'textbox', { name: 'Page number' } );
		for ( const n of [ 1, 25, 50, 100, 150, 199, 200 ] ) {
			await field.fill( String( n ) );
			await field.press( 'Enter' );
			await expect( field ).toHaveValue( String( n ) );
			// PDF.js 6.5.438 sets data-loaded once a page is drawn: sample after the target page is.
			await expect( figure.locator( `.page[data-page-number="${ n }"][data-loaded="true"]` ) ).toBeVisible();
			const { count, biggest } = await sample();
			expect( biggest ).toBeLessThanOrEqual( 4194304 );
			// SPEC §15.2 item 2: PDF.js keeps max( 10, 2 x visible + 1 ) pages drawn; at Fit width on
			// the Android profile fewer than five pages are visible, so the bound is 10.
			expect( count ).toBeLessThanOrEqual( 10 );
		}
		// At Fit width long-200's pages stay under the cap; at 300%, the highest zoom step, they don't.
		const last = figure.locator( '.page[data-page-number="200"]' );
		const fitWidth = ( await last.boundingBox() )!.width;
		const zoomIn = page.getByRole( 'button', { name: 'Zoom in' } );
		while ( await zoomIn.isEnabled() ) {
			await zoomIn.click();
		}
		await expect.poll( async () => ( await last.boundingBox() )!.width ).toBeGreaterThan( 2 * fitWidth );
		await expect( figure.locator( '.page[data-page-number="200"][data-loaded="true"] canvas' ).first() ).toBeVisible();
		const zoomed = await sample();
		expect( zoomed.biggest ).toBeLessThanOrEqual( 4194304 );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
	} );
} );
