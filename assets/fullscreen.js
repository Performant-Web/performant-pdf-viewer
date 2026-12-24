// Full screen (SPEC F5): the browser's full screen when there is one, else the viewer fills the window.
// Plain ES module, shipped as written, imported on the first press of the button.

const FOCUSABLE =
	'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]';

// figure: the viewer. button: the Full screen button. env: the page's globals (replaced in tests).
// The button's data-label-on and data-label-off hold its names while in and out of full screen.
export function createFullscreen( figure, button, env = globalThis ) {
	const doc = env.document;
	const root = doc.documentElement;
	let filling = false;
	let pending = false;
	let earlier = '';

	const active = () => filling || doc.fullscreenElement === figure;

	const show = () => {
		const on = active();
		button.setAttribute( 'aria-pressed', String( on ) );
		const name = button.getAttribute(
			on ? 'data-label-on' : 'data-label-off'
		);
		if ( name ) {
			button.setAttribute( 'aria-label', name );
		}
	};

	const fillWindow = ( on ) => {
		if ( on === filling ) {
			return;
		}
		filling = on;
		if ( on ) {
			earlier = root.style.overflow;
			root.style.overflow = 'hidden';
			figure.classList.add( 'perfpdf--fill' );
		} else {
			root.style.overflow = earlier;
			figure.classList.remove( 'perfpdf--fill' );
		}
		show();
	};

	const enter = () => {
		if ( ! doc.fullscreenEnabled ) {
			fillWindow( true );
			return;
		}
		pending = true;
		let request;
		try {
			request = Promise.resolve( figure.requestFullscreen() );
		} catch ( error ) {
			request = Promise.reject( error );
		}
		// Some phones refuse the request; the reader still gets the whole window.
		request
			.catch( () => fillWindow( true ) )
			.finally( () => {
				pending = false;
				show();
			} );
	};

	const leave = () => {
		if ( filling ) {
			fillWindow( false );
			button.focus();
			return;
		}
		pending = true;
		Promise.resolve( doc.exitFullscreen() )
			.catch( () => {} )
			.finally( () => {
				pending = false;
				show();
				button.focus();
			} );
	};

	const toggle = () => {
		if ( pending ) {
			return;
		}
		if ( active() ) {
			leave();
		} else {
			enter();
		}
	};

	// The browser's own Escape ends full screen without our button.
	doc.addEventListener( 'fullscreenchange', () => {
		const was = button.getAttribute( 'aria-pressed' ) === 'true';
		show();
		if ( was && ! active() ) {
			button.focus();
		}
	} );

	figure.addEventListener( 'keydown', ( event ) => {
		if ( ! active() ) {
			return;
		}
		// Escape that the search field used to clear its text is not ours.
		if ( event.key === 'Escape' && filling && ! event.defaultPrevented ) {
			leave();
		} else if ( event.key === 'Tab' ) {
			const items = Array.from(
				figure.querySelectorAll( FOCUSABLE )
			).filter( ( el ) => el.getClientRects().length );
			const edge = items[ event.shiftKey ? 0 : items.length - 1 ];
			if ( items.length && event.target === edge ) {
				event.preventDefault();
				items[ event.shiftKey ? items.length - 1 : 0 ].focus();
			}
		}
	} );

	return { toggle, active };
}
