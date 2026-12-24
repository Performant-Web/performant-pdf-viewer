// viewer.js's pure helpers (SPEC F4 step 3, §12 Must never 8).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentOptions, startPage } from '../../assets/viewer.js';

const DATA = {
	base: 'http://x/assets/',
	folders: { cmaps: 'vendor/pdfjs/cmaps', standardFonts: 'vendor/pdfjs/standard_fonts', wasm: 'vendor/pdfjs/wasm' },
};

test( 'document options keep eval, streaming and auto-fetch off and ranges on', () => {
	const options = documentOptions( DATA, 'http://x/a.pdf' );
	assert.equal( options.url, 'http://x/a.pdf' );
	assert.equal( options.isEvalSupported, false );
	assert.equal( options.disableStream, true );
	assert.equal( options.disableAutoFetch, true );
	assert.equal( options.disableRange, false );
	assert.equal( options.enableXfa, false );
} );

test( 'document option folders are all under base', () => {
	const options = documentOptions( DATA, 'http://x/a.pdf' );
	for ( const key of [ 'cMapUrl', 'standardFontDataUrl', 'wasmUrl' ] ) {
		assert.ok( options[ key ].startsWith( DATA.base ), key );
		assert.ok( options[ key ].endsWith( '/' ), key );
	}
} );

test( 'no wasmUrl when the manifest has no wasm folder', () => {
	const { wasm, ...folders } = DATA.folders;
	assert.ok( ! ( 'wasmUrl' in documentOptions( { ...DATA, folders }, 'u' ) ) );
} );

test( 'start page stays inside the document', () => {
	assert.equal( startPage( 40, 12 ), 12 );
	assert.equal( startPage( 0, 12 ), 1 );
	assert.equal( startPage( 5, 12 ), 5 );
	assert.equal( startPage( undefined, 12 ), 1 );
} );
