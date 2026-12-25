import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf } from './utils/pdf-lab';

// SPEC §10: the first page of report.pdf (1.2 MB) is shown under 2 seconds after the visitor
// scrolls near it. A nightly trend, not a PR gate (DECISIONS row 109). Runs only in
// `bin/check --full` (PERFPDF_FULL=1), so the developer's --gate never times this machine.
const BUDGET_MS = 2000;
const WARM_UP_LOADS = 1;
const MEASURED_LOADS = 3;
const FILLER_PX = 3000;

async function viewerPage( requestUtils: any ) {
	const pdf = await labPdf( requestUtils, 'report.pdf' );
	const post = await requestUtils.rest( {
		method: 'POST',
		path: '/wp/v2/pages',
		data: {
			status: 'publish',
			title: 'Timing',
			content: `<div style="height:${ FILLER_PX }px"></div>\n\n[performant_pdf_viewer id="${ pdf.id }"]`,
		},
	} );
	return post.link as string;
}

// Time from the scroll that brings the stage within 600 pixels of the top of the window to the
// figure's data-perfpdf-state becoming "ready". performance.now() runs in the page, and a
// MutationObserver on the attribute marks the end, so the measure is the visitor's, not the runner's.
async function firstPageMs( page: any, link: string ): Promise< number > {
	await page.goto( link, { waitUntil: 'domcontentloaded' } );
	await expect( page.locator( 'figure.perfpdf' ) ).toHaveAttribute( 'data-perfpdf-state', /.+/ );
	const ms = await page.evaluate(
		() =>
			new Promise< number >( ( resolve, reject ) => {
				const figure = document.querySelector( 'figure.perfpdf' ) as HTMLElement;
				const stage = document.querySelector( '.perfpdf__stage' ) as HTMLElement;
				if ( figure.getAttribute( 'data-perfpdf-state' ) === 'ready' ) {
					reject( new Error( 'The viewer was ready before the scroll; the measure would be empty.' ) );
					return;
				}
				const observer = new MutationObserver( () => {
					if ( figure.getAttribute( 'data-perfpdf-state' ) === 'ready' ) {
						observer.disconnect();
						resolve( performance.now() - start );
					}
				} );
				observer.observe( figure, { attributes: true, attributeFilter: [ 'data-perfpdf-state' ] } );
				const start = performance.now();
				const top = stage.getBoundingClientRect().top + window.scrollY;
				window.scrollTo( { top: top - 300, behavior: 'instant' as ScrollBehavior } );
			} )
	);
	return ms;
}

test.describe( 'Timing (nightly)', () => {
	test( 'the first page of report.pdf is shown within 2 seconds (median of 3)', async ( { page, requestUtils }, testInfo ) => {
		test.skip( process.env.PERFPDF_FULL !== '1', 'bin/check --full only (PERFPDF_FULL=1); the nightly times this' );
		test.skip( testInfo.project.name !== 'chrome', 'timed on the chrome project only' );
		test.setTimeout( 180_000 );
		await page.setViewportSize( { width: 1280, height: 800 } );
		const link = await viewerPage( requestUtils );
		for ( let i = 0; i < WARM_UP_LOADS; i++ ) {
			await firstPageMs( page, link );
		}
		const samples: number[] = [];
		for ( let i = 0; i < MEASURED_LOADS; i++ ) {
			samples.push( await firstPageMs( page, link ) );
		}
		const sorted = [ ...samples ].sort( ( a, b ) => a - b );
		const median = Math.round( sorted[ Math.floor( sorted.length / 2 ) ] );
		await testInfo.attach( 'first-page-ms', { body: String( median ), contentType: 'text/plain' } );
		expect( median, `first-page-ms samples ${ samples.map( Math.round ).join( ', ' ) }` ).toBeLessThan( BUDGET_MS );
	} );
} );
