import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { test, expect } from '@wordpress/e2e-test-utils-playwright';
import { testsCli } from './utils/debug-log';
import { ensureFixture, labPdf } from './utils/pdf-lab';

// QUALITY §9 "accuracy": what the status screen, Site Health and Copy diagnostics say about the
// Media Library and the active plugins, checked against WP-CLI (the source of truth) on a known state.
// The expected values are read from WP-CLI in this same spec, so they follow whatever the site holds.

const SCREEN = '/wp-admin/options-general.php?page=performant-pdf-viewer';
const SITE_HEALTH = '/wp-admin/site-health.php?tab=debug';
const PDF_COUNT_CLI = 'wp post list --post_type=attachment --post_mime_type=application/pdf --post_status=inherit --format=count';
const ACTIVE_PLUGINS_CLI = 'wp plugin list --status=active --field=name';

/** The count the screens should show: WP-CLI's PDFs that are not in the trash. */
const pdfCountFromCli = (): number => Number( testsCli( PDF_COUNT_CLI ).trim() );

/** Active plugins as "Name version" strings, sorted, the way Copy diagnostics lists them. */
function activePluginsFromCli(): string[] {
	return testsCli( ACTIVE_PLUGINS_CLI )
		.split( '\n' )
		.map( ( slug ) => slug.trim() )
		.filter( Boolean )
		.map( ( slug ) => `${ testsCli( `wp plugin get ${ slug } --field=title` ).trim() } ${ testsCli( `wp plugin get ${ slug } --field=version` ).trim() }` )
		.sort();
}

/** One "key: value" line of the Copy diagnostics text. */
function diagnosticsValue( text: string, key: string ): string {
	const line = text.split( '\n' ).find( ( l ) => l.startsWith( `${ key }: ` ) );
	return line === undefined ? '' : line.slice( key.length + 2 );
}

test.describe( 'Status screen accuracy (QUALITY §9)', () => {
	test( 'the header, Site Health and Copy diagnostics agree with WP-CLI on a known state', async ( { page, requestUtils } ) => {
		// This spec owns the trashed PDF and the note: it uploads them fresh and deletes them in `finally`.
		// They are not cached, so a second run in the same worker starts from a clean upload (labPdf's
		// cache would hand back the id of the attachment the last run deleted).
		let trashedId: number | undefined;
		let noteId: number | undefined;
		let helloActivatedHere = false;

		try {
			// Known state: two lab PDFs (cached, never deleted), one PDF in the trash, one non-PDF attachment,
			// one extra active plugin.
			await labPdf( requestUtils, 'report.pdf' );
			await labPdf( requestUtils, 'text-12.pdf' );

			const trashed = await requestUtils.uploadMedia( ensureFixture( 'text-12.pdf' ) );
			trashedId = trashed.id;
			await requestUtils.rest( { method: 'POST', path: `/wp/v2/media/${ trashed.id }`, data: { title: 'Trashed lab PDF' } } );
			testsCli( `wp post update ${ trashed.id } --post_status=trash` );

			const notePath = join( tmpdir(), 'perfpdf-accuracy-note.txt' );
			writeFileSync( notePath, 'Not a PDF' );
			const note = await requestUtils.uploadMedia( notePath );
			noteId = note.id;

			const helloWasActive = testsCli( ACTIVE_PLUGINS_CLI ).split( '\n' ).includes( 'hello' );
			if ( ! helloWasActive ) {
				testsCli( 'wp plugin activate hello' );
				helloActivatedHere = true;
			}

			const expectedCount = pdfCountFromCli();
			const expectedPlugins = activePluginsFromCli();

			// The header on the screen. Its count is shown only on the green line, so the test needs that line.
			await page.goto( SCREEN );
			const header = page.locator( '.perfpdf-status' );
			await expect( header, 'the status line is green, so its count is shown' ).toHaveClass( /perfpdf-status--green/ );
			const headerText = await header.locator( 'p' ).first().innerText();
			const headerCount = Number( headerText.match( /([\d,]+) PDFs? in your Media Library/ )?.[ 1 ].replace( /,/g, '' ) );
			expect( headerCount, 'header count' ).toBe( expectedCount );

			// Copy diagnostics: the count and the plugins, as sets.
			const diagnostics = await page.locator( 'textarea[readonly]' ).inputValue();
			expect( diagnosticsValue( diagnostics, 'pdf_count' ), 'diagnostics pdf_count' ).toBe( String( expectedCount ) );
			expect( diagnosticsValue( diagnostics, 'plugins' ).split( '; ' ).filter( Boolean ).sort(), 'diagnostics plugins' ).toEqual( expectedPlugins );

			// Site Health → Info → Performant PDF Viewer.
			await page.goto( SITE_HEALTH );
			const row = page.locator( 'tr', { hasText: 'PDFs in the Media Library' } );
			await expect( row, 'Site Health row for the PDF count' ).toHaveCount( 1 );
			expect( ( await row.locator( 'td' ).last().innerText() ).trim(), 'Site Health PDF count' ).toBe( String( expectedCount ) );
		} finally {
			// Each cleanup runs only for what this run created, so a failed setup leaves nothing behind.
			if ( helloActivatedHere ) {
				testsCli( 'wp plugin deactivate hello' );
			}
			if ( trashedId !== undefined ) {
				testsCli( `wp post delete ${ trashedId } --force` );
			}
			if ( noteId !== undefined ) {
				await requestUtils.rest( { method: 'DELETE', path: `/wp/v2/media/${ noteId }`, params: { force: true } } );
			}
		}
	} );
} );
