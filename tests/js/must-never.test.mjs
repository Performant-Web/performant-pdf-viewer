// Must never 3 and 4 (SPEC §6, §12): our own front-end modules store nothing, send nothing back
// and carry no name of ours in visible CSS content.
// Run: node --test 'tests/js/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const assets = fileURLToPath( new URL( '../../assets/', import.meta.url ) );
const files = readdirSync( assets ).filter( ( f ) => f.endsWith( '.js' ) );

const FORBIDDEN = [ 'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'sendBeacon', 'XMLHttpRequest' ];

test( 'the test reads our modules', () => {
	assert.ok( files.length > 0, 'No assets/*.js files were read.' );
} );

for ( const file of files ) {
	test( `Must never 3: ${ file } stores and sends nothing`, () => {
		const source = readFileSync( assets + file, 'utf8' );
		for ( const word of FORBIDDEN ) {
			assert.ok( ! source.includes( word ), `${ file } uses ${ word }` );
		}
		for ( const call of source.matchAll( /fetch\s*\(([^)]*)\)/g ) ) {
			assert.ok( ! /method\s*:\s*['"`](?!GET['"`])/i.test( call[ 1 ] ), `${ file } calls fetch with a method other than GET` );
		}
	} );
}

test( 'Must never 4: viewer.css has no content value with a word of ours', () => {
	const css = readFileSync( assets + 'viewer.css', 'utf8' );
	for ( const m of css.matchAll( /content\s*:\s*([^;]+);/g ) ) {
		assert.ok( ! /performant|perfpdf/i.test( m[ 1 ] ), `viewer.css content: ${ m[ 1 ] }` );
	}
} );
