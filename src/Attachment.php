<?php
/**
 * A PDF in the Media Library that the viewer can show: its file URL, title, size, and whether it is on this site (SPEC F3, §8).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * Immutable value object. A failure is never raised: resolve() returns null and nothing is printed or written.
 */
final class Attachment {

	const MIME_TYPE = 'application/pdf';

	/**
	 * The attachment ID.
	 *
	 * @var int
	 */
	private $id;

	/**
	 * The file URL, on the page's scheme.
	 *
	 * @var string
	 */
	private $url;

	/**
	 * The title as plain text, or the file name when the title is empty.
	 *
	 * @var string
	 */
	private $title;

	/**
	 * The file size in bytes, or null when the metadata has none.
	 *
	 * @var int|null
	 */
	private $bytes;

	/**
	 * The host of the file URL.
	 *
	 * @var string
	 */
	private $host;

	/**
	 * Whether the file URL is on the same host and port as home_url().
	 *
	 * @var bool
	 */
	private $same_site;

	/**
	 * The plain link's text, after the perfpdf_link_text filter.
	 *
	 * @var string
	 */
	private $link_text;

	/**
	 * Builds the value; use resolve() to get one.
	 *
	 * @param int      $id        The attachment ID.
	 * @param string   $url       The file URL.
	 * @param string   $title     The plain-text title.
	 * @param int|null $bytes     The file size, or null.
	 * @param string   $host      The file URL's host.
	 * @param bool     $same_site Whether the file is on this site.
	 */
	private function __construct( int $id, string $url, string $title, ?int $bytes, string $host, bool $same_site ) {
		$this->id        = $id;
		$this->url       = $url;
		$this->title     = $title;
		$this->bytes     = $bytes;
		$this->host      = $host;
		$this->same_site = $same_site;
		$this->link_text = self::build_link_text( $id, $title, $bytes );
	}

	/**
	 * The PDF for an attachment ID, or null when the ID is not a usable PDF (SPEC §8 "a PDF", F3 state 1).
	 *
	 * @param int $id An attachment ID; anything not positive resolves to null.
	 */
	public static function resolve( int $id ): ?self {
		$id   = absint( $id );
		$post = $id > 0 ? get_post( $id ) : null;
		if ( ! $post || 'attachment' !== $post->post_type || self::MIME_TYPE !== $post->post_mime_type || 'trash' === $post->post_status ) {
			return null;
		}

		$url = wp_get_attachment_url( $id );
		if ( ! is_string( $url ) || '' === $url ) {
			return null;
		}
		$url  = set_url_scheme( $url );
		$host = self::host_of( $url );
		if ( '' === $host ) {
			return null;
		}

		$title = '' !== trim( (string) $post->post_title ) ? wp_specialchars_decode( $post->post_title, ENT_QUOTES ) : wp_basename( $url );

		return new self( $id, $url, $title, self::bytes_of( $id ), $host, self::is_same_site_url( $url ) );
	}

	/**
	 * The attachment ID.
	 */
	public function id(): int {
		return $this->id;
	}

	/**
	 * The file URL, on the page's scheme.
	 */
	public function url(): string {
		return $this->url;
	}

	/**
	 * The title as plain text.
	 */
	public function title(): string {
		return $this->title;
	}

	/**
	 * The file size in bytes, or null when unknown.
	 */
	public function bytes(): ?int {
		return $this->bytes;
	}

	/**
	 * The file size formatted as WordPress formats it (e.g. "1.2 MB"), or null when unknown.
	 */
	public function size_text(): ?string {
		return null === $this->bytes ? null : (string) size_format( $this->bytes, 1 );
	}

	/**
	 * The host of the file URL, for the note shown when the file is on another host.
	 */
	public function host(): string {
		return $this->host;
	}

	/**
	 * Whether the file is on this site: same host (case-insensitive) and same port as home_url().
	 */
	public function is_same_site(): bool {
		return $this->same_site;
	}

	/**
	 * The plain link's text: the title and the size, passed through the perfpdf_link_text filter. Plain text; escaping is the printer's job.
	 */
	public function link_text(): string {
		return $this->link_text;
	}

	/**
	 * Builds "{title} (PDF, {size})", or "{title} (PDF)" without a size, and runs the filter once.
	 *
	 * @param int      $id    The attachment ID, passed to the filter.
	 * @param string   $title The plain-text title.
	 * @param int|null $bytes The file size, or null.
	 */
	private static function build_link_text( int $id, string $title, ?int $bytes ): string {
		if ( null === $bytes ) {
			/* translators: %s: the PDF's title. */
			$text = sprintf( __( '%s (PDF)', 'performant-pdf-viewer' ), $title );
		} else {
			/* translators: 1: PDF title, 2: file size. */
			$text = sprintf( __( '%1$s (PDF, %2$s)', 'performant-pdf-viewer' ), $title, size_format( $bytes, 1 ) );
		}

		/**
		 * Filters the plain link's text for a PDF.
		 *
		 * @param string $text The text the plugin built.
		 * @param int    $id   The PDF's attachment ID.
		 */
		return (string) apply_filters( 'perfpdf_link_text', $text, $id );
	}

	/**
	 * The file size from the attachment metadata, or null when it is missing or not a positive number.
	 *
	 * @param int $id The attachment ID.
	 */
	private static function bytes_of( int $id ): ?int {
		$metadata = wp_get_attachment_metadata( $id );
		$size     = is_array( $metadata ) ? ( $metadata['filesize'] ?? null ) : null;

		return is_numeric( $size ) && (int) $size > 0 ? (int) $size : null;
	}

	/**
	 * Same site (SPEC §8): the URL has home_url()'s host (case-insensitive) and port, where a missing port is the scheme's default.
	 *
	 * Shared with Status, so the status lines and the viewer use one rule.
	 *
	 * @param string $url A URL.
	 */
	public static function is_same_site_url( string $url ): bool {
		$home = home_url();

		return strtolower( self::host_of( $url ) ) === strtolower( self::host_of( $home ) )
			&& self::port_of( $url ) === self::port_of( $home );
	}

	/**
	 * The host of a URL, or an empty string.
	 *
	 * @param string $url A URL.
	 */
	private static function host_of( string $url ): string {
		$host = wp_parse_url( $url, PHP_URL_HOST );

		return is_string( $host ) ? $host : '';
	}

	/**
	 * The port of a URL; a missing port is the scheme's default (443 for https, 80 otherwise).
	 *
	 * @param string $url A URL.
	 */
	private static function port_of( string $url ): int {
		$port = wp_parse_url( $url, PHP_URL_PORT );
		if ( is_int( $port ) ) {
			return $port;
		}

		return 'https' === wp_parse_url( $url, PHP_URL_SCHEME ) ? 443 : 80;
	}
}
