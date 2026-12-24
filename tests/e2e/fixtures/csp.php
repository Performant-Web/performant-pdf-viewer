<?php
/**
 * Test-only Content-Security-Policy (SPEC §11). tests/ never ships (.distignore).
 *
 * tests/e2e/compat.spec.ts copies this file into the tests site's wp-content/mu-plugins and removes
 * it afterwards. It sends a strict policy on front-end requests only, so the admin keeps working.
 *
 * @package Performant\PdfViewer
 */

add_action(
	'send_headers',
	static function () {
		if ( ! is_admin() ) {
			header( "Content-Security-Policy: script-src 'self'; worker-src 'self'" );
		}
	}
);
