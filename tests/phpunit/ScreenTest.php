<?php
/**
 * Screen: Settings → PDF Viewer (SPEC F6).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Admin\Screen;
use Performant\PdfViewer\Lifecycle;
use Performant\PdfViewer\ViewerSettings;
use WP_UnitTestCase;

/**
 * Covers Admin\Screen.
 */
class ScreenTest extends WP_UnitTestCase {

	/**
	 * Forget the settings errors of earlier tests.
	 */
	private function clear_errors(): void {
		$GLOBALS['wp_settings_errors'] = array(); // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- Test reset.
	}

	public function set_up() {
		parent::set_up();
		$this->clear_errors();
		add_filter( 'wp_default_autoload_value', array( Screen::class, 'default_autoload' ), 10, 2 );
	}

	public function tear_down() {
		remove_filter( 'wp_default_autoload_value', array( Screen::class, 'default_autoload' ), 10 );
		remove_all_filters( 'perfpdf_capability' );
		$this->clear_errors();
		parent::tear_down();
	}

	public function test_bad_height_keeps_the_stored_one_with_one_error(): void {
		$input = array(
			'height' => '5px',
			'layout' => 'page',
		);
		$out   = Screen::sanitize_defaults( $input );
		Screen::sanitize_defaults( array( 'height' => '5px' ) );

		$this->assertSame( '80vh', $out['height'] );
		$this->assertSame( 'page', $out['layout'] );
		$errors = get_settings_errors( 'perfpdf_settings' );
		$this->assertCount( 1, $errors );
		$this->assertSame( 'perfpdf_height', $errors[0]['code'] );
		$this->assertSame( 'Enter a height from 200px to 3000px, or from 20vh to 100vh.', $errors[0]['message'] );
	}

	public function test_valid_height_adds_no_error(): void {
		$out = Screen::sanitize_defaults( array( 'height' => '600px' ) );

		$this->assertSame( '600px', $out['height'] );
		$this->assertSame( array(), get_settings_errors( 'perfpdf_settings' ) );
	}

	public function test_keep_data_is_not_autoloaded_and_unticked_saves_zero(): void {
		Screen::register_settings();
		update_option( Lifecycle::KEEP_OPTION, Screen::sanitize_keep( '1' ) );
		$this->assertArrayNotHasKey( Lifecycle::KEEP_OPTION, wp_load_alloptions( true ) );
		$this->assertSame( 0, Screen::sanitize_keep( null ) );
		$this->assertSame( 1, Screen::sanitize_keep( '1' ) );
	}

	public function test_capability_filter_reaches_the_menu_and_the_option_page(): void {
		$this->assertSame( 'manage_options', Screen::capability() );
		add_filter( 'perfpdf_capability', static fn() => 'edit_posts' );
		$this->assertSame( 'edit_posts', Screen::capability() );
		Screen::register();
		// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- Core's hook, named by our settings group.
		$cap = apply_filters( 'option_page_capability_perfpdf', 'manage_options' );
		$this->assertSame( 'edit_posts', $cap );
	}

	public function test_screen_prints_its_parts_in_few_queries_and_enqueues_style_only_there(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		\Performant\PdfViewer\Status::reset();

		wp_get_theme()->get( 'Name' ); // Core's own theme lookups are not ours to count.
		$queries = array();
		$collect = static function ( $sql ) use ( &$queries ) {
			$queries[] = $sql;
			return $sql;
		};
		add_filter( 'query', $collect );
		ob_start();
		Screen::render();
		$html = (string) ob_get_clean();
		remove_filter( 'query', $collect );
		$this->assertLessThanOrEqual( 4, count( $queries ), implode( "\n", $queries ) );

		$this->assertStringContainsString( 'perfpdf-status', $html );
		foreach ( array( '[layout]', '[height]', '[download]', '[print]', '[toolbar]', '[toolbar_show]', '[sidebar]', '[display]', 'perfpdf_keep_data', 'readonly' ) as $needle ) {
			$this->assertStringContainsString( $needle, $html );
		}
		$this->assertStringContainsString( 'plugin_version:', $html );

		Screen::enqueue( 'index.php' );
		$this->assertFalse( wp_style_is( 'perfpdf-admin', 'enqueued' ) );
		Screen::enqueue( Screen::HOOK );
		$this->assertTrue( wp_style_is( 'perfpdf-admin', 'enqueued' ) );
	}

	public function test_the_four_rows_render_in_order_with_the_default_checked(): void {
		ob_start();
		Screen::render();
		$html = (string) ob_get_clean();

		$last = 0;
		foreach ( array( '[print]', '[toolbar]', '[toolbar_show]', '[sidebar]', '[display]' ) as $needle ) {
			$at = strpos( $html, $needle );
			$this->assertNotFalse( $at, $needle );
			$this->assertGreaterThan( $last, $at, $needle );
			$last = $at;
		}
		foreach ( array( 'top', 'always', 'closed', 'inline' ) as $value ) {
			$this->assertMatchesRegularExpression( '/value="' . $value . '"\s+checked=/', $html, $value );
		}
		foreach ( array( 'Both', 'Show on hover or focus', 'Open at the start', 'No sidebar', 'In a pop-up' ) as $label ) {
			$this->assertStringContainsString( $label, $html );
		}
	}

	public function test_saved_defaults_reach_a_viewer_and_its_own_value_wins(): void {
		update_option(
			ViewerSettings::OPTION,
			Screen::sanitize_defaults(
				array(
					'toolbar'      => 'bottom',
					'toolbar_show' => 'hover',
					'sidebar'      => 'open',
					'display'      => 'popup',
				)
			)
		);

		$viewer = ViewerSettings::for_viewer( array(), 1 );
		$this->assertSame( 'bottom', $viewer['toolbar'] );
		$this->assertSame( 'hover', $viewer['toolbar_show'] );
		$this->assertSame( 'open', $viewer['sidebar'] );
		$this->assertSame( 'popup', $viewer['display'] );
		$this->assertSame( 'top', ViewerSettings::for_viewer( array( 'toolbar' => 'top' ), 1 )['toolbar'] );
	}

	public function test_a_forged_value_keeps_the_earlier_one_without_a_message(): void {
		update_option( ViewerSettings::OPTION, Screen::sanitize_defaults( array( 'toolbar' => 'both' ) ) );
		$this->clear_errors();

		$out = Screen::sanitize_defaults( array( 'toolbar' => 'sideways' ) );

		$this->assertSame( 'both', $out['toolbar'] );
		$this->assertSame( array(), get_settings_errors( 'perfpdf_settings' ) );
	}

	public function test_a_subscriber_cannot_save(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );

		$this->assertFalse( current_user_can( Screen::capability() ) );
		$this->assertSame( 'manage_options', Screen::capability() );
	}

	public function test_saving_on_a_second_site_leaves_the_first_unchanged(): void {
		if ( ! is_multisite() ) {
			$this->markTestSkipped( 'Multisite only.' );
		}
		update_option( ViewerSettings::OPTION, ViewerSettings::DEFAULTS );
		$second = self::factory()->blog->create();
		switch_to_blog( $second );
		update_option( ViewerSettings::OPTION, Screen::sanitize_defaults( array( 'layout' => 'page' ) ) );
		restore_current_blog();

		$this->assertSame( 'scroll', ViewerSettings::site_defaults()['layout'] );
	}
}
