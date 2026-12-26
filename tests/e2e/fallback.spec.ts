import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { labPdf } from './utils/pdf-lab';

// Must never 7: with JavaScript off, the plain link is the viewer.
test.describe( 'Fallback without JavaScript', () => {
	test.use( { javaScriptEnabled: false } );

	test( 'a pop-up viewer shows only the plain link, and it opens the file', async ( { page, requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		const post = await requestUtils.rest( {
			method: 'POST',
			path: '/wp/v2/pages',
			data: { status: 'publish', title: 'Popup fallback', content: `[performant_pdf_viewer id="${ pdf.id }" display="popup"]` },
		} );
		await page.goto( post.link, { waitUntil: 'domcontentloaded' } );
		await expect( page.locator( 'figure.perfpdf button' ) ).toBeHidden();
		const link = page.locator( '.perfpdf__link a' );
		await expect( link ).toBeVisible();
		const response = await page.request.get( ( await link.getAttribute( 'href' ) )! );
		expect( response.status() ).toBe( 200 );
		expect( response.headers()[ 'content-type' ] ).toContain( 'application/pdf' );
	} );
} );
