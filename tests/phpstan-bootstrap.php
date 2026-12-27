<?php
/**
 * Constants PHPStan can't see (defined by WordPress at runtime).
 *
 * @package Performant\PdfViewer
 */

define( 'WP_UNINSTALL_PLUGIN', 'performant-pdf-viewer/performant-pdf-viewer.php' );

// WP-CLI's classes, which PHPStan can't see (WP-CLI is not a dependency).
require_once __DIR__ . '/phpstan-wp-cli-stubs.php';

// Elementor's widget base class, which PHPStan can't see either (Elementor is not a dependency).
require_once __DIR__ . '/phpunit/fixtures/elementor-stubs.php';
