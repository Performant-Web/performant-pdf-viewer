// The sidebar's Pages list (SPEC F8): one button per page with a small picture drawn by the page's own render().
// Plain ES module, shipped as written. Loaded only when the sidebar is first opened (toolbar.js).

// At most this many pictures exist at once, and none is wider than this many CSS pixels.
export const MAX_DRAWN = 20;
export const MAX_WIDTH = 160;

// The pages to release so that, with `page` added, at most `limit` are drawn: the ones farthest from `page`.
export function pickRelease( drawn, page, limit = MAX_DRAWN ) {
	const all = [ ...new Set( [ ...drawn, page ] ) ];
	const extra = all.length - limit;
	if ( extra <= 0 ) {
		return [];
	}
	return all
		.filter( ( n ) => n !== page )
		.sort( ( a, b ) => Math.abs( b - page ) - Math.abs( a - page ) )
		.slice( 0, extra );
}

// Puts aria-current="page" on the button of page `current` only. Buttons are indexed from page 1.
export function markCurrent( buttons, current ) {
	buttons.forEach( ( button, index ) => {
		if ( index + 1 === current ) {
			button.setAttribute( 'aria-current', 'page' );
		} else {
			button.removeAttribute( 'aria-current' );
		}
	} );
}

// Draws page `n` into a new canvas inside `button`. A page that can't be drawn leaves the empty named box.
// Returns { release, done }: release frees the picture (canvas size 0, removed) and stops a drawing in progress;
// done settles when the draw finishes or fails, and never rejects (tests await it instead of a timer).
export function drawThumbnail( button, pdf, n, env = globalThis ) {
	const state = { canvas: null, task: null, released: false };
	const release = () => {
		state.released = true;
		state.task?.cancel?.();
		if ( state.canvas ) {
			state.canvas.width = 0;
			state.canvas.height = 0;
			state.canvas.remove();
			state.canvas = null;
		}
	};
	const done = ( async () => {
		const page = await pdf.getPage( n );
		if ( state.released ) {
			return;
		}
		const width = Math.min( MAX_WIDTH, button.clientWidth || MAX_WIDTH );
		const ratio = Math.min( env.devicePixelRatio || 1, 2 );
		const first = page.getViewport( { scale: 1 } );
		const scale = width / first.width;
		const viewport = page.getViewport( { scale: scale * ratio } );
		const canvas = button.ownerDocument.createElement( 'canvas' );
		canvas.width = Math.floor( viewport.width );
		canvas.height = Math.floor( viewport.height );
		canvas.style.width = Math.floor( width ) + 'px';
		canvas.setAttribute( 'aria-hidden', 'true' );
		state.canvas = canvas;
		button.appendChild( canvas );
		state.task = page.render( {
			canvasContext: canvas.getContext( '2d' ),
			canvas,
			viewport,
		} );
		await state.task.promise;
	} )().catch( () => {
		// Whatever failed, the box with its name stays and nothing else stops.
		if ( ! state.released ) {
			release();
		}
	} );
	return { release, done };
}

const fill = ( text, ...values ) => {
	let next = 0;
	return String( text ).replace( /%(?:(\d)\$)?d/g, ( m, position ) =>
		String( values[ position ? position - 1 : next++ ] )
	);
};

// The web address schemes an outline entry may open: the ones PDF.js lets a link use (SPEC §13 v0.2).
const SCHEMES = [ 'http:', 'https:', 'ftp:', 'mailto:', 'tel:' ];

export function isAllowedUrl( url ) {
	try {
		return SCHEMES.includes( new URL( String( url ) ).protocol );
	} catch {
		return false;
	}
}

// The page (from 1) a destination goes to, or null. Named destinations are looked up in the document.
async function pageOf( pdf, dest ) {
	const explicit =
		typeof dest === 'string' ? await pdf.getDestination( dest ) : dest;
	const ref = Array.isArray( explicit ) ? explicit[ 0 ] : null;
	if ( Number.isInteger( ref ) ) {
		return ref + 1;
	}
	return ref ? ( await pdf.getPageIndex( ref ) ) + 1 : null;
}

// The outline as { title, page, url, items }, in its own order. page and url are null when not worked out.
export async function resolveOutline( pdf, items ) {
	return Promise.all(
		items.map( async ( item ) => {
			let page = null;
			if ( ! item.url && item.dest ) {
				page = await pageOf( pdf, item.dest ).catch( () => null );
			}
			return {
				title: String( item.title ?? '' ),
				page: page > 0 && page <= pdf.numPages ? page : null,
				url: item.url && isAllowedUrl( item.url ) ? item.url : null,
				items: await resolveOutline( pdf, item.items || [] ),
			};
		} )
	);
}

// Nested lists for a resolved outline. Names are text, never markup. goTo( n ) goes to a page.
export function renderOutline( nodes, document, { goTo, labels, linkTarget } ) {
	const ul = document.createElement( 'ul' );
	nodes.forEach( ( node ) => {
		const li = document.createElement( 'li' );
		let entry;
		if ( node.page ) {
			entry = document.createElement( 'button' );
			entry.type = 'button';
			entry.addEventListener( 'click', () => goTo( node.page ) );
		} else if ( node.url ) {
			entry = document.createElement( 'a' );
			entry.href = node.url;
			entry.rel = 'noopener noreferrer';
			if ( linkTarget !== 'same' ) {
				entry.target = '_blank';
			}
		} else {
			entry = document.createElement( 'span' );
		}
		entry.className = 'perfpdf__outline-entry';
		entry.textContent = node.title;
		li.appendChild( entry );
		if ( node.items.length ) {
			li.appendChild(
				renderOutline( node.items, document, {
					goTo,
					labels,
					linkTarget,
				} )
			);
		}
		ul.appendChild( li );
	} );
	return ul;
}

// Asked once, now, only to decide whether Contents is shown; the list is built on the first press.
export function wireContents( {
	pdf,
	tab,
	outline,
	showTab,
	document,
	render,
} ) {
	const asked = Promise.resolve().then( () => pdf.getOutline() );
	asked
		.then( ( items ) => {
			tab.hidden = ! items?.length;
		} )
		.catch( () => {} );
	let built = false;
	tab.addEventListener( 'click', async () => {
		if ( ! built ) {
			built = true;
			try {
				outline.appendChild(
					renderOutline(
						await resolveOutline( pdf, ( await asked ) || [] ),
						document,
						render
					)
				);
			} catch {
				// An outline that can't be read is no outline: the Pages list stays.
				built = false;
				tab.hidden = true;
				showTab( false );
				return;
			}
		}
		showTab( true );
	} );
}

// panel: the element toolbar.js made; goTo( n ) goes to a page and announces it.
export function createSidebar( {
	panel,
	pdf,
	labels,
	goTo,
	eventBus,
	current,
	linkTarget,
} ) {
	const document = panel.ownerDocument;
	const header = document.createElement( 'div' );
	header.className = 'perfpdf__sidebar-tabs';
	const pagesTab = document.createElement( 'button' );
	pagesTab.type = 'button';
	pagesTab.className = 'perfpdf__sidebar-tab';
	pagesTab.textContent = labels.pages;
	pagesTab.setAttribute( 'aria-pressed', 'true' );
	header.appendChild( pagesTab );
	const contentsTab = document.createElement( 'button' );
	contentsTab.type = 'button';
	contentsTab.className = 'perfpdf__sidebar-tab';
	contentsTab.textContent = labels.contents;
	contentsTab.setAttribute( 'aria-pressed', 'false' );
	contentsTab.hidden = true;
	header.appendChild( contentsTab );

	const list = document.createElement( 'div' );
	list.className = 'perfpdf__thumbs';
	const buttons = [];
	const drawn = new Map();
	for ( let n = 1; n <= pdf.numPages; n++ ) {
		const button = document.createElement( 'button' );
		button.type = 'button';
		button.className = 'perfpdf__thumb';
		button.setAttribute( 'aria-label', fill( labels.page, n ) );
		button.addEventListener( 'click', () => goTo( n ) );
		buttons.push( button );
		list.appendChild( button );
	}
	const outline = document.createElement( 'div' );
	outline.className = 'perfpdf__outline';
	outline.hidden = true;
	panel.append( header, list, outline );

	const showTab = ( contents ) => {
		list.hidden = contents;
		outline.hidden = ! contents;
		pagesTab.setAttribute( 'aria-pressed', String( ! contents ) );
		contentsTab.setAttribute( 'aria-pressed', String( contents ) );
	};
	pagesTab.addEventListener( 'click', () => showTab( false ) );
	wireContents( {
		pdf,
		tab: contentsTab,
		outline,
		showTab,
		document,
		render: { goTo, labels, linkTarget },
	} );

	const free = ( n ) => {
		drawn.get( n )?.release();
		drawn.delete( n );
	};
	const near = new globalThis.IntersectionObserver(
		( entries ) =>
			entries.forEach( ( { target, isIntersecting } ) => {
				const n = buttons.indexOf( target ) + 1;
				if ( ! isIntersecting ) {
					free( n );
				} else if ( ! drawn.has( n ) ) {
					pickRelease( [ ...drawn.keys() ], n ).forEach( free );
					drawn.set( n, drawThumbnail( target, pdf, n ) );
				}
			} ),
		{ root: list, rootMargin: '200px 0px' }
	);
	buttons.forEach( ( button ) => near.observe( button ) );

	const follow = ( n ) => {
		markCurrent( buttons, n );
		const button = buttons[ n - 1 ];
		if ( button.offsetTop < list.scrollTop ) {
			list.scrollTop = button.offsetTop;
		} else if (
			button.offsetTop + button.offsetHeight >
			list.scrollTop + list.clientHeight
		) {
			list.scrollTop =
				button.offsetTop + button.offsetHeight - list.clientHeight;
		}
	};
	eventBus.on( 'pagechanging', ( { pageNumber } ) => follow( pageNumber ) );
	follow( current );
	return { follow };
}
