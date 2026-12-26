// The pop-up (SPEC F10): one modal <dialog> per page, holding one viewer at a time.
// Loaded by loader.js when a pop-up button is first pressed. Nothing is stored: the open state is not remembered.

let dialog = null;
let opener = null;
let viewer = null;
let current = null;

function make( document, tag, className ) {
	const node = document.createElement( tag );
	node.className = className || '';
	return node;
}

// Ends the viewer, empties the dialog and gives the page back; runs for any way the dialog closes.
function tidy() {
	const figure = current;
	current = null;
	if ( figure && viewer ) {
		viewer.then( ( mod ) => mod.close( figure ) ).catch( () => {} );
	}
	dialog.replaceChildren();
	dialog.ownerDocument.documentElement.style.overflow = '';
	if ( opener ) {
		opener.focus();
		opener = null;
	}
}

function build( document ) {
	const box = make( document, 'dialog', 'perfpdf-popup' );
	// The first Escape in a search field with text only clears the search (F5's rule): toolbar.js does the
	// clearing, and this keeps the dialog's own cancel from also closing it.
	box.addEventListener(
		'keydown',
		( event ) => {
			const field = event.target;
			if (
				event.key === 'Escape' &&
				field.matches?.( '.perfpdf__search-field' ) &&
				field.value
			) {
				event.preventDefault();
			}
		},
		true
	);
	// A close event can arrive after a new open() has shown another figure; only tidy when nothing is open.
	box.addEventListener( 'close', () => {
		if ( ! box.open ) {
			tidy();
		}
	} );
	document.body.appendChild( box );
	return box;
}

/**
 * Opens the dialog and starts the viewer in it.
 *
 * @param {Element} button The button that was pressed.
 * @param {Element} figure The pop-up figure the button is in.
 * @param {Object}  data   The module data (base, modules, labels).
 */
export function open( button, figure, data ) {
	const document = figure.ownerDocument;
	const labels = data.labels || {};
	const settings = JSON.parse( figure.getAttribute( 'data-perfpdf' ) );
	dialog = dialog || build( document );
	if ( dialog.open ) {
		// Tidy now, synchronously: the close event that would do it arrives after the new figure is shown.
		tidy();
		dialog.close();
	}
	opener = button;

	const close = make( document, 'button', 'perfpdf-popup__close' );
	close.type = 'button';
	close.textContent = labels.close;
	close.addEventListener( 'click', () => dialog.close() );

	const shown = make( document, 'figure', 'perfpdf perfpdf--js' );
	shown.setAttribute( 'data-perfpdf', figure.getAttribute( 'data-perfpdf' ) );
	shown.setAttribute( 'data-perfpdf-state', 'loading' );
	shown.appendChild( make( document, 'div', 'perfpdf__stage' ) );
	const link = figure.querySelector( '.perfpdf__link' );
	if ( link ) {
		shown.appendChild( link.cloneNode( true ) );
	}
	dialog.setAttribute(
		'aria-label',
		( labels.region || '%s' ).replace( '%s', settings.title )
	);
	dialog.append( close, shown );
	current = shown;
	document.documentElement.style.overflow = 'hidden';
	dialog.showModal();
	close.focus();

	// Import and open failures end the same way (#111): error-load, the message and the kept link. Nothing
	// rejects to loader.js, which would hide the opener button.
	const showError = () => {
		shown.setAttribute( 'data-perfpdf-state', 'error-load' );
		const status = make( document, 'p' );
		status.setAttribute( 'role', 'status' );
		status.textContent = labels.errorLoad;
		shown.querySelector( '.perfpdf__stage' ).appendChild( status );
	};
	viewer = import( data.base + data.modules.viewer );
	return viewer.then( ( mod ) => mod.open( shown, data ) ).catch( showError );
}
