// Size budgets (SPEC §10): node --test 'tests/js/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const gzipped = ( rel ) => gzipSync( readFileSync( fileURLToPath( new URL( rel, import.meta.url ) ) ) ).length;

test( 'viewer.css is 4.5 KB or less gzipped', () => {
	const size = gzipped( '../../assets/viewer.css' );
	assert.ok( size <= 4608, `viewer.css is ${ size } bytes gzipped` );
} );

test( 'loader.js is 2 KB or less gzipped', () => {
	const size = gzipped( '../../assets/loader.js' );
	assert.ok( size <= 2048, `loader.js is ${ size } bytes gzipped` );
} );

test( 'viewer.js, toolbar.js, print.js and fullscreen.js are 17 KB or less gzipped together', () => {
	const size = [ 'viewer.js', 'toolbar.js', 'print.js', 'fullscreen.js' ].reduce( ( sum, name ) => sum + gzipped( '../../assets/' + name ), 0 );
	assert.ok( size <= 17408, `the modules are ${ size } bytes gzipped` );
} );

test( 'password.js is 1 KB or less gzipped', () => {
	const size = gzipped( '../../assets/password.js' );
	assert.ok( size <= 1024, `password.js is ${ size } bytes gzipped` );
} );

test( 'popup.js is 2 KB or less gzipped', () => {
	const size = gzipped( '../../assets/popup.js' );
	assert.ok( size <= 2048, `popup.js is ${ size } bytes gzipped` );
} );

test( 'sidebar.js is 4 KB or less gzipped', () => {
	const size = gzipped( '../../assets/sidebar.js' );
	assert.ok( size <= 4096, `sidebar.js is ${ size } bytes gzipped` );
} );

test( 'sidebar.js is 4 KB or less gzipped', () => {
	const size = gzipped( '../../assets/sidebar.js' );
	assert.ok( size <= 4096, `sidebar.js is ${ size } bytes gzipped` );
} );
