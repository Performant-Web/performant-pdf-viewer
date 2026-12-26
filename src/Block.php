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
		$type = register_block_type(
			PERFPDF_DIR . '/build',
			array( 'render_callback' => array( self::class, 'render' ) )
		);

		if ( $type instanceof \WP_Block_Type && ! empty( $type->editor_script_handles ) ) {
			$handle = $type->editor_script_handles[0];
			wp_add_inline_script( $handle, 'window.perfpdfEditor = ' . wp_json_encode( self::editor_data() ) . ';', 'before' );
			wp_set_script_translations( $handle, 'performant-pdf-viewer' );
		}
	}

	/**
	 * What the editor knows: the site defaults, this site's host and port (for the same-site note) and the loader's data (for the live preview).
	 *
	 * @return array<string, mixed>
	 */
	public static function editor_data(): array {
		$parts = wp_parse_url( home_url() );
		$host  = is_array( $parts ) && isset( $parts['host'] ) ? strtolower( $parts['host'] ) : '';
		$port  = is_array( $parts ) && isset( $parts['port'] ) ? (string) $parts['port'] : '';

		return array(
			'defaults' => ViewerSettings::site_defaults(),
			'siteHost' => $host,
			'sitePort' => $port,
			'loader'   => Assets::module_data(),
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
			array_flip( array( 'layout', 'height', 'page', 'download', 'print', 'toolbar', 'toolbar_show', 'sidebar', 'display' ) )
		);

		// The class and style the supports built, without the block's own class (Markup prints it).
		$wrapper = \WP_Block_Supports::get_instance()->apply_block_supports();

		return Markup::render( $id, $own, $wrapper );
	}
}
