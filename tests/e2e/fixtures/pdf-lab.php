<?php
/**
 * Test-only PDF lab switch (SPEC §12). tests/ never ships (.distignore).
 *
 * tests/e2e/utils/pdf-lab.ts (`labUploadsHost`) copies this file into the tests site's
 * wp-content/mu-plugins and removes it afterwards. When the option `perfpdf_lab_uploads_host` is
 * set, the uploads URL uses that host (for example `cdn.example.test`), which is how F3 state 2 and
 * F6's amber line are reached. Per-file 404/500, blocking and the print stub are not here: the
 * files are served by Apache and never pass through PHP, so Playwright does those in the browser.
 *
 * @package Performant\PdfViewer
 */

add_filter(
	'upload_dir',
	static function ( $dirs ) {
		$host = get_option( 'perfpdf_lab_uploads_host' );
		if ( ! is_string( $host ) || '' === $host ) {
			return $dirs;
		}
		foreach ( array( 'baseurl', 'url' ) as $key ) {
			$parts = wp_parse_url( $dirs[ $key ] );
			if ( ! is_array( $parts ) || empty( $parts['host'] ) ) {
				continue;
			}
			$dirs[ $key ] = ( $parts['scheme'] ?? 'http' ) . '://' . $host . ( $parts['path'] ?? '' );
		}
		return $dirs;
	}
);
