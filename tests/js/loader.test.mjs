// The loader (SPEC F4 steps 1 and 2) with a minimal fake document, observer and importer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../../assets/loader.js';

const DATA = { base: 'http://x/assets/', modules: { viewer: 'viewer.js?ver=1' }, labels: { loading: 'Loading', errorLibrary: 'Cannot start' } };
const WIN = { IntersectionObserver: class {}, Worker() {}, Promise, structuredClone() {}, ReadableStream() {}, AbortController() {} };

function makeFigure( state = 'waiting' ) {
	const attrs = { 'data-perfpdf-state': state };
	const classes = new Set();
	let status = null;
	const stage = { appendChild: ( el ) => { status = el; }, querySelector: () => status };
	return {
		attrs, classes, stage,
		get status() { return status; },
		classList: { add: ( c ) => classes.add( c ) },
		setAttribute: ( k, v ) => { attrs[ k ] = v; },
		querySelector: () => stage,
	};
}

function setup( { figures = [ makeFigure() ], data = DATA, importer, win = WIN } = {} ) {
	const imports = [];
	const observers = [];
	class FakeObserver {
		constructor( cb, options ) { this.cb = cb; this.options = options; this.seen = []; this.gone = []; observers.push( this ); }
		observe( el ) { this.seen.push( el ); }
		unobserve( el ) { this.gone.push( el ); }
	}
	const document = {
		querySelectorAll: () => figures.filter( ( f ) => f.attrs[ 'data-perfpdf-state' ] === 'waiting' ),
		getElementById: () => ( data === null ? null : { textContent: typeof data === 'string' ? data : JSON.stringify( data ) } ),
		createElement: () => {
			const el = { attrs: {}, textContent: '' };
			el.setAttribute = ( k, v ) => { el.attrs[ k ] = v; };
			return el;
		},
	};
	start( {
		document, win, IntersectionObserver: FakeObserver,
		importer: importer || ( ( url ) => { imports.push( url ); return Promise.resolve( { open: () => Promise.resolve() } ); } ),
	} );
	return { figures, imports, observers };
}

const flush = () => new Promise( ( resolve ) => setImmediate( resolve ) );

test( 'a waiting figure gets perfpdf--js and its stage is observed at 600px 0px; others are left alone', () => {
	const other = makeFigure( 'link-only' );
	const { figures, observers } = setup( { figures: [ makeFigure(), other ] } );
	assert.ok( figures[ 0 ].classes.has( 'perfpdf--js' ) );
	assert.equal( other.classes.size, 0 );
	assert.equal( observers.length, 1 );
	assert.equal( observers[ 0 ].options.rootMargin, '600px 0px' );
	assert.deepEqual( observers[ 0 ].seen, [ figures[ 0 ].stage ] );
} );

test( 'an intersection sets loading and imports once for two figures', async () => {
	const { figures, imports, observers } = setup( { figures: [ makeFigure(), makeFigure() ] } );
	assert.equal( imports.length, 0 );
	observers[ 0 ].cb( figures.map( ( f ) => ( { target: f.stage, isIntersecting: true } ) ) );
	assert.equal( figures[ 0 ].attrs[ 'data-perfpdf-state' ], 'loading' );
	assert.equal( figures[ 0 ].status.attrs.role, 'status' );
	assert.equal( figures[ 0 ].status.textContent, 'Loading' );
	assert.equal( observers[ 0 ].gone.length, 2 );
	await flush();
	assert.deepEqual( imports, [ 'http://x/assets/viewer.js?ver=1' ] );
} );

test( 'a figure that is not near view stays waiting', () => {
	const { figures, imports, observers } = setup();
	observers[ 0 ].cb( [ { target: figures[ 0 ].stage, isIntersecting: false } ] );
	assert.equal( figures[ 0 ].attrs[ 'data-perfpdf-state' ], 'waiting' );
	assert.equal( imports.length, 0 );
} );

test( 'a rejected import sets error-library with the label in a status element', async () => {
	const { figures, observers } = setup( { importer: () => Promise.reject( new Error( 'x' ) ) } );
	observers[ 0 ].cb( [ { target: figures[ 0 ].stage, isIntersecting: true } ] );
	await flush();
	assert.equal( figures[ 0 ].attrs[ 'data-perfpdf-state' ], 'error-library' );
	assert.equal( figures[ 0 ].status.attrs.role, 'status' );
	assert.equal( figures[ 0 ].status.textContent, 'Cannot start' );
} );

test( 'a module without open sets error-library', async () => {
	const { figures, observers } = setup( { importer: () => Promise.resolve( {} ) } );
	observers[ 0 ].cb( [ { target: figures[ 0 ].stage, isIntersecting: true } ] );
	await flush();
	assert.equal( figures[ 0 ].attrs[ 'data-perfpdf-state' ], 'error-library' );
} );

test( 'a failing feature check sets error-library without importing', () => {
	const { figures, imports, observers } = setup( { win: { ...WIN, structuredClone: undefined } } );
	assert.equal( figures[ 0 ].attrs[ 'data-perfpdf-state' ], 'error-library' );
	assert.equal( figures[ 0 ].status.textContent, 'Cannot start' );
	assert.equal( observers.length, 0 );
	assert.equal( imports.length, 0 );
} );

test( 'missing or unparsable module data sets error-library', () => {
	for ( const data of [ null, 'not json' ] ) {
		const { figures, observers } = setup( { data } );
		assert.equal( figures[ 0 ].attrs[ 'data-perfpdf-state' ], 'error-library' );
		assert.equal( observers.length, 0 );
	}
} );
