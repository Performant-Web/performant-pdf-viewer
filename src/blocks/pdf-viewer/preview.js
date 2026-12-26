/* eslint-disable import/no-unresolved, import/no-extraneous-dependencies -- WordPress loads the @wordpress/* packages. */
import { createElement as el, useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

// The viewer module is imported once per editor session (SPEC §15.5).
let viewerPromise = null;

function loadViewer( loader ) {
	viewerPromise =
		viewerPromise ||
		import(
			/* webpackIgnore: true */ loader.base + loader.modules.viewer
		).catch( ( error ) => {
			viewerPromise = null;
			throw error;
		} );
	return viewerPromise;
}

const ERROR_STATES = [ 'error-password', 'error-library', 'error-load' ];

// The figure the page prints for state `waiting`, built in the canvas document.
function buildFigure( document, settings ) {
	const figure = document.createElement( 'figure' );
	figure.className = 'perfpdf perfpdf--js';
	figure.setAttribute( 'data-perfpdf-state', 'loading' );
	figure.setAttribute( 'data-perfpdf', JSON.stringify( settings ) );
	figure.style.setProperty( '--perfpdf-height', settings.height );
	const stage = document.createElement( 'div' );
	stage.className = 'perfpdf__stage';
	const link = document.createElement( 'p' );
	link.className = 'perfpdf__link';
	const anchor = document.createElement( 'a' );
	anchor.href = settings.url;
	anchor.textContent = settings.title;
	link.appendChild( anchor );
	figure.append( stage, link );
	return figure;
}

// The viewer's effective settings: the block's own values over the site defaults.
export function effectiveSettings( attributes, defaults, title ) {
	const pick = ( key, fallback ) =>
		attributes[ key ] === undefined ? fallback : attributes[ key ];
	return {
		url: attributes.url,
		title,
		layout: pick( 'layout', defaults.layout ),
		height: pick( 'height', defaults.height ),
		page: pick( 'page', 1 ),
		download: pick( 'download', defaults.download ),
		print: pick( 'print', defaults.print ),
		toolbar: pick( 'toolbar', defaults.toolbar ),
		toolbar_show: pick( 'toolbar_show', defaults.toolbar_show ),
		sidebar: pick( 'sidebar', defaults.sidebar ),
		display: pick( 'display', defaults.display ),
	};
}

function addEditorNote( figure ) {
	const stage = figure.querySelector( '.perfpdf__stage' );
	const state = figure.getAttribute( 'data-perfpdf-state' );
	if ( state === 'error-load' && stage ) {
		const note = figure.ownerDocument.createElement( 'p' );
		note.className = 'perfpdf-note';
		note.textContent = __(
			"Check that the file opens in your browser. A damaged or partly uploaded file can't be shown; upload it again.",
			'performant-pdf-viewer'
		);
		stage.appendChild( note );
	}
}

/**
 * The live preview: the real viewer, opened for the chosen PDF.
 *
 * @param {Object} props          Component props.
 * @param {Object} props.settings The viewer's effective settings.
 * @return {Object} The element.
 */
export default function Preview( { settings } ) {
	const host = useRef( null );
	const {
		url,
		title,
		layout,
		height,
		page,
		download,
		print,
		toolbar,
		toolbar_show: toolbarShow,
		sidebar,
		display,
	} = settings;

	useEffect( () => {
		const data = window.perfpdfEditor && window.perfpdfEditor.loader;
		if ( ! host.current || ! data ) {
			return undefined;
		}
		const figure = buildFigure( host.current.ownerDocument, {
			url,
			title,
			layout,
			height,
			page,
			download,
			print,
			toolbar,
			toolbar_show: toolbarShow,
			sidebar,
			display,
		} );
		host.current.appendChild( figure );
		let viewer = null;
		let gone = false;
		loadViewer( data )
			.then( ( module ) => {
				viewer = module;
				return gone ? null : module.open( figure, data );
			} )
			.catch( () => {
				figure.setAttribute( 'data-perfpdf-state', 'error-library' );
			} )
			.then( () => {
				if (
					! gone &&
					ERROR_STATES.includes(
						figure.getAttribute( 'data-perfpdf-state' )
					)
				) {
					if ( ! figure.querySelector( '[role="status"]' ) ) {
						const stage = figure.querySelector( '.perfpdf__stage' );
						const text = figure.ownerDocument.createElement( 'p' );
						text.setAttribute( 'role', 'status' );
						text.textContent = data.labels?.errorLibrary || '';
						stage.appendChild( text );
					}
					addEditorNote( figure );
				}
			} );
		return () => {
			gone = true;
			if ( viewer && viewer.close ) {
				viewer.close( figure );
			}
			figure.remove();
		};
	}, [
		url,
		title,
		layout,
		height,
		page,
		download,
		print,
		toolbar,
		toolbarShow,
		sidebar,
		display,
	] );

	return el(
		'div',
		null,
		el( 'div', { ref: host } ),
		display === 'popup' &&
			el(
				'p',
				null,
				__(
					'On the page this opens in a pop-up.',
					'performant-pdf-viewer'
				)
			)
	);
}
