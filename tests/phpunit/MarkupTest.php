<?php
/**
 * Markup: the four F3 states, the cap, the notes and the query budget.
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Assets;
use Performant\PdfViewer\Markup;
use Performant\PdfViewer\ViewerSettings;
use WP_UnitTestCase;

/**
 * Covers Markup.
 */
class MarkupTest extends WP_UnitTestCase {

	/**
	 * SQL seen during the query-budget test.
	 *
	 * @var string[]
	 */
	private $queries = array();

	public function set_up() {
		parent::set_up();
		Assets::reset();
		Assets::register_assets();
		Markup::reset();
		wp_dequeue_style( 'perfpdf-viewer' );
		wp_dequeue_script_module( 'perfpdf-loader' );
	}

	public function tear_down() {
		Markup::reset();
		Assets::reset();
		remove_filter( 'upload_dir', array( __CLASS__, 'cdn_upload_dir' ) );
		remove_all_filters( 'perfpdf_max_viewers' );
		remove_all_filters( 'query' );
		wp_dequeue_style( 'perfpdf-viewer' );
		wp_dequeue_script_module( 'perfpdf-loader' );
		parent::tear_down();
	}

	/**
	 * Makes a PDF in the Media Library.
	 *
	 * @param string $title The post title.
	 * @return int The attachment ID.
	 */
	private function pdf( string $title = 'Annual report 2026' ): int {
		$id = self::factory()->attachment->create_object(
			'report.pdf',
			0,
			array(
				'post_mime_type' => 'application/pdf',
				'post_title'     => $title,
				'post_status'    => 'inherit',
			)
		);
		wp_update_attachment_metadata( $id, array( 'filesize' => 1258291 ) );
		return $id;
	}

	public function test_waiting_figure_and_enqueue() {
		$id  = $this->pdf();
		$url = set_url_scheme( wp_get_attachment_url( $id ) );
		$out = Markup::render( $id, array() );

		$this->assertStringContainsString( 'data-perfpdf-state="waiting"', $out );
		$this->assertStringContainsString( 'style="--perfpdf-height:80vh"', $out );
		$this->assertStringContainsString( '<p class="perfpdf__placeholder">Annual report 2026<br>PDF, 1.2 MB</p>', $out );
		$this->assertStringContainsString( '<a href="' . esc_url( $url ) . '">Annual report 2026 (PDF, 1.2 MB)</a>', $out );
		$this->assertStringNotContainsString( "\n", $out );

		preg_match( '/data-perfpdf="([^"]*)"/', $out, $m );
		$this->assertSame(
			array(
				'url'          => $url,
				'title'        => 'Annual report 2026',
				'layout'       => 'scroll',
				'height'       => '80vh',
				'page'         => 1,
				'download'     => true,
				'print'        => true,
				'toolbar'      => 'top',
				'toolbar_show' => 'always',
				'sidebar'      => 'closed',
				'display'      => 'inline',
			),
			json_decode( html_entity_decode( $m[1] ), true )
		);
		$this->assertTrue( wp_style_is( 'perfpdf-viewer', 'enqueued' ) );
		$queue = new \ReflectionProperty( wp_script_modules(), 'queue' );
		$queue->setAccessible( true );
		$this->assertContains( 'perfpdf-loader', $queue->getValue( wp_script_modules() ) );
	}

	public function test_waiting_figure_json_carries_the_four_new_settings() {
		$id  = $this->pdf();
		$out = Markup::render(
			$id,
			array(
				'toolbar' => 'both',
				'sidebar' => 'open',
			)
		);
		preg_match( '/data-perfpdf="([^"]*)"/', $out, $m );
		$data = json_decode( html_entity_decode( $m[1] ), true );

		$this->assertSame( 'both', $data['toolbar'] );
		$this->assertSame( 'open', $data['sidebar'] );
		$this->assertSame( 'always', $data['toolbar_show'] );
		$this->assertSame( 'inline', $data['display'] );
	}

	public function test_not_found_notes() {
		$this->assertSame( '', Markup::render( 999999, array() ) );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertSame( '', Markup::render( 999999, array() ) );

		$post = self::factory()->post->create();
		$this->go_to( get_permalink( $post ) );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->assertSame(
			'<p class="perfpdf-note" role="note">PDF Viewer: there is no PDF with ID 999999 in the Media Library. Edit this page to choose another file.</p>',
			Markup::render( 999999, array() )
		);
	}

	public function test_not_found_without_current_post() {
		$this->go_to( '/' );
		$GLOBALS['post'] = null; // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'author' ) ) );
		$this->assertSame( '', Markup::render( 999999, array() ) );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->assertStringContainsString( 'perfpdf-note', Markup::render( 999999, array() ) );
	}

	/**
	 * Points uploads at another host, as a CDN plugin does.
	 *
	 * @param array $dirs Upload directory data.
	 * @return array
	 */
	public static function cdn_upload_dir( $dirs ) {
		$dirs['baseurl'] = 'http://cdn.example.test/uploads';
		return $dirs;
	}

	public function test_other_host() {
		$id = $this->pdf();
		add_filter( 'upload_dir', array( __CLASS__, 'cdn_upload_dir' ) );
		$out = Markup::render( $id, array() );
		$this->assertStringContainsString( 'data-perfpdf-state="other-host"', $out );
		$this->assertStringContainsString( 'href="http://cdn.example.test/uploads/', $out );
		$this->assertStringNotContainsString( 'perfpdf-note', $out );
		$this->assertFalse( wp_style_is( 'perfpdf-viewer', 'enqueued' ) );

		$post = self::factory()->post->create();
		$this->go_to( get_permalink( $post ) );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->assertStringContainsString( 'This PDF is served from cdn.example.test, so it shows as a link.', Markup::render( $id, array() ) );
	}

	public function test_cap() {
		$id = $this->pdf();
		$n  = 0;
		for ( $i = 0; $i < 21; $i++ ) {
			$n += false !== strpos( Markup::render( $id, array() ), 'data-perfpdf-state="waiting"' ) ? 1 : 0;
		}
		$this->assertSame( 20, $n );
		$this->assertStringContainsString( 'data-perfpdf-state="link-only"', Markup::render( $id, array() ) );
	}

	public function test_filtered_cap_and_uncounted_states() {
		$id = $this->pdf();
		add_filter( 'perfpdf_max_viewers', static fn() => 1 );
		Markup::render( 999999, array() );
		$this->assertStringContainsString( 'waiting', Markup::render( $id, array() ) );
		$this->assertStringContainsString( 'link-only', Markup::render( $id, array() ) );

		Markup::reset();
		add_filter( 'perfpdf_max_viewers', '__return_false', 11 );
		$this->assertStringContainsString( 'link-only', Markup::render( $id, array() ) );
	}

	public function test_popup_state() {
		$id  = $this->pdf();
		$out = Markup::render( $id, array( 'display' => 'popup' ) );
		$this->assertStringContainsString( 'data-perfpdf-state="popup"', $out );
		$this->assertStringContainsString( '<p class="perfpdf__open"><button type="button" hidden>Open the PDF: Annual report 2026</button></p>', $out );
		$this->assertStringContainsString( 'class="perfpdf__link"', $out );
		$this->assertStringContainsString( 'data-perfpdf="', $out );
		$this->assertStringNotContainsString( 'perfpdf__stage', $out );
		$this->assertStringNotContainsString( '--perfpdf-height', $out );
		$this->assertStringContainsString( 'data-perfpdf-state="waiting"', Markup::render( $id, array( 'display' => 'inline' ) ) );
	}

	public function test_popup_counts_toward_the_cap_and_feed() {
		$id = $this->pdf();
		for ( $i = 0; $i < 20; $i++ ) {
			$this->assertStringContainsString( 'state="popup"', Markup::render( $id, array( 'display' => 'popup' ) ) );
		}
		$this->assertStringContainsString( 'state="link-only"', Markup::render( $id, array( 'display' => 'popup' ) ) );
		Markup::reset();
		$this->go_to( get_feed_link() );
		$this->assertStringContainsString( 'state="link-only"', Markup::render( $id, array( 'display' => 'popup' ) ) );
	}

	public function test_popup_title_is_escaped() {
		// Post titles are filtered on save for most users; remove that so the markup is what escapes.
		kses_remove_filters();
		$id = $this->pdf( '<script>x</script>' );
		kses_init_filters();
		$out = Markup::render( $id, array( 'display' => 'popup' ) );
		$this->assertStringNotContainsString( '<script>', $out );
		$this->assertStringContainsString( 'Open the PDF: &lt;script&gt;x&lt;/script&gt;', $out );
	}

	public function test_feed() {
		$id = $this->pdf();
		$this->go_to( get_feed_link() );
		$this->assertStringContainsString( 'data-perfpdf-state="link-only"', Markup::render( $id, array() ) );
	}

	public function test_title_is_escaped() {
		$id  = $this->pdf( '<b>Q&A</b>' );
		$out = Markup::render( $id, array() );
		$this->assertStringNotContainsString( '<b>', $out );
		$this->assertStringContainsString( '&lt;b&gt;Q&amp;A&lt;/b&gt;', $out );
	}

	public function test_wrapper_is_appended() {
		$id  = $this->pdf();
		$out = Markup::render(
			$id,
			array(),
			array(
				'class' => 'alignwide',
				'style' => 'margin-top:2em',
			)
		);
		$this->assertStringContainsString( 'class="perfpdf wp-block-performant-pdf-viewer alignwide"', $out );
		$this->assertStringContainsString( 'style="--perfpdf-height:80vh;margin-top:2em"', $out );
	}

	public function test_query_budget_and_no_writes() {
		$id = $this->pdf();
		add_option( ViewerSettings::OPTION, ViewerSettings::DEFAULTS, '', true );
		wp_cache_flush();
		wp_load_alloptions(); // A real request has the autoloaded options before any viewer prints.
		$this->queries = array();
		add_filter(
			'query',
			function ( $sql ) {
				$this->queries[] = $sql;
				return $sql;
			}
		);
		Markup::render( $id, array() );
		remove_all_filters( 'query' );

		// An empty log means the filter saw nothing, so the budget check below would pass vacuously.
		$this->assertNotEmpty( $this->queries );
		$this->assertLessThanOrEqual( 2, count( $this->queries ) );
		foreach ( $this->queries as $sql ) {
			$this->assertDoesNotMatchRegularExpression( '/^\s*(INSERT|UPDATE|DELETE|REPLACE)/i', $sql );
		}
	}

	public function test_nothing_of_ours_on_the_visitors_page() {
		$id  = $this->pdf();
		$url = wp_get_attachment_url( $id );
		foreach ( array( 'waiting', 'link-only', 'other-host' ) as $state ) {
			Markup::reset();
			wp_set_current_user( 0 );
			add_filter( 'perfpdf_max_viewers', 'link-only' === $state ? '__return_zero' : '__return_true' );
			if ( 'other-host' === $state ) {
				add_filter( 'upload_dir', array( __CLASS__, 'cdn_upload_dir' ) );
			}
			$out = Markup::render( $id, array() );
			remove_all_filters( 'perfpdf_max_viewers' );
			remove_filter( 'upload_dir', array( __CLASS__, 'cdn_upload_dir' ) );
			$this->assertStringContainsString( 'data-perfpdf-state="' . $state . '"', $out );
			$this->assertStringNotContainsStringIgnoringCase( 'performant', wp_strip_all_tags( $out ) );
			preg_match_all( '/href="([^"]*)"/', $out, $m );
			$this->assertNotEmpty( $m[1] );
			foreach ( $m[1] as $href ) {
				// Only the CDN file name comes from the upload, so only that state may use a prefix.
				if ( 'other-host' === $state ) {
					$this->assertStringStartsWith( 'http://cdn.example.test/uploads/', $href );
				} else {
					$this->assertSame( set_url_scheme( $url ), $href );
				}
			}
		}
	}
}
