/* eslint-disable import/no-unresolved, import/no-extraneous-dependencies -- WordPress loads the @wordpress/* packages (the build maps them to wp.* globals), so they aren't npm dependencies. */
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
import { heightAllowed, linkText, sizeInBytes } from './values';
import Preview, { effectiveSettings } from './preview';

const TYPES = [ 'application/pdf' ];

const flagValue = ( value ) => {
	if ( value === undefined ) {
		return '';
	}
	return value ? 'show' : 'hide';
};
const flagFrom = ( value ) => ( value === '' ? undefined : value === 'show' );

function sameSite( url ) {
	const data = window.perfpdfEditor || {};
	try {
		const parsed = new URL( url );
		return (
			parsed.hostname === data.siteHost &&
			String( parsed.port ) === String( data.sitePort || '' )
		);
	} catch {
		return false;
	}
}

function hostOf( url ) {
	try {
		return new URL( url ).host;
	} catch {
		return url;
	}
}

function replaceFlow( id, url, onSelect ) {
	return el( MediaReplaceFlow, {
		name: __( 'Replace', 'performant-pdf-viewer' ),
		mediaId: id,
		mediaURL: url,
		allowedTypes: TYPES,
		accept: 'application/pdf',
		onSelect,
	} );
}

function flagControl( label, value, onChange ) {
	return el( SelectControl, {
		label,
		value: flagValue( value ),
		options: [
			{
				label: __( 'Use site default', 'performant-pdf-viewer' ),
				value: '',
			},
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

function choiceControl( label, value, choices, onChange ) {
	return el( SelectControl, {
		label,
		value: value || '',
		options: [
			{
				label: __( 'Use site default', 'performant-pdf-viewer' ),
				value: '',
			},
			...choices,
		],
		onChange: ( next ) => onChange( next || undefined ),
		__nextHasNoMarginBottom: true,
	} );
}

function splitHeight( height ) {
	const match = /^(\d+)(px|vh)$/.exec( height || '' );
	return match ? [ match[ 1 ], match[ 2 ] ] : [ '', 'px' ];
}

function HeightControl( { height, setAttributes } ) {
	const [ number, setNumber ] = useState( splitHeight( height )[ 0 ] );
	const [ unit, setUnit ] = useState( splitHeight( height )[ 1 ] );
	const [ custom, setCustom ] = useState( !! height );
	const [ invalid, setInvalid ] = useState( false );

	// The typed value is kept while typing ("2" on the way to "200"), but only an
	// allowed height is saved. Leaving the field puts the saved value back.
	const change = ( nextNumber, nextUnit ) => {
		setNumber( nextNumber );
		setUnit( nextUnit );
		const value = nextNumber + nextUnit;
		const allowed = heightAllowed( value );
		setInvalid( ! allowed );
		if ( allowed ) {
			setAttributes( { height: value } );
		}
	};
	const restore = () => {
		if ( invalid ) {
			const [ savedNumber, savedUnit ] = splitHeight( height );
			setNumber( savedNumber );
			setUnit( savedUnit );
		}
	};

	return el(
		Fragment,
		null,
		el( SelectControl, {
			label: __( 'Height', 'performant-pdf-viewer' ),
			value: custom ? 'custom' : '',
			options: [
				{
					label: __( 'Use site default', 'performant-pdf-viewer' ),
					value: '',
				},
				{
					label: __( 'Custom', 'performant-pdf-viewer' ),
					value: 'custom',
				},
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
				onBlur: restore,
				help: invalid
					? __(
							'Enter a height from 200px to 3000px, or from 20vh to 100vh.',
							'performant-pdf-viewer'
						)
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
				onBlur: restore,
				__nextHasNoMarginBottom: true,
			} )
	);
}

export default function Edit( { attributes, setAttributes } ) {
	const {
		id,
		url,
		text,
		layout,
		height,
		page,
		download,
		print,
		toolbar,
		toolbar_show: toolbarShow,
		sidebar,
		display,
	} = attributes;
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
		const bytes = sizeInBytes( item );
		const filename = ( url_ || '' ).split( '/' ).pop();
		const title =
			typeof item.title === 'object'
				? item.title.raw || item.title.rendered
				: item.title;
		setAttributes( {
			id: item.id,
			url: url_,
			text: linkText( title, filename, bytes ),
		} );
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

	const missing =
		media.loaded &&
		( ! media.record || media.record.mime_type !== 'application/pdf' );
	let body;
	if ( missing ) {
		body = el(
			Fragment,
			null,
			el(
				'p',
				null,
				__(
					'This PDF is no longer in the Media Library. Choose another file.',
					'performant-pdf-viewer'
				)
			),
			replaceFlow( id, url, onSelect )
		);
	} else if ( ! sameSite( url ) ) {
		body = el(
			'p',
			null,
			sprintf(
				/* translators: %s: the host the PDF is served from. */
				__(
					"This PDF is served from %s, so it shows as a link. The viewer opens files from this site's own address only.",
					'performant-pdf-viewer'
				),
				hostOf( url )
			)
		);
	} else {
		body = el( Preview, {
			settings: effectiveSettings(
				{
					url,
					layout,
					height,
					page,
					download,
					print,
					toolbar,
					toolbar_show: toolbarShow,
					sidebar,
					display,
				},
				( window.perfpdfEditor || {} ).defaults || {},
				text
			),
		} );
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
				replaceFlow( id, url, onSelect ),
				el( SelectControl, {
					label: __( 'Layout', 'performant-pdf-viewer' ),
					value: layout || '',
					options: [
						{
							label: __(
								'Use site default',
								'performant-pdf-viewer'
							),
							value: '',
						},
						{
							label: __(
								'Continuous scroll',
								'performant-pdf-viewer'
							),
							value: 'scroll',
						},
						{
							label: __(
								'One page at a time',
								'performant-pdf-viewer'
							),
							value: 'page',
						},
					],
					onChange: ( next ) =>
						setAttributes( { layout: next || undefined } ),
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
				flagControl(
					__( 'Download button', 'performant-pdf-viewer' ),
					download,
					( v ) => setAttributes( { download: v } )
				),
				flagControl(
					__( 'Print button', 'performant-pdf-viewer' ),
					print,
					( v ) => setAttributes( { print: v } )
				),
				choiceControl(
					__( 'Toolbar position', 'performant-pdf-viewer' ),
					toolbar,
					[
						{
							label: __( 'Top', 'performant-pdf-viewer' ),
							value: 'top',
						},
						{
							label: __( 'Bottom', 'performant-pdf-viewer' ),
							value: 'bottom',
						},
						{
							label: __( 'Both', 'performant-pdf-viewer' ),
							value: 'both',
						},
						{
							label: __( 'None', 'performant-pdf-viewer' ),
							value: 'none',
						},
					],
					( v ) => setAttributes( { toolbar: v } )
				),
				choiceControl(
					__( 'Toolbar visibility', 'performant-pdf-viewer' ),
					toolbarShow,
					[
						{
							label: __( 'Always shown', 'performant-pdf-viewer' ),
							value: 'always',
						},
						{
							label: __(
								'Show on hover or focus',
								'performant-pdf-viewer'
							),
							value: 'hover',
						},
					],
					( v ) => setAttributes( { toolbar_show: v } )
				),
				choiceControl(
					__( 'Sidebar', 'performant-pdf-viewer' ),
					sidebar,
					[
						{
							label: __(
								'Closed, with a button',
								'performant-pdf-viewer'
							),
							value: 'closed',
						},
						{
							label: __(
								'Open at the start',
								'performant-pdf-viewer'
							),
							value: 'open',
						},
						{
							label: __( 'No sidebar', 'performant-pdf-viewer' ),
							value: 'hide',
						},
					],
					( v ) => setAttributes( { sidebar: v } )
				),
				choiceControl(
					__( 'Display', 'performant-pdf-viewer' ),
					display,
					[
						{
							label: __( 'On the page', 'performant-pdf-viewer' ),
							value: 'inline',
						},
						{
							label: __( 'In a pop-up', 'performant-pdf-viewer' ),
							value: 'popup',
						},
					],
					( v ) => setAttributes( { display: v } )
				)
			)
		),
		el( 'div', blockProps, body )
	);
}
