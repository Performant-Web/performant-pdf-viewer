// The loader (SPEC F4 steps 1 and 2) with a minimal fake document, observer and importer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../../assets/loader.js';

const DATA = { base: 'http://x/assets/', modules: { viewer: 'viewer.js?ver=1', popup: 'popup.js?ver=1' }, labels: { loading: 'Loading', errorLibrary: 'Cannot start' } };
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
		querySelectorAll: ( selector ) => {
			const state = selector.includes( '"popup"' ) ? 'popup' : 'waiting';
			return figures.filter( ( f ) => f.attrs[ 'data-perfpdf-state' ] === state );
		},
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

function makePopup() {
	const figure = makeFigure( 'popup' );
	const listeners = [];
	figure.button = { hidden: true, addEventListener: ( type, fn ) => listeners.push( fn ), click: () => listeners.forEach( ( fn ) => fn() ) };
	figure.querySelector = () => figure.button;
	return figure;
}
const POPUP_WIN = { ...WIN, HTMLDialogElement: { prototype: { showModal() {} } } };

test( 'a popup button is unhidden when showModal exists, and the figure is not observed', () => {
	const figure = makePopup();
	const { observers, imports } = setup( { figures: [ figure ], win: POPUP_WIN } );
	assert.equal( figure.button.hidden, false );
	assert.equal( observers.length, 0 );
	assert.equal( imports.length, 0 );
} );

test( 'a popup button stays hidden without showModal or without a feature', () => {
	const figure = makePopup();
	setup( { figures: [ figure ], win: WIN } );
	assert.equal( figure.button.hidden, true );
	const other = makePopup();
	setup( { figures: [ other ], win: { ...POPUP_WIN, structuredClone: undefined } } );
	assert.equal( other.button.hidden, true );
} );

test( 'two clicks import popup.js once and call open', async () => {
	const figure = makePopup();
	const calls = [];
	const imports = [];
	setup( {
		figures: [ figure ], win: POPUP_WIN,
		importer: ( url ) => { imports.push( url ); return Promise.resolve( { open: ( ...args ) => calls.push( args ) } ); },
	} );
	figure.button.click();
	figure.button.click();
	await flush();
	assert.deepEqual( imports, [ 'http://x/assets/popup.js?ver=1' ] );
	assert.equal( calls.length, 2 );
	assert.equal( calls[ 0 ][ 0 ], figure.button );
	assert.equal( calls[ 0 ][ 1 ], figure );
	assert.equal( calls[ 0 ][ 2 ].base, DATA.base );
} );

test( 'a failing popup import hides the button again and rejects nothing', async () => {
	const figure = makePopup();
	setup( { figures: [ figure ], win: POPUP_WIN, importer: () => Promise.reject( new Error( 'nope' ) ) } );
	figure.button.click();
	await flush();
	assert.equal( figure.button.hidden, true );
	assert.equal( figure.attrs[ 'data-perfpdf-state' ], 'popup' );
} );
