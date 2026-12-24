// The block's pure helpers (SPEC F1). Expected sizes are PHP's size_format( $bytes, 1 ) in the pinned WordPress.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	sizeFormat,
	linkText,
	heightAllowed,
	sizeInBytes,
} from '../../src/blocks/pdf-viewer/values.js';

test( 'sizeFormat matches size_format( $bytes, 1 )', () => {
	assert.equal( sizeFormat( 0 ), '0.0 B' );
	assert.equal( sizeFormat( 1023 ), '1,023.0 B' );
	assert.equal( sizeFormat( 1024 ), '1.0 KB' );
	assert.equal( sizeFormat( 1258291 ), '1.2 MB' );
	assert.equal( sizeFormat( 5368709120 ), '5.0 GB' );
} );

test( 'linkText uses the title, else the file name, with the size when known', () => {
	assert.equal(
		linkText( 'Annual report 2026', 'report.pdf', 1258291 ),
		'Annual report 2026 (PDF, 1.2 MB)'
	);
	assert.equal(
		linkText( '', 'report.pdf', 1258291 ),
		'report.pdf (PDF, 1.2 MB)'
	);
	assert.equal(
		linkText( 'Annual report 2026', 'report.pdf', undefined ),
		'Annual report 2026 (PDF)'
	);
} );

test( 'heightAllowed follows normalise_height', () => {
	for ( const ok of [ '200px', '3000px', '20vh', '100vh' ] ) {
		assert.equal( heightAllowed( ok ), true, ok );
	}
	for ( const bad of [ '199px', '120vh', '80.5vh', '80' ] ) {
		assert.equal( heightAllowed( bad ), false, bad );
	}
} );

test( 'sizeInBytes reads the size in both shapes: the Media Library modal (#69) and REST', () => {
	// The modal passes the admin-ajax attachment (wp_prepare_attachment_for_js): no media_details.
	assert.equal( sizeInBytes( { id: 7, filesizeInBytes: 1258291 } ), 1258291 );
	// The REST shape (core-data getMedia) has media_details.filesize.
	assert.equal( sizeInBytes( { id: 7, media_details: { filesize: 1258291 } } ), 1258291 );
	assert.equal( sizeInBytes( { id: 7 } ), undefined );
	assert.equal(
		linkText( 'Annual report 2026', 'report.pdf', sizeInBytes( { id: 7, filesizeInBytes: 1258291 } ) ),
		'Annual report 2026 (PDF, 1.2 MB)'
	);
} );
