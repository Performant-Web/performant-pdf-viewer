// The toolbar (SPEC F5): page and zoom controls, the live region and the Pages area's label.
// Plain ES module, shipped as written. Search, Download, Print and Full screen add their controls through addControl().

export const ZOOM_STEPS = [ 50, 75, 100, 125, 150, 200, 300 ];

// ---- Pure helpers (unit tested) ----

// The next zoom step in a direction (1 or -1) from a scale (1 = 100%), or null at the end of the steps.
export function zoomStep( scale, direction ) {
	const percent = scale * 100;
	if ( direction > 0 ) {
		return ZOOM_STEPS.find( ( step ) => step > percent + 0.5 ) ?? null;
	}
	return (
		[ ...ZOOM_STEPS ].reverse().find( ( step ) => step < percent - 0.5 ) ??
		null
	);
}

// What a typed page number means: { page } inside 1 to count, else { message } with the range text.
export function pageRequest( text, count, rangeLabel ) {
	const value = String( text ).trim();
	const page = /^\d+$/.test( value ) ? Number( value ) : NaN;
	if ( page >= 1 && page <= count ) {
		return { page };
	}
	return { message: fill( rangeLabel, count ) };
}

// "of %d", "Page %1$d of %2$d" and "Enter a page from 1 to %d." with the values put in.
export function fill( text, ...values ) {
	let next = 0;
	return String( text ).replace( /%(?:(\d)\$)?d/g, ( match, position ) =>
		String( values[ position ? position - 1 : next++ ] )
	);
}

// "{i} of {n}" or "No matches" for PDF.js's { current, total } count; empty before any search.
export function matchText( count, labels ) {
	if ( ! count || ! count.total ) {
		return count ? labels.noMatches : '';
	}
	return fill( labels.matchCount, count.current, count.total );
}

// ---- The toolbar ----

function make( document, tag, attributes = {}, text ) {
	const element = document.createElement( tag );
	Object.entries( attributes ).forEach( ( [ key, value ] ) =>
		element.setAttribute( key, value )
	);
	if ( text !== undefined ) {
		element.textContent = text;
	}
	return element;
}

// viewer: { pdfViewer, eventBus, pages (the scroll container), count }.
export function buildToolbar( figure, viewer, labels, options = {} ) {
	const document = figure.ownerDocument;
	const stage = figure.querySelector( '.perfpdf__stage' );
	const { pdfViewer, eventBus, pages, count, zoom: zoomState } = viewer;

	const bar = make( document, 'div', {
		role: 'group',
		'aria-label': labels.controls,
		class: 'perfpdf__toolbar',
	} );
	const live = make( document, 'div', {
		'aria-live': 'polite',
		class: 'perfpdf__live',
	} );
	const announce = ( text ) => {
		live.textContent = '';
		live.textContent = text;
	};

	const button = ( name, label ) =>
		make( document, 'button', {
			type: 'button',
			class: 'perfpdf__button perfpdf__button--' + name,
			'aria-label': label,
		} );
	const previous = button( 'previous', labels.previousPage );
	const next = button( 'next', labels.nextPage );
	const field = make( document, 'input', {
		type: 'text',
		inputmode: 'numeric',
		class: 'perfpdf__page-field',
		'aria-label': labels.pageNumber,
	} );
	const total = make(
		document,
		'span',
		{ class: 'perfpdf__page-total' },
		fill( labels.pageOf, count )
	);
	const zoomOut = button( 'zoom-out', labels.zoomOut );
	const zoomIn = button( 'zoom-in', labels.zoomIn );
	const zoom = make( document, 'select', {
		class: 'perfpdf__zoom',
		'aria-label': labels.zoom,
	} );
	[
		[ 'page-width', labels.fitWidth ],
		[ 'page-fit', labels.fitPage ],
		...ZOOM_STEPS.map( ( step ) => [ String( step / 100 ), step + '%' ] ),
	].forEach( ( [ value, text ] ) =>
		zoom.appendChild( make( document, 'option', { value }, text ) )
	);

	const controls = new Map( [
		[ 'previous', previous ],
		[ 'next', next ],
		[ 'page', field ],
		[ 'total', total ],
		[ 'zoomOut', zoomOut ],
		[ 'zoomIn', zoomIn ],
		[ 'zoom', zoom ],
	] );
	controls.forEach( ( element ) => bar.appendChild( element ) );

	const sync = () => {
		const page = pdfViewer.currentPageNumber;
		if ( field.ownerDocument.activeElement !== field ) {
			field.value = String( page );
		}
		previous.disabled = page <= 1;
		next.disabled = page >= count;
		zoomOut.disabled = zoomStep( pdfViewer.currentScale, -1 ) === null;
		zoomIn.disabled = zoomStep( pdfViewer.currentScale, 1 ) === null;
		const preset = zoomState
			? zoomState.get()
			: String( pdfViewer.currentScaleValue );
		const known = Array.from( zoom.options ).some(
			( o ) => o.value === preset
		);
		zoom.value = known
			? preset
			: String( Math.round( pdfViewer.currentScale * 100 ) / 100 );
	};
	const turn = ( move ) => {
		move();
		sync();
		announce(
			fill( labels.pageAnnounce, pdfViewer.currentPageNumber, count )
		);
	};

	previous.addEventListener( 'click', () =>
		turn( () => pdfViewer.previousPage() )
	);
	next.addEventListener( 'click', () => turn( () => pdfViewer.nextPage() ) );
	field.addEventListener( 'keydown', ( event ) => {
		if ( event.key !== 'Enter' ) {
			return;
		}
		const request = pageRequest( field.value, count, labels.pageRange );
		if ( request.page ) {
			turn( () => {
				pdfViewer.currentPageNumber = request.page;
			} );
			return;
		}
		field.value = String( pdfViewer.currentPageNumber );
		announce( request.message );
	} );
	field.addEventListener( 'blur', sync );
	const setZoom = ( value ) => {
		if ( zoomState ) {
			zoomState.set( value );
		} else {
			pdfViewer.currentScaleValue = value;
		}
	};
	const zoomTo = ( step ) => {
		if ( step !== null ) {
			setZoom( String( step / 100 ) );
		}
	};
	zoomOut.addEventListener( 'click', () =>
		zoomTo( zoomStep( pdfViewer.currentScale, -1 ) )
	);
	zoomIn.addEventListener( 'click', () =>
		zoomTo( zoomStep( pdfViewer.currentScale, 1 ) )
	);
	zoom.addEventListener( 'change', () => {
		setZoom( zoom.value );
	} );
	eventBus.on( 'pagechanging', sync );
	eventBus.on( 'scalechanging', sync );

	// The zoom choice is hidden when the viewer is under 600 CSS pixels wide.
	new globalThis.ResizeObserver( () => {
		figure.classList.toggle( 'perfpdf--narrow', figure.clientWidth < 600 );
	} ).observe( figure );

	pages.setAttribute( 'tabindex', '0' );
	pages.setAttribute( 'aria-label', labels.pages );
	stage.insertBefore( bar, pages );
	stage.appendChild( live );
	// The pages area is placed absolutely (PDF.js needs that), so it starts below the toolbar, however many rows it has.
	new globalThis.ResizeObserver( () => {
		stage.style.setProperty( '--perfpdf-bar', bar.offsetHeight + 'px' );
	} ).observe( bar );
	sync();

	const add = ( name, element ) => {
		controls.set( name, element );
		bar.appendChild( element );
	};
	addSearch( { document, eventBus, labels, announce, figure, add } );

	addFileControls( { document, labels, announce, options, add } );
	addFullscreen( { document, labels, figure, options, add } );

	return {
		element: bar,
		announce,
		// Later controls go in at their place in the table's order, after the ones before them.
		addControl( name, element ) {
			controls.set( name, element );
			bar.appendChild( element );
		},
	};
}

// ---- Search (SPEC F5): PDF.js's find controller does the matching; this is the field, the buttons and the result ----

const SEARCH_PAUSE = 250;
// PDF.js's FindState.PENDING.
const FIND_PENDING = 3;

function addSearch( { document, eventBus, labels, announce, figure, add } ) {
	const search = searchParts( document, labels, {
		eventBus,
		announce,
		figure,
	} );
	add( 'searchButton', search.toggle );
	add( 'search', search.wrap );
	wireResults( search );
	wireField( search );
	wireToggle( search );
}

// The elements and the state the search pieces share: the timer and whether a search has been asked for.
function searchParts( document, labels, { eventBus, announce, figure } ) {
	return {
		...searchElements( document, labels ),
		labels,
		eventBus,
		announce,
		figure,
		timer: null,
		spoken: false,
	};
}

function searchElements( document, labels ) {
	const wrap = make( document, 'span', { class: 'perfpdf__search' } );
	const toggle = make( document, 'button', {
		type: 'button',
		class: 'perfpdf__button perfpdf__button--search',
		'aria-label': labels.search,
		'aria-expanded': 'false',
	} );
	const field = make( document, 'input', {
		type: 'text',
		class: 'perfpdf__search-field',
		'aria-label': labels.searchField,
	} );
	const arrow = ( name, label ) =>
		make( document, 'button', {
			type: 'button',
			class: 'perfpdf__button perfpdf__button--' + name,
			'aria-label': label,
			disabled: '',
		} );
	const before = arrow( 'previous-match', labels.previousMatch );
	const after = arrow( 'next-match', labels.nextMatch );
	const result = make( document, 'span', {
		class: 'perfpdf__search-result',
	} );
	[ field, before, after, result ].forEach( ( el ) =>
		wrap.appendChild( el )
	);

	return { wrap, toggle, field, before, after, result };
}

// Asks PDF.js's find controller for a match; the query is only the field's text, nothing is stored (SPEC §6.3).
function find( search, type, backwards = false ) {
	search.spoken = true;
	search.eventBus.dispatch( 'find', {
		source: search.wrap,
		type,
		query: search.field.value,
		caseSensitive: false,
		matchDiacritics: false,
		entireWord: false,
		highlightAll: true,
		findPrevious: backwards,
	} );
}

function clearSearch( search ) {
	clearTimeout( search.timer );
	search.spoken = false;
	search.field.value = '';
	search.result.textContent = '';
	search.before.disabled = true;
	search.after.disabled = true;
	search.eventBus.dispatch( 'findbarclose', { source: search.wrap } );
}

function setOpen( search, open ) {
	search.figure.classList.toggle( 'perfpdf--search-open', open );
	search.toggle.setAttribute( 'aria-expanded', String( open ) );
}

// Shows "{i} of {n}" or "No matches", and announces it only when the text changes.
function showResult( search, matchesCount ) {
	if ( ! search.spoken || ! search.field.value ) {
		return;
	}
	const text = matchText( matchesCount, search.labels );
	search.before.disabled = ! matchesCount.total;
	search.after.disabled = ! matchesCount.total;
	if ( text !== search.result.textContent ) {
		search.result.textContent = text;
		search.announce( text );
	}
}

function wireResults( search ) {
	search.eventBus.on( 'updatefindmatchescount', ( { matchesCount } ) =>
		showResult( search, matchesCount )
	);
	// While PDF.js is still searching, the count is not final yet, so wait for the next update.
	search.eventBus.on(
		'updatefindcontrolstate',
		( { matchesCount, state } ) => {
			if ( state !== FIND_PENDING ) {
				showResult( search, matchesCount );
			}
		}
	);
}

function wireField( search ) {
	const { field, before, after } = search;
	field.addEventListener( 'input', () => {
		clearTimeout( search.timer );
		if ( ! field.value ) {
			clearSearch( search );
			return;
		}
		// 'again' searches at once; the pause is ours, so PDF.js's own delay is not added.
		search.timer = setTimeout(
			() => find( search, 'again' ),
			SEARCH_PAUSE
		);
	} );
	field.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Enter' ) {
			event.preventDefault();
			if ( field.value ) {
				clearTimeout( search.timer );
				find( search, 'again', event.shiftKey );
			}
		} else if ( event.key === 'Escape' ) {
			onEscape( search, event );
		}
	} );
	before.addEventListener( 'click', () => find( search, 'again', true ) );
	after.addEventListener( 'click', () => find( search, 'again' ) );
}

// The first Escape clears the query; in the phone layout, an Escape in an empty field also closes the search.
function onEscape( search, event ) {
	const empty = ! search.field.value;
	if ( ! empty ) {
		// Tells Full screen's Escape that this one only cleared the search.
		event.preventDefault();
	}
	clearSearch( search );
	if ( empty && search.figure.classList.contains( 'perfpdf--narrow' ) ) {
		setOpen( search, false );
		search.toggle.focus();
	}
}

function wireToggle( search ) {
	search.toggle.addEventListener( 'click', () => {
		setOpen( search, true );
		search.field.focus();
	} );
}

// ---- Download and Print (SPEC F5): in the table's order, after Search; absent when the viewer's setting is off ----

function addFileControls( { document, labels, announce, options, add } ) {
	if ( options.download && options.url ) {
		const link = make( document, 'a', {
			class: 'perfpdf__button perfpdf__button--download',
			href: options.url,
			download: '',
			'aria-label': labels.download,
		} );
		add( 'download', link );
	}
	if ( options.print && options.url && options.printModule ) {
		const print = make( document, 'button', {
			type: 'button',
			class: 'perfpdf__button perfpdf__button--print',
			'aria-label': labels.print,
		} );
		print.addEventListener( 'click', async () => {
			const { printPdf } = await import( options.printModule );
			printPdf( options.url, () => announce( labels.printBlocked ) );
		} );
		add( 'print', print );
	}
}

// ---- Full screen (SPEC F5): last in the table's order; fullscreen.js is loaded on the first press ----

function addFullscreen( { document, labels, figure, options, add } ) {
	if ( ! options.fullscreenModule ) {
		return;
	}
	const button = make( document, 'button', {
		type: 'button',
		class: 'perfpdf__button perfpdf__button--fullscreen',
		'aria-label': labels.fullScreen,
		'aria-pressed': 'false',
		'data-label-off': labels.fullScreen,
		'data-label-on': labels.exitFullScreen,
	} );
	let api = null;
	let loading = false;
	button.addEventListener( 'click', async () => {
		if ( api ) {
			api.toggle();
		} else if ( ! loading ) {
			loading = true;
			const { createFullscreen } = await import(
				options.fullscreenModule
			);
			api = createFullscreen( figure, button );
			api.toggle();
		}
	} );
	add( 'fullscreen', button );
}
