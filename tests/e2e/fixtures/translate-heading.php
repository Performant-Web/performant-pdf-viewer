<?php
/**
 * Test-only translation of our screen's heading (QUALITY §3 `textdomain.spec`). tests/ never ships.
 *
 * tests/e2e/org/textdomain.spec.ts copies this file into the tests site's wp-content/mu-plugins and
 * removes it afterwards. No language pack is downloaded (SPEC §13), so this stands in for one: it
 * translates "PDF Viewer" in our text domain, which only works if the string passes through
 * __() with that domain.
 *
 * @package Performant\PdfViewer
 */

add_filter(
	'gettext',
	static function ( $translation, $text, $domain ) {
		return ( 'performant-pdf-viewer' === $domain && 'PDF Viewer' === $text ) ? 'PDF-Betrachter' : $translation;
	},
	10,
	3
);
