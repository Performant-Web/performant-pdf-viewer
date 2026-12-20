( function () {
'use strict';
const metadata = {
	"$schema": "https://schemas.wp.org/trunk/block.json",
	"apiVersion": 3,
	"name": "performant/pdf-viewer",
	"title": "PDF Viewer",
	"category": "media",
	"keywords": [ "pdf", "document", "embed" ],
	"textdomain": "performant-pdf-viewer",
	"editorScript": "file:./index.js",
	"attributes": {
		"id": { "type": "integer" },
		"layout": { "type": "string", "enum": [ "scroll", "page" ] },
		"height": { "type": "string" },
		"page": { "type": "integer" },
		"download": { "type": "boolean" },
		"print": { "type": "boolean" },
		"url": { "type": "string", "source": "attribute", "selector": "a", "attribute": "href" },
		"text": { "type": "string", "source": "html", "selector": "a" }
	},
	"supports": {
		"align": [ "wide", "full" ],
		"spacing": { "margin": true },
		"html": false
	}
};
const values = ( function () {
// Pure helpers for the block's editor code. No imports, so Node can test them.

const UNITS = [ 'TB', 'GB', 'MB', 'KB', 'B' ];
const MAGNITUDES = [ 1024 ** 4, 1024 ** 3, 1024 ** 2, 1024, 1 ];

/**
 * The same text as PHP's size_format( $bytes, 1 ) (English separators).
 *
 * @param {number} bytes Size in bytes.
 * @return {string} For example "1.2 MB".
 */
function sizeFormat( bytes ) {
	let index = MAGNITUDES.findIndex( ( magnitude ) => bytes >= magnitude );
	if ( index === -1 ) {
		index = UNITS.length - 1;
	}
	const number = ( bytes / MAGNITUDES[ index ] ).toLocaleString( 'en-US', {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
	} );
	return number + ' ' + UNITS[ index ];
}

/**
 * The link text of a chosen PDF: title or file name, then its type and size.
 *
 * @param {string}           title    The media item's title.
 * @param {string}           filename The file name.
 * @param {number|undefined} bytes    The size in bytes, when known.
 * @return {string} The link text.
 */
function linkText( title, filename, bytes ) {
	const name = title && title.trim() !== '' ? title : filename;
	const known = typeof bytes === 'number' && bytes >= 0;
	return name + ( known ? ' (PDF, ' + sizeFormat( bytes ) + ')' : ' (PDF)' );
}

/**
 * Whether a height is one the server accepts (ViewerSettings::normalise_height).
 *
 * @param {string} value For example "600px" or "80vh".
 * @return {boolean} Whether it is allowed.
 */
function heightAllowed( value ) {
	const match = /^(\d+)(px|vh)$/.exec( String( value ) );
	if ( ! match ) {
		return false;
	}
	const number = Number( match[ 1 ] );
	const [ min, max ] = match[ 2 ] === 'px' ? [ 200, 3000 ] : [ 20, 100 ];
	return number >= min && number <= max;
}

return { sizeFormat, linkText, heightAllowed };
} )();
const { heightAllowed, linkText } = values;
const edit = ( function () {
const { createElement: el, Fragment, useState } = wp.element;
const { __, sprintf } = wp.i18n;
const {
	InspectorControls,
	MediaPlaceholder,
	MediaReplaceFlow,
	useBlockProps,
} = wp.blockEditor;
const { PanelBody, SelectControl, TextControl } = wp.components;
const { useSelect } = wp.data;
const coreStore = wp.coreData.store;

const TYPES = [ 'application/pdf' ];

const flagValue = ( value ) => ( value === undefined ? '' : value ? 'show' : 'hide' );
const flagFrom = ( value ) => ( value === '' ? undefined : value === 'show' );

function sameSite( url ) {
	const data = window.perfpdfEditor || {};
	try {
		const parsed = new URL( url );
		return parsed.hostname === data.siteHost && String( parsed.port ) === String( data.sitePort || '' );
	} catch ( e ) {
		return false;
	}
}

function hostOf( url ) {
	try {
		return new URL( url ).host;
	} catch ( e ) {
		return url;
	}
}

function flagControl( label, value, onChange ) {
	return el( SelectControl, {
		label,
		value: flagValue( value ),
		options: [
			{ label: __( 'Use site default', 'performant-pdf-viewer' ), value: '' },
			{ label: __( 'Show', 'performant-pdf-viewer' ), value: 'show' },
			{ label: __( 'Hide', 'performant-pdf-viewer' ), value: 'hide' },
		],
		help: __(
			"Hiding the button doesn't stop anyone saving the PDF: their browser receives the whole file to show it, and the link under the viewer opens it.",
			'performant-pdf-viewer'
		),
		onChange: ( next ) => onChange( flagFrom( next ) ),
		__nextHasNoMarginBottom: true,
	} );
}

function HeightControl( { height, setAttributes } ) {
	const match = /^(\d+)(px|vh)$/.exec( height || '' );
	const [ number, setNumber ] = useState( match ? match[ 1 ] : '' );
	const [ unit, setUnit ] = useState( match ? match[ 2 ] : 'px' );
	const [ custom, setCustom ] = useState( !! height );
	const [ invalid, setInvalid ] = useState( false );

	const change = ( nextNumber, nextUnit ) => {
		const value = nextNumber + nextUnit;
		if ( heightAllowed( value ) ) {
			setInvalid( false );
			setNumber( nextNumber );
			setUnit( nextUnit );
			setAttributes( { height: value } );
		} else {
			// Keep the earlier value, saved and shown.
			setInvalid( true );
		}
	};

	return el(
		Fragment,
		null,
		el( SelectControl, {
			label: __( 'Height', 'performant-pdf-viewer' ),
			value: custom ? 'custom' : '',
			options: [
				{ label: __( 'Use site default', 'performant-pdf-viewer' ), value: '' },
				{ label: __( 'Custom', 'performant-pdf-viewer' ), value: 'custom' },
			],
			onChange: ( next ) => {
				setCustom( next === 'custom' );
				setInvalid( false );
				if ( next === '' ) {
					setAttributes( { height: undefined } );
				}
			},
			__nextHasNoMarginBottom: true,
		} ),
		custom &&
			el( TextControl, {
				label: __( 'Height value', 'performant-pdf-viewer' ),
				type: 'number',
				value: number,
				onChange: ( next ) => change( next, unit ),
				help: invalid
					? __( 'Enter a height from 200px to 3000px, or from 20vh to 100vh.', 'performant-pdf-viewer' )
					: undefined,
				__nextHasNoMarginBottom: true,
			} ),
		custom &&
			el( SelectControl, {
				label: __( 'Unit', 'performant-pdf-viewer' ),
				value: unit,
				options: [
					{ label: 'px', value: 'px' },
					{ label: 'vh', value: 'vh' },
				],
				onChange: ( next ) => change( number, next ),
				__nextHasNoMarginBottom: true,
			} )
	);
}

function Edit( { attributes, setAttributes } ) {
	const { id, url, text, layout, height, page, download, print } = attributes;
	const blockProps = useBlockProps();
	const media = useSelect(
		( select ) => {
			if ( ! id ) {
				return { loaded: false };
			}
			const core = select( coreStore );
			const record = core.getMedia( id );
			const done = core.hasFinishedResolution( 'getMedia', [ id ] );
			return { loaded: done, record };
		},
		[ id ]
	);

	const onSelect = ( item ) => {
		if ( ! item || ! item.id ) {
			return;
		}
		const url_ = item.source_url || item.url;
		const bytes = item.media_details?.filesize;
		const filename = ( url_ || '' ).split( '/' ).pop();
		const title = typeof item.title === 'object' ? item.title.raw || item.title.rendered : item.title;
		setAttributes( { id: item.id, url: url_, text: linkText( title, filename, bytes ) } );
	};

	if ( ! id ) {
		return el(
			'div',
			blockProps,
			el( MediaPlaceholder, {
				icon: 'media-document',
				labels: { title: __( 'PDF Viewer', 'performant-pdf-viewer' ) },
				allowedTypes: TYPES,
				accept: 'application/pdf',
				multiple: false,
				onSelect,
			} )
		);
	}

	const missing = media.loaded && ( ! media.record || media.record.mime_type !== 'application/pdf' );
	let body;
	if ( missing ) {
		body = el( 'p', null, __( 'This PDF is no longer in the Media Library. Choose another file.', 'performant-pdf-viewer' ) );
	} else if ( ! sameSite( url ) ) {
		body = el(
			'p',
			null,
			sprintf(
				/* translators: %s: the host the PDF is served from. */
				__( "This PDF is served from %s, so it shows as a link. The viewer opens files from this site's own address only.", 'performant-pdf-viewer' ),
				hostOf( url )
			)
		);
	} else {
		body = el( 'p', null, text );
	}

	return el(
		Fragment,
		null,
		el(
			InspectorControls,
			null,
			el(
				PanelBody,
				{ title: __( 'PDF', 'performant-pdf-viewer' ) },
				el( 'p', null, text ),
				el( MediaReplaceFlow, {
					name: __( 'Replace', 'performant-pdf-viewer' ),
					mediaId: id,
					mediaURL: url,
					allowedTypes: TYPES,
					accept: 'application/pdf',
					onSelect,
				} ),
				el( SelectControl, {
					label: __( 'Layout', 'performant-pdf-viewer' ),
					value: layout || '',
					options: [
						{ label: __( 'Use site default', 'performant-pdf-viewer' ), value: '' },
						{ label: __( 'Continuous scroll', 'performant-pdf-viewer' ), value: 'scroll' },
						{ label: __( 'One page at a time', 'performant-pdf-viewer' ), value: 'page' },
					],
					onChange: ( next ) => setAttributes( { layout: next || undefined } ),
					__nextHasNoMarginBottom: true,
				} ),
				el( HeightControl, { height, setAttributes } ),
				el( TextControl, {
					label: __( 'Start page', 'performant-pdf-viewer' ),
					type: 'number',
					min: 1,
					value: page === undefined ? '' : String( page ),
					onChange: ( next ) => {
						const n = parseInt( next, 10 );
						setAttributes( { page: n >= 1 ? n : undefined } );
					},
					__nextHasNoMarginBottom: true,
				} ),
				flagControl( __( 'Download button', 'performant-pdf-viewer' ), download, ( v ) => setAttributes( { download: v } ) ),
				flagControl( __( 'Print button', 'performant-pdf-viewer' ), print, ( v ) => setAttributes( { print: v } ) )
			)
		),
		el( 'div', blockProps, body )
	);
}

return Edit;
} )();
const save = ( function () {
const { createElement } = wp.element;
const { useBlockProps } = wp.blockEditor;

/**
 * The saved markup is the plain link only (SPEC F1); the front end is rendered by PHP.
 *
 * @param {Object} props            Block props.
 * @param {Object} props.attributes The block's attributes.
 */
function save( { attributes } ) {
	const { url, text } = attributes;
	return createElement(
		'figure',
		useBlockProps.save(),
		createElement( 'a', { href: url }, text )
	);
}

return save;
} )();
const { registerBlockType } = wp.blocks;

registerBlockType( metadata.name, {
	...metadata,
	edit,
	save,
	// Old markup stays valid here when save.js changes (STANDARDS N7).
	deprecated: [],
} );

} )();
