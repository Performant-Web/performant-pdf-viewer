// print.js (SPEC F5 Print): the hidden frame and the new-tab fallback, with a fake page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { printPdf } from '../../assets/print.js';

function fake( { enabled = true, throws = false, opened = {} } = {} ) {
	const state = { frames: [], prints: 0, opens: [], timers: [], announced: 0 };
	const env = {
		navigator: { pdfViewerEnabled: enabled },
		document: {
			createElement: () => {
				const listeners = {};
				const frame = {
					removed: false,
					attrs: {},
					setAttribute( k, v ) { this.attrs[ k ] = v; },
					addEventListener( type, fn ) { listeners[ type ] = fn; },
					remove() { this.removed = true; },
					fire( type ) { listeners[ type ]?.(); },
					contentWindow: { print() { state.prints++; if ( throws ) { throw new Error( 'no' ); } } },
				};
				state.frames.push( frame );
				return frame;
			},
			body: { appendChild() {} },
		},
		open: ( ...args ) => { state.opens.push( args ); return 'tab' in opened ? opened.tab : {}; },
		setTimeout: ( fn, ms ) => { state.timers.push( { fn, ms } ); return state.timers.length; },
		clearTimeout: () => {},
		addEventListener() {},
	};
	return { env, state, announce: () => state.announced++ };
}

test( 'a frame that loads is printed once and no window is opened', () => {
	const { env, state, announce } = fake();
	printPdf( '/a.pdf', announce, env );
	state.frames[ 0 ].fire( 'load' );
	assert.equal( state.prints, 1 );
	assert.equal( state.opens.length, 0 );
	assert.equal( state.frames[ 0 ].attrs[ 'aria-hidden' ], 'true' );
} );

test( 'a frame that never loads falls back to a new tab after 10 seconds', () => {
	const { env, state, announce } = fake();
	printPdf( '/a.pdf', announce, env );
	assert.equal( state.timers[ 0 ].ms, 10000 );
	state.timers[ 0 ].fn();
	assert.ok( state.frames[ 0 ].removed );
	assert.deepEqual( state.opens, [ [ '/a.pdf', '_blank', 'noopener' ] ] );
} );

test( 'print() throwing opens a new tab', () => {
	const { env, state, announce } = fake( { throws: true } );
	printPdf( '/a.pdf', announce, env );
	state.frames[ 0 ].fire( 'load' );
	assert.ok( state.frames[ 0 ].removed );
	assert.equal( state.opens.length, 1 );
} );

test( 'without a built-in PDF viewer a tab opens and no frame is made', () => {
	const { env, state, announce } = fake( { enabled: false } );
	printPdf( '/a.pdf', announce, env );
	assert.equal( state.frames.length, 0 );
	assert.equal( state.opens.length, 1 );
} );

test( 'a blocked tab announces the printBlocked text', () => {
	const { env, state, announce } = fake( { enabled: false, opened: { tab: null } } );
	printPdf( '/a.pdf', announce, env );
	assert.equal( state.announced, 1 );
} );

test( 'a new print removes the earlier frame', () => {
	const { env, state, announce } = fake();
	printPdf( '/a.pdf', announce, env );
	printPdf( '/a.pdf', announce, env );
	assert.ok( state.frames[ 0 ].removed );
	assert.ok( ! state.frames[ 1 ].removed );
} );
