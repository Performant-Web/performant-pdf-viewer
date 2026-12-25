import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf, refuseRanges } from './utils/pdf-lab';
import { testsCli } from './utils/debug-log';

// SPEC §12 edge cases that have no spec of their own: one test each.
//
// Skips by design (not failures):
// - every `chrome:` test skips on the other projects (they check the Chrome layout and PDF.js);
// - the big-100 test skips unless PERFPDF_BIG is set. It runs only in the nightly job, and
//   until that job sets PERFPDF_BIG=1 it is untested on pull requests.
async function show( requestUtils: any, id: number, content = '' ) {
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Edge case', content: `${ content }[performant_pdf_viewer id="${ id }"]` },
	} );
	return post.link as string;
}

async function ready( page: any, url: string ) {
	await page.goto( url, { waitUntil: 'domcontentloaded' } );
	await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
	await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
}

const noOverflow = ( page: any ) => page.locator( 'figure.perfpdf' ).evaluate( ( el: HTMLElement ) => el.scrollWidth <= el.clientWidth );

test.describe( 'SPEC §12 edge cases', () => {
	test.afterAll( () => testsCli( 'rm -f wp-content/mu-plugins/perfpdf-german.php' ) );

	test( 'chrome: a one-page PDF disables Previous and Next', async ( { page, requestUtils }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		await ready( page, await show( requestUtils, ( await labPdf( requestUtils, 'one-page.pdf' ) ).id ) );
		await expect( page.getByRole( 'button', { name: 'Previous page' } ) ).toBeDisabled();
		await expect( page.getByRole( 'button', { name: 'Next page' } ) ).toBeDisabled();
	} );

	test( 'chrome: a 0-byte file with the PDF type gives error-load and the link', async ( { page, requestUtils }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		// WordPress refuses an empty upload, so the attachment is made by hand.
		const id = Number(
			testsCli(
				'mkdir -p wp-content/uploads/perfpdf-lab && : > wp-content/uploads/perfpdf-lab/empty.pdf && ' +
					'wp post create --post_type=attachment --post_mime_type=application/pdf --post_status=inherit --post_title=empty --porcelain'
			).trim()
		);
		try {
			testsCli( `wp post meta update ${ id } _wp_attached_file perfpdf-lab/empty.pdf` );
			await page.goto( await show( requestUtils, id ), { waitUntil: 'domcontentloaded' } );
			await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
			const figure = page.locator( 'figure.perfpdf' );
			await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-load', { timeout: 30_000 } );
			await expect( figure.locator( '[role="status"]' ) ).toContainText( /could not be shown/i );
			await expect( figure.locator( '.perfpdf__link a' ) ).toBeVisible();
		} finally {
			// Leave no residue for later specs (QUALITY §8.1 item 4); runs even when an assertion fails.
			testsCli( `wp post delete ${ id } --force; rm -f wp-content/uploads/perfpdf-lab/empty.pdf; rmdir wp-content/uploads/perfpdf-lab` );
		}
	} );

	test( 'chrome: mixed.pdf landscape pages fit the width too', async ( { page, requestUtils }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		await page.setViewportSize( { width: 1000, height: 900 } );
		await ready( page, await show( requestUtils, ( await labPdf( requestUtils, 'mixed.pdf' ) ).id ) );
		const second = page.locator( '.page[data-page-number="2"]' );
		await second.scrollIntoViewIfNeeded();
		// Fit width is worked out again once PDF.js knows every page's size, so the widths are polled.
		const fits = async () => {
			const area = await page.getByLabel( 'Pages' ).evaluate( ( el: HTMLElement ) => {
				const style = getComputedStyle( el );
				return el.clientWidth - parseFloat( style.paddingLeft ) - parseFloat( style.paddingRight );
			} );
			const page1 = ( await page.locator( '.page[data-page-number="1"]' ).boundingBox() )!.width;
			const page2 = ( await second.boundingBox() )!.width;
			expect( Math.abs( page2 - area ), JSON.stringify( { page1, page2, area } ) ).toBeLessThanOrEqual( 40 );
			expect( page1 ).toBeLessThanOrEqual( area );
		};
		await expect( fits ).toPass();
		await expect( page.getByLabel( 'Zoom', { exact: true } ) ).toHaveValue( 'page-width' );
		await page.setViewportSize( { width: 700, height: 900 } );
		await expect( fits ).toPass();
		await expect( page.getByLabel( 'Zoom', { exact: true } ) ).toHaveValue( 'page-width' );
	} );

	test( 'chrome: a 300-character title wraps and the region name holds it all', async ( { page, requestUtils }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		const title = Array.from( { length: 43 }, ( _, i ) => `word${ i }`.padEnd( 6, 'x' ) ).join( ' ' ).slice( 0, 300 );
		expect( title ).toHaveLength( 300 );
		const pdf = await labPdf( requestUtils, 'report.pdf', title );
		// A tall spacer keeps the viewer waiting, so the placeholder can be measured.
		await page.goto( await show( requestUtils, pdf.id, '<div style="height:3000px"></div>' ), { waitUntil: 'domcontentloaded' } );
		await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="waiting"]' ) ).toHaveCount( 1 );
		await expect( page.locator( '.perfpdf__placeholder' ) ).toContainText( title.slice( 0, 40 ) );
		expect( await noOverflow( page ) ).toBe( true );
		await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
		await expect( page.locator( 'figure.perfpdf[data-perfpdf-state="ready"]' ) ).toBeVisible( { timeout: 30_000 } );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'aria-label', new RegExp( title ) );
		expect( await noOverflow( page ) ).toBe( true );
	} );

	test( 'chrome: German labels at 320 pixels overflow nothing', async ( { page, requestUtils }, info ) => {
		test.skip( info.project.name !== 'chrome' );
		testsCli( 'mkdir -p wp-content/mu-plugins && cp wp-content/plugins/performant-pdf-viewer/tests/e2e/fixtures/german.php wp-content/mu-plugins/perfpdf-german.php' );
		await page.setViewportSize( { width: 320, height: 800 } );
		await ready( page, await show( requestUtils, ( await labPdf( requestUtils, 'text-12.pdf' ) ).id ) );
		await expect( page.getByRole( 'button', { name: 'Vorherige Seite' } ) ).toBeVisible();
		const figure = ( await page.locator( 'figure.perfpdf' ).boundingBox() )!;
		const edges = await page.locator( 'figure.perfpdf button:visible, figure.perfpdf select:visible, figure.perfpdf input:visible, .perfpdf__link a' ).evaluateAll(
			( els: HTMLElement[] ) =>
				els.map( ( el ) => {
					const r = el.getBoundingClientRect();
					return { left: r.left, right: r.right };
				} )
		);
		expect( edges.length ).toBeGreaterThan( 3 );
		for ( const e of edges ) {
			expect( e.left ).toBeGreaterThanOrEqual( figure.x - 1 );
			expect( e.right ).toBeLessThanOrEqual( figure.x + figure.width + 1 );
		}
		expect( await noOverflow( page ) ).toBe( true );
	} );

	test( '@android big-100.pdf without byte ranges loads, or fails with the link, and never crashes', async ( { page, requestUtils }, info ) => {
		test.skip( ! process.env.PERFPDF_BIG, 'nightly only (needs --big)' );
		test.setTimeout( 240_000 );
		let crashed = false;
		page.on( 'crash', () => ( crashed = true ) );
		const pdf = await labPdf( requestUtils, 'big-100.pdf' );
		await refuseRanges( page, new URL( pdf.url ).pathname.split( '/' ).pop()! );
		await page.goto( await show( requestUtils, pdf.id ), { waitUntil: 'domcontentloaded' } );
		await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
		const figure = page.locator( 'figure.perfpdf' );
		const seen: number[] = [];
		await expect
			.poll(
				async () => {
					const state = await figure.getAttribute( 'data-perfpdf-state' );
					const m = /(\d+)%/.exec( ( await figure.locator( '[role="status"]' ).textContent().catch( () => '' ) ) ?? '' );
					if ( m ) seen.push( Number( m[ 1 ] ) );
					return state;
				},
				{ timeout: 200_000, intervals: [ 200 ] }
			)
			.toMatch( /^(ready|error-load)$/ );
		expect( seen, 'the percentage never goes down' ).toEqual( [ ...seen ].sort( ( a, b ) => a - b ) );
		await expect( figure.locator( '.perfpdf__link a' ) ).toBeVisible();
		expect( crashed ).toBe( false );
		void info;
	} );
} );
