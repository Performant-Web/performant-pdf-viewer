<?php
/**
 * Test-only, empty core German translation file (QUALITY §3 `textdomain.spec`). tests/ never ships.
 *
 * tests/e2e/org/textdomain.spec.ts copies this file into the tests site's wp-content/languages and
 * removes it afterwards. WordPress only accepts a site language it finds there, so this lets the
 * spec set WPLANG to de_DE without downloading a language pack (SPEC §13).
 *
 * @package Performant\PdfViewer
 */

return array(
	'language' => 'de_DE',
	'messages' => array(),
);
