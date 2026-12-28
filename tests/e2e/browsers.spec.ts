import fs from 'node:fs';
import { firefox, webkit } from '@playwright/test';
import { test, expect } from './utils/test';

// playwright.config.ts leaves the Firefox and WebKit projects out when the image lacks the
// browsers, so the PR gate still runs. This spec turns that gap red in the full run (SPEC §11);
// bin/check sets PERFPDF_FULL=1 only for --full, so the gate, which runs changed specs, skips it.
const present = ( type: { executablePath: () => string } ): boolean => {
	try {
		return fs.existsSync( type.executablePath() );
	} catch {
		return false;
	}
};

test.describe( 'Browsers in the image', () => {
	test( 'Firefox and WebKit are installed', async ( {}, info ) => {
		test.skip( info.project.name !== 'chrome', 'One check is enough' );
		test.skip( process.env.PERFPDF_FULL !== '1', 'Enforced in bin/check --full (the nightly); the PR gate runs without the browsers (#137)' );
		expect( present( firefox ), "Firefox is not in the image: SPEC §11's firefox project can't run" ).toBe( true );
		expect( present( webkit ), "WebKit is not in the image: SPEC §11's webkit project can't run" ).toBe( true );
	} );
} );
