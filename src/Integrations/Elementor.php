<?php
/**
 * Elementor: registers the PDF Viewer widget, and only once Elementor has loaded (SPEC F11, §15.8).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Integrations;

/**
 * Loaded only from Elementor's own `elementor/loaded` action, so a site without Elementor never loads this file.
 */
final class Elementor {

	/**
	 * Hook the widget registration. Called once Elementor has loaded.
	 */
	public static function register(): void {
		add_action( 'elementor/widgets/register', array( self::class, 'register_widget' ) );
	}

	/**
	 * Add the widget to Elementor's widgets manager.
	 *
	 * @param object $widgets_manager Elementor's `Widgets_Manager` (3.5.0+), passed by `elementor/widgets/register`.
	 */
	public static function register_widget( $widgets_manager ): void {
		if ( method_exists( $widgets_manager, 'register' ) ) {
			$widgets_manager->register( new ElementorWidget() );
		}
	}
}
