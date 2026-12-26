<?php
/**
 * Status: the status lines, the Site Health info and the Copy diagnostics text (SPEC F6, §9, CORE C8).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * Reads only: no option, transient or write. The library check and the PDF count run once per request.
 */
final class Status {

	const SECTION = 'performant-pdf-viewer';

	/**
	 * The library check's result for this request: the first problem and the version.
	 *
	 * @var array{problem: ?string, version: string}|null
	 */
	private static ?array $library = null;

	/**
	 * The PDF count for this request, by site ID.
	 *
	 * @var array<int, int>
	 */
	private static array $pdf_counts = array();

	/**
	 * The library folder to check; the bundled one when null.
	 *
	 * @var string|null
	 */
	private static ?string $library_dir = null;

	/**
	 * Forget this request's results, and check another folder from now on (tests); null is the bundled folder.
	 *
	 * @param string|null $library_dir The library folder to check.
	 */
	public static function reset( ?string $library_dir = null ): void {
		self::$library     = null;
		self::$pdf_counts  = array();
		self::$library_dir = $library_dir;
	}

	/**
	 * Every failing status line, in the table's order (SPEC F6). Empty when all pass.
	 *
	 * @return list<array{key: string, level: string, text: string}>
	 */
	public static function problems(): array {
		$problems = array();
		$library  = self::library()['problem'];
		if ( null !== $library ) {
			$problems[] = array(
				'key'   => 'library',
				'level' => 'red',
				/* translators: %s: the path of the missing or changed file, relative to the plugin folder. */
				'text'  => sprintf( __( "The viewer's files are incomplete or changed: %s. Delete the plugin and install it again from Plugins → Add New.", 'performant-pdf-viewer' ), $library ),
			);
		}
		$uploads = self::uploads_url();
		if ( ! Attachment::is_same_site_url( $uploads ) ) {
			$problems[] = array(
				'key'   => 'uploads_host',
				'level' => 'amber',
				/* translators: 1: the host the Media Library files are served from, 2: this site's host. */
				'text'  => sprintf( __( 'Your Media Library files are served from %1$s, not from %2$s, so PDFs show as plain links. The viewer opens files from this site\'s own address only.', 'performant-pdf-viewer' ), self::host( $uploads ), self::host( home_url() ) ),
			);
		}
		if ( ! Attachment::is_same_site_url( plugins_url() ) ) {
			$problems[] = array(
				'key'   => 'plugins_host',
				'level' => 'amber',
				/* translators: 1: the host this plugin's files are served from, 2: this site's host. */
				'text'  => sprintf( __( 'This plugin\'s files are served from %1$s, not from %2$s. The viewer may not start, because browsers limit scripts from another host; PDFs then show as plain links.', 'performant-pdf-viewer' ), self::host( plugins_url() ), self::host( home_url() ) ),
			);
		}
		return $problems;
	}

	/**
	 * The status header: the first failing line, or the green line. "Learn more" is the screen's to print.
	 *
	 * @return array{key: string, level: string, text: string, learn_more: ?string}
	 */
	public static function header(): array {
		$problems = self::problems();
		if ( array() !== $problems ) {
			return $problems[0] + array( 'learn_more' => self::learn_more_url( $problems[0]['key'] ) );
		}
		$count = self::pdf_count();
		return array(
			'key'        => 'ready',
			'level'      => 'green',
			'text'       => sprintf(
				/* translators: %s: the number of PDFs in the Media Library. */
				_n( 'Ready. Add the PDF Viewer block to a page, or copy a PDF\'s shortcode from the Media Library. %s PDF in your Media Library.', 'Ready. Add the PDF Viewer block to a page, or copy a PDF\'s shortcode from the Media Library. %s PDFs in your Media Library.', $count, 'performant-pdf-viewer' ),
				number_format_i18n( $count )
			),
			'learn_more' => null,
		);
	}

	/**
	 * The number of PDFs in the Media Library, not counting the trash (SPEC §8 "A PDF").
	 *
	 * One query per site per request. Not wp_count_attachments(): it adds a second query for the trash.
	 */
	public static function pdf_count(): int {
		$blog = get_current_blog_id();
		if ( ! isset( self::$pdf_counts[ $blog ] ) ) {
			global $wpdb;
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- One count for the status line, kept for the rest of the request.
			self::$pdf_counts[ $blog ] = (int) $wpdb->get_var(
				$wpdb->prepare(
					"SELECT COUNT(*) FROM {$wpdb->posts} WHERE post_type = 'attachment' AND post_mime_type = %s AND post_status != 'trash'",
					Attachment::MIME_TYPE
				)
			);
		}
		return self::$pdf_counts[ $blog ];
	}

	/**
	 * The "Learn more" address for a status line.
	 *
	 * @param string $key The line's key, e.g. "uploads_host".
	 */
	public static function learn_more_url( string $key ): string {
		/**
		 * Filters the "Learn more" address of a status line.
		 *
		 * @param string $url         The address.
		 * @param string $status_line The line's key: library, uploads_host or plugins_host.
		 */
		return esc_url_raw( (string) apply_filters( 'perfpdf_learn_more_url', 'https://wordpress.org/plugins/performant-pdf-viewer/#faq', $key ) );
	}

	/**
	 * The Copy diagnostics text: English "key: value" lines, with no host, address, file name or title (CORE C8).
	 */
	public static function diagnostics(): string {
		$facts = self::facts();
		$lines = array_slice( $facts, 0, 2, true ) + self::environment() + array_slice( $facts, 2, null, true );
		$text  = '### Performant PDF Viewer diagnostics ###';
		foreach ( $lines as $key => $value ) {
			$text .= "\n" . $key . ': ' . $value;
		}
		return $text;
	}

	/**
	 * Adds this plugin's section to Site Health → Info (the debug_information filter).
	 *
	 * @param array<string, mixed> $info The sections so far.
	 * @return array<string, mixed>
	 */
	public static function site_health( array $info ): array {
		$facts  = self::facts();
		$fields = array();
		foreach ( self::labels() as $key => $label ) {
			$fields[ $key ] = array(
				'label' => $label,
				'value' => self::shown_value( $facts[ $key ] ),
				'debug' => $facts[ $key ],
			);
		}
		$info[ self::SECTION ] = array(
			'label'  => __( 'Performant PDF Viewer', 'performant-pdf-viewer' ),
			'fields' => $fields,
		);
		return $info;
	}

	/**
	 * This plugin's facts as English values, in the diagnostics order (SPEC F6).
	 *
	 * @return array<string, string>
	 */
	private static function facts(): array {
		$library  = self::library();
		$defaults = ViewerSettings::site_defaults();
		return array(
			'plugin_version'    => PERFPDF_VERSION,
			'pdfjs_version'     => '' !== $library['version'] ? $library['version'] : 'missing',
			'layout'            => (string) $defaults['layout'],
			'height'            => (string) $defaults['height'],
			'download'          => $defaults['download'] ? 'shown' : 'hidden',
			'print'             => $defaults['print'] ? 'shown' : 'hidden',
			'toolbar'           => (string) $defaults['toolbar'],
			'toolbar_show'      => (string) $defaults['toolbar_show'],
			'sidebar'           => (string) $defaults['sidebar'],
			'display'           => (string) $defaults['display'],
			'keep_data'         => get_option( Lifecycle::KEEP_OPTION ) ? 'yes' : 'no',
			'library'           => null === $library['problem'] ? 'ok' : 'error: ' . $library['problem'],
			'uploads_same_site' => Attachment::is_same_site_url( self::uploads_url() ) ? 'yes' : 'no',
			'plugins_same_site' => Attachment::is_same_site_url( plugins_url() ) ? 'yes' : 'no',
			'pdf_count'         => (string) self::pdf_count(),
		);
	}

	/**
	 * The environment lines of CORE C8, in English.
	 *
	 * @return array<string, string>
	 */
	private static function environment(): array {
		global $wpdb;
		$theme  = wp_get_theme();
		$server = isset( $_SERVER['SERVER_SOFTWARE'] ) ? sanitize_text_field( wp_unslash( $_SERVER['SERVER_SOFTWARE'] ) ) : '';
		return array(
			'wordpress'  => (string) get_bloginfo( 'version' ),
			'php'        => PHP_VERSION,
			'database'   => (string) $wpdb->db_server_info(),
			'web_server' => '' !== $server ? $server : 'unknown',
			'multisite'  => is_multisite() ? 'yes' : 'no',
			'theme'      => trim( $theme->get( 'Name' ) . ' ' . $theme->get( 'Version' ) ),
			'plugins'    => self::active_plugins(),
		);
	}

	/**
	 * The active plugins on this site and the network-active ones, "Name version", sorted by name, joined by "; ".
	 */
	private static function active_plugins(): string {
		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}
		$files = (array) get_option( 'active_plugins', array() );
		if ( is_multisite() ) {
			$files = array_merge( $files, array_keys( (array) get_site_option( 'active_sitewide_plugins', array() ) ) );
		}
		$all   = get_plugins();
		$names = array();
		foreach ( array_unique( $files ) as $file ) {
			if ( isset( $all[ $file ] ) ) {
				$names[] = trim( $all[ $file ]['Name'] . ' ' . $all[ $file ]['Version'] );
			}
		}
		sort( $names, SORT_STRING );
		return implode( '; ', $names );
	}

	/**
	 * The translated labels of the Site Health fields, keyed as the diagnostics lines.
	 *
	 * @return array<string, string>
	 */
	private static function labels(): array {
		return array(
			'plugin_version'    => __( 'Plugin version', 'performant-pdf-viewer' ),
			'pdfjs_version'     => __( 'PDF.js version', 'performant-pdf-viewer' ),
			'layout'            => __( 'Default layout', 'performant-pdf-viewer' ),
			'height'            => __( 'Default height', 'performant-pdf-viewer' ),
			'download'          => __( 'Download button', 'performant-pdf-viewer' ),
			'print'             => __( 'Print button', 'performant-pdf-viewer' ),
			'toolbar'           => __( 'Toolbar position', 'performant-pdf-viewer' ),
			'toolbar_show'      => __( 'Toolbar visibility', 'performant-pdf-viewer' ),
			'sidebar'           => __( 'Sidebar', 'performant-pdf-viewer' ),
			'display'           => __( 'Display', 'performant-pdf-viewer' ),
			'keep_data'         => __( 'Keep settings when deleted', 'performant-pdf-viewer' ),
			'library'           => __( 'Viewer files', 'performant-pdf-viewer' ),
			'uploads_same_site' => __( 'Media Library files on this site', 'performant-pdf-viewer' ),
			'plugins_same_site' => __( 'Plugin files on this site', 'performant-pdf-viewer' ),
			'pdf_count'         => __( 'PDFs in the Media Library', 'performant-pdf-viewer' ),
		);
	}

	/**
	 * A fact's value as shown on the Site Health screen: the fixed English words translated, anything else as it is.
	 *
	 * @param string $value The English value.
	 */
	private static function shown_value( string $value ): string {
		$words = array(
			'yes'     => __( 'Yes', 'performant-pdf-viewer' ),
			'no'      => __( 'No', 'performant-pdf-viewer' ),
			'shown'   => __( 'Shown', 'performant-pdf-viewer' ),
			'hidden'  => __( 'Hidden', 'performant-pdf-viewer' ),
			'ok'      => __( 'Complete', 'performant-pdf-viewer' ),
			'missing' => __( 'Missing', 'performant-pdf-viewer' ),
			'scroll'  => __( 'Scroll', 'performant-pdf-viewer' ),
			'page'    => __( 'Page by page', 'performant-pdf-viewer' ),
		);
		foreach ( array( 'toolbar', 'toolbar_show', 'sidebar', 'display' ) as $key ) {
			$words += self::choices( $key );
		}
		return $words[ $value ] ?? $value;
	}

	/**
	 * The words for each allowed value of a v0.2 setting, in the order the settings screen lists them (SPEC F12).
	 *
	 * @param string $key toolbar, toolbar_show, sidebar or display.
	 * @return array<string, string> Slug => translated label.
	 */
	public static function choices( string $key ): array {
		$all = array(
			'toolbar'      => array(
				'top'    => __( 'Top', 'performant-pdf-viewer' ),
				'bottom' => __( 'Bottom', 'performant-pdf-viewer' ),
				'both'   => __( 'Both', 'performant-pdf-viewer' ),
				'none'   => __( 'None', 'performant-pdf-viewer' ),
			),
			'toolbar_show' => array(
				'always' => __( 'Always shown', 'performant-pdf-viewer' ),
				'hover'  => __( 'Show on hover or focus', 'performant-pdf-viewer' ),
			),
			'sidebar'      => array(
				'closed' => __( 'Closed, with a button', 'performant-pdf-viewer' ),
				'open'   => __( 'Open at the start', 'performant-pdf-viewer' ),
				'hide'   => __( 'No sidebar', 'performant-pdf-viewer' ),
			),
			'display'      => array(
				'inline' => __( 'On the page', 'performant-pdf-viewer' ),
				'popup'  => __( 'In a pop-up', 'performant-pdf-viewer' ),
			),
		);
		return $all[ $key ] ?? array();
	}

	/**
	 * The library check's result, worked out once per request.
	 *
	 * @return array{problem: ?string, version: string}
	 */
	private static function library(): array {
		if ( null === self::$library ) {
			self::$library = array(
				'problem' => LibraryCheck::first_problem( self::$library_dir ),
				'version' => LibraryCheck::version( self::$library_dir ),
			);
		}
		return self::$library;
	}

	/**
	 * The Media Library's base address.
	 */
	private static function uploads_url(): string {
		$uploads = wp_get_upload_dir();
		return (string) $uploads['baseurl'];
	}

	/**
	 * A URL's host, with ":port" when the URL names a port.
	 *
	 * @param string $url A URL.
	 */
	private static function host( string $url ): string {
		$host = (string) wp_parse_url( $url, PHP_URL_HOST );
		$port = wp_parse_url( $url, PHP_URL_PORT );
		return is_int( $port ) ? $host . ':' . $port : $host;
	}
}
