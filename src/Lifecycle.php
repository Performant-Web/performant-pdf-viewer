<?php
/**
 * Activation, the schema version and its migrations, the privacy text, and uninstall (SPEC §14, CORE C12, C13).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * Never touches a post, a block, a shortcode or an attachment, and never writes in a front-end request.
 */
final class Lifecycle {

	const DB_VERSION     = 1;
	const VERSION_OPTION = 'perfpdf_db_version';
	const KEEP_OPTION    = 'perfpdf_keep_data';

	/**
	 * Hook the admin-only work.
	 */
	public static function register(): void {
		add_action( 'admin_init', array( self::class, 'on_admin_init' ) );
	}

	/**
	 * Activation: create the options on this site. A network-wide activation creates nothing; each site does it on its first admin request.
	 *
	 * @param bool $network_wide Whether activated for the whole network.
	 */
	public static function activate( $network_wide = false ): void {
		if ( $network_wide ) {
			return;
		}
		self::ensure();
	}

	/**
	 * First admin request: create what is missing, migrate, and add the privacy text.
	 */
	public static function on_admin_init(): void {
		if ( ! is_admin() || wp_doing_ajax() ) {
			return;
		}
		self::ensure();
		self::migrate();
		self::add_privacy_text();
	}

	/**
	 * Create either option if it is missing. add_option never overwrites.
	 */
	public static function ensure(): void {
		add_option( self::VERSION_OPTION, self::DB_VERSION, '', true );
		add_option( ViewerSettings::OPTION, ViewerSettings::DEFAULTS, '', true );
	}

	/**
	 * Run each migration above the stored number, in order, storing the number after each.
	 */
	public static function migrate(): void {
		$stored = (int) get_option( self::VERSION_OPTION, 0 );
		$todo   = array_filter(
			self::migrations(),
			static function ( $number ) use ( $stored ) {
				return $number > $stored;
			},
			ARRAY_FILTER_USE_KEY
		);
		ksort( $todo );
		foreach ( $todo as $number => $method ) {
			self::$method();
			update_option( self::VERSION_OPTION, $number, true );
		}
	}

	/**
	 * Migrations by schema number, each the name of a private static method. v0.1 has none.
	 *
	 * @return array<int, string>
	 */
	private static function migrations(): array {
		return array();
	}

	/**
	 * Suggested text for the site's privacy policy (SPEC §13).
	 */
	public static function add_privacy_text(): void {
		if ( ! function_exists( 'wp_add_privacy_policy_content' ) ) {
			return;
		}
		wp_add_privacy_policy_content(
			'Performant PDF Viewer',
			wp_kses_post(
				wpautop( __( 'The PDF viewer loads everything from this site and stores nothing about visitors: no cookies and no record of who viewed a PDF.', 'performant-pdf-viewer' ) )
			)
		);
	}

	/**
	 * Uninstall every site: settings go unless the site chose to keep them.
	 */
	public static function uninstall(): void {
		if ( ! is_multisite() ) {
			self::uninstall_site();
			return;
		}
		$offset = 0;
		do {
			$ids = get_sites(
				array(
					'fields' => 'ids',
					'number' => 100,
					'offset' => $offset,
				)
			);
			foreach ( $ids as $id ) {
				switch_to_blog( (int) $id );
				self::uninstall_site();
				restore_current_blog();
			}
			$offset += 100;
			$more    = count( $ids ) >= 100;
		} while ( $more );
	}

	/**
	 * Uninstall the current site.
	 */
	private static function uninstall_site(): void {
		if ( ! get_option( self::KEEP_OPTION ) ) {
			delete_option( ViewerSettings::OPTION );
		}
		delete_option( self::KEEP_OPTION );
		delete_option( self::VERSION_OPTION );
	}
}
