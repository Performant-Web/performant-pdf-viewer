import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf, logs } from './utils/pdf-lab';

// F4 "Our own copy only": another script's PDF.js globals are never used and never changed (§15.3).
async function link( requestUtils: any ) {
	const pdf = await labPdf( requestUtils, 'report.pdf' );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: { status: 'publish', title: 'Isolation', content: `[performant_pdf_viewer id="${ pdf.id }"]` },
	} );
	return post.link as string;
}

test.describe( 'Our own copy only', () => {
	test( 'a foreign pdfjsLib is left alone', async ( { page, requestUtils } ) => {
		await page.addInitScript( () => ( ( window as any ).__fakeLib = ( window as any ).pdfjsLib = { fake: true } ) );
		await page.goto( await link( requestUtils ), { waitUntil: 'load' } );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		expect( await page.evaluate( () => ( window as any ).pdfjsLib === ( window as any ).__fakeLib ) ).toBe( true );
	} );

	test( 'a foreign pdfjsWorker is never used', async ( { page, requestUtils } ) => {
		await page.addInitScript( () => {
			const log: string[] = [];
			const fake = {};
			Object.defineProperty( fake, 'WorkerMessageHandler', { get: () => ( log.push( 'read' ), undefined ) } );
			Object.assign( window, { __fakeWorker: fake, __workerLog: log, pdfjsWorker: fake } );
		} );
		const seen = logs( page );
		await page.goto( await link( requestUtils ), { waitUntil: 'load' } );
		await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', 'ready' );
		expect( seen.requests.some( ( r ) => r.url.includes( 'pdf.worker.min.mjs' ) ) ).toBe( true );
		expect( await page.evaluate( () => ( window as any ).__workerLog ) ).toEqual( [] );
		expect( await page.evaluate( () => ( window as any ).pdfjsWorker === ( window as any ).__fakeWorker ) ).toBe( true );
	} );
} );
