// Must never 6 (SPEC §6, §12): no string in the plugin's .pot or in readme.txt promises
// protection. bin/check generates the .pot (wp i18n make-pot) and passes its path as PERFPDF_POT.
// Run: node --test 'tests/js/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath( new URL( '../../', import.meta.url ) );
const readme = readFileSync( root + 'readme.txt', 'utf8' ).toLowerCase();
const readmeAsWritten = readFileSync( root + 'readme.txt', 'utf8' );

// Must never 6's list, in SPEC's order.
const PHRASES = [
	'protect your',
	'protects your',
	'protected from',
	'copy protection',
	'download protection',
	'prevent download',
	'prevents download',
	'prevent copying',
	'disable download',
	"can't be downloaded",
	'cannot be downloaded',
	'secure',
	'watermark',
];

// F1's help text (SPEC F1; Screen.php) and the Must never 6 FAQ entry, both exact.
const HELP_TEXT = "Hiding the button doesn't stop anyone saving the PDF: their browser receives the whole file to show it, and the link under the viewer opens it.";
const DOWNLOAD_QUESTION = 'Can I stop visitors downloading a PDF?';
const DOWNLOAD_ANSWER = "No. To show a PDF, a visitor's browser receives the whole file, so a viewer can't stop anyone saving it. You can hide the Download and Print buttons; that hides the buttons and nothing more.";

const POT = process.env.PERFPDF_POT;
const MISSING = 'Run bin/check: it generates the .pot this test reads.';

// The .pot's text; fails with MISSING (never skips) when bin/check didn't set PERFPDF_POT.
function potText() {
	assert.ok( POT, MISSING );
	return readFileSync( POT, 'utf8' );
}

// Every msgid and msgid_plural in a .po/.pot file, with multi-line strings joined.
function msgids( text ) {
	const out = [];
	let current = null;
	const unquote = ( s ) => s.replace( /\\(["\\nt])/g, ( _, c ) => ( { '"': '"', '\\': '\\', n: '\n', t: '\t' } )[ c ] );
	for ( const line of text.split( '\n' ) ) {
		const start = line.match( /^msgid(_plural)? "(.*)"$/ );
		if ( start ) {
			current = [ unquote( start[ 2 ] ) ];
			out.push( current );
		} else if ( current && /^"(.*)"$/.test( line ) ) {
			current[ current.length - 1 ] += unquote( line.slice( 1, -1 ) );
		} else if ( ! line.startsWith( '"' ) ) {
			current = null;
		}
	}
	return out.map( ( parts ) => parts.join( '' ) ).filter( Boolean );
}

test( 'PERFPDF_POT names the generated .pot file', () => {
	assert.ok( POT, MISSING );
	assert.doesNotThrow( () => readFileSync( POT, 'utf8' ), MISSING );
} );

test( 'no msgid in the .pot contains a Must never 6 phrase', () => {
	const strings = msgids( potText() );
	assert.ok( strings.length > 0, 'the .pot has no msgid' );
	for ( const s of strings ) {
		const lower = s.toLowerCase();
		for ( const phrase of PHRASES ) {
			assert.ok( ! lower.includes( phrase ), `"${ s }" contains "${ phrase }"` );
		}
	}
} );

test( 'the .pot has F1\'s help text as one msgid, exactly', () => {
	assert.ok( msgids( potText() ).includes( HELP_TEXT ), 'F1 help text not found as one msgid' );
} );

test( 'readme.txt contains no Must never 6 phrase', () => {
	for ( const phrase of PHRASES ) {
		const at = readme.indexOf( phrase );
		assert.equal( at, -1, `readme.txt contains "${ phrase }" near: ${ readme.slice( Math.max( 0, at - 40 ), at + 60 ) }` );
	}
} );

test( 'readme.txt has the download FAQ entry, exactly', () => {
	assert.ok( readmeAsWritten.includes( `= ${ DOWNLOAD_QUESTION } =\n\n${ DOWNLOAD_ANSWER }\n` ), 'download FAQ entry missing or changed' );
} );

test( 'readme.txt has the three status-line FAQ entries, each quoting its status text', () => {
	const entries = [
		[ '= What does "The viewer\'s files are incomplete or changed" mean? =', "The viewer's files are incomplete or changed: {first file}. Delete the plugin and install it again from Plugins → Add New." ],
		[ '= Why do my PDFs show as plain links? =', "Your Media Library files are served from {host}, not from {site host}, so PDFs show as plain links. The viewer opens files from this site's own address only." ],
		[ '= What does "This plugin\'s files are served from …" mean? =', "This plugin's files are served from {host}, not from {site host}. The viewer may not start, because browsers limit scripts from another host; PDFs then show as plain links." ],
	];
	for ( const [ question, status ] of entries ) {
		assert.ok( readmeAsWritten.includes( `${ question }\n\n` ), `FAQ entry missing: ${ question }` );
		assert.ok( readmeAsWritten.includes( status ), `FAQ entry does not quote its status text: ${ status }` );
	}
} );
