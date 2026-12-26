// sidebar.js (SPEC F8 Pages): the near-view window, the current-page marker and a thumbnail that can't be drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickRelease, markCurrent, drawThumbnail, MAX_DRAWN, isAllowedUrl, resolveOutline, renderOutline, wireContents } from '../../assets/sidebar.js';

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
	await thumb.done;
	assert.equal( f.children.length, 1 );
	assert.equal( f.canvases[ 0 ].style.width, '160px' );
	thumb.release();
	assert.equal( f.children.length, 0 );
	assert.equal( f.canvases[ 0 ].width, 0 );
	assert.equal( f.canvases[ 0 ].height, 0 );
} );

test( 'a thumbnail whose render rejects becomes an empty named box', async () => {
	const f = fakeButton( { reject: true } );
	const thumb = drawThumbnail( f.button, f.pdf, 1, { devicePixelRatio: 1 } );
	await thumb.done;
	assert.equal( f.children.length, 0 );
	assert.equal( f.canvases[ 0 ].width, 0 );
} );

// ---- Contents (SPEC F8): the outline as nested lists ----

function fakeDocument() {
	const make = ( tag ) => {
		const el = {
			tag,
			children: [],
			listeners: {},
			textContent: '',
			appendChild( c ) {
				el.children.push( c );
			},
			addEventListener( type, fn ) {
				el.listeners[ type ] = fn;
			},
		};
		return el;
	};
	return { createElement: make };
}

const fakePdf = {
	numPages: 12,
	getDestination: async ( name ) => ( name === 'ch2' ? [ { num: 9 } ] : null ),
	getPageIndex: async ( ref ) => ref.num - 1,
};

test( 'isAllowedUrl accepts web, mail and phone addresses only', () => {
	assert.ok( isAllowedUrl( 'https://example.test/' ) );
	assert.ok( isAllowedUrl( 'mailto:a@example.test' ) );
	assert.ok( ! isAllowedUrl( 'javascript:alert(1)' ) );
	assert.ok( ! isAllowedUrl( 'data:text/html,x' ) );
	assert.ok( ! isAllowedUrl( 'not a url' ) );
} );

test( 'the outline maps to nested lists in its own order; page, web address and unresolvable entries differ', async () => {
	const nodes = await resolveOutline( fakePdf, [
		{ title: 'Introduction', dest: [ 0 ] },
		{ title: 'Chapter 1', dest: [ 3 ], items: [ { title: 'Section 1.1', dest: [ 5 ] } ] },
		{ title: 'Named', dest: 'ch2' },
		{ title: 'Site', url: 'https://example.test/' },
		{ title: 'Bad', url: 'javascript:alert(1)' },
		{ title: 'Lost', dest: 'nowhere' },
		{ title: '<b>bold</b>', dest: [ 99 ] },
	] );
	const went = [];
	const ul = renderOutline( nodes, fakeDocument(), { goTo: ( n ) => went.push( n ), labels: {}, linkTarget: 'new' } );
	const entries = ul.children.map( ( li ) => li.children[ 0 ] );
	assert.deepEqual( entries.map( ( e ) => e.textContent ), [ 'Introduction', 'Chapter 1', 'Named', 'Site', 'Bad', 'Lost', '<b>bold</b>' ] );
	assert.deepEqual( entries.map( ( e ) => e.tag ), [ 'button', 'button', 'button', 'a', 'span', 'span', 'span' ] );
	const nested = ul.children[ 1 ].children[ 1 ];
	assert.equal( nested.tag, 'ul' );
	assert.equal( nested.children[ 0 ].children[ 0 ].textContent, 'Section 1.1' );
	assert.equal( entries[ 3 ].rel, 'noopener noreferrer' );
	assert.equal( entries[ 3 ].target, '_blank' );
	entries[ 2 ].listeners.click();
	nested.children[ 0 ].children[ 0 ].listeners.click();
	assert.deepEqual( went, [ 9, 6 ] );
} );

test( 'a web address opens in the same tab when the target is "same"', async () => {
	const nodes = await resolveOutline( fakePdf, [ { title: 'Site', url: 'https://example.test/' } ] );
	const ul = renderOutline( nodes, fakeDocument(), { goTo() {}, labels: {}, linkTarget: 'same' } );
	assert.equal( ul.children[ 0 ].children[ 0 ].target, undefined );
} );

// The outline's failure paths (SPEC F8): an outline that fails to load is treated as none.
function wired( pdf, renderDoc ) {
	const doc = fakeDocument();
	const tab = doc.createElement( 'button' );
	tab.hidden = true;
	const outline = doc.createElement( 'div' );
	const shown = [];
	wireContents( {
		pdf,
		tab,
		outline,
		showTab: ( contents ) => shown.push( contents ),
		document: renderDoc || doc,
		render: { goTo() {}, labels: {}, linkTarget: 'new' },
	} );
	return { tab, outline, shown };
}

test( 'an outline that fails to load leaves Contents hidden and Pages alone', async () => {
	const { tab, shown } = wired( { getOutline: async () => { throw new Error( 'no outline' ); } } );
	await new Promise( ( r ) => setImmediate( r ) );
	assert.equal( tab.hidden, true );
	await tab.listeners.click();
	assert.equal( tab.hidden, true );
	assert.deepEqual( shown, [ false ] );
} );

test( 'a list that fails to build hides Contents again and shows Pages', async () => {
	const broken = { createElement() { throw new Error( 'boom' ); } };
	const { tab, outline, shown } = wired( { ...fakePdf, getOutline: async () => [ { title: 'A', url: 'https://example.test/', items: [] } ] }, broken );
	await new Promise( ( r ) => setImmediate( r ) );
	assert.equal( tab.hidden, false );
	await tab.listeners.click();
	assert.equal( tab.hidden, true );
	assert.equal( outline.children.length, 0 );
	assert.deepEqual( shown, [ false ] );
} );

test( 'a readable outline shows Contents and builds the list once', async () => {
	const { tab, outline, shown } = wired( { ...fakePdf, getOutline: async () => [ { title: 'A', url: 'https://example.test/', items: [] } ] } );
	await new Promise( ( r ) => setImmediate( r ) );
	assert.equal( tab.hidden, false );
	await tab.listeners.click();
	await tab.listeners.click();
	assert.equal( outline.children.length, 1 );
	assert.deepEqual( shown, [ true, true ] );
} );
