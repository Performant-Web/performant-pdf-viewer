// The password form (SPEC F9). Loaded by viewer.js only when PDF.js asks for a password.
// The password is handed to `submit` and nowhere else: not stored, not sent, not logged (Must never 3).

/**
 * Shows the form in the stage; replaces a form that is already there.
 *
 * @param {Element}                  figure The viewer's figure.
 * @param {Object}                   labels The visitor-facing strings.
 * @param {boolean}                  wrong  True after a wrong password.
 * @param {(password: string)=>void} submit Called with the typed password.
 */
export function askPassword( figure, labels, wrong, submit ) {
	const document = figure.ownerDocument;
	const stage = figure.querySelector( '.perfpdf__stage' );
	stage
		.querySelectorAll( '[role="status"], .perfpdf__password' )
		.forEach( ( node ) => node.remove() );
	const make = ( tag, className ) => {
		const node = document.createElement( tag );
		node.className = className || '';
		return node;
	};
	const form = make( 'form', 'perfpdf__password' );
	const text = make( 'p' );
	text.textContent = labels.passwordNeeded;
	const label = make( 'label' );
	label.textContent = labels.passwordField;
	const field = make( 'input' );
	field.type = 'password';
	field.autocomplete = 'off';
	field.className = 'perfpdf__password-field';
	label.appendChild( field );
	const button = make( 'button', 'perfpdf__password-button' );
	button.type = 'submit';
	button.textContent = labels.passwordOpen;
	const status = make( 'p' );
	status.setAttribute( 'role', 'status' );
	form.append( text, label, button, status );
	form.addEventListener( 'submit', ( event ) => {
		event.preventDefault();
		const value = field.value;
		if ( value === '' ) {
			status.textContent = labels.passwordEmpty;
			field.focus();
			return;
		}
		field.value = '';
		form.remove();
		figure.setAttribute( 'data-perfpdf-state', 'loading' );
		submit( value );
	} );
	stage.appendChild( form );
	figure.setAttribute( 'data-perfpdf-state', 'password' );
	field.focus();
	// The live region is in the page before it has text, so the text is announced.
	if ( wrong ) {
		setTimeout( () => {
			status.textContent = labels.passwordWrong;
		}, 50 );
	}
}
