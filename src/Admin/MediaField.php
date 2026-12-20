<?php
/**
 * The read-only Shortcode field in a PDF's attachment details (SPEC F2).
 *
 * @package Performant\PdfViewer\Admin
 */

namespace Performant\PdfViewer\Admin;

use Performant\PdfViewer\Shortcode;

/**
 * Adds one text field to the attachment details of a PDF, so the user can select and copy the shortcode.
 * It has no name and no script: nothing is saved and nothing of ours loads on those screens (STANDARDS §4.2).
 */
final class MediaField {

	/**
	 * The field's key in the attachment's fields array.
	 */
	public const KEY = 'perfpdf_shortcode';

	/**
	 * The MIME type the field is shown for.
	 */
	private const PDF_MIME = 'application/pdf';

	/**
	 * Add the field for a PDF; other attachments come back unchanged. Hooked to `attachment_fields_to_edit`.
	 *
	 * @param array<string, array<string, mixed>> $form_fields The attachment's fields.
	 * @param \WP_Post                            $post        The attachment.
	 * @return array<string, array<string, mixed>>
	 */
	public static function add( array $form_fields, \WP_Post $post ): array {
		if ( self::PDF_MIME !== $post->post_mime_type ) {
			return $form_fields;
		}

		$shortcode = sprintf( '[%s id="%d"]', Shortcode::TAG, $post->ID );

		$form_fields[ self::KEY ] = array(
			'label' => __( 'Shortcode', 'performant-pdf-viewer' ),
			'input' => 'html',
			'html'  => sprintf(
				'<input type="text" class="widefat" readonly value="%1$s" id="attachments-%2$d-%3$s" />',
				esc_attr( $shortcode ),
				$post->ID,
				self::KEY
			),
		);

		return $form_fields;
	}
}
