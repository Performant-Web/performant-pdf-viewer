import { test as base, expect } from '@wordpress/e2e-test-utils-playwright';
import { noFullscreen } from './pdf-lab';

/**
 * The shared test. On the iPhone profile the lab switches Full screen off for every test,
 * as Safari on an iPhone does (SPEC §12).
 */
export const test = base.extend< { iphoneLab: void } >( {
	iphoneLab: [
		async ( { page }, use, info ) => {
			if ( info.project.name === 'iphone' ) {
				await noFullscreen( page );
			}
			await use();
		},
		{ auto: true },
	],
} );

export { expect };

/** The phone profiles (SPEC §11): iPhone (WebKit) and Android (Chromium, Pixel). */
export const isPhone = ( projectName: string ): boolean => projectName === 'iphone' || projectName === 'android';
