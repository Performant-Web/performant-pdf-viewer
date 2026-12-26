#!/usr/bin/env node
// Makes the PDF lab's fixture files (SPEC §12) with no library and no third-party content.
//   node tests/fixtures/pdfs/make.mjs [--big] [--out DIR]
// Output goes to tests/fixtures/pdfs/out/ (git-ignored). No timestamps and a fixed /ID, so a
// second run writes byte-identical files. --big also writes big-100.pdf (about 100 MB).
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname( fileURLToPath( import.meta.url ) );
const FILE_ID = Buffer.from( 'perfpdf-lab-fixture-id-0001'.padEnd( 16, '.' ).slice( 0, 16 ) );
const A4 = [ 595, 842 ];
const PAD = Buffer.from( '28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A', 'hex' );
const md5 = ( ...parts ) => createHash( 'md5' ).update( Buffer.concat( parts ) ).digest();

function rc4( key, data ) {
	const s = Array.from( { length: 256 }, ( _, i ) => i );
	let j = 0;
	for ( let i = 0; i < 256; i++ ) {
		j = ( j + s[ i ] + key[ i % key.length ] ) & 255;
		[ s[ i ], s[ j ] ] = [ s[ j ], s[ i ] ];
	}
	const out = Buffer.alloc( data.length );
	let a = 0;
	let b = 0;
	for ( let k = 0; k < data.length; k++ ) {
		a = ( a + 1 ) & 255;
		b = ( b + s[ a ] ) & 255;
		[ s[ a ], s[ b ] ] = [ s[ b ], s[ a ] ];
		out[ k ] = data[ k ] ^ s[ ( s[ a ] + s[ b ] ) & 255 ];
	}
	return out;
}

/** Standard security handler, revision 2 (RC4 40-bit): the O and U entries and the file key. */
function standardSecurity( userPassword, ownerPassword ) {
	const pad = ( pw ) => Buffer.concat( [ Buffer.from( pw ), PAD ] ).subarray( 0, 32 );
	const P = Buffer.from( [ 0xfc, 0xff, 0xff, 0xff ] ); // -4: everything allowed
	const O = rc4( md5( pad( ownerPassword ) ).subarray( 0, 5 ), pad( userPassword ) );
	const key = md5( pad( userPassword ), O, P, FILE_ID ).subarray( 0, 5 );
	return { O, U: rc4( key, PAD ), key };
}

/** A PDF in memory: objects are Buffers, or functions of their own number (for encryption). */
class Pdf {
	constructor( encryption = null ) {
		this.objects = [ null ];
		this.encryption = encryption;
	}
	reserve() {
		this.objects.push( null );
		return this.objects.length - 1;
	}
	set( id, body ) {
		this.objects[ id ] = body;
		return id;
	}
	add( body ) {
		return this.set( this.reserve(), body );
	}
	stream( dict, data, compress = false ) {
		const raw = Buffer.isBuffer( data ) ? data : Buffer.from( data, 'latin1' );
		return this.add( ( id ) => {
			let bytes = compress ? deflateSync( raw, { level: 9 } ) : raw;
			if ( this.encryption ) {
				const n = Buffer.from( [ id & 255, ( id >> 8 ) & 255, ( id >> 16 ) & 255, 0, 0 ] );
				bytes = rc4( md5( this.encryption.key, n ).subarray( 0, 10 ), bytes );
			}
			const head = `<< ${ dict } ${ compress ? '/Filter /FlateDecode ' : '' }/Length ${ bytes.length } >>\nstream\n`;
			return Buffer.concat( [ Buffer.from( head ), bytes, Buffer.from( '\nendstream' ) ] );
		} );
	}
	build( root, info = null ) {
		const parts = [ Buffer.from( '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1' ) ];
		const offsets = [];
		let size = parts[ 0 ].length;
		for ( let id = 1; id < this.objects.length; id++ ) {
			const body = this.objects[ id ];
			const buf = Buffer.concat( [
				Buffer.from( `${ id } 0 obj\n` ),
				typeof body === 'function' ? body( id ) : Buffer.from( body, 'latin1' ),
				Buffer.from( '\nendobj\n' ),
			] );
			offsets[ id ] = size;
			size += buf.length;
			parts.push( buf );
		}
		const hex = FILE_ID.toString( 'hex' );
		let trailer = `<< /Size ${ this.objects.length } /Root ${ root } 0 R${ info ? ` /Info ${ info } 0 R` : '' }`;
		if ( this.encryption ) {
			const { O, U } = this.encryption;
			trailer += ` /Encrypt << /Filter /Standard /V 1 /R 2 /O <${ O.toString( 'hex' ) }> /U <${ U.toString( 'hex' ) }> /P -4 >>`;
		}
		trailer += ` /ID [ <${ hex }> <${ hex }> ] >>`;
		const xref = [ 'xref', `0 ${ this.objects.length }`, '0000000000 65535 f ' ];
		for ( let id = 1; id < this.objects.length; id++ ) {
			xref.push( `${ String( offsets[ id ] ).padStart( 10, '0' ) } 00000 n ` );
		}
		parts.push( Buffer.from( `${ xref.join( '\n' ) }\ntrailer\n${ trailer }\nstartxref\n${ size }\n%%EOF\n` ) );
		return Buffer.concat( parts );
	}
}

const FONT = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
const text = ( lines, size = 24 ) =>
	`BT /F1 ${ size } Tf 72 ${ 720 } Td ${ lines.map( ( l ) => `(${ l }) Tj 0 -40 Td` ).join( ' ' ) } ET`;

/**
 * A document of `count` pages. opts: box(n), lines(n), content(n) (raw stream), resources(n),
 * annots(n, pageIds), compress, pdf, title. Returns { pdf, pageIds, build() }.
 */
function document( count, opts = {} ) {
	const pdf = opts.pdf ?? new Pdf();
	const font = pdf.add( FONT );
	const pages = pdf.reserve();
	const pageIds = Array.from( { length: count }, () => pdf.reserve() );
	for ( let n = 1; n <= count; n++ ) {
		const stream = opts.content ? opts.content( n ) : text( opts.lines( n ) );
		const contents = pdf.stream( '', stream, opts.compress ?? true );
		const annots = opts.annots?.( n, pageIds, pdf );
		pdf.set(
			pageIds[ n - 1 ],
			`<< /Type /Page /Parent ${ pages } 0 R /MediaBox [0 0 ${ ( opts.box?.( n ) ?? A4 ).join( ' ' ) }] ` +
				`/Resources << /Font << /F1 ${ font } 0 R >>${ opts.resources?.( n, pdf ) ?? '' } >> /Contents ${ contents } 0 R` +
				`${ annots ? ` /Annots [ ${ annots.map( ( a ) => `${ a } 0 R` ).join( ' ' ) } ]` : '' } >>`
		);
	}
	pdf.set( pages, `<< /Type /Pages /Count ${ count } /Kids [ ${ pageIds.map( ( i ) => `${ i } 0 R` ).join( ' ' ) } ] >>` );
	const outlines = opts.outline ? outlineTree( pdf, opts.outline, pageIds ) : null;
	const root = pdf.add( `<< /Type /Catalog /Pages ${ pages } 0 R${ outlines ? ` /Outlines ${ outlines } 0 R` : '' } >>` );
	const info = opts.title ? pdf.add( `<< /Title (${ opts.title }) >>` ) : null;
	return { pdf, pageIds, build: () => pdf.build( root, info ) };
}

/** An outline (bookmarks) from [ { title, page, children? } ]: returns the outline root's object number. */
function outlineTree( pdf, entries, pageIds ) {
	const count = ( list ) => list.reduce( ( sum, e ) => sum + 1 + count( e.children ?? [] ), 0 );
	const make = ( list, parent ) => {
		const ids = list.map( () => pdf.reserve() );
		list.forEach( ( entry, i ) => {
			const kids = entry.children?.length ? make( entry.children, ids[ i ] ) : null;
			pdf.set(
				ids[ i ],
				`<< /Title (${ entry.title }) /Parent ${ parent } 0 R /Dest [ ${ pageIds[ entry.page - 1 ] } 0 R /Fit ]` +
					`${ i > 0 ? ` /Prev ${ ids[ i - 1 ] } 0 R` : '' }${ i < ids.length - 1 ? ` /Next ${ ids[ i + 1 ] } 0 R` : '' }` +
					`${ kids ? ` /First ${ kids[ 0 ] } 0 R /Last ${ kids[ kids.length - 1 ] } 0 R /Count ${ count( entry.children ) }` : '' } >>`
			);
		} );
		return ids;
	};
	const root = pdf.reserve();
	const top = make( entries, root );
	return pdf.set( root, `<< /Type /Outlines /First ${ top[ 0 ] } 0 R /Last ${ top[ top.length - 1 ] } 0 R /Count ${ count( entries ) } >>` );
}

const grayImage = ( pdf, w, h, fill ) =>
	pdf.stream( `/Type /XObject /Subtype /Image /Width ${ w } /Height ${ h } /ColorSpace /DeviceGray /BitsPerComponent 8`, Buffer.alloc( w * h, fill ) );

function report() {
	const target = 1258291;
	let padding = 0;
	for ( let i = 0; i < 6; i++ ) {
		const doc = document( 3, {
			title: 'Annual report 2026',
			lines: ( n ) => [ `Annual report 2026`, `Page ${ n }` ],
			resources: ( n, pdf ) => ( n === 1 ? ` /XObject << /Pad ${ pdf.stream( `/Type /XObject /Subtype /Image /Width ${ Math.max( padding, 1 ) } /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8`, Buffer.alloc( Math.max( padding, 1 ), 0x80 ) ) } 0 R >>` : '' ),
		} );
		const bytes = doc.build();
		if ( bytes.length === target ) return bytes;
		padding = Math.max( padding, 1 ) + ( target - bytes.length );
	}
	throw new Error( 'report.pdf: could not reach its exact size' );
}

function text12() {
	return document( 12, {
		lines: ( n ) => [ `Page ${ n }`, ...( [ 2, 5, 11 ].includes( n ) ? [ 'lighthouse' ] : [] ) ],
		annots: ( n, ids, pdf ) => {
			if ( n === 1 ) {
				return [ pdf.add( `<< /Type /Annot /Subtype /Link /Rect [72 600 300 650] /Border [0 0 0] /A << /S /GoTo /D [ ${ ids[ 6 ] } 0 R /Fit ] >> >>` ) ];
			}
			if ( n === 3 ) {
				return [ pdf.add( '<< /Type /Annot /Subtype /Link /Rect [72 600 300 650] /Border [0 0 0] /A << /S /URI /URI (https://example.test/) >> >>' ) ];
			}
			return null;
		},
	} ).build();
}

function contents12() {
	return document( 12, {
		lines: ( n ) => [ `Page ${ n }` ],
		outline: [
			{ title: 'Introduction', page: 1 },
			{ title: 'Chapter 1', page: 4, children: [ { title: 'Section 1.1', page: 6 } ] },
			{ title: 'Chapter 2', page: 9 },
		],
	} ).build();
}

function outline2000() {
	return document( 2, {
		lines: ( n ) => [ `Page ${ n }` ],
		outline: Array.from( { length: 2000 }, ( _, i ) => ( { title: `Entry ${ i + 1 }`, page: ( i % 2 ) + 1 } ) ),
	} ).build();
}

function scanned() {
	return document( 3, {
		content: () => 'q 400 0 0 500 100 150 cm /Im0 Do Q',
		resources: ( n, pdf ) => ` /XObject << /Im0 ${ grayImage( pdf, 16, 16, 60 * n ) } 0 R >>`,
	} ).build();
}

function password() {
	const doc = document( 2, { pdf: new Pdf( standardSecurity( 'perfpdf', 'perfpdf-owner' ) ), lines: ( n ) => [ `Secret page ${ n }` ] } );
	return doc.build();
}

function cjk() {
	const pdf = new Pdf();
	const descriptor = pdf.add( '<< /Type /FontDescriptor /FontName /STSong-Light /Flags 6 /FontBBox [-25 -254 1000 880] /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 880 /StemV 93 >>' );
	const cid = pdf.add( `<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 2 >> /FontDescriptor ${ descriptor } 0 R /DW 1000 >>` );
	const font = pdf.add( `<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [ ${ cid } 0 R ] >>` );
	const contents = pdf.stream( '', 'BT /F1 36 Tf 72 700 Td <4E2D65876D4B8BD5> Tj ET', true );
	const pages = pdf.reserve();
	const page = pdf.add( `<< /Type /Page /Parent ${ pages } 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${ font } 0 R >> >> /Contents ${ contents } 0 R >>` );
	pdf.set( pages, `<< /Type /Pages /Count 1 /Kids [ ${ page } 0 R ] >>` );
	return pdf.build( pdf.add( `<< /Type /Catalog /Pages ${ pages } 0 R >>` ) );
}

function big() {
	const side = 1414; // about 2 MB of gray per page, 50 pages
	return document( 50, {
		content: () => 'q 500 0 0 500 50 200 cm /Im0 Do Q',
		resources: ( n, pdf ) => ` /XObject << /Im0 ${ grayImage( pdf, side, side, n * 5 ) } 0 R >>`,
		compress: false,
	} ).build();
}

export function makeAll( out, withBig = false ) {
	mkdirSync( out, { recursive: true } );
	const t12 = text12();
	const files = {
		'report.pdf': report(),
		'text-12.pdf': t12,
		'long-200.pdf': document( 200, { lines: ( n ) => [ `Page ${ n }` ] } ).build(),
		'scanned-3.pdf': scanned(),
		'one-page.pdf': document( 1, { lines: () => [ 'Page 1' ] } ).build(),
		'empty.pdf': Buffer.alloc( 0 ),
		'mixed.pdf': document( 3, { lines: ( n ) => [ `Page ${ n }` ], box: ( n ) => ( n === 2 ? [ 842, 595 ] : A4 ) } ).build(),
		'password.pdf': password(),
		'broken.pdf': t12.subarray( 0, Math.floor( t12.length / 2 ) ),
		'cjk.pdf': cjk(),
		'contents-12.pdf': contents12(),
		'outline-2000.pdf': outline2000(),
	};
	if ( withBig ) files[ 'big-100.pdf' ] = big();
	for ( const [ name, bytes ] of Object.entries( files ) ) writeFileSync( join( out, name ), bytes );
	return Object.keys( files );
}

if ( process.argv[ 1 ] && resolve( process.argv[ 1 ] ) === fileURLToPath( import.meta.url ) ) {
	const args = process.argv.slice( 2 );
	const at = args.indexOf( '--out' );
	const out = at >= 0 ? resolve( args[ at + 1 ] ) : join( HERE, 'out' );
	console.log( makeAll( out, args.includes( '--big' ) ).join( '\n' ) );
}
