import { test, expect, isPhone } from './utils/test';
import { labPdf, logs, interceptExternal, pdfViewerEnabled, stubPrint, recordedPrints } from './utils/pdf-lab';
import { testsCli } from './utils/debug-log';

// F5: the pages and zoom controls, the page layout, the phone layout and right-to-left.
async function link( requestUtils: any, attrs = '' ) {
	const pdf = await labPdf( requestUtils, 'text-12.pdf' );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Reading', content: `[performant_pdf_viewer id="${ pdf.id }" ${ attrs }]` },
	} );
	return post.link as string;
}

async function ready( page: any, url: string ) {
	await page.goto( url, { waitUntil: 'domcontentloaded' } );
	await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
	await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
}

test.describe( 'Reading', () => {
	test( 'pages, the page field and zoom', async ( { page, requestUtils }, info ) => {
		test.skip( isPhone( info.project.name ), 'The phone layout has its own tests below' );
		await page.setViewportSize( { width: 1200, height: 900 } );
		await ready( page, await link( requestUtils ) );
		// A viewer 1,000 pixels wide.
		await page.addStyleTag( { content: 'figure.perfpdf { width: 1000px; max-width: none; }' } );
		await expect.poll( () => page.locator( 'figure.perfpdf' ).evaluate( ( el ) => el.clientWidth ) ).toBe( 1000 );
		const pages = page.getByLabel( 'Pages' );
		const live = page.locator( '.perfpdf__live' );
		const field = page.getByRole( 'textbox', { name: 'Page number' } );

		const first = ( await page.locator( '.page[data-page-number="1"]' ).boundingBox() )!;
		const area = await pages.evaluate( ( el ) => el.clientWidth );
		expect( Math.abs( first.width - area ) ).toBeLessThanOrEqual( 40 );
		await expect( field ).toHaveValue( '1' );
		await expect( page.getByText( 'of 12' ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Previous page' } ) ).toBeDisabled();

		await field.fill( '7' );
		await field.press( 'Enter' );
		await expect( live ).toHaveText( 'Page 7 of 12' );
		await expect
			.poll( async () => {
				const top = ( await pages.boundingBox() )!.y;
				return Math.abs( ( await page.locator( '.page[data-page-number="7"]' ).boundingBox() )!.y - top );
			} )
			.toBeLessThanOrEqual( 10 );

		await field.fill( '15' );
		await field.press( 'Enter' );
		await expect( live ).toHaveText( 'Enter a page from 1 to 12.' );
		await expect( field ).toHaveValue( '7' );

		await page.getByRole( 'button', { name: 'Zoom in' } ).click();
		const zoom = page.getByRole( 'combobox', { name: 'Zoom' } );
		await expect( zoom.locator( 'option:checked' ) ).toHaveText( '125%' );
		await page.addStyleTag( { content: 'figure.perfpdf { width: 900px; }' } );
		await expect( zoom.locator( 'option:checked' ) ).toHaveText( '125%' );
	} );

	test( 'search finds, counts and moves between matches', async ( { page, requestUtils }, info ) => {
		test.skip( isPhone( info.project.name ), 'The phone layout has its own tests below' );
		await page.setViewportSize( { width: 1200, height: 900 } );
		await ready( page, await link( requestUtils ) );
		const field = page.getByRole( 'textbox', { name: 'Search in this PDF' } );
		const pageField = page.getByRole( 'textbox', { name: 'Page number' } );
		const live = page.locator( '.perfpdf__live' );
		const result = page.locator( '.perfpdf__search-result' );

		await field.fill( 'lighthouse' );
		await expect( result ).toHaveText( '1 of 3' );
		await expect( pageField ).toHaveValue( '2' );
		await expect( page.locator( '.page[data-page-number="2"] .highlight.selected' ) ).toHaveCount( 1 );
		await field.press( 'Enter' );
		await field.press( 'Enter' );
		await expect( result ).toHaveText( '3 of 3' );
		await expect( pageField ).toHaveValue( '11' );
		await field.press( 'Shift+Enter' );
		await expect( result ).toHaveText( '2 of 3' );

		for ( const text of [ 'Lighthouse', 'lighthóuse' ] ) {
			await field.fill( text );
			await expect( result ).toHaveText( /^\d of 3$/ );
		}
		await field.fill( 'zebra' );
		await expect( result ).toHaveText( 'No matches' );
		await expect( live ).toHaveText( 'No matches' );
		await expect( page.getByRole( 'button', { name: 'Next match' } ) ).toBeDisabled();

		await field.press( 'Escape' );
		await expect( field ).toHaveValue( '' );
		await expect( result ).toHaveText( '' );
	} );

	test( 'reading leaves no storage, no write requests and no name of ours', async ( { page, requestUtils, context }, info ) => {
		test.skip( isPhone( info.project.name ), 'The phone layout has its own tests below' );
		const url = await link( requestUtils );
		await context.clearCookies();
		await page.setViewportSize( { width: 1200, height: 900 } );
		const log = logs( page );
		await ready( page, url );
		const loaded = log.requests.length;
		const field = page.getByRole( 'textbox', { name: 'Search in this PDF' } );
		await field.fill( 'lighthouse' );
		await field.press( 'Enter' );
		await expect( page.locator( '.perfpdf__search-result' ) ).toHaveText( /of 3$/ );
		await page.getByRole( 'button', { name: 'Zoom in' } ).click();
		await page.getByRole( 'button', { name: 'Full screen' } ).click();
		await expect.poll( () => page.evaluate( () => !! document.fullscreenElement ) ).toBe( true );
		await page.getByRole( 'button', { name: 'Exit full screen' } ).click();
		await expect.poll( () => page.evaluate( () => !! document.fullscreenElement ) ).toBe( false );

		const storage = await log.storage();
		// WordPress core's emoji detection writes this one key; it is not ours.
		storage.sessionStorage = storage.sessionStorage.filter( ( k ) => k !== 'wpEmojiSettingsSupports' );
		expect( storage ).toEqual( { cookies: [], localStorage: [], sessionStorage: [], indexedDB: [] } );
		const siteHost = new URL( url ).host;
		for ( const r of log.requests.slice( loaded ).filter( ( q ) => /^https?:/.test( q.url ) ) ) {
			expect( r.method, r.url ).toBe( 'GET' );
			expect( r.host, r.url ).toBe( siteHost );
		}

		const figure = page.locator( 'figure.perfpdf' );
		expect( ( await figure.innerText() ).toLowerCase() ).not.toContain( 'performant' );
		const file = JSON.parse( ( await figure.getAttribute( 'data-perfpdf' ) )! ).url;
		// Links drawn inside the pages belong to the PDF, not to us.
		const hrefs = await figure.locator( 'a[href]:not(.page a)' ).evaluateAll( ( as ) => as.map( ( a ) => a.getAttribute( 'href' ) ) );
		expect( hrefs.length ).toBeGreaterThan( 0 );
		for ( const href of hrefs ) {
			expect( href ).toBe( file );
		}
	} );

	test( 'search in a scanned PDF gives no matches', async ( { page, requestUtils }, info ) => {
		test.skip( isPhone( info.project.name ), 'The phone layout has its own tests below' );
		const pdf = await labPdf( requestUtils, 'scanned-3.pdf' );
		const post = await requestUtils.rest( {
			method: 'POST',
			path: '/wp/v2/pages',
			data: { status: 'publish', title: 'Scanned', content: `[performant_pdf_viewer id="${ pdf.id }"]` },
		} );
		await ready( page, post.link );
		await page.getByRole( 'textbox', { name: 'Search in this PDF' } ).fill( 'lighthouse' );
		await expect( page.locator( '.perfpdf__search-result' ) ).toHaveText( 'No matches' );
	} );

	test( 'layout page shows one page at a time', async ( { page, requestUtils }, info ) => {
		test.skip( isPhone( info.project.name ), 'The phone layout has its own tests below' );
		await page.setViewportSize( { width: 1000, height: 900 } );
		await ready( page, await link( requestUtils, 'layout="page"' ) );
		await page.getByRole( 'button', { name: 'Next page' } ).click();
		await expect( page.getByRole( 'textbox', { name: 'Page number' } ) ).toHaveValue( '2' );
		const area = ( await page.getByLabel( 'Pages' ).boundingBox() )!;
		const two = ( await page.locator( '.page[data-page-number="2"]' ).boundingBox() )!;
		expect( two.y ).toBeGreaterThanOrEqual( area.y - 10 );
		expect( two.y ).toBeLessThan( area.y + 40 );
	} );

	test.describe( 'right to left', () => {
		test.afterAll( () => testsCli( 'rm -f wp-content/mu-plugins/perfpdf-rtl.php' ) );
		test( 'the chevron flips and the first control is at the right', async ( { page, requestUtils }, info ) => {
			test.skip( isPhone( info.project.name ), 'The phone layout has its own tests below' );
			testsCli( 'mkdir -p wp-content/mu-plugins && cp wp-content/plugins/performant-pdf-viewer/tests/e2e/fixtures/rtl.php wp-content/mu-plugins/perfpdf-rtl.php' );
			await page.setViewportSize( { width: 1000, height: 900 } );
			await ready( page, await link( requestUtils ) );
			const next = page.getByRole( 'button', { name: 'Next page' } );
			expect( await next.evaluate( ( el ) => getComputedStyle( el, '::before' ).rotate ) ).toBe( '135deg' );
			const first = ( await page.getByRole( 'button', { name: 'Previous page' } ).boundingBox() )!;
			const last = ( await page.getByRole( 'combobox', { name: 'Zoom' } ).boundingBox() )!;
			expect( first.x ).toBeGreaterThan( last.x );
		} );
	} );

	test( '@android search is behind the Search button', async ( { page, requestUtils }, info ) => {
		test.skip( ! isPhone( info.project.name ) );
		await ready( page, await link( requestUtils ) );
		const field = page.getByRole( 'textbox', { name: 'Search in this PDF' } );
		const button = page.getByRole( 'button', { name: 'Search', exact: true } );
		await expect( field ).toBeHidden();
		const box = ( await button.boundingBox() )!;
		expect( box.width ).toBeGreaterThanOrEqual( 44 );
		expect( box.height ).toBeGreaterThanOrEqual( 44 );
		await button.click();
		await expect( field ).toBeFocused();
		await field.press( 'Escape' );
		await expect( field ).toBeHidden();
		await expect( button ).toBeFocused();
	} );

	test( '@android the phone layout', async ( { page, requestUtils }, info ) => {
		test.skip( ! isPhone( info.project.name ) );
		await ready( page, await link( requestUtils ) );
		await expect( page.getByRole( 'combobox', { name: 'Zoom' } ) ).toBeHidden();
		const stage = ( await page.locator( '.perfpdf__stage' ).boundingBox() )!;
		const bar = page.getByRole( 'group', { name: 'PDF controls' } );
		const barBox = ( await bar.boundingBox() )!;
		expect( barBox.x + barBox.width ).toBeLessThanOrEqual( stage.x + stage.width + 1 );
		for ( const control of await bar.locator( 'button:visible, input:visible, select:visible' ).all() ) {
			const box = ( await control.boundingBox() )!;
			expect( box.width ).toBeGreaterThanOrEqual( 44 );
			expect( box.height ).toBeGreaterThanOrEqual( 44 );
		}
	} );
} );

test.describe( 'Links, Download and Print', () => {
	test( 'links in the PDF', async ( { page, requestUtils, context } ) => {
		await interceptExternal( context, 'localhost' );
		await ready( page, await link( requestUtils ) );
		await page.getByRole( 'textbox', { name: 'Page number' } ).fill( '3' );
		await page.getByRole( 'textbox', { name: 'Page number' } ).press( 'Enter' );
		const external = page.locator( '.page[data-page-number="3"] a[href="https://example.test/"]' );
		await expect( external ).toHaveAttribute( 'rel', /noopener/, { timeout: 15_000 } );
		await expect( external ).toHaveAttribute( 'rel', /noreferrer/ );
		const popup = page.waitForEvent( 'popup' );
		await external.click();
		expect( ( await popup ).url() ).toBe( 'https://example.test/' );

		await page.getByRole( 'textbox', { name: 'Page number' } ).fill( '1' );
		await page.getByRole( 'textbox', { name: 'Page number' } ).press( 'Enter' );
		await page.locator( '.page[data-page-number="1"] a[href^="#"], .page[data-page-number="1"] .linkAnnotation > a' ).first().click();
		await expect( page.getByRole( 'textbox', { name: 'Page number' } ) ).toHaveValue( '7' );

	} );

	test( 'Download and Print controls', async ( { page, requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'text-12.pdf' );
		await ready( page, await link( requestUtils ) );
		const download = page.getByRole( 'link', { name: 'Download the PDF' } );
		await expect( download ).toHaveAttribute( 'href', pdf.url );
		await expect( download ).toHaveAttribute( 'download', '' );
		await expect( page.getByRole( 'button', { name: 'Print the PDF' } ) ).toBeVisible();

		await ready( page, await link( requestUtils, 'download="no" print="no"' ) );
		await expect( page.getByRole( 'link', { name: 'Download the PDF' } ) ).toHaveCount( 0 );
		await expect( page.getByRole( 'button', { name: 'Print the PDF' } ) ).toHaveCount( 0 );
		await expect( page.locator( '.perfpdf__link, figure.perfpdf > a' ).first() ).toBeVisible();
	} );

	test( 'Print with a built-in viewer uses a hidden frame', async ( { page, requestUtils, browserName } ) => {
		// WebKit swaps the frame's window when it loads, so the stub on the first window never sees the print.
		test.skip( browserName === 'webkit', "Playwright's WebKit can't intercept window.print(); Chrome and Firefox cover Print , see https://github.com/Performant-Web/performant-pdf-viewer/issues/137" );
		const pdf = await labPdf( requestUtils, 'text-12.pdf' );
		await pdfViewerEnabled( page, true );
		await stubPrint( page );
		await ready( page, await link( requestUtils ) );
		await page.getByRole( 'button', { name: 'Print the PDF' } ).click();
		await expect.poll( () => recordedPrints( page ) ).toHaveLength( 1 );
		await expect( page.locator( 'iframe[aria-hidden="true"]' ) ).toHaveAttribute( 'src', pdf.url );
	} );

	test( 'Print without a built-in viewer opens a new page', async ( { page, requestUtils, browserName } ) => {
		test.skip( browserName === 'webkit', "Playwright's WebKit can't intercept window.print(); Chrome and Firefox cover Print , see https://github.com/Performant-Web/performant-pdf-viewer/issues/137" );
		const pdf = await labPdf( requestUtils, 'text-12.pdf' );
		await pdfViewerEnabled( page, false );
		await ready( page, await link( requestUtils ) );
		const popup = page.waitForEvent( 'popup' );
		await page.getByRole( 'button', { name: 'Print the PDF' } ).click();
		// The popup starts blank; WebKit reports its URL only after the first navigation.
		await ( await popup ).waitForURL( `**${ new URL( pdf.url ).pathname }` );
	} );
} );
