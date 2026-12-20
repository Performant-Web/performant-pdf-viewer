import { createElement as el, Fragment, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	InspectorControls,
	MediaPlaceholder,
	MediaReplaceFlow,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl, TextControl } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { store as coreStore } from '@wordpress/core-data';
import { heightAllowed, linkText } from './values';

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

export default function Edit( { attributes, setAttributes } ) {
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
