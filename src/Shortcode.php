<?php
/**
 * Shortcode: [performant_pdf_viewer id="123"] renders the same viewer as the block (SPEC F2).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * Hands the shortcode's attributes to Markup. Enclosed content is ignored; permissions are WordPress's.
 */
final class Shortcode {

	/**
	 * The shortcode's name.
	 */
	public const TAG = 'performant_pdf_viewer';

	/**
	 * Register the shortcode. Called on `init` by Plugin.
	 */
	public static function register(): void {
		add_shortcode( self::TAG, array( self::class, 'render' ) );
	}

	/**
	 * The viewer's HTML for one shortcode. Attributes left out stay null, so the site default applies.
	 *
	 * @param array<string, mixed>|string $atts The attributes WordPress parsed; '' when there are none.
	 */
	public static function render( $atts ): string {
		$atts = shortcode_atts(
			array(
				'id'           => 0,
				'layout'       => null,
				'height'       => null,
				'page'         => null,
				'download'     => null,
				'print'        => null,
				'toolbar'      => null,
				'toolbar_show' => null,
				'sidebar'      => null,
				'display'      => null,
			),
			is_array( $atts ) ? $atts : array(),
			self::TAG
		);

		$id  = absint( $atts['id'] );
		$own = array_filter(
			array_diff_key( $atts, array( 'id' => true ) ),
			static fn( $value ) => null !== $value
		);

		return Markup::render( $id, $own );
	}
}
