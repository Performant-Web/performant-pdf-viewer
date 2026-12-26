<?php
/**
 * Status: the status-header table (first line wins), the Site Health info and the diagnostics text (SPEC F6, §12).
 *
 * @package Performant\PdfViewer
 */

// phpcs:disable WordPress.WP.AlternativeFunctions -- The library fixture is plain files written to a temporary folder.

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\LibraryCheck;
use Performant\PdfViewer\Status;
use Performant\PdfViewer\ViewerSettings;
use WP_UnitTestCase;

/**
 * Covers Status. Each test checks its own complete library folder under the system temp dir.
 */
class StatusTest extends WP_UnitTestCase {

	const DIAGNOSTICS_KEYS = array(
		'plugin_version',
		'pdfjs_version',
		'wordpress',
		'php',
		'database',
		'web_server',
		'multisite',
		'theme',
		'plugins',
		'layout',
		'height',
		'download',
		'print',
		'toolbar',
		'toolbar_show',
		'sidebar',
		'display',
		'keep_data',
		'library',
		'uploads_same_site',
		'plugins_same_site',
		'pdf_count',
	);

	/**
	 * The temporary library folder for this test.
	 *
	 * @var string
	 */
	private string $dir;

	/**
	 * The SQL seen through the 'query' filter during the query-budget test.
	 *
	 * @var string[]
	 */
	private array $queries = array();

	public function set_up() {
		parent::set_up();
		$this->dir = sys_get_temp_dir() . '/perfpdf-status-' . uniqid();
		mkdir( $this->dir . '/build', 0777, true );
		file_put_contents( $this->dir . '/build/pdf.mjs', 'library code' );
		file_put_contents( $this->dir . '/build/pdf.worker.min.mjs', 'worker code' );
		$files = array();
		foreach ( array( 'build/pdf.mjs', 'build/pdf.worker.min.mjs' ) as $path ) {
			$files[] = array(
				'path'   => $path,
				'size'   => filesize( $this->dir . '/' . $path ),
				'sha256' => hash_file( 'sha256', $this->dir . '/' . $path ),
			);
		}
		file_put_contents(
			$this->dir . '/manifest.json',
			wp_json_encode(
				array(
					'version' => '4.0.1',
					'files'   => $files,
				)
			)
		);
		Status::reset( $this->dir );
	}

	public function tear_down() {
		Status::reset();
		remove_all_filters( 'upload_dir' );
		remove_all_filters( 'plugins_url' );
		remove_all_filters( 'perfpdf_learn_more_url' );
		remove_all_filters( 'query' );
		foreach ( array( '/build/pdf.mjs', '/build/pdf.worker.min.mjs', '/manifest.json' ) as $file ) {
			if ( is_file( $this->dir . $file ) ) {
				unlink( $this->dir . $file );
			}
		}
		rmdir( $this->dir . '/build' );
		rmdir( $this->dir );
		parent::tear_down();
	}

	public function test_all_well_is_green_with_the_pdf_count() {
		$header = Status::header();
		$this->assertSame( 'ready', $header['key'] );
		$this->assertSame( 'green', $header['level'] );
		$this->assertNull( $header['learn_more'] );
		$this->assertStringEndsWith( ' 0 PDFs in your Media Library.', $header['text'] );
		$this->assertSame( array(), Status::problems() );

		$this->pdf();
		$trashed = $this->pdf();
		self::factory()->attachment->create_object( 'photo.jpg', 0, array( 'post_mime_type' => 'image/jpeg' ) );
		wp_trash_post( $trashed );
		Status::reset( $this->dir );

		$this->assertStringEndsWith( ' 1 PDF in your Media Library.', Status::header()['text'] );
	}

	public function test_uploads_on_another_host_is_the_uploads_line_and_wins_over_plugins() {
		$this->upload_base( 'https://cdn.example.test/wp-content/uploads' );

		$header = Status::header();
		$this->assertSame( 'uploads_host', $header['key'] );
		$this->assertSame( 'amber', $header['level'] );
		$this->assertStringContainsString( 'served from cdn.example.test, not from example.org', $header['text'] );

		$this->plugins_base( 'https://static.example.test/wp-content/plugins' );

		$this->assertSame( 'uploads_host', Status::header()['key'] );
		$this->assertSame( array( 'uploads_host', 'plugins_host' ), wp_list_pluck( Status::problems(), 'key' ) );
		$this->assertStringContainsString( 'static.example.test', Status::problems()[1]['text'] );
	}

	public function test_a_named_port_is_part_of_the_host() {
		$this->upload_base( 'http://example.org:8080/wp-content/uploads' );

		$this->assertStringContainsString( 'served from example.org:8080, not from example.org,', Status::header()['text'] );
	}

	public function test_changed_library_is_red_and_first() {
		file_put_contents( $this->dir . '/build/pdf.worker.min.mjs', 'worker c0de' );
		$this->upload_base( 'https://cdn.example.test/wp-content/uploads' );
		$this->plugins_base( 'https://static.example.test/wp-content/plugins' );

		$header = Status::header();
		$this->assertSame( 'library', $header['key'] );
		$this->assertSame( 'red', $header['level'] );
		$this->assertStringContainsString( 'assets/vendor/pdfjs/build/pdf.worker.min.mjs', $header['text'] );
		$this->assertSame( array( 'library', 'uploads_host', 'plugins_host' ), wp_list_pluck( Status::problems(), 'key' ) );
	}

	public function test_missing_manifest_is_red_and_the_version_is_missing() {
		unlink( $this->dir . '/manifest.json' );

		$this->assertStringContainsString( LibraryCheck::MANIFEST_PROBLEM, Status::header()['text'] );
		$this->assertStringContainsString( "\npdfjs_version: missing\n", Status::diagnostics() );
		$this->assertStringContainsString( "\nlibrary: error: " . LibraryCheck::MANIFEST_PROBLEM . "\n", Status::diagnostics() );
	}

	public function test_learn_more_filter_receives_the_key_and_its_url_is_used() {
		$this->upload_base( 'https://cdn.example.test/wp-content/uploads' );
		$received = null;
		add_filter(
			'perfpdf_learn_more_url',
			static function ( $url, $key ) use ( &$received ) {
				$received = $key;
				return 'https://docs.example.test/uploads';
			},
			10,
			2
		);

		$this->assertSame( 'https://docs.example.test/uploads', Status::header()['learn_more'] );
		$this->assertSame( 'uploads_host', $received );
	}

	public function test_diagnostics_has_every_key_in_order_and_nothing_private() {
		$this->pdf();
		$this->upload_base( 'https://cdn.example.test/wp-content/uploads' );

		$text  = Status::diagnostics();
		$lines = explode( "\n", $text );

		$this->assertSame( '### Performant PDF Viewer diagnostics ###', array_shift( $lines ) );
		$keys = array_map(
			static function ( $line ) {
				return strstr( $line, ': ', true );
			},
			$lines
		);
		$this->assertSame( self::DIAGNOSTICS_KEYS, $keys );
		$this->assertContains( 'plugin_version: ' . PERFPDF_VERSION, $lines );
		$this->assertContains( 'pdfjs_version: 4.0.1', $lines );
		$this->assertContains( 'library: ok', $lines );
		$this->assertContains( 'uploads_same_site: no', $lines );
		$this->assertContains( 'plugins_same_site: yes', $lines );
		$this->assertContains( 'pdf_count: 1', $lines );
		$this->assertContains( 'download: shown', $lines );
		$this->assertContains( 'toolbar: top', $lines );
		$this->assertContains( 'toolbar_show: always', $lines );
		$this->assertContains( 'sidebar: closed', $lines );
		$this->assertContains( 'display: inline', $lines );
		foreach ( array( 'Annual report 2026', 'report.pdf', 'cdn.example.test', (string) wp_parse_url( home_url(), PHP_URL_HOST ) ) as $private ) {
			$this->assertStringNotContainsString( $private, $text );
		}
	}

	public function test_site_health_adds_the_section_with_the_f6_fields() {
		$info = Status::site_health( array( 'wp-core' => array() ) );

		$this->assertArrayHasKey( 'wp-core', $info );
		$this->assertSame( 'Performant PDF Viewer', $info['performant-pdf-viewer']['label'] );
		$fields = $info['performant-pdf-viewer']['fields'];
		$this->assertSame(
			array( 'plugin_version', 'pdfjs_version', 'layout', 'height', 'download', 'print', 'toolbar', 'toolbar_show', 'sidebar', 'display', 'keep_data', 'library', 'uploads_same_site', 'plugins_same_site', 'pdf_count' ),
			array_keys( $fields )
		);
		$this->assertSame( 'shown', $fields['download']['debug'] );
		$this->assertSame( 'Shown', $fields['download']['value'] );
		$this->assertSame( 'top', $fields['toolbar']['debug'] );
		$this->assertSame( 'Top', $fields['toolbar']['value'] );
		$this->assertSame( 'Always shown', $fields['toolbar_show']['value'] );
		$this->assertSame( 'Closed, with a button', $fields['sidebar']['value'] );
		$this->assertSame( 'On the page', $fields['display']['value'] );
		$this->assertSame( '4.0.1', $fields['pdfjs_version']['value'] );
	}

	public function test_site_health_is_hooked() {
		$this->assertSame( 10, has_filter( 'debug_information', array( Status::class, 'site_health' ) ) );
	}

	public function test_header_and_diagnostics_make_at_most_one_query_and_no_write() {
		// What a loaded admin page has already read (autoloaded options, the theme, the plugin headers), so the count is ours only.
		ViewerSettings::site_defaults();
		get_option( 'perfpdf_keep_data' );
		wp_get_theme()->get( 'Name' );
		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}
		get_plugins();
		if ( is_multisite() ) {
			// Core loads it with the network's options on every request (wp_load_core_site_options()).
			get_site_option( 'active_sitewide_plugins' );
		}
		Status::reset( $this->dir );
		add_filter(
			'query',
			function ( $query ) {
				$this->queries[] = $query;
				return $query;
			}
		);
		global $wpdb;
		$before = $wpdb->num_queries;

		Status::header();
		Status::diagnostics();

		$this->assertLessThanOrEqual( 1, $wpdb->num_queries - $before, implode( "\n", $this->queries ) );
		foreach ( $this->queries as $query ) {
			$this->assertDoesNotMatchRegularExpression( '/^\s*(INSERT|UPDATE|DELETE|REPLACE|ALTER|CREATE|DROP)\b/i', $query );
		}
	}

	public function test_each_site_reports_its_own_defaults() {
		if ( ! is_multisite() ) {
			$this->markTestSkipped( 'Multisite only.' );
		}
		$second = self::factory()->blog->create();
		switch_to_blog( $second );
		update_option( ViewerSettings::OPTION, array( 'download' => false ) + ViewerSettings::DEFAULTS );
		$there = Status::diagnostics();
		restore_current_blog();

		$this->assertStringContainsString( "\ndownload: hidden\n", $there );
		$this->assertStringContainsString( "\ndownload: shown\n", Status::diagnostics() );
	}

	/**
	 * Makes a PDF in the Media Library.
	 *
	 * @return int The attachment ID.
	 */
	private function pdf(): int {
		return self::factory()->attachment->create_object(
			'report.pdf',
			0,
			array(
				'post_mime_type' => 'application/pdf',
				'post_title'     => 'Annual report 2026',
				'post_status'    => 'inherit',
			)
		);
	}

	/**
	 * Serves the Media Library from another base address.
	 *
	 * @param string $baseurl The uploads base URL.
	 */
	private function upload_base( string $baseurl ): void {
		add_filter(
			'upload_dir',
			static function ( $dirs ) use ( $baseurl ) {
				$dirs['baseurl'] = $baseurl;
				$dirs['url']     = $baseurl . $dirs['subdir'];
				return $dirs;
			}
		);
	}

	/**
	 * Serves the plugins from another base address.
	 *
	 * @param string $base The plugins base URL.
	 */
	private function plugins_base( string $base ): void {
		add_filter(
			'plugins_url',
			static function () use ( $base ) {
				return $base;
			}
		);
	}
}

// phpcs:enable WordPress.WP.AlternativeFunctions
