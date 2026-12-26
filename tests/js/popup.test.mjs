// The pop-up (SPEC F10) with a minimal fake DOM. A fake dialog fires `close` on a later microtask, as a browser does,
// so a close that lands after a new open is the case under test. Viewer modules are data: URLs that record their calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const flush = () => new Promise( ( resolve ) => setTimeout( resolve, 0 ) );
let fresh = 0;
const freshPopup = () => import( `../../assets/popup.js?case=${ ++fresh }` );

class El {
	constructor( doc, tag ) {
		this.ownerDocument = doc;
		this.tagName = tag;
		this.children = [];
		this.attrs = {};
		this.className = '';
		this.listeners = {};
		this.style = {};
		this.textContent = '';
		this.value = '';
	}
	setAttribute( k, v ) { this.attrs[ k ] = String( v ); }
	getAttribute( k ) { return k in this.attrs ? this.attrs[ k ] : null; }
	appendChild( child ) { this.children.push( child ); return child; }
	append( ...nodes ) { nodes.forEach( ( n ) => this.appendChild( n ) ); }
	replaceChildren() { this.children = []; }
	cloneNode() {
		const copy = new El( this.ownerDocument, this.tagName );
		copy.className = this.className;
		Object.assign( copy.attrs, this.attrs );
		copy.textContent = this.textContent;
		return copy;
	}
	addEventListener( type, fn ) { ( this.listeners[ type ] ||= [] ).push( fn ); }
	dispatch( type ) { ( this.listeners[ type ] || [] ).forEach( ( fn ) => fn( { type, target: this } ) ); }
	focus() { this.ownerDocument.focused = this; }
	matches( selector ) { return selector.startsWith( '.' ) && this.className.split( ' ' ).includes( selector.slice( 1 ) ); }
	all() { return this.children.flatMap( ( c ) => [ c, ...c.all() ] ); }
	querySelector( selector ) { return this.all().find( ( el ) => el.matches( selector ) ) || null; }
}

class FakeDialog extends El {
	constructor( doc, tag ) { super( doc, tag ); this.open = false; }
	showModal() { this.open = true; }
	close() {
		if ( ! this.open ) {
			return;
		}
		this.open = false;
		queueMicrotask( () => this.dispatch( 'close' ) );
	}
}

function makeDocument() {
	const doc = {
		documentElement: null,
		body: null,
		createElement( tag ) { return tag === 'dialog' ? new FakeDialog( doc, tag ) : new El( doc, tag ); },
	};
	doc.documentElement = new El( doc, 'html' );
	doc.body = new El( doc, 'body' );
	return doc;
}

function source( doc, title ) {
	const figure = doc.createElement( 'figure' );
	figure.setAttribute( 'data-perfpdf', JSON.stringify( { title } ) );
	const link = doc.createElement( 'p' );
	link.className = 'perfpdf__link';
	figure.appendChild( link );
	return figure;
}

const moduleUrl = ( source ) => 'data:text/javascript,' + encodeURIComponent( source );
const OK = moduleUrl( `
	export function open( shown ) {
		globalThis.calls.push( [ 'open', shown.getAttribute( 'data-perfpdf' ) ] );
		shown.setAttribute( 'data-perfpdf-state', 'ready' );
		return Promise.resolve();
	}
	export function close( figure ) { globalThis.calls.push( [ 'close', figure.getAttribute( 'data-perfpdf' ) ] ); }
` );
const REJECTS_IN_OPEN = moduleUrl( `
	export function open() { return Promise.reject( new Error( 'boom' ) ); }
	export function close() {}
` );
const BROKEN_IMPORT = moduleUrl( 'export const = ;' );

const dataFor = ( viewer ) => ( {
	base: '',
	modules: { viewer },
	labels: { close: 'Close', region: 'PDF: %s', errorLoad: 'This file could not be shown here.' },
} );

function setupCalls() { globalThis.calls = []; }

test( 'opening a second pop-up while one is open ends the first viewer and shows only the second', async () => {
	setupCalls();
	const doc = makeDocument();
	const popup = await freshPopup();
	const data = dataFor( OK );
	const first = source( doc, 'First' );
	const second = source( doc, 'Second' );

	const a = popup.open( doc.createElement( 'button' ), first, data );
	const b = popup.open( doc.createElement( 'button' ), second, data );
	await Promise.all( [ a, b ] );
	await flush();

	const dialog = doc.body.children[ 0 ];
	assert.equal( dialog.open, true );
	assert.equal( dialog.getAttribute( 'aria-label' ), 'PDF: Second' );
	assert.equal( dialog.children.length, 2 );
	assert.equal( dialog.children[ 0 ].textContent, 'Close' );
	assert.equal( dialog.children[ 1 ].getAttribute( 'data-perfpdf' ), JSON.stringify( { title: 'Second' } ) );
	const closedFirst = globalThis.calls.filter( ( [ kind, settings ] ) => kind === 'close' && settings.includes( 'First' ) );
	assert.equal( closedFirst.length, 1 );
} );

test( 'a viewer whose open() rejects gives error-load with the status text and the link, and open() resolves', async () => {
	setupCalls();
	const doc = makeDocument();
	const popup = await freshPopup();
	const figure = source( doc, 'Broken' );

	await popup.open( doc.createElement( 'button' ), figure, dataFor( REJECTS_IN_OPEN ) );
	await flush();

	const shown = doc.body.children[ 0 ].children[ 1 ];
	assert.equal( shown.getAttribute( 'data-perfpdf-state' ), 'error-load' );
	assert.equal( shown.querySelector( '.perfpdf__stage' ).children[ 0 ].textContent, 'This file could not be shown here.' );
	assert.equal( shown.querySelector( '.perfpdf__stage' ).children[ 0 ].getAttribute( 'role' ), 'status' );
	assert.ok( shown.querySelector( '.perfpdf__link' ), 'the plain link is kept' );
} );

test( 'a viewer module that fails to import gives error-load and open() resolves', async () => {
	setupCalls();
	const doc = makeDocument();
	const popup = await freshPopup();
	const figure = source( doc, 'Unloadable' );

	await popup.open( doc.createElement( 'button' ), figure, dataFor( BROKEN_IMPORT ) );
	await flush();

	const shown = doc.body.children[ 0 ].children[ 1 ];
	assert.equal( shown.getAttribute( 'data-perfpdf-state' ), 'error-load' );
	assert.ok( shown.querySelector( '.perfpdf__link' ) );
} );
