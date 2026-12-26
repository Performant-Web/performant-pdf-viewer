// toolbar.js's pure helpers (SPEC F5 Zoom and Pages).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zoomStep, pageRequest, fill, matchText, barsFor } from '../../assets/toolbar.js';

test( 'zoom steps from 100% go to 125% and 75%', () => {
	assert.equal( zoomStep( 1, 1 ), 125 );
	assert.equal( zoomStep( 1, -1 ), 75 );
} );

test( 'zoom steps from Fit width at a scale of 1.1 go to 125% and 100%', () => {
	assert.equal( zoomStep( 1.1, 1 ), 125 );
	assert.equal( zoomStep( 1.1, -1 ), 100 );
} );

test( 'zoom stops at 50% and 300%', () => {
	assert.equal( zoomStep( 0.5, -1 ), null );
	assert.equal( zoomStep( 3, 1 ), null );
	assert.equal( zoomStep( 0.5, 1 ), 75 );
} );

test( 'a page outside 1 to the count, or not a number, gives the range text', () => {
	for ( const typed of [ '0', '13', 'x', '', '1.5' ] ) {
		assert.deepEqual( pageRequest( typed, 12, 'Enter a page from 1 to %d.' ), { message: 'Enter a page from 1 to 12.' }, typed );
	}
	assert.deepEqual( pageRequest( ' 7 ', 12, 'r' ), { page: 7 } );
} );

test( 'fill puts numbered and plain values in', () => {
	assert.equal( fill( 'Page %1$d of %2$d', 7, 12 ), 'Page 7 of 12' );
	assert.equal( fill( 'of %d', 12 ), 'of 12' );
} );

test( 'matchText gives "{i} of {n}", "No matches", or nothing before a search', () => {
	const labels = { matchCount: '%1$d of %2$d', noMatches: 'No matches' };
	assert.equal( matchText( { current: 2, total: 3 }, labels ), '2 of 3' );
	assert.equal( matchText( { current: 0, total: 0 }, labels ), 'No matches' );
	assert.equal( matchText( null, labels ), '' );
} );

const F5_CONTROLS = [ 'previous', 'page', 'next', 'zoomOut', 'zoomIn', 'zoom', 'search', 'download', 'print', 'fullscreen' ];

test( 'barsFor puts every control in one bar for top and bottom', () => {
	assert.deepEqual( barsFor( 'top' ).bottom, [] );
	assert.deepEqual( barsFor( 'bottom' ).top, [] );
	assert.deepEqual( [ ...barsFor( 'top' ).top ].sort(), [ ...F5_CONTROLS ].sort() );
	assert.deepEqual( [ ...barsFor( 'bottom' ).bottom ].sort(), [ ...F5_CONTROLS ].sort() );
} );

test( 'barsFor splits both: search, download, print and full screen above, navigation and zoom below', () => {
	const { top, bottom } = barsFor( 'both' );
	assert.deepEqual( top, [ 'search', 'download', 'print', 'fullscreen' ] );
	assert.deepEqual( bottom, [ 'previous', 'page', 'next', 'zoomOut', 'zoomIn', 'zoom' ] );
	assert.deepEqual( [ ...top, ...bottom ].sort(), [ ...F5_CONTROLS ].sort() );
	assert.equal( top.filter( ( key ) => bottom.includes( key ) ).length, 0 );
} );

test( 'barsFor none gives two empty lists, and an unknown position is top', () => {
	assert.deepEqual( barsFor( 'none' ), { top: [], bottom: [] } );
	assert.deepEqual( barsFor( 'top-left' ), barsFor( 'top' ) );
} );
