<?php
/**
 * Assets: registers and enqueues the loader module and the stylesheet, and builds the loader's data (SPEC F3, F4, §10).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * Registers only; nothing prints until a viewer needs it. No queries.
 */
final class Assets {

	const MODULE_ID = 'perfpdf-loader';
	const STYLE     = 'perfpdf-viewer';

	/**
	 * Whether enqueue() has run this request.
	 *
	 * @var bool
	 */
	private static bool $enqueued = false;

	/**
	 * The decoded manifest, once read (an empty array when unusable).
	 *
	 * @var array<string,mixed>|null
	 */
	private static ?array $manifest = null;

	/**
	 * A manifest path set for tests.
	 *
	 * @var string|null
	 */
	private static ?string $manifest_path = null;

	/**
	 * Hook registration, the head check and the module data.
	 */
	public static function register(): void {
		add_action( 'init', array( self::class, 'register_assets' ) );
		add_action( 'wp_enqueue_scripts', array( self::class, 'maybe_enqueue_style' ) );
		add_filter( 'script_module_data_' . self::MODULE_ID, array( self::class, 'module_data' ) );
	}

	/**
	 * Register the loader module and the stylesheet. Prints nothing.
	 */
	public static function register_assets(): void {
		wp_register_script_module( self::MODULE_ID, plugins_url( 'assets/loader.js', PERFPDF_FILE ), array(), PERFPDF_VERSION );
		wp_register_style( self::STYLE, plugins_url( 'assets/viewer.css', PERFPDF_FILE ), array(), PERFPDF_VERSION );
	}

	/**
	 * Enqueue both, once per request. Called by Markup for state `waiting`.
	 */
	public static function enqueue(): void {
		if ( self::$enqueued ) {
			return;
		}
		self::$enqueued = true;
		wp_enqueue_script_module( self::MODULE_ID );
		wp_enqueue_style( self::STYLE );
	}

	/**
	 * Put the stylesheet in the head on a singular view whose content has a viewer. Uses the queried object, so no query.
	 */
	public static function maybe_enqueue_style(): void {
		if ( ! is_singular() ) {
			return;
		}
		$post = get_queried_object();
		if ( ! $post instanceof \WP_Post ) {
			return;
		}
		if ( has_block( 'performant/pdf-viewer', $post->post_content ) || false !== strpos( $post->post_content, '[performant_pdf_viewer' ) ) {
			wp_enqueue_style( self::STYLE );
		}
	}

	/**
	 * The data the loader receives (SPEC F4). All paths are relative to `base`.
	 *
	 * @param mixed $data Existing data.
	 * @return array<string,mixed>
	 */
	public static function module_data( $data = array() ): array {
		unset( $data );
		list( $pdfjs, $folders ) = self::paths( self::manifest() );

		return array(
			'base'       => plugins_url( 'assets/', PERFPDF_FILE ),
			'modules'    => array(
				'viewer'     => 'viewer.js?ver=' . PERFPDF_VERSION,
				'toolbar'    => 'toolbar.js?ver=' . PERFPDF_VERSION,
				'print'      => 'print.js?ver=' . PERFPDF_VERSION,
				'fullscreen' => 'fullscreen.js?ver=' . PERFPDF_VERSION,
				'sidebar'    => 'sidebar.js?ver=' . PERFPDF_VERSION,
				'password'   => 'password.js?ver=' . PERFPDF_VERSION,
				'popup'      => 'popup.js?ver=' . PERFPDF_VERSION,
			),
			'pdfjs'      => (object) $pdfjs,
			'folders'    => (object) $folders,
			'labels'     => self::labels(),
			'linkTarget' => self::link_target(),
		);
	}

	/**
	 * Where external links in the PDF open: `new` (default) or `same`. Any other filtered value is `new`.
	 */
	private static function link_target(): string {
		/**
		 * Filters where a link to a web address in the PDF opens: `new` (a new tab) or `same`.
		 *
		 * @param string $target `new` by default.
		 */
		return 'same' === apply_filters( 'perfpdf_external_link_target', 'new' ) ? 'same' : 'new';
	}

	/**
	 * The `pdfjs` and `folders` maps, built together: a manifest that lacks any needed key gives both empty (SPEC F4).
	 *
	 * @param array<string,mixed> $manifest The decoded manifest.
	 * @return array{0: array<string,string>, 1: array<string,string>} The `pdfjs` map and the `folders` map.
	 */
	private static function paths( array $manifest ): array {
		$none  = array( array(), array() );
		$ver   = isset( $manifest['version'] ) && is_string( $manifest['version'] ) ? $manifest['version'] : '';
		$first = $manifest['first_loaded'] ?? null;
		$dirs  = $manifest['folders'] ?? null;
		if ( '' === $ver || ! is_array( $first ) || ! is_array( $dirs ) ) {
			return $none;
		}

		$pdfjs = array();
		foreach (
			array(
				'library'    => 'library',
				'worker'     => 'worker',
				'viewer'     => 'viewer',
				'viewer_css' => 'viewerCss',
			) as $from => $to
		) {
			if ( ! self::is_name( $first, $from ) ) {
				return $none;
			}
			$pdfjs[ $to ] = 'vendor/pdfjs/' . $first[ $from ] . '?ver=' . rawurlencode( $ver );
		}

		$folders = array();
		foreach (
			array(
				'cmaps'          => 'cmaps',
				'standard_fonts' => 'standardFonts',
				'wasm'           => 'wasm',
			) as $from => $to
		) {
			if ( self::is_name( $dirs, $from ) ) {
				$folders[ $to ] = 'vendor/pdfjs/' . $dirs[ $from ];
			} elseif ( 'wasm' !== $from ) {
				return $none;
			}
		}

		return array( $pdfjs, $folders );
	}

	/**
	 * Whether a manifest section has a non-empty string at the key. `wasm` is optional; the others are required.
	 *
	 * @param array<string,mixed> $section The section (`first_loaded` or `folders`).
	 * @param string              $key     The key.
	 */
	private static function is_name( array $section, string $key ): bool {
		return ! empty( $section[ $key ] ) && is_string( $section[ $key ] );
	}

	/**
	 * The visitor-facing strings, filterable; a non-string filtered value falls back to the default.
	 *
	 * @return array<string,string>
	 */
	public static function labels(): array {
		$defaults = array(
			'loading'        => __( 'Loading the PDF…', 'performant-pdf-viewer' ),
			/* translators: %d: percent loaded. */
			'loadingPercent' => __( 'Loading the PDF… %d%%', 'performant-pdf-viewer' ),
			'passwordNeeded' => __( 'This PDF needs a password.', 'performant-pdf-viewer' ),
			'passwordField'  => __( 'Password', 'performant-pdf-viewer' ),
			'passwordOpen'   => __( 'Open the PDF', 'performant-pdf-viewer' ),
			'passwordWrong'  => __( "That password didn't work. Try again.", 'performant-pdf-viewer' ),
			'passwordEmpty'  => __( 'Enter the password.', 'performant-pdf-viewer' ),
			'errorLibrary'   => __( 'The PDF viewer could not start in this browser. Open the PDF with the link below.', 'performant-pdf-viewer' ),
			'errorLoad'      => __( 'This PDF could not be shown here. Open it with the link below.', 'performant-pdf-viewer' ),
			'close'          => __( 'Close', 'performant-pdf-viewer' ),
			/* translators: %s: the PDF's title. */
			'openPopup'      => __( 'Open the PDF: %s', 'performant-pdf-viewer' ),
			/* translators: %s: the PDF's title. */
			'region'         => __( 'PDF: %s', 'performant-pdf-viewer' ),
			/* translators: %d: the page number (PDF.js's page landmark). */
			'page'           => __( 'Page %d', 'performant-pdf-viewer' ),
			'controls'       => __( 'PDF controls', 'performant-pdf-viewer' ),
			'pages'          => __( 'Pages', 'performant-pdf-viewer' ),
			'previousPage'   => __( 'Previous page', 'performant-pdf-viewer' ),
			'nextPage'       => __( 'Next page', 'performant-pdf-viewer' ),
			'pageNumber'     => __( 'Page number', 'performant-pdf-viewer' ),
			/* translators: %d: the number of pages. */
			'pageOf'         => __( 'of %d', 'performant-pdf-viewer' ),
			/* translators: 1: the current page, 2: the number of pages. */
			'pageAnnounce'   => __( 'Page %1$d of %2$d', 'performant-pdf-viewer' ),
			/* translators: %d: the number of pages. */
			'pageRange'      => __( 'Enter a page from 1 to %d.', 'performant-pdf-viewer' ),
			'zoomOut'        => __( 'Zoom out', 'performant-pdf-viewer' ),
			'zoomIn'         => __( 'Zoom in', 'performant-pdf-viewer' ),
			'zoom'           => __( 'Zoom', 'performant-pdf-viewer' ),
			'fitWidth'       => __( 'Fit width', 'performant-pdf-viewer' ),
			'fitPage'        => __( 'Fit page', 'performant-pdf-viewer' ),
			'search'         => __( 'Search', 'performant-pdf-viewer' ),
			'searchField'    => __( 'Search in this PDF', 'performant-pdf-viewer' ),
			'previousMatch'  => __( 'Previous match', 'performant-pdf-viewer' ),
			'nextMatch'      => __( 'Next match', 'performant-pdf-viewer' ),
			/* translators: 1: the number of the current match, 2: the number of matches. */
			'matchCount'     => __( '%1$d of %2$d', 'performant-pdf-viewer' ),
			'noMatches'      => __( 'No matches', 'performant-pdf-viewer' ),
			'download'       => __( 'Download the PDF', 'performant-pdf-viewer' ),
			'print'          => __( 'Print the PDF', 'performant-pdf-viewer' ),
			'sidebar'        => __( 'Sidebar', 'performant-pdf-viewer' ),
			'contents'       => __( 'Contents', 'performant-pdf-viewer' ),
			'sidebarFailed'  => __( 'The sidebar could not be opened.', 'performant-pdf-viewer' ),
			'fullScreen'     => __( 'Full screen', 'performant-pdf-viewer' ),
			'exitFullScreen' => __( 'Exit full screen', 'performant-pdf-viewer' ),
			'printBlocked'   => __( 'Open the PDF with the link below to print it.', 'performant-pdf-viewer' ),
		);

		/**
		 * Filters the visitor-facing labels (the defaults, as a label key => text array). A filter may return anything.
		 *
		 * @var mixed $filtered
		 */
		$filtered = apply_filters( 'perfpdf_labels', $defaults );
		$labels   = array();
		foreach ( $defaults as $key => $default ) {
			$labels[ $key ] = is_array( $filtered ) && isset( $filtered[ $key ] ) && is_string( $filtered[ $key ] ) ? $filtered[ $key ] : $default;
		}
		return $labels;
	}

	/**
	 * The bundled PDF.js manifest, read once per request. Empty when missing or unreadable.
	 *
	 * @return array<string,mixed>
	 */
	private static function manifest(): array {
		if ( null === self::$manifest ) {
			$path = self::$manifest_path ?? PERFPDF_DIR . '/assets/vendor/pdfjs/manifest.json';
			$data = is_readable( $path ) ? wp_json_file_decode( $path, array( 'associative' => true ) ) : null;

			self::$manifest = is_array( $data ) ? $data : array();
		}
		return self::$manifest;
	}

	/**
	 * Point at a fixture manifest.
	 *
	 * @internal For tests.
	 * @param string $path File path.
	 */
	public static function use_manifest( string $path ): void {
		self::$manifest_path = $path;
		self::$manifest      = null;
	}

	/**
	 * Clear the once-per-request flag, the cached manifest and the manifest path.
	 *
	 * @internal For tests.
	 */
	public static function reset(): void {
		self::$enqueued      = false;
		self::$manifest      = null;
		self::$manifest_path = null;
	}
}
