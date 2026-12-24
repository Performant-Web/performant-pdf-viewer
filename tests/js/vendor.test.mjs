// The bundled PDF.js (SPEC §9): manifest.json describes every file under assets/vendor/pdfjs/ exactly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath( new URL( '../../assets/vendor/pdfjs/', import.meta.url ) );
const manifest = JSON.parse( readFileSync( join( root, 'manifest.json' ), 'utf8' ) );
const pkg = JSON.parse( readFileSync( fileURLToPath( new URL( '../../package.json', import.meta.url ) ), 'utf8' ) );

function walk( dir, base = '' ) {
	return readdirSync( dir ).flatMap( ( name ) => {
		const rel = base ? `${ base }/${ name }` : name;
		return statSync( join( dir, name ) ).isDirectory() ? walk( join( dir, name ), rel ) : [ rel ];
	} );
}

test( 'the manifest is the pinned version, with the shape Assets reads', () => {
	assert.equal( manifest.version, pkg.devDependencies[ 'pdfjs-dist' ] );
	assert.match( manifest.version, /^\d+\.\d+\.\d+$/ );
	assert.ok( [ 'modern', 'legacy' ].includes( manifest.build ) );
	assert.deepEqual( Object.keys( manifest.first_loaded ), [ 'library', 'worker', 'viewer', 'viewer_css' ] );
	assert.ok( Number.isInteger( manifest.gzip_first_loaded ) );
	const paths = manifest.files.map( ( f ) => f.path );
	assert.deepEqual( paths, [ ...paths ].sort( ( a, b ) => Buffer.compare( Buffer.from( a ), Buffer.from( b ) ) ) );
	Object.values( manifest.first_loaded ).forEach( ( p ) => assert.ok( paths.includes( p ), p ) );
	assert.ok( paths.includes( 'LICENSE' ) );
} );

test( 'every file matches its size and SHA-256, and no file is missing from the manifest', () => {
	manifest.files.forEach( ( { path, size, sha256 } ) => {
		const bytes = readFileSync( join( root, path ) );
		assert.equal( bytes.length, size, `${ path } size` );
		assert.equal( createHash( 'sha256' ).update( bytes ).digest( 'hex' ), sha256, `${ path } sha256` );
	} );
	const onDisk = walk( root ).filter( ( p ) => p !== 'manifest.json' ).sort();
	assert.deepEqual( onDisk, manifest.files.map( ( f ) => f.path ).sort() );
} );

test( 'the four first-loaded files add up to the recorded gzipped total, and no source maps ship', () => {
	const total = Object.values( manifest.first_loaded )
		.map( ( p ) => gzipSync( readFileSync( join( root, p ) ), { level: 9 } ).length )
		.reduce( ( a, b ) => a + b, 0 );
	// zlib and the gzip command differ by a fraction of a percent; the manifest holds gzip -9's count.
	assert.ok( Math.abs( total - manifest.gzip_first_loaded ) < manifest.gzip_first_loaded / 100, `${ total } vs ${ manifest.gzip_first_loaded }` );
	assert.equal( manifest.files.filter( ( f ) => f.path.endsWith( '.map' ) ).length, 0 );
} );
