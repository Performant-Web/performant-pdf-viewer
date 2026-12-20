<?php
/**
 * Plugin Name:       Performant PDF Viewer
 * Description:       Show a PDF on a page, with search, working links, download and full screen. Works on phones; nothing loads from other sites.
 * Version:           0.1.0
 * Requires at least: 6.8
 * Requires PHP:      8.0
 * Author:            Performant
 * Author URI:        https://performantweb.com/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       performant-pdf-viewer
 *
 * @package Performant\PdfViewer
 */

// This file must parse on old PHP so the requirement check can run: no PHP 8 syntax here.

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'PERFPDF_VERSION', '0.1.0' );
define( 'PERFPDF_FILE', __FILE__ );
define( 'PERFPDF_DIR', __DIR__ );

require_once __DIR__ . '/src/Requirements.php';

if ( ! Performant\PdfViewer\Requirements::are_met( PHP_VERSION, get_bloginfo( 'version' ) ) ) {
	// The message is translated at display time (translations can't load this early), on the Plugins screen only.
	add_action( 'admin_notices', array( 'Performant\\PdfViewer\\Requirements', 'render_notice' ) );
	return;
}

require_once __DIR__ . '/src/Autoloader.php';
Performant\PdfViewer\Autoloader::register( __DIR__ . '/src' );

register_activation_hook( __FILE__, array( 'Performant\\PdfViewer\\Lifecycle', 'activate' ) );

add_action( 'plugins_loaded', array( Performant\PdfViewer\Plugin::class, 'boot' ) );
