// The viewer (SPEC F4 steps 2 to 4): opens a PDF with our own bundled PDF.js and shows its pages at Fit width.
// Plain ES module, shipped as written. The toolbar, search, download and print are in toolbar.js and print.js (F5).

// ---- Pure helpers (unit tested) ----

// The first page to show: the requested one, kept inside the document.
export function startPage( requested, count ) {
	const wanted = Number.isFinite( requested ) ? Math.floor( requested ) : 1;
	return Math.min( Math.max( 1, wanted ), Math.max( 1, count ) );
}

// What getDocument() gets, apart from the shared worker (SPEC F4 step 3, §15.2).
export function documentOptions( data, url ) {
	const folder = ( name ) =>
		( data.base + data.folders[ name ] ).replace( /\/?$/, '/' );
	const options = {
		url,
		isEvalSupported: false,
		disableRange: false,
		disableStream: true,
		disableAutoFetch: true,
		cMapUrl: folder( 'cmaps' ),
		cMapPacked: true,
		standardFontDataUrl: folder( 'standardFonts' ),
		enableXfa: false,
	};
	if ( data.folders.wasm ) {
		options.wasmUrl = folder( 'wasm' );
	}
	return options;
}

// "Loading… %d%%" or "PDF: %s" with the value put in.
function fill( text, value ) {
	return String( text ).replace( /%d(%%)?|%s/, ( match, percent ) =>
		percent ? value + '%' : value
	);
}

// ---- Our own copy of PDF.js, once per page (SPEC F4 "Our own copy only", §15.3) ----

let libraryPromise = null;
let workerPromise = null;
// One stylesheet link per document: the page's, and the block editor's canvas iframe (SPEC §15.5).
const styleDone = new WeakMap();
// What close() needs for each open figure.
const opened = new WeakMap();

const GLOBALS = globalThis;

function restore( name, had, before ) {
	try {
		if ( had ) {
			GLOBALS[ name ] = before;
		} else {
			delete GLOBALS[ name ];
		}
	} catch {
		// A global that cannot be changed stays as the page made it.
	}
}

function urlOf( data, key ) {
	if ( ! data.pdfjs || ! data.pdfjs[ key ] ) {
		throw new Error( 'missing ' + key );
	}
	return data.base + data.pdfjs[ key ];
}

// The library, then the viewer components. The components read `globalThis.pdfjsLib` while they load, and the
// library sets it itself, so the earlier value is kept aside before either import and put back after both.
function loadLibrary( data ) {
	libraryPromise =
		libraryPromise ||
		( async () => {
			const urls = [ 'library', 'viewer', 'worker' ].map( ( key ) =>
				urlOf( data, key )
			);
			const had = Object.hasOwn( GLOBALS, 'pdfjsLib' );
			const before = GLOBALS.pdfjsLib;
			let parts;
			try {
				const lib = await import( urls[ 0 ] );
				GLOBALS.pdfjsLib = lib;
				const viewer = await import( urls[ 1 ] );
				parts = { lib, viewer, workerUrl: urls[ 2 ] };
			} finally {
				restore( 'pdfjsLib', had, before );
			}
			return parts;
		} )();
	return libraryPromise;
}

function addStyle( document, data ) {
	if ( ! styleDone.has( document ) ) {
		styleDone.set(
			document,
			new Promise( ( resolve ) => {
				const link = document.createElement( 'link' );
				link.rel = 'stylesheet';
				link.href = urlOf( data, 'viewerCss' );
				link.addEventListener( 'load', resolve );
				link.addEventListener( 'error', resolve );
				document.head.appendChild( link );
			} )
		);
	}
	return styleDone.get( document );
}

// Another copy's worker code on the page (`globalThis.pdfjsWorker.WorkerMessageHandler`) would make PDF.js run
// on the main thread, so it is hidden while we create the worker and open a document.
function withoutOtherWorker( fn ) {
	const had = Object.hasOwn( GLOBALS, 'pdfjsWorker' );
	const before = GLOBALS.pdfjsWorker;
	try {
		delete GLOBALS.pdfjsWorker;
	} catch {
		// Cannot be hidden; PDF.js still gets our worker as a port.
	}
	let result;
	try {
		result = fn();
	} finally {
		if ( had && GLOBALS.pdfjsWorker !== before ) {
			restore( 'pdfjsWorker', had, before );
		}
	}
	return result;
}

// One worker for every viewer on the page. `failed` rejects if the worker file cannot be started.
function sharedWorker( { lib, workerUrl } ) {
	workerPromise =
		workerPromise ||
		withoutOtherWorker( () => {
			const port = new GLOBALS.Worker( workerUrl, { type: 'module' } );
			const failed = new Promise( ( resolve, reject ) => {
				port.addEventListener( 'error', () =>
					reject( new Error( 'worker' ) )
				);
			} );
			failed.catch( () => {} );
			return { worker: new lib.PDFWorker( { port } ), failed };
		} );
	return workerPromise;
}

// ---- Strings PDF.js's page viewer needs, from our labels (no PDF.js locale file is loaded) ----

function makeL10n( labels, document ) {
	const apply = ( element ) => {
		const nodes = [
			element,
			...element.querySelectorAll( '[data-l10n-id]' ),
		];
		nodes.forEach( ( node ) => {
			if (
				node.getAttribute &&
				node.getAttribute( 'data-l10n-id' ) === 'pdfjs-page-landmark'
			) {
				const args = JSON.parse(
					node.getAttribute( 'data-l10n-args' )
				);
				node.setAttribute(
					'aria-label',
					fill( labels.page, args.page )
				);
			}
		} );
	};
	return {
		getLanguage: () => document.documentElement.lang || 'en-us',
		getDirection: () => document.dir || 'ltr',
		get: async () => '',
		translate: async ( element ) => apply( element ),
		translateOnce: async ( element ) => apply( element ),
		destroy: async () => {},
		pause: () => {},
		resume: () => {},
	};
}

// PDF.js's ScrollMode.PAGE.
const SCROLL_MODE_PAGE = 3;

// On a touch or small screen, checked when the viewer opens, a page's canvas is capped (2048 x 2048) and scaled up.
export function canvasCap( env ) {
	const small = Math.min( env.screen.width, env.screen.height ) < 768;
	const touch = env.matchMedia( '(pointer: coarse)' ).matches;
	return touch || small ? { maxCanvasPixels: 4194304 } : {};
}

// ---- Names for the PDF's own links (#84): a link with no text or label is reported by axe (link-name) ----

// PDF.js gives each link's element the id `pdfjs_internal_id_<annotation id>`.
const LINK_ID = 'pdfjs_internal_id_';

function hasName( link ) {
	return (
		link.textContent.trim() !== '' ||
		( link.getAttribute( 'aria-label' ) || '' ).trim() !== ''
	);
}

// The page a destination goes to, counted from 1. Named destinations are looked up in the document.
async function targetPage( pdf, dest ) {
	const explicit =
		typeof dest === 'string' ? await pdf.getDestination( dest ) : dest;
	const ref = Array.isArray( explicit ) ? explicit[ 0 ] : null;
	if ( Number.isInteger( ref ) ) {
		return ref + 1;
	}
	return ref ? ( await pdf.getPageIndex( ref ) ) + 1 : null;
}

// A link to a page of this PDF is named by the page label ("Page 7"); a link to a web address by that address.
async function nameOf( link, annotation, pdf, labels ) {
	if ( annotation.url ) {
		return link.getAttribute( 'href' ) || annotation.url;
	}
	if ( annotation.dest && labels.page ) {
		const page = await targetPage( pdf, annotation.dest );
		return page ? fill( labels.page, page ) : null;
	}
	return null;
}

// Gives each unnamed link of one drawn annotation layer a name. A link it cannot name is left as PDF.js draws it.
async function nameLinks( source, pdf, labels ) {
	const links = [
		...source.div.querySelectorAll( `[id^="${ LINK_ID }"]` ),
	].filter( ( link ) => link.localName === 'a' && ! hasName( link ) );
	if ( links.length === 0 ) {
		return;
	}
	const annotations = await source.pdfPage.getAnnotations();
	for ( const link of links ) {
		const annotation = annotations.find(
			( item ) => LINK_ID + item.id === link.id
		);
		const name =
			annotation && ( await nameOf( link, annotation, pdf, labels ) );
		if ( name ) {
			link.setAttribute( 'aria-label', name );
		}
	}
}

// ---- One viewer ----

/**
 * Shrink the scale so the widest page known so far fits the pages area. PDF.js fits the current page
 * (40 px less than the area); with lazy loading it knows a page's size only once it is drawn.
 *
 * @param {Object}  viewer The PDF.js page viewer.
 * @param {Element} pages  The pages area.
 */
function fitWidest( viewer, pages ) {
	let widest = 0;
	for ( let i = 0; i < viewer.pagesCount; i++ ) {
		widest = Math.max( widest, viewer.getPageView( i ).width );
	}
	// A little less than the area, so the widest page never touches the scrollbar.
	const room = pages.clientWidth - 30;
	if ( widest > room && room > 0 ) {
		viewer.currentScale = ( viewer.currentScale * room ) / widest;
	}
}

function say( stage, text ) {
	let status = stage.querySelector( '[role="status"]' );
	if ( ! status ) {
		status = stage.ownerDocument.createElement( 'p' );
		status.setAttribute( 'role', 'status' );
		stage.appendChild( status );
	}
	status.textContent = text || '';
}

function fail( figure, state, text ) {
	const stage = figure.querySelector( '.perfpdf__stage' );
	figure.setAttribute( 'data-perfpdf-state', state );
	stage.querySelector( '.perfpdf__pages' )?.remove();
	say( stage, text );
}

async function show( figure, data, parts ) {
	const { lib, viewer: components } = parts;
	const document = figure.ownerDocument;
	const stage = figure.querySelector( '.perfpdf__stage' );
	const labels = data.labels || {};
	const settings = JSON.parse( figure.getAttribute( 'data-perfpdf' ) );
	const { worker, failed } = await sharedWorker( parts );

	const pages = document.createElement( 'div' );
	pages.className = 'perfpdf__pages';
	pages.appendChild( document.createElement( 'div' ) ).className =
		'pdfViewer';
	stage.appendChild( pages );

	const task = withoutOtherWorker( () =>
		lib.getDocument( {
			...documentOptions( data, settings.url ),
			worker,
		} )
	);
	task.promise.catch( () => {} );
	// PDF.js calls this for a first request and again after each wrong password (SPEC §15.6).
	const noForm = new Promise( ( resolve, reject ) => {
		task.onPassword = ( update, code ) => {
			import( data.base + ( data.modules.password || 'password.js' ) )
				.then( ( form ) =>
					form.askPassword( figure, labels, code === 2, update )
				)
				.catch( reject );
		};
	} );
	task.onProgress = ( { loaded, total } ) => {
		if ( total > 0 && labels.loadingPercent ) {
			say(
				stage,
				fill(
					labels.loadingPercent,
					Math.floor( ( loaded / total ) * 100 )
				)
			);
		}
	};
	const pdf = await Promise.race( [ task.promise, failed, noForm ] );

	const l10n = makeL10n( labels, document );
	const eventBus = new components.EventBus();
	const linkService = new components.PDFLinkService( {
		eventBus,
		// PDF.js's LinkTarget: BLANK is 2, SELF is 1.
		externalLinkTarget: data.linkTarget === 'same' ? 1 : 2,
		externalLinkRel: 'noopener noreferrer',
	} );
	const findController = new components.PDFFindController( {
		linkService,
		eventBus,
	} );
	const viewer = new components.PDFViewer( {
		container: pages,
		eventBus,
		linkService,
		findController,
		l10n,
		textLayerMode: 1,
		annotationMode: lib.AnnotationMode.ENABLE,
		scriptingManager: null,
		...canvasCap( GLOBALS ),
	} );
	linkService.setViewer( viewer );

	// One scale for every page: Fit width fits the widest page, not only the current one. This file keeps
	// the choice itself, as the scale PDF.js reports back is a number once the widest page sets it.
	let choice = 'page-width';
	const zoom = {
		get: () => choice,
		set: ( value ) => {
			choice = String( value );
			viewer.currentScaleValue = choice;
			if ( choice === 'page-width' ) {
				fitWidest( viewer, pages );
			}
		},
	};
	// The autofetch is off, so a page's size is known once it is drawn: check each one.
	// Until the visitor scrolls, drawing pages can grow the document after the first scroll was clamped
	// to a shorter one, so the start page is set at the top again (SPEC §12, #157).
	let anchor = null;
	const release = () => {
		anchor = null;
	};
	for ( const type of [ 'wheel', 'touchstart', 'pointerdown', 'keydown' ] ) {
		pages.addEventListener( type, release, { passive: true } );
	}
	// Setting the page again scrolls to it, so do it only when the start page has moved off the top.
	const startMoved = () => {
		const area = pages.getBoundingClientRect();
		const top = viewer
			.getPageView( anchor - 1 )
			.div.getBoundingClientRect().top;
		const atEnd =
			pages.scrollTop >= pages.scrollHeight - pages.clientHeight - 1;
		return ! atEnd && Math.abs( top - area.top ) > 1;
	};
	const keepStart = () => {
		if (
			anchor !== null &&
			viewer.currentPageNumber === anchor &&
			startMoved()
		) {
			viewer.currentPageNumber = anchor;
		}
	};
	eventBus.on( 'pagerendered', () => {
		if ( choice === 'page-width' ) {
			fitWidest( viewer, pages );
		}
		keepStart();
	} );

	// Fit width until the toolbar lets the visitor choose; a Fit choice is worked out again on a width change.
	eventBus.on( 'pagesinit', () => {
		if ( settings.layout === 'page' ) {
			viewer.scrollMode = SCROLL_MODE_PAGE;
		}
		zoom.set( 'page-width' );
		for ( let i = 0; i < pdf.numPages; i++ ) {
			l10n.translateOnce( viewer.getPageView( i ).div );
		}
		anchor = startPage( settings.page, pdf.numPages );
		viewer.currentPageNumber = anchor;
	} );
	// Each time PDF.js draws a page's links, they get their names (#84); a failure leaves them as PDF.js drew them.
	eventBus.on( 'annotationlayerrendered', ( { source } ) => {
		nameLinks( source, pdf, labels ).catch( () => {} );
	} );
	// PDF.js makes each text layer a tab stop; Tab goes from the Pages area to the next element instead.
	eventBus.on( 'textlayerrendered', ( { source } ) => {
		source.textLayer?.div?.removeAttribute( 'tabindex' );
	} );
	const observer = new GLOBALS.ResizeObserver( () => {
		if (
			viewer.pdfDocument &&
			( choice === 'page-width' || choice === 'page-fit' )
		) {
			zoom.set( choice );
			keepStart();
		}
	} );
	// The pages area, not the stage: the bars take part of the stage, and Fit page needs what is left.
	observer.observe( pages );
	opened.set( figure, () => {
		observer.disconnect();
		viewer.cleanup();
		task.destroy();
	} );

	viewer.setDocument( pdf );
	linkService.setDocument( pdf, null );
	await Promise.race( [ viewer.onePageRendered, failed ] );

	const toolbarModule = await import(
		data.base + ( data.modules.toolbar || 'toolbar.js' )
	);
	toolbarModule.buildToolbar(
		figure,
		{ pdfViewer: viewer, eventBus, pages, count: pdf.numPages, zoom, pdf },
		labels,
		{
			layout: settings.layout,
			url: settings.url,
			printModule: data.base + ( data.modules.print || 'print.js' ),
			download: settings.download !== false,
			print: settings.print !== false,
			toolbar: settings.toolbar,
			toolbarShow: settings.toolbar_show,
			sidebar: settings.sidebar,
			linkTarget: data.linkTarget,
			sidebarModule: data.base + ( data.modules.sidebar || 'sidebar.js' ),
			fullscreenModule:
				data.base + ( data.modules.fullscreen || 'fullscreen.js' ),
		}
	);

	keepStart();
	figure.setAttribute( 'data-perfpdf-state', 'ready' );
	figure.setAttribute( 'role', 'region' );
	figure.setAttribute(
		'aria-label',
		fill( labels.region || '%s', settings.title )
	);
	say( stage, '' );
}

// The loader's contract: resolves when the viewer has settled, and never rejects.
export async function open( figure, data ) {
	let parts;
	try {
		parts = await loadLibrary( data );
		await addStyle( figure.ownerDocument, data );
	} catch {
		fail(
			figure,
			'error-library',
			data.labels && data.labels.errorLibrary
		);
		return;
	}
	try {
		await show( figure, data, parts );
	} catch {
		fail( figure, 'error-load', data.labels && data.labels.errorLoad );
	}
}

// Ends one viewer: stops its observer and frees its document (the block editor's preview, SPEC §15.5).
export function close( figure ) {
	const end = opened.get( figure );
	opened.delete( figure );
	if ( end ) {
		try {
			end();
		} catch {
			// The figure is being thrown away; a failed cleanup changes nothing for the visitor.
		}
	}
}
