<?php
/**
 * Test-only German translation file (QUALITY §3 `textdomain.spec`). tests/ never ships.
 *
 * tests/e2e/org/textdomain.spec.ts copies this file into the tests site's
 * wp-content/languages/plugins and removes it afterwards. No language pack is downloaded
 * (SPEC §13): this one string stands in for one. Because a real translation file exists for our
 * text domain, WordPress loads it just in time, and any __() call of ours before `init` logs
 * a `_load_textdomain_just_in_time` notice.
 *
 * @package Performant\PdfViewer
 */

return array(
	'domain'   => 'performant-pdf-viewer',
	'language' => 'de_DE',
	'messages' => array(
		'PDF Viewer' => 'PDF-Betrachter',
	),
);
