// Print (SPEC F5): a hidden frame with the file when the browser has a built-in PDF viewer, else, or when that
// fails, the file in a new tab. Plain ES module, shipped as written, imported on the first press.

const WAIT = 10000;

// The frame being used, so only one exists at a time and it goes when the next print starts or the page unloads.
let current = null;
let unloadHooked = false;

function dropFrame() {
	if ( current ) {
		current.frame.remove();
		current.env.clearTimeout( current.timer );
		current = null;
	}
}

function newTab( url, announce, env ) {
	if ( ! env.open( url, '_blank', 'noopener' ) ) {
		announce();
	}
}

// url: the file URL. announce(): says the "printBlocked" text. env: the page's globals (replaced in tests).
export function printPdf( url, announce, env = globalThis ) {
	dropFrame();
	if ( ! env.navigator.pdfViewerEnabled ) {
		newTab( url, announce, env );
		return;
	}
	if ( ! unloadHooked ) {
		unloadHooked = true;
		env.addEventListener( 'pagehide', dropFrame );
	}
	const frame = env.document.createElement( 'iframe' );
	frame.setAttribute( 'width', '0' );
	frame.setAttribute( 'height', '0' );
	frame.setAttribute( 'aria-hidden', 'true' );
	frame.setAttribute( 'tabindex', '-1' );
	frame.setAttribute( 'src', url );
	const fallBack = () => {
		if ( current && current.frame === frame ) {
			dropFrame();
			newTab( url, announce, env );
		}
	};
	const timer = env.setTimeout( fallBack, WAIT );
	current = { frame, timer, env };
	frame.addEventListener( 'load', () => {
		env.clearTimeout( timer );
		try {
			frame.contentWindow.print();
		} catch {
			fallBack();
		}
	} );
	env.document.body.appendChild( frame );
}
