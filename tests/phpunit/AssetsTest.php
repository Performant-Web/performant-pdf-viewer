<?php
/**
 * Assets: registration, once-only enqueue, head check, module data, labels.
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Assets;
use WP_UnitTestCase;

/**
 * Covers Assets.
 */
class AssetsTest extends WP_UnitTestCase {

	public function set_up() {
		parent::set_up();
		remove_action( 'wp_print_styles', 'print_emoji_styles' );
		Assets::reset();
		Assets::register_assets();
		wp_dequeue_style( 'perfpdf-viewer' );
		wp_dequeue_script_module( 'perfpdf-loader' );
	}

	public function tear_down() {
		Assets::reset();
		remove_all_filters( 'perfpdf_labels' );
		wp_dequeue_style( 'perfpdf-viewer' );
		wp_dequeue_script_module( 'perfpdf-loader' );
		parent::tear_down();
	}

	public function test_registered_but_not_enqueued() {
		$this->assertTrue( wp_style_is( 'perfpdf-viewer', 'registered' ) );
		$this->assertFalse( wp_style_is( 'perfpdf-viewer', 'enqueued' ) );
		$this->go_to( get_permalink( self::factory()->post->create( array( 'post_content' => 'Plain' ) ) ) );
		do_action( 'wp_enqueue_scripts' );  // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- Core hook.
		ob_start();
		wp_head();
		wp_footer();
		$this->assertStringNotContainsString( 'perfpdf', (string) ob_get_clean() );
	}

	public function test_enqueue_runs_once_and_carries_the_version() {
		Assets::enqueue();
		Assets::enqueue();
		Assets::enqueue();
		$this->assertTrue( wp_style_is( 'perfpdf-viewer', 'enqueued' ) );
		ob_start();
		wp_print_styles();
		$styles = (string) ob_get_clean();
		$this->assertSame( 1, substr_count( $styles, 'perfpdf-viewer-css' ) );
		$this->assertStringContainsString( 'ver=' . PERFPDF_VERSION, $styles );
		ob_start();
		wp_script_modules()->print_enqueued_script_modules();
		$modules = (string) ob_get_clean();
		$this->assertSame( 1, substr_count( $modules, 'perfpdf-loader-js-module' ) );
		$this->assertStringContainsString( 'ver=' . PERFPDF_VERSION, $modules );
	}

	/**
	 * The head check enqueues the stylesheet for a viewer.
	 *
	 * @dataProvider viewer_contents
	 *
	 * @param string $content Post content.
	 */
	public function test_head_check_enqueues_for_a_viewer( $content ) {
		$id = self::factory()->post->create( array( 'post_content' => $content ) );
		$this->go_to( get_permalink( $id ) );
		global $wpdb;
		$before = $wpdb->num_queries;
		Assets::maybe_enqueue_style();
		$this->assertSame( $before, $wpdb->num_queries );
		$this->assertTrue( wp_style_is( 'perfpdf-viewer', 'enqueued' ) );
	}

	public function viewer_contents() {
		return array(
			'shortcode' => array( '[performant_pdf_viewer id="1"]' ),
			'block'     => array( '<!-- wp:performant/pdf-viewer {"id":1} /-->' ),
		);
	}

	public function test_head_check_skips_archives_and_plain_posts() {
		self::factory()->post->create( array( 'post_content' => '[performant_pdf_viewer id="1"]' ) );
		$this->go_to( home_url( '/' ) );
		Assets::maybe_enqueue_style();
		$this->assertFalse( wp_style_is( 'perfpdf-viewer', 'enqueued' ) );
		$this->go_to( get_permalink( self::factory()->post->create( array( 'post_content' => 'Nothing' ) ) ) );
		Assets::maybe_enqueue_style();
		$this->assertFalse( wp_style_is( 'perfpdf-viewer', 'enqueued' ) );
	}

	public function test_module_data_from_the_manifest() {
		Assets::use_manifest( __DIR__ . '/fixtures/manifest.json' );
		$data = Assets::module_data();
		$this->assertSame( plugins_url( 'assets/', PERFPDF_FILE ), $data['base'] );
		$this->assertCount( 4, (array) $data['pdfjs'] );
		foreach ( (array) $data['pdfjs'] as $path ) {
			$this->assertStringEndsWith( '?ver=5.4.149', $path );
		}
		$folders = (array) $data['folders'];
		$this->assertSame( 'vendor/pdfjs/cmaps/', $folders['cmaps'] );
		$this->assertArrayHasKey( 'standardFonts', $folders );
		$this->assertArrayNotHasKey( 'wasm', $folders );
		$this->assertStringNotContainsString( '?', implode( '', $folders ) );
		$this->assertSame( 'viewer.js?ver=' . PERFPDF_VERSION, $data['modules']['viewer'] );
		$this->assertSame( 'toolbar.js?ver=' . PERFPDF_VERSION, $data['modules']['toolbar'] );
		foreach ( array( 'controls', 'pages', 'previousPage', 'nextPage', 'pageNumber', 'pageOf', 'pageAnnounce', 'pageRange', 'zoomOut', 'zoomIn', 'zoom', 'fitWidth', 'fitPage', 'search', 'searchField', 'previousMatch', 'nextMatch', 'matchCount', 'noMatches', 'download', 'print', 'printBlocked' ) as $key ) {
			$this->assertNotEmpty( $data['labels'][ $key ], $key );
		}
		$this->assertSame( 'print.js?ver=' . PERFPDF_VERSION, $data['modules']['print'] );
		$this->assertSame( 'fullscreen.js?ver=' . PERFPDF_VERSION, $data['modules']['fullscreen'] );
		$this->assertSame( 'password.js?ver=' . PERFPDF_VERSION, $data['modules']['password'] );
		foreach ( array( 'passwordNeeded', 'passwordField', 'passwordOpen', 'passwordWrong', 'passwordEmpty' ) as $key ) {
			$this->assertNotEmpty( $data['labels'][ $key ], $key );
		}
		$this->assertArrayNotHasKey( 'errorPassword', $data['labels'] );
		foreach ( array( 'download', 'print', 'printBlocked', 'fullScreen', 'exitFullScreen' ) as $key ) {
			$this->assertNotEmpty( $data['labels'][ $key ], $key );
		}
		$this->assertSame( 'sidebar.js?ver=' . PERFPDF_VERSION, $data['modules']['sidebar'] );
		$this->assertSame( 'Sidebar', $data['labels']['sidebar'] );
		$this->assertSame( 'Contents', $data['labels']['contents'] );
		$this->assertSame( 'The sidebar could not be opened.', $data['labels']['sidebarFailed'] );
		$this->assertSame( 'popup.js?ver=' . PERFPDF_VERSION, $data['modules']['popup'] );
		$this->assertNotEmpty( $data['labels']['openPopup'] );
		$this->assertSame( 'Close', $data['labels']['close'] );
		$this->assertLessThan( 3072, strlen( wp_json_encode( $data ) ) );
	}

	public function test_link_target_is_new_unless_the_filter_says_same() {
		$this->assertSame( 'new', Assets::module_data()['linkTarget'] );
		add_filter( 'perfpdf_external_link_target', static fn() => 'same' );
		$this->assertSame( 'same', Assets::module_data()['linkTarget'] );
		remove_all_filters( 'perfpdf_external_link_target' );
		add_filter( 'perfpdf_external_link_target', static fn() => 'other' );
		$this->assertSame( 'new', Assets::module_data()['linkTarget'] );
		remove_all_filters( 'perfpdf_external_link_target' );
	}

	public function test_missing_manifest_gives_empty_objects() {
		Assets::use_manifest( __DIR__ . '/fixtures/none.json' );
		$data = Assets::module_data();
		$this->assertSame( array(), (array) $data['pdfjs'] );
		$this->assertSame( array(), (array) $data['folders'] );
		$this->assertStringContainsString( '"pdfjs":{}', wp_json_encode( $data ) );
	}

	/**
	 * A manifest whose first_loaded lacks a key gives both objects empty, not a half-filled folders.
	 *
	 * @dataProvider partial_manifests
	 *
	 * @param string $file Fixture file name.
	 */
	public function test_partial_manifest_gives_empty_pdfjs_and_folders( $file ) {
		Assets::use_manifest( __DIR__ . '/fixtures/' . $file );
		$data = Assets::module_data();
		$this->assertSame( array(), (array) $data['pdfjs'] );
		$this->assertSame( array(), (array) $data['folders'] );
		$this->assertStringContainsString( '"pdfjs":{}', wp_json_encode( $data ) );
		$this->assertStringContainsString( '"folders":{}', wp_json_encode( $data ) );
	}

	public function partial_manifests() {
		return array(
			'first_loaded lacks worker'    => array( 'manifest-no-worker.json' ),
			'folders lacks standard_fonts' => array( 'manifest-no-standard-fonts.json' ),
		);
	}

	public function test_labels_filter_and_fallback() {
		add_filter(
			'perfpdf_labels',
			static function ( $labels ) {
				$labels['errorLoad'] = 'Custom';
				$labels['loading']   = array( 'bad' );
				return $labels;
			}
		);
		$labels = Assets::labels();
		$this->assertSame( 'Custom', $labels['errorLoad'] );
		$this->assertSame( 'Loading the PDF…', $labels['loading'] );
	}

	public function test_no_label_carries_our_name() {
		add_filter( 'perfpdf_labels', static fn( $labels ) => $labels );
		$labels = Assets::labels();
		$this->assertNotEmpty( $labels );
		foreach ( $labels as $key => $text ) {
			$this->assertIsString( $text, $key );
			$this->assertStringNotContainsStringIgnoringCase( 'performant', $text, $key );
		}
	}
}
