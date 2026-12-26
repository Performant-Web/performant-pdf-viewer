// sidebar.js (SPEC F8 Pages): the near-view window, the current-page marker and a thumbnail that can't be drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickRelease, markCurrent, drawThumbnail, MAX_DRAWN } from '../../assets/sidebar.js';

test( 'pickRelease keeps at most 20 drawn and releases the farthest from the new page', () => {
	const drawn = Array.from( { length: 20 }, ( _, i ) => i + 1 );
	assert.deepEqual( pickRelease( drawn, 21 ), [ 1 ] );
	assert.deepEqual( pickRelease( drawn, 1 ), [] );
	assert.deepEqual( pickRelease( [ 1, 2 ], 3 ), [] );
	let now = [ ...drawn ];
	for ( let page = 21; page <= 200; page++ ) {
		const gone = pickRelease( now, page );
		now = [ ...now.filter( ( n ) => ! gone.includes( n ) ), page ];
		assert.ok( now.length <= MAX_DRAWN );
	}
	assert.equal( Math.min( ...now ), 181 );
} );

function fakeButton( { reject = false } = {} ) {
	const attrs = new Map();
	const children = [];
	const canvases = [];
	const doc = {
		createElement: () => {
			const canvas = {
				width: 1,
				height: 1,
				style: {},
				setAttribute() {},
				getContext: () => ( {} ),
				remove() {
					children.splice( children.indexOf( canvas ), 1 );
				},
			};
			canvases.push( canvas );
			return canvas;
		},
	};
	const page = {
		getViewport: ( { scale } ) => ( { width: 600 * scale, height: 800 * scale } ),
		render: () => ( { promise: reject ? Promise.reject( new Error( 'x' ) ) : Promise.resolve(), cancel() {} } ),
	};
	return {
		attrs,
		children,
		canvases,
		button: {
			clientWidth: 300,
			ownerDocument: doc,
			setAttribute: ( k, v ) => attrs.set( k, v ),
			removeAttribute: ( k ) => attrs.delete( k ),
			appendChild: ( c ) => children.push( c ),
		},
		pdf: { getPage: async () => page },
	};
}

test( 'markCurrent puts aria-current on one button and moves it', () => {
	const a = fakeButton();
	const b = fakeButton();
	markCurrent( [ a.button, b.button ], 1 );
	assert.equal( a.attrs.get( 'aria-current' ), 'page' );
	markCurrent( [ a.button, b.button ], 2 );
	assert.equal( a.attrs.has( 'aria-current' ), false );
	assert.equal( b.attrs.get( 'aria-current' ), 'page' );
} );

test( 'a thumbnail is at most 160 CSS pixels wide and release frees the canvas', async () => {
	const f = fakeButton();
	const thumb = drawThumbnail( f.button, f.pdf, 1, { devicePixelRatio: 1 } );
	await new Promise( ( r ) => setTimeout( r, 5 ) );
	assert.equal( f.children.length, 1 );
	assert.equal( f.canvases[ 0 ].style.width, '160px' );
	thumb.release();
	assert.equal( f.children.length, 0 );
	assert.equal( f.canvases[ 0 ].width, 0 );
	assert.equal( f.canvases[ 0 ].height, 0 );
} );

test( 'a thumbnail whose render rejects becomes an empty named box', async () => {
	const f = fakeButton( { reject: true } );
	drawThumbnail( f.button, f.pdf, 1, { devicePixelRatio: 1 } );
	await new Promise( ( r ) => setTimeout( r, 5 ) );
	assert.equal( f.children.length, 0 );
	assert.equal( f.canvases[ 0 ].width, 0 );
} );
