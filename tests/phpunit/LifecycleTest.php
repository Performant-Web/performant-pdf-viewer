<?php
/**
 * Lifecycle: activation, first admin request, migrations, privacy text and uninstall (SPEC §14).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Lifecycle;
use Performant\PdfViewer\ViewerSettings;
use WP_UnitTestCase;

/**
 * Covers Lifecycle.
 */
class LifecycleTest extends WP_UnitTestCase {

	const OPTIONS = array( 'perfpdf_db_version', 'perfpdf_settings', 'perfpdf_keep_data' );

	public function set_up() {
		parent::set_up();
		$this->clear_options();
	}

	public function tear_down() {
		$this->clear_options();
		set_current_screen( 'front' );
		parent::tear_down();
	}

	/**
	 * Fire admin_init with only our callback: core's would call wordpress.org and send headers.
	 */
	private function run_admin_init() {
		remove_all_actions( 'admin_init' );
		Lifecycle::register();
		do_action( 'admin_init' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound
	}

	private function clear_options() {
		foreach ( self::OPTIONS as $name ) {
			delete_option( $name );
		}
	}

	public function test_activation_creates_autoloaded_options_under_300_bytes() {
		Lifecycle::activate();

		$this->assertSame( 1, get_option( 'perfpdf_db_version' ) );
		$this->assertSame( ViewerSettings::DEFAULTS, get_option( 'perfpdf_settings' ) );
		wp_cache_delete( 'alloptions', 'options' );
		$all = wp_load_alloptions();
		$this->assertArrayHasKey( 'perfpdf_db_version', $all );
		$this->assertArrayHasKey( 'perfpdf_settings', $all );
		$this->assertLessThan( 300, strlen( wp_json_encode( array( 1, ViewerSettings::DEFAULTS ) ) ) );
	}

	public function test_activating_again_keeps_changed_settings() {
		Lifecycle::activate();
		$changed           = ViewerSettings::DEFAULTS;
		$changed['layout'] = 'paged';
		update_option( 'perfpdf_settings', $changed );

		Lifecycle::activate();

		$this->assertSame( $changed, get_option( 'perfpdf_settings' ) );
	}

	public function test_network_wide_activation_creates_nothing() {
		Lifecycle::activate( true );

		$this->assertFalse( get_option( 'perfpdf_db_version' ) );
		$this->assertFalse( get_option( 'perfpdf_settings' ) );
	}

	public function test_front_end_request_creates_nothing_and_admin_init_creates_both() {
		$this->go_to( home_url() );
		do_action( 'wp' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound
		$this->assertFalse( get_option( 'perfpdf_db_version' ) );
		$this->assertFalse( get_option( 'perfpdf_settings' ) );

		set_current_screen( 'dashboard' );
		$this->run_admin_init();
		$this->assertSame( 1, get_option( 'perfpdf_db_version' ) );
		$this->assertSame( ViewerSettings::DEFAULTS, get_option( 'perfpdf_settings' ) );
	}

	public function test_migrate_at_the_current_version_writes_nothing() {
		add_option( 'perfpdf_db_version', 1 );
		$writes = 0;
		add_action(
			'update_option',
			static function () use ( &$writes ) {
				++$writes;
			}
		);

		Lifecycle::migrate();

		$this->assertSame( 0, $writes );
		$this->assertSame( 1, get_option( 'perfpdf_db_version' ) );
	}

	public function test_uninstall_deletes_all_three_options() {
		Lifecycle::activate();
		update_option( 'perfpdf_keep_data', false );

		Lifecycle::uninstall();

		foreach ( self::OPTIONS as $name ) {
			$this->assertFalse( get_option( $name ), $name );
		}
	}

	public function test_uninstall_keeps_settings_when_asked() {
		Lifecycle::activate();
		update_option( 'perfpdf_keep_data', true );

		Lifecycle::uninstall();

		$this->assertSame( ViewerSettings::DEFAULTS, get_option( 'perfpdf_settings' ) );
		$this->assertFalse( get_option( 'perfpdf_keep_data' ) );
		$this->assertFalse( get_option( 'perfpdf_db_version' ) );
	}

	public function test_uninstall_covers_every_site_of_a_network() {
		if ( ! is_multisite() ) {
			$this->markTestSkipped( 'Multisite only.' );
		}
		$ids = array( get_current_blog_id() );
		for ( $i = 0; $i < 2; $i++ ) {
			$ids[] = self::factory()->blog->create();
		}
		foreach ( $ids as $id ) {
			switch_to_blog( $id );
			Lifecycle::activate();
			restore_current_blog();
		}

		Lifecycle::uninstall();

		foreach ( $ids as $id ) {
			switch_to_blog( $id );
			$this->assertFalse( get_option( 'perfpdf_settings' ), "site $id" );
			$this->assertFalse( get_option( 'perfpdf_db_version' ), "site $id" );
			restore_current_blog();
		}
	}

	public function test_lifecycle_leaves_content_untouched() {
		$content = "<!-- wp:paragraph --><p>x</p><!-- /wp:paragraph -->\n[performant_pdf_viewer id=\"1\"]";
		$post_id = self::factory()->post->create( array( 'post_content' => $content ) );
		$pdf_id  = self::factory()->attachment->create_object(
			array(
				'post_mime_type' => 'application/pdf',
				'post_title'     => 'Doc',
				'file'           => 'doc.pdf',
			)
		);
		update_post_meta( $pdf_id, '_wp_attachment_metadata', array( 'filesize' => 10 ) );
		$snapshot = function () use ( $post_id, $pdf_id ) {
			$post = get_post( $post_id, ARRAY_A );
			return array( $post['post_content'], $post['post_modified'], get_post_meta( $pdf_id, '_wp_attachment_metadata', true ), get_post( $pdf_id, ARRAY_A ) );
		};
		$before   = $snapshot();

		Lifecycle::activate();
		set_current_screen( 'dashboard' );
		$this->run_admin_init();
		Lifecycle::uninstall();

		$this->assertSame( $before, $snapshot() );
	}

	public function test_admin_init_adds_the_privacy_text_once() {
		set_current_screen( 'dashboard' );
		$this->run_admin_init();
		$this->run_admin_init();

		$found = array_filter(
			\WP_Privacy_Policy_Content::get_suggested_policy_text(),
			static function ( $item ) {
				return 'Performant PDF Viewer' === $item['plugin_name'];
			}
		);
		$this->assertCount( 1, $found );
		$this->assertStringContainsString(
			'The PDF viewer loads everything from this site and stores nothing about visitors: no cookies and no record of who viewed a PDF.',
			reset( $found )['policy_text']
		);
	}
}
