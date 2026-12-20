<?php
/**
 * Block: registers performant/pdf-viewer and renders it through Markup (SPEC F1, §9).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * The block's server side. The saved link is ignored on the front end; Markup builds the figure.
 */
final class Block {

	/**
	 * Register the block type. Called on `init` by Plugin.
	 */
	public static function register(): void {
		register_block_type(
			PERFPDF_DIR . '/src/blocks/pdf-viewer',
			array( 'render_callback' => array( self::class, 'render' ) )
		);
	}

	/**
	 * The viewer's HTML for one block.
	 *
	 * @param array<string, mixed> $attributes The block's attributes.
	 */
	public static function render( array $attributes ): string {
		$id  = absint( $attributes['id'] ?? 0 );
		$own = array_intersect_key(
			$attributes,
			array_flip( array( 'layout', 'height', 'page', 'download', 'print' ) )
		);

		// The class and style the supports built, without the block's own class (Markup prints it).
		$wrapper = \WP_Block_Supports::get_instance()->apply_block_supports();

		return Markup::render( $id, $own, $wrapper );
	}
}
