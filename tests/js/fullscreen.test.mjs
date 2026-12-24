// fullscreen.js (SPEC F5 Full screen): the Fullscreen API path and the fill-the-window fallback, with a fake page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFullscreen } from '../../assets/fullscreen.js';
import { canvasCap } from '../../assets/viewer.js';

function fake( { enabled, request } ) {
	const classes = new Set();
	const attrs = { 'data-label-on': 'Exit full screen', 'data-label-off': 'Full screen' };
	const state = { requests: 0, focused: 0 };
	const doc = {
		fullscreenEnabled: enabled,
		fullscreenElement: null,
		documentElement: { style: { overflow: 'scroll' } },
		addEventListener() {},
		exitFullscreen: () => Promise.resolve(),
	};
	const figure = {
		classList: { add: ( c ) => classes.add( c ), remove: ( c ) => classes.delete( c ), contains: ( c ) => classes.has( c ) },
		requestFullscreen: () => { state.requests++; return request(); },
		addEventListener() {},
		querySelectorAll: () => [],
	};
	const button = {
		setAttribute: ( k, v ) => { attrs[ k ] = v; },
		getAttribute: ( k ) => attrs[ k ],
		focus: () => { state.focused++; },
	};
	return { env: { document: doc }, figure, button, classes, attrs, state, doc };
}

test( 'a second toggle while the request is pending does nothing', () => {
	const f = fake( { enabled: true, request: () => new Promise( () => {} ) } );
	const fs = createFullscreen( f.figure, f.button, f.env );
	fs.toggle();
	fs.toggle();
	assert.equal( f.state.requests, 1 );
} );

test( 'a rejected request fills the window', async () => {
	const f = fake( { enabled: true, request: () => Promise.reject( new Error( 'no' ) ) } );
	const fs = createFullscreen( f.figure, f.button, f.env );
	fs.toggle();
	await new Promise( ( resolve ) => setTimeout( resolve, 0 ) );
	assert.ok( f.classes.has( 'perfpdf--fill' ) );
	assert.equal( f.attrs[ 'aria-pressed' ], 'true' );
	assert.equal( f.attrs[ 'aria-label' ], 'Exit full screen' );
} );

test( 'without the API the window fills and the earlier overflow comes back', () => {
	const f = fake( { enabled: false, request: () => Promise.resolve() } );
	const fs = createFullscreen( f.figure, f.button, f.env );
	fs.toggle();
	assert.ok( f.classes.has( 'perfpdf--fill' ) );
	assert.equal( f.doc.documentElement.style.overflow, 'hidden' );
	assert.equal( fs.active(), true );
	fs.toggle();
	assert.ok( ! f.classes.has( 'perfpdf--fill' ) );
	assert.equal( f.doc.documentElement.style.overflow, 'scroll' );
	assert.equal( f.attrs[ 'aria-pressed' ], 'false' );
	assert.equal( f.attrs[ 'aria-label' ], 'Full screen' );
	assert.equal( f.state.focused, 1 );
	assert.equal( f.state.requests, 0 );
} );

test( 'the canvas is capped on a touch or small screen only', () => {
	const env = ( width, height, coarse ) => ( { screen: { width, height }, matchMedia: () => ( { matches: coarse } ) } );
	assert.deepEqual( canvasCap( env( 1920, 1080, false ) ), {} );
	assert.deepEqual( canvasCap( env( 1920, 1080, true ) ), { maxCanvasPixels: 4194304 } );
	assert.deepEqual( canvasCap( env( 700, 1080, false ) ), { maxCanvasPixels: 4194304 } );
} );
