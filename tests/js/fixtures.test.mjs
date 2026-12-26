// Self-test of the PDF lab's generator (SPEC §12): node --test 'tests/js/*.test.mjs'
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MAKE = fileURLToPath( new URL( '../fixtures/pdfs/make.mjs', import.meta.url ) );
const run = ( out ) => execFileSync( process.execPath, [ MAKE, '--out', out ], { stdio: 'pipe' } );
const out = mkdtempSync( join( tmpdir(), 'perfpdf-lab-' ) );
const read = ( name ) => readFileSync( join( out, name ) );
const latin = ( name ) => read( name ).toString( 'latin1' );

/** The object bodies by number, from the xref offsets (so a wrong offset fails here). */
function objects( name ) {
	const buf = read( name );
	const str = buf.toString( 'latin1' );
	const table = str.slice( str.lastIndexOf( 'xref\n0 ' ) ).split( '\n' );
	const count = Number( table[ 1 ].split( ' ' )[ 1 ] );
	const bodies = {};
	for ( let id = 1; id < count; id++ ) {
		const at = Number( table[ 2 + id ].slice( 0, 10 ) );
		const end = str.indexOf( '\nendobj', at );
		const body = buf.subarray( at, end );
		assert.ok( body.toString( 'latin1' ).startsWith( `${ id } 0 obj\n` ), `${ name }: object ${ id } sits at its offset` );
		bodies[ id ] = body;
	}
	return bodies;
}

/** The decoded content stream and dictionary text of each page, in order. */
function pages( name ) {
	const all = objects( name );
	return Object.values( all )
		.map( ( b ) => b.toString( 'latin1' ) )
		.filter( ( s ) => /\/Type \/Page\b(?!s)/.test( s ) )
		.map( ( dict ) => {
			const id = Number( /\/Contents (\d+) 0 R/.exec( dict )[ 1 ] );
			return { dict, id: Number( /^(\d+) 0 obj/.exec( dict )[ 1 ] ), content: decode( all[ id ] ) };
		} );
}

function decode( body ) {
	const s = body.toString( 'latin1' );
	const start = s.indexOf( 'stream\n' ) + 7;
	const data = body.subarray( start, s.lastIndexOf( '\nendstream' ) );
	return /FlateDecode/.test( s.slice( 0, start ) ) ? inflateSync( data ).toString( 'latin1' ) : data.toString( 'latin1' );
}

before( () => run( out ) );

test( 'report.pdf: exact size, 3 pages, title', () => {
	assert.equal( read( 'report.pdf' ).length, 1258291 );
	assert.match( latin( 'report.pdf' ), /\/Count 3\b/ );
	assert.match( latin( 'report.pdf' ), /\/Title \(Annual report 2026\)/ );
	assert.equal( pages( 'report.pdf' ).length, 3 );
} );

test( 'text-12.pdf: 12 pages, lighthouse on 2, 5 and 11 only, two links', () => {
	const list = pages( 'text-12.pdf' );
	assert.equal( list.length, 12 );
	list.forEach( ( p, i ) => {
		assert.ok( p.content.includes( `(Page ${ i + 1 })` ) );
		const hits = p.content.split( 'lighthouse' ).length - 1;
		assert.equal( hits, [ 2, 5, 11 ].includes( i + 1 ) ? 1 : 0, `page ${ i + 1 }` );
	} );
	const all = objects( 'text-12.pdf' );
	const annotOf = ( n ) => all[ Number( /\/Annots \[ (\d+) 0 R/.exec( list[ n - 1 ].dict )[ 1 ] ) ].toString( 'latin1' );
	assert.ok( annotOf( 1 ).includes( `/S /GoTo /D [ ${ list[ 6 ].id } 0 R` ), 'page 1 links to page 7' );
	assert.ok( annotOf( 3 ).includes( '/URI (https://example.test/)' ) );
	assert.ok( ! list[ 1 ].dict.includes( '/Annots' ) );
} );

test( 'long-200.pdf, mixed.pdf', () => {
	assert.equal( pages( 'long-200.pdf' ).length, 200 );
	assert.deepEqual(
		pages( 'mixed.pdf' ).map( ( p ) => /\/MediaBox \[0 0 (\d+) (\d+)\]/.exec( p.dict ).slice( 1 ).map( Number ) ),
		[ [ 595, 842 ], [ 842, 595 ], [ 595, 842 ] ]
	);
} );

test( 'one-page.pdf has 1 page, empty.pdf is 0 bytes', () => {
	assert.equal( pages( 'one-page.pdf' ).length, 1 );
	assert.match( latin( 'one-page.pdf' ), /\/Count 1\b/ );
	assert.equal( read( 'empty.pdf' ).length, 0 );
} );

test( 'scanned-3.pdf: three pages, no text operators', () => {
	const list = pages( 'scanned-3.pdf' );
	assert.equal( list.length, 3 );
	for ( const p of list ) assert.doesNotMatch( p.content, /\bT[jJ]\b/ );
	for ( const body of Object.values( objects( 'scanned-3.pdf' ) ) ) {
		if ( /FlateDecode/.test( body.toString( 'latin1' ).slice( 0, 80 ) ) ) assert.doesNotMatch( decode( body ), /\bT[jJ]\b/ );
	}
} );

test( 'password.pdf, broken.pdf, cjk.pdf', () => {
	assert.match( latin( 'password.pdf' ), /\/Encrypt << \/Filter \/Standard \/V 1 \/R 2 / );
	assert.doesNotMatch( latin( 'password.pdf' ), /Secret page/ );
	assert.ok( ! latin( 'broken.pdf' ).includes( 'startxref' ) );
	assert.equal( read( 'broken.pdf' ).length, Math.floor( read( 'text-12.pdf' ).length / 2 ) );
	assert.ok( latin( 'cjk.pdf' ).includes( 'UniGB-UCS2-H' ) );
	assert.ok( latin( 'cjk.pdf' ).includes( '/STSong-Light' ) );
} );

test( 'contents-12.pdf has its four outline entries, outline-2000.pdf 2,000', () => {
	const entries = ( name ) => {
		const all = objects( name );
		const pageNumber = {};
		let n = 0;
		const kids = /\/Kids \[ ([^\]]*)\]/.exec( Object.values( all ).map( ( b ) => b.toString( 'latin1' ) ).find( ( b ) => b.includes( '/Type /Pages' ) ) )[ 1 ];
		for ( const m of kids.matchAll( /(\d+) 0 R/g ) ) pageNumber[ m[ 1 ] ] = ++n;
		return Object.values( all )
			.map( ( b ) => /\/Title \((.*?)\) \/Parent (\d+) 0 R \/Dest \[ (\d+) 0 R/.exec( b.toString( 'latin1' ) ) )
			.filter( Boolean )
			.map( ( m ) => ( { title: m[ 1 ], parent: m[ 2 ], page: pageNumber[ m[ 3 ] ] } ) );
	};
	const small = entries( 'contents-12.pdf' );
	assert.deepEqual( small.map( ( e ) => [ e.title, e.page ] ), [ [ 'Section 1.1', 6 ], [ 'Introduction', 1 ], [ 'Chapter 1', 4 ], [ 'Chapter 2', 9 ] ].sort( ( a, b ) => small.findIndex( ( e ) => e.title === a[ 0 ] ) - small.findIndex( ( e ) => e.title === b[ 0 ] ) ) );
	const big = entries( 'outline-2000.pdf' );
	assert.equal( big.length, 2000 );
	assert.deepEqual( [ big[ 0 ].page, big[ 1 ].page ].sort(), [ 1, 2 ] );
	for ( const name of [ 'report.pdf', 'text-12.pdf', 'long-200.pdf' ] ) assert.ok( ! latin( name ).includes( '/Outlines' ) );
} );

test( 'a second run is byte-identical', () => {
	const again = mkdtempSync( join( tmpdir(), 'perfpdf-lab-' ) );
	run( again );
	const names = readdirSync( out ).sort();
	assert.deepEqual( readdirSync( again ).sort(), names );
	assert.ok( ! names.includes( 'big-100.pdf' ) );
	const sha = ( dir, n ) => createHash( 'sha256' ).update( readFileSync( join( dir, n ) ) ).digest( 'hex' );
	for ( const n of names ) assert.equal( sha( again, n ), sha( out, n ), n );
} );
