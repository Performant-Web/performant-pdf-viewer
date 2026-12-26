// The loader (SPEC F4 steps 1 and 2): marks each waiting viewer, and loads viewer.js once one is near view.
// Plain ES module, shipped as written. It makes no request but the viewer.js import, and keeps nothing.

// One place for what the browser must have: the loader's own needs and those of the pinned PDF.js build (§15.1).
export const FEATURE_CHECKS = [
	{
		name: 'IntersectionObserver',
		test: ( win ) => 'IntersectionObserver' in win,
	},
	{ name: 'Worker', test: ( win ) => typeof win.Worker === 'function' },
	{
		name: 'Promise.withResolvers',
		test: ( win ) => typeof win.Promise?.withResolvers === 'function',
	},
	{
		name: 'structuredClone',
		test: ( win ) => typeof win.structuredClone === 'function',
	},
	{
		name: 'ReadableStream',
		test: ( win ) => typeof win.ReadableStream === 'function',
	},
	{
		name: 'AbortController',
		test: ( win ) => typeof win.AbortController === 'function',
	},
];

function readData( document ) {
	try {
		const data = JSON.parse(
			document.getElementById( 'wp-script-module-data-perfpdf-loader' )
				.textContent
		);
		return data && data.base && data.modules && data.modules.viewer
			? data
			: null;
	} catch {
		return null;
	}
}

// Put a message in the stage's role=status element, making it if needed.
function say( document, figure, text ) {
	const stage = figure.querySelector( '.perfpdf__stage' );
	if ( ! stage ) {
		return;
	}
	let status = stage.querySelector( '[role="status"]' );
	if ( ! status ) {
		status = document.createElement( 'p' );
		status.setAttribute( 'role', 'status' );
		stage.appendChild( status );
	}
	status.textContent = text || '';
}

// State 11: unhide each pop-up button when the browser can show a dialog; a click loads popup.js once.
// If that file can't load, the button hides again and the plain link stays the way to the file.
function startPopups( document, win, importer ) {
	const buttons = Array.from(
		document.querySelectorAll(
			'figure.perfpdf[data-perfpdf-state="popup"]'
		)
	)
		.map( ( figure ) => [ figure, figure.querySelector( 'button' ) ] )
		.filter( ( pair ) => pair[ 1 ] );
	const data = buttons.length && readData( document );
	if (
		! data ||
		! data.modules.popup ||
		typeof win.HTMLDialogElement?.prototype?.showModal !== 'function' ||
		! FEATURE_CHECKS.every( ( check ) => check.test( win ) )
	) {
		return;
	}
	let popup;
	buttons.forEach( ( [ figure, button ] ) => {
		button.hidden = false;
		button.addEventListener( 'click', () => {
			popup = popup || importer( data.base + data.modules.popup );
			popup
				.then( ( mod ) => mod.open( button, figure, data ) )
				.catch( () => {
					button.hidden = true;
				} );
		} );
	} );
}

export function start( {
	document = globalThis.document,
	IntersectionObserver = globalThis.IntersectionObserver,
	importer = ( url ) => import( url ),
	win = globalThis,
} = {} ) {
	startPopups( document, win, importer );
	const figures = Array.from(
		document.querySelectorAll(
			'figure.perfpdf[data-perfpdf-state="waiting"]'
		)
	);
	if ( ! figures.length ) {
		return;
	}
	const data = readData( document );
	const fail = ( figure ) => {
		figure.setAttribute( 'data-perfpdf-state', 'error-library' );
		say(
			document,
			figure,
			data && data.labels && data.labels.errorLibrary
		);
	};

	figures.forEach( ( figure ) => figure.classList.add( 'perfpdf--js' ) );
	if ( ! data || ! FEATURE_CHECKS.every( ( check ) => check.test( win ) ) ) {
		figures.forEach( fail );
		return;
	}

	let library;
	const load = () => {
		library = library || importer( data.base + data.modules.viewer );
		return library;
	};
	const stages = new Map();
	const observer = new IntersectionObserver(
		( entries ) => {
			entries
				.filter( ( entry ) => entry.isIntersecting )
				.forEach( ( entry ) => {
					const figure = stages.get( entry.target );
					if ( ! figure ) {
						return;
					}
					stages.delete( entry.target );
					observer.unobserve( entry.target );
					figure.setAttribute( 'data-perfpdf-state', 'loading' );
					say( document, figure, data.labels && data.labels.loading );
					load()
						.then( ( mod ) => {
							if ( typeof mod.open !== 'function' ) {
								throw new Error( 'no open' );
							}
							return mod.open( figure, data );
						} )
						.catch( () => fail( figure ) );
				} );
		},
		{ rootMargin: '600px 0px' }
	);

	figures.forEach( ( figure ) => {
		const stage = figure.querySelector( '.perfpdf__stage' );
		if ( stage ) {
			stages.set( stage, figure );
			observer.observe( stage );
		}
	} );
}

if ( typeof document !== 'undefined' ) {
	start();
}
