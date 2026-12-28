import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { basename } from 'path';
import { answer, labPdf } from './utils/pdf-lab';

const PLUGIN = 'performant-pdf-viewer/performant-pdf-viewer';
const SIZE = 1258291;
const TITLE = 'Annual report 2026';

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
	test( 'placeholder, Media Library choice, saved link, height limits, link without the plugin', async ( { admin, editor, page, requestUtils } ) => {
		const file = makePdf();
		const dialog = page.getByRole( 'dialog' );
		let post = 0;
		let id = 0;
		try {
			await admin.createNewPost( { title: 'Block editor test', showWelcomeGuide: false } as never );
			await editor.insertBlock( { name: 'performant/pdf-viewer' } );

			const input = editor.canvas.locator( '.wp-block-performant-pdf-viewer input[type=file]' );
			await expect( input ).toHaveAttribute( 'accept', 'application/pdf' );
			await expect( editor.canvas.getByRole( 'button', { name: 'Insert from URL' } ) ).toHaveCount( 0 );

			// Upload through the Media Library modal, as an editor user would.
			await editor.canvas.getByRole( 'button', { name: 'Media Library' } ).click();
			await dialog.getByRole( 'tab', { name: 'Upload files' } ).click();
			await dialog.locator( 'input[type=file]' ).setInputFiles( file );
			await dialog.getByRole( 'tab', { name: 'Media Library' } ).click();
			// The newest upload is listed first; its id is read from the grid, never searched for.
			const uploaded = dialog.locator( 'li.attachment[aria-label*="report"]' ).first();
			await expect( uploaded ).toBeVisible();
			id = Number( await uploaded.getAttribute( 'data-id' ) );

			// Title the criteria use, set before the item is chosen so the block gets it.
			await requestUtils.rest( { method: 'POST', path: `/wp/v2/media/${ id }`, data: { title: TITLE } } );
			await page.keyboard.press( 'Escape' );
			await editor.canvas.getByRole( 'button', { name: 'Media Library' } ).click();
			await dialog.locator( `li.attachment[data-id="${ id }"]` ).click();
			await dialog.getByRole( 'button', { name: /^Select/ } ).click();

			const media = ( await requestUtils.rest( { path: `/wp/v2/media/${ id }` } ) ) as { source_url: string };
			const url = media.source_url;
			const markup = `<!-- wp:performant/pdf-viewer {"id":${ id }} --><figure class="wp-block-performant-pdf-viewer"><a href="${ url }">${ TITLE } (PDF, 1.2 MB)</a></figure><!-- /wp:performant/pdf-viewer -->`;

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

			post = await editor.publishPost();
			expect( post ).toBeGreaterThan( 0 );
			const saved = await requestUtils.rest( { path: `/wp/v2/pages/${ post }`, params: { context: 'edit' } } ).catch( () =>
				requestUtils.rest( { path: `/wp/v2/posts/${ post }`, params: { context: 'edit' } } )
			);
			// WordPress's serializer puts a newline around the block comments; the figure itself is unchanged.
			const raw = ( saved as { content: { raw: string } } ).content.raw.replace( /\n/g, '' );
			expect( raw ).toBe( markup );
			expect( raw ).not.toContain( 'height' );

			await requestUtils.rest( { method: 'PUT', path: `/wp/v2/plugins/${ PLUGIN }`, data: { status: 'inactive' } } );
			await page.goto( ( saved as { link: string } ).link );
			await expect( page.getByRole( 'link', { name: `${ TITLE } (PDF, 1.2 MB)` } ) ).toHaveAttribute( 'href', url );
		} finally {
			// Runs on failure too, so a failed run leaves no post, upload or inactive plugin behind.
			await requestUtils.rest( { method: 'PUT', path: `/wp/v2/plugins/${ PLUGIN }`, data: { status: 'active' } } );
			if ( post ) {
				await requestUtils.rest( { method: 'DELETE', path: `/wp/v2/posts/${ post }`, params: { force: true } } );
			}
			if ( id ) {
				await requestUtils.rest( { method: 'DELETE', path: `/wp/v2/media/${ id }`, params: { force: true } } );
			}
		}
	} );

	const markup = ( id: number, url: string ) =>
		`<!-- wp:performant/pdf-viewer {"id":${ id }} --><figure class="wp-block-performant-pdf-viewer"><a href="${ url }">Annual report 2026</a></figure><!-- /wp:performant/pdf-viewer -->`;

	test( 'live preview: the first page shows in the editor canvas, from the site only', async ( { admin, editor, page, requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		const errors: string[] = [];
		page.on( 'pageerror', ( error ) => errors.push( error.message ) );
		const hosts = new Set< string >();
		page.on( 'request', ( request ) => {
			if ( /^https?:/.test( request.url() ) ) hosts.add( new URL( request.url() ).host );
		} );
		await admin.createNewPost( { title: 'Preview test', showWelcomeGuide: false } as never );
		await editor.setContent( markup( pdf.id, pdf.url ) );

		const figure = editor.canvas.locator( 'figure.perfpdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'ready', { timeout: 30000 } );
		await expect( figure.locator( '.page canvas' ).first() ).toBeVisible();
		// WordPress's own avatar request is not ours; everything else is the site's host.
		expect( [ ...hosts ].filter( ( host ) => host !== 'secure.gravatar.com' ) ).toEqual( [ new URL( pdf.url ).host ] );
		expect( errors ).toEqual( [] );
	} );

	test( 'toolbar and display controls: comment attributes only, and the pop-up note', async ( { admin, editor, page, requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		await admin.createNewPost( { title: 'Controls test', showWelcomeGuide: false } as never );
		await editor.setContent( markup( pdf.id, pdf.url ) );
		await editor.canvas.locator( '.wp-block-performant-pdf-viewer' ).click();
		await editor.openDocumentSettingsSidebar();

		const raw = async () => {
			await editor.saveDraft();
			const post = await page.evaluate( () => ( window as never as { wp: { data: { select: ( s: string ) => { getCurrentPostId: () => number } } } } ).wp.data.select( 'core/editor' ).getCurrentPostId() );
			const saved = await requestUtils.rest( { path: `/wp/v2/posts/${ post }`, params: { context: 'edit' } } );
			return ( saved as { content: { raw: string } } ).content.raw.replace( /\n/g, '' );
		};
		const figure = `<figure class="wp-block-performant-pdf-viewer"><a href="${ pdf.url }">Annual report 2026</a></figure>`;

		await page.getByLabel( 'Toolbar position' ).selectOption( 'bottom' );
		let content = await raw();
		expect( content ).toContain( '"toolbar":"bottom"' );
		expect( content ).toContain( figure );

		await page.getByLabel( 'Toolbar position' ).selectOption( '' );
		content = await raw();
		expect( content ).not.toContain( 'toolbar' );
		expect( content ).toContain( figure );

		await page.getByLabel( 'Display', { exact: true } ).selectOption( 'popup' );
		await expect( editor.canvas.getByText( 'On the page this opens in a pop-up.' ) ).toBeVisible();
	} );

	test( 'live preview: a file that fails shows the error text and the editor sentence', async ( { admin, editor, page, requestUtils } ) => {
		const pdf = await labPdf( requestUtils, 'report.pdf' );
		const errors: string[] = [];
		page.on( 'pageerror', ( error ) => errors.push( error.message ) );
		await answer( page, basename( new URL( pdf.url ).pathname ), 404 );
		await admin.createNewPost( { title: 'Preview error test', showWelcomeGuide: false } as never );
		await editor.setContent( markup( pdf.id, pdf.url ) );

		const figure = editor.canvas.locator( 'figure.perfpdf' );
		await expect( figure ).toHaveAttribute( 'data-perfpdf-state', 'error-load', { timeout: 30000 } );
		await expect( figure ).toContainText( 'This PDF could not be shown here. Open it with the link below.' );
		await expect( figure ).toContainText( "Check that the file opens in your browser. A damaged or partly uploaded file can't be shown; upload it again." );
		expect( errors ).toEqual( [] );
	} );
} );
