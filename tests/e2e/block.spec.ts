import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

const PLUGIN = 'performant-pdf-viewer/performant-pdf-viewer';
const SIZE = 1258291;

// A valid one-page PDF padded with a trailing comment to the size the criteria name.
function makePdf(): string {
	const dir = join( tmpdir(), `perfpdf-block-${ Date.now() }` );
	mkdirSync( dir, { recursive: true } );
	const head =
		'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
		'3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R/Size 4>>\n%%EOF\n';
	const file = join( dir, 'report.pdf' );
	writeFileSync( file, head + '%' + 'x'.repeat( SIZE - head.length - 2 ) + '\n' );
	return file;
}

test.describe( 'PDF Viewer block (editor)', () => {
	test( 'placeholder, saved link, height limits, link without the plugin', async ( { admin, editor, page, requestUtils } ) => {
		const file = makePdf();
		await admin.createNewPost( { title: 'Block editor test', showWelcomeGuide: false } as never );
		await editor.insertBlock( { name: 'performant/pdf-viewer' } );

		const input = editor.canvas.locator( '.wp-block-performant-pdf-viewer input[type=file]' );
		await expect( input ).toHaveAttribute( 'accept', 'application/pdf' );
		await expect( editor.canvas.getByRole( 'button', { name: 'Insert from URL' } ) ).toHaveCount( 0 );

		await input.setInputFiles( file );
		await expect( page.getByText( /\(PDF, 1\.2 MB\)/ ).first() ).toBeVisible();

		// Give the media item the title the criteria use.
		const media = await requestUtils.rest( { path: '/wp/v2/media', params: { search: 'report', per_page: 1 } } );
		const id = ( media as { id: number }[] )[ 0 ].id;
		await requestUtils.rest( { method: 'POST', path: `/wp/v2/media/${ id }`, data: { title: 'Annual report 2026' } } );
		const url = ( media as { source_url: string }[] )[ 0 ].source_url;
		await editor.setContent(
			`<!-- wp:performant/pdf-viewer {"id":${ id }} --><figure class="wp-block-performant-pdf-viewer"><a href="${ url }">Annual report 2026 (PDF, 1.2 MB)</a></figure><!-- /wp:performant/pdf-viewer -->`
		);

		await editor.canvas.locator( '.wp-block-performant-pdf-viewer' ).click();
		await editor.openDocumentSettingsSidebar();
		await page.getByLabel( 'Height', { exact: true } ).selectOption( 'custom' );
		await page.getByLabel( 'Unit' ).selectOption( 'vh' );
		await page.getByLabel( 'Height value' ).fill( '120' );
		await expect( page.getByText( 'Enter a height from 200px to 3000px, or from 20vh to 100vh.' ) ).toBeVisible();
		// Leaving the field puts the earlier (unset) value back; nothing is saved.
		await page.getByLabel( 'Height value' ).blur();
		await expect( page.getByLabel( 'Height value' ) ).toHaveValue( '' );
		await expect( page.getByText( 'Enter a height from 200px to 3000px, or from 20vh to 100vh.' ) ).toBeVisible();

		const post = await editor.publishPost();
		expect( post ).toBeGreaterThan( 0 );
		const saved = await requestUtils.rest( { path: `/wp/v2/pages/${ post }`, params: { context: 'edit' } } ).catch( () =>
			requestUtils.rest( { path: `/wp/v2/posts/${ post }`, params: { context: 'edit' } } )
		);
		// WordPress's serializer puts a newline around the block comments; the figure itself is unchanged.
		const raw = ( saved as { content: { raw: string } } ).content.raw.replace( /\n/g, '' );
		expect( raw ).toBe(
			`<!-- wp:performant/pdf-viewer {"id":${ id }} --><figure class="wp-block-performant-pdf-viewer"><a href="${ url }">Annual report 2026 (PDF, 1.2 MB)</a></figure><!-- /wp:performant/pdf-viewer -->`
		);
		expect( raw ).not.toContain( 'height' );

		await requestUtils.rest( { method: 'PUT', path: `/wp/v2/plugins/${ PLUGIN }`, data: { status: 'inactive' } } );
		try {
			await page.goto( ( saved as { link: string } ).link );
			const link = page.getByRole( 'link', { name: 'Annual report 2026 (PDF, 1.2 MB)' } );
			await expect( link ).toHaveAttribute( 'href', url );
			await requestUtils.rest( { method: 'DELETE', path: `/wp/v2/posts/${ post }`, params: { force: true } } );
			await requestUtils.rest( { method: 'DELETE', path: `/wp/v2/media/${ id }`, params: { force: true } } );
		} finally {
			await requestUtils.rest( { method: 'PUT', path: `/wp/v2/plugins/${ PLUGIN }`, data: { status: 'active' } } );
		}
	} );
} );
