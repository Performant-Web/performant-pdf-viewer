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
// Returns { release } which frees the picture (canvas size 0, removed) and stops a drawing in progress.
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
	( async () => {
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
	return { release };
}

const fill = ( text, ...values ) => {
	let next = 0;
	return String( text ).replace( /%(?:(\d)\$)?d/g, ( m, position ) =>
		String( values[ position ? position - 1 : next++ ] )
	);
};

// panel: the element toolbar.js made; goTo( n ) goes to a page and announces it.
export function createSidebar( {
	panel,
	pdf,
	labels,
	goTo,
	eventBus,
	current,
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
	panel.append( header, list );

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
