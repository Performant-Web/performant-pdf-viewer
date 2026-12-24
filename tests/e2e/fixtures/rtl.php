<?php
/**
 * Test-only right-to-left switch (F5). tests/ never ships (.distignore).
 *
 * tests/e2e/reading.spec.ts copies this file into the tests site's wp-content/mu-plugins and removes it
 * afterwards. It makes the page right-to-left without a language pack.
 *
 * @package Performant\PdfViewer
 */

add_action(
	'init',
	static function () {
		$GLOBALS['wp_locale']->text_direction = 'rtl';
	},
	20
);
