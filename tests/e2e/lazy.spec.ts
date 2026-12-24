import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { block, labPdf, logs } from './utils/pdf-lab';

// F4 steps 1 and 2: nothing of PDF.js or the PDF loads until a viewer is near view.
async function pageWith( requestUtils: any, before: string, after = '' ) {
	const pdf = await labPdf( requestUtils, 'report.pdf' );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Lazy', content: `${ before }[performant_pdf_viewer id="${ pdf.id }"]${ after }` },
	} );
	return post.link as string;
}

const spacer = '<div style="height:3000px"></div>';
const heavy = ( r: { url: string } ) => /viewer\.js|assets\/vendor\/pdfjs\/|report\.pdf/.test( r.url );

test.describe( 'Lazy loading', () => {
	test( 'nothing heavy loads until the stage is near view', async ( { page, requestUtils } ) => {
		const link = await pageWith( requestUtils, `${ spacer }\n\n` );
		const errors: Error[] = [];
		page.on( 'pageerror', ( e ) => errors.push( e ) );
		const seen = logs( page );
		await page.goto( link, { waitUntil: 'load' } );
		expect( seen.requests.some( ( r ) => r.url.includes( 'loader.js' ) ) ).toBe( true );
		expect( seen.requests.some( ( r ) => r.url.includes( 'viewer.css' ) ) ).toBe( true );
		expect( seen.requests.filter( heavy ) ).toHaveLength( 0 );

		await page.locator( 'figure.perfpdf' ).scrollIntoViewIfNeeded();
		await expect.poll( () => seen.requests.filter( ( r ) => r.url.includes( 'viewer.js' ) ).length ).toBeGreaterThan( 0 );
		const viewer = seen.requests.find( ( r ) => r.url.includes( 'viewer.js' ) )!;
		expect( viewer.host ).toBe( new URL( link ).host );
		expect( errors ).toEqual( [] );
	} );

	test( 'a blocked viewer.js gives error-library and keeps the link', async ( { page, requestUtils } ) => {
		const errors: Error[] = [];
		page.on( 'pageerror', ( e ) => errors.push( e ) );
		await block( page, 'viewer.js' );
		await page.goto( await pageWith( requestUtils, '' ), { waitUntil: 'load' } );
		const figure = page.locator( 'figure.perfpdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-library' );
		await expect( figure.locator( '[role="status"]' ) ).toContainText( /could not start/i );
		await expect( figure.locator( '.perfpdf__link a' ) ).toBeVisible();
		expect( errors ).toEqual( [] );
	} );

	test( 'a hidden viewer loads nothing until it is shown', async ( { page, requestUtils } ) => {
		const errors: Error[] = [];
		page.on( 'pageerror', ( e ) => errors.push( e ) );
		const seen = logs( page );
		await page.goto( await pageWith( requestUtils, '<div id="box" style="display:none">', '</div>' ), { waitUntil: 'load' } );
		// The loader has run once it marks the figure; two frames then let the observer deliver its first callback.
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveClass( /perfpdf--js/ );
		await page.evaluate( () => new Promise( ( r ) => requestAnimationFrame( () => requestAnimationFrame( r ) ) ) );
		expect( seen.requests.filter( ( r ) => r.url.includes( 'viewer.js' ) ) ).toHaveLength( 0 );
		await page.evaluate( () => ( document.getElementById( 'box' )!.style.display = 'block' ) );
		await expect.poll( () => seen.requests.filter( ( r ) => r.url.includes( 'viewer.js' ) ).length ).toBeGreaterThan( 0 );
		expect( errors ).toEqual( [] );
	} );
} );
