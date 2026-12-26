<?php
/**
 * Markup: decides the F3 state for one viewer and prints its HTML (SPEC F3, §8, §13).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * Prints one viewer. The block and the shortcode both call render(). No write; the attachment's queries only.
 */
final class Markup {

	/**
	 * How many `waiting` viewers this request has printed.
	 *
	 * @var int
	 */
	private static int $waiting = 0;

	/**
	 * The HTML for one viewer.
	 *
	 * @param int                  $id      The PDF's attachment ID.
	 * @param array<string, mixed> $own     The viewer's raw values (block or shortcode attributes).
	 * @param array<string, mixed> $wrapper Optional `class` and `style` strings from the block wrapper.
	 */
	public static function render( int $id, array $own, array $wrapper = array() ): string {
		$pdf = Attachment::resolve( $id );
		if ( null === $pdf ) {
			return self::can_see_notes() ? self::not_found_note( $id ) : '';
		}

		if ( ! $pdf->is_same_site() ) {
			return self::link_figure( $pdf, 'other-host', $wrapper, true );
		}

		if ( is_feed() || self::$waiting >= self::max_viewers() ) {
			return self::link_figure( $pdf, 'link-only', $wrapper, false );
		}

		++self::$waiting;
		Assets::enqueue();

		$settings = ViewerSettings::for_viewer( $own, $id );

		return 'popup' === $settings['display']
			? self::popup_figure( $pdf, $settings, $wrapper )
			: self::waiting_figure( $pdf, $settings, $wrapper );
	}

	/**
	 * Clear the per-request counter.
	 *
	 * @internal For tests.
	 */
	public static function reset(): void {
		self::$waiting = 0;
	}

	/**
	 * The cap on `waiting` viewers; a filtered value below 0 counts as 0.
	 */
	private static function max_viewers(): int {
		/**
		 * Filters how many viewers one request may start; the rest show as plain links.
		 *
		 * @param int $max The default, 20.
		 */
		return max( 0, (int) apply_filters( 'perfpdf_max_viewers', 20 ) );
	}

	/**
	 * Whether the current user may see the editor notes (SPEC F3 "Who sees the notes").
	 */
	private static function can_see_notes(): bool {
		$post_id = get_the_ID();

		return is_int( $post_id ) && $post_id > 0
			? current_user_can( 'edit_post', $post_id )
			: current_user_can( 'edit_theme_options' );
	}

	/**
	 * State 1's note, for editors.
	 *
	 * @param int $id The ID that matched no PDF.
	 */
	private static function not_found_note( int $id ): string {
		/* translators: %d: the attachment ID that was not found. */
		$text = sprintf( __( 'PDF Viewer: there is no PDF with ID %d in the Media Library. Edit this page to choose another file.', 'performant-pdf-viewer' ), $id );

		return '<p class="perfpdf-note" role="note">' . esc_html( $text ) . '</p>';
	}

	/**
	 * States 2 and 3: the plain link only, with the host note for state 2 and editors.
	 *
	 * @param Attachment           $pdf     The PDF.
	 * @param string               $state   `other-host` or `link-only`.
	 * @param array<string, mixed> $wrapper Block wrapper class and style.
	 * @param bool                 $note    Whether this state has a note for editors.
	 */
	private static function link_figure( Attachment $pdf, string $state, array $wrapper, bool $note ): string {
		$out = self::figure_open( $state, $wrapper, '' ) . self::link( $pdf );
		if ( $note && self::can_see_notes() ) {
			/* translators: %s: the host the PDF is served from. */
			$text = sprintf( __( "This PDF is served from %s, so it shows as a link. The viewer opens files from this site's own address only.", 'performant-pdf-viewer' ), $pdf->host() );
			$out .= '<p class="perfpdf-note" role="note">' . esc_html( $text ) . '</p>';
		}

		return $out . '</figure>';
	}

	/**
	 * State 4: the stage with its placeholder, then the plain link.
	 *
	 * @param Attachment           $pdf      The PDF.
	 * @param array<string, mixed> $settings The viewer's cleaned settings.
	 * @param array<string, mixed> $wrapper  Block wrapper class and style.
	 */
	private static function waiting_figure( Attachment $pdf, array $settings, array $wrapper ): string {
		$data = self::viewer_data( $pdf, $settings );
		$size = $pdf->size_text();
		/* translators: %s: the file size, e.g. "1.2 MB". */
		$kind = null === $size ? __( 'PDF', 'performant-pdf-viewer' ) : sprintf( __( 'PDF, %s', 'performant-pdf-viewer' ), $size );

		$extra  = ' data-perfpdf="' . esc_attr( (string) wp_json_encode( $data ) ) . '"';
		$height = '--perfpdf-height:' . $settings['height'];

		return self::figure_open( 'waiting', $wrapper, $extra, $height )
			. '<div class="perfpdf__stage"><p class="perfpdf__placeholder">' . esc_html( $pdf->title() ) . '<br>' . esc_html( $kind ) . '</p></div>'
			. self::link( $pdf )
			. '</figure>';
	}

	/**
	 * State 11: a hidden button (the loader unhides it), then the plain link. No stage, no reserved height.
	 *
	 * @param Attachment           $pdf      The PDF.
	 * @param array<string, mixed> $settings The viewer's cleaned settings.
	 * @param array<string, mixed> $wrapper  Block wrapper class and style.
	 */
	private static function popup_figure( Attachment $pdf, array $settings, array $wrapper ): string {
		$extra = ' data-perfpdf="' . esc_attr( (string) wp_json_encode( self::viewer_data( $pdf, $settings ) ) ) . '"';
		$label = Assets::labels()['openPopup'];

		return self::figure_open( 'popup', $wrapper, $extra )
			. '<p class="perfpdf__open"><button type="button" hidden>' . esc_html( sprintf( $label, $pdf->title() ) ) . '</button></p>'
			. self::link( $pdf )
			. '</figure>';
	}

	/**
	 * What the viewer needs to start, printed in `data-perfpdf`.
	 *
	 * @param Attachment           $pdf      The PDF.
	 * @param array<string, mixed> $settings The viewer's cleaned settings.
	 * @return array<string, mixed>
	 */
	private static function viewer_data( Attachment $pdf, array $settings ): array {
		return array(
			'url'          => $pdf->url(),
			'title'        => $pdf->title(),
			'layout'       => $settings['layout'],
			'height'       => $settings['height'],
			'page'         => (int) $settings['page'],
			'download'     => (bool) $settings['download'],
			'print'        => (bool) $settings['print'],
			'toolbar'      => $settings['toolbar'],
			'toolbar_show' => $settings['toolbar_show'],
			'sidebar'      => $settings['sidebar'],
			'display'      => $settings['display'],
		);
	}

	/**
	 * The opening figure tag, with the wrapper's class and style appended.
	 *
	 * @param string               $state   The data-perfpdf-state value.
	 * @param array<string, mixed> $wrapper Block wrapper class and style.
	 * @param string               $extra   Extra attributes, already escaped, starting with a space.
	 * @param string               $style   The figure's own style declarations.
	 */
	private static function figure_open( string $state, array $wrapper, string $extra, string $style = '' ): string {
		$class = 'perfpdf wp-block-performant-pdf-viewer';
		if ( isset( $wrapper['class'] ) && is_string( $wrapper['class'] ) && '' !== trim( $wrapper['class'] ) ) {
			$class .= ' ' . trim( $wrapper['class'] );
		}
		if ( isset( $wrapper['style'] ) && is_string( $wrapper['style'] ) && '' !== trim( $wrapper['style'] ) ) {
			$style = '' === $style ? trim( $wrapper['style'] ) : rtrim( $style, ';' ) . ';' . trim( $wrapper['style'] );
		}

		return '<figure class="' . esc_attr( $class ) . '" data-perfpdf-state="' . esc_attr( $state ) . '"' . $extra
			. ( '' === $style ? '' : ' style="' . esc_attr( $style ) . '"' ) . '>';
	}

	/**
	 * The plain link, always the last thing in a figure (SPEC §6.7).
	 *
	 * @param Attachment $pdf The PDF.
	 */
	private static function link( Attachment $pdf ): string {
		return '<p class="perfpdf__link"><a href="' . esc_url( $pdf->url() ) . '">' . esc_html( $pdf->link_text() ) . '</a></p>';
	}
}
