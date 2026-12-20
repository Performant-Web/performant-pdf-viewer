<?php
/**
 * Uninstall: delete our options, keeping the settings if the site chose to (SPEC §14).
 *
 * @package Performant\PdfViewer
 */

// This file must parse on old PHP, as the bootstrap does: no PHP 8 syntax here.

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

require_once __DIR__ . '/src/Requirements.php';

if ( ! Performant\PdfViewer\Requirements::are_met( PHP_VERSION, get_bloginfo( 'version' ) ) ) {
	return;
}

require_once __DIR__ . '/src/Autoloader.php';
Performant\PdfViewer\Autoloader::register( __DIR__ . '/src' );

Performant\PdfViewer\Lifecycle::uninstall();
