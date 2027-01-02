import fs from 'node:fs';
import { firefox, webkit } from '@playwright/test';
import { test, expect } from './utils/test';

// playwright.config.ts leaves the Firefox and WebKit projects out when the image lacks the
// browsers, so the PR gate still runs. In the full run this spec names that gap with a SKIP line
// (SPEC §11); bin/check sets PERFPDF_FULL=1 only for --full, so the gate, which runs changed specs, skips it.
const present = ( type: { executablePath: () => string } ): boolean => {
	try {
		return fs.existsSync( type.executablePath() );
	} catch {
		return false;
	}
};

test.describe( 'Browsers in the image', () => {
	test( 'Firefox and WebKit are installed', async ( {}, info ) => {
		test.skip( info.project.name !== 'chrome', 'The browsers are checked once, on chrome (#137)' );
		test.skip( process.env.PERFPDF_FULL !== '1', 'Enforced in bin/check --full (the nightly); the PR gate runs without the browsers (#137)' );
		// Lead decision on #171 (row 126): the dev image gets Firefox and WebKit only after the first
		// release, so a missing browser is a visible SKIP, not a failure; the release gate opens a PDF in
		// Safari and in Firefox by hand until then.
		const missing = [ present( firefox ) ? '' : 'Firefox', present( webkit ) ? '' : 'WebKit' ].filter( Boolean );
		if ( missing.length > 0 ) {
			const reason = `${ missing.join( ' and ' ) } not in the image: SPEC §11's cross-browser look is checked by hand at the release gate (#171)`;
			console.log( `SKIP  browsers.spec.ts: ${ reason }` );
			test.skip( true, reason );
		}
		expect( present( firefox ), "Firefox is not in the image: SPEC §11's firefox project can't run" ).toBe( true );
		expect( present( webkit ), "WebKit is not in the image: SPEC §11's webkit project can't run" ).toBe( true );
	} );
} );
