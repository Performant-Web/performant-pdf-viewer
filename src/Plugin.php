<?php
/**
 * Plugin entry point.
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * Wires the components together on plugins_loaded. Components are added as they're built (SPEC §9, ROADMAP).
 */
final class Plugin {

	/**
	 * Whether boot() has run.
	 *
	 * @var bool
	 */
	private static bool $booted = false;

	/**
	 * Hook everything up, once.
	 */
	public static function boot(): void {
		if ( self::$booted ) {
			return;
		}
		self::$booted = true;

		Lifecycle::register();
		Assets::register();
		Admin\Screen::register();
		add_action( 'init', array( Shortcode::class, 'register' ) );
		add_action( 'init', array( Block::class, 'register' ) );
		add_filter( 'attachment_fields_to_edit', array( Admin\MediaField::class, 'add' ), 10, 2 );
		add_filter( 'debug_information', array( Status::class, 'site_health' ) );
		// Elementor fires `elementor/loaded` as its file loads, usually before us (SPEC §15.8). Without Elementor, Integrations\ never loads.
		if ( did_action( 'elementor/loaded' ) ) {
			Integrations\Elementor::register();
		} else {
			add_action( 'elementor/loaded', array( Integrations\Elementor::class, 'register' ) );
		}
		if ( defined( 'WP_CLI' ) && WP_CLI ) {
			// Only under WP-CLI: the status line for the shell owner (SPEC F6).
			\WP_CLI::add_command( 'performant-pdf status', array( Cli::class, 'status' ) );
		}

		/**
		 * Fires once the plugin has booted.
		 */
		do_action( 'perfpdf_loaded' );
	}
}
