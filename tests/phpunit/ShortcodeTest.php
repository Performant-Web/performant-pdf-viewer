<?php
/**
 * Shortcode: the attributes, the ID, the unknown values, the content filter and the query budget.
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Assets;
use Performant\PdfViewer\Markup;
use Performant\PdfViewer\Shortcode;
use Performant\PdfViewer\ViewerSettings;
use WP_UnitTestCase;

/**
 * Covers Shortcode.
 */
class ShortcodeTest extends WP_UnitTestCase {

	public function set_up() {
		parent::set_up();
		Assets::reset();
		Assets::register_assets();
		Markup::reset();
		Shortcode::register();
		wp_dequeue_style( 'perfpdf-viewer' );
		wp_dequeue_script_module( 'perfpdf-loader' );
	}

	public function tear_down() {
		Markup::reset();
		Assets::reset();
		remove_all_filters( 'perfpdf_max_viewers' );
		wp_dequeue_style( 'perfpdf-viewer' );
		wp_dequeue_script_module( 'perfpdf-loader' );
		parent::tear_down();
	}

	/**
	 * Makes a PDF in the Media Library.
	 *
	 * @return int The attachment ID.
	 */
	private function pdf(): int {
		$id = self::factory()->attachment->create_object(
			'report.pdf',
			0,
			array(
				'post_mime_type' => 'application/pdf',
				'post_title'     => 'Annual report 2026',
				'post_status'    => 'inherit',
			)
		);
		wp_update_attachment_metadata( $id, array( 'filesize' => 1258291 ) );
		return $id;
	}

	/**
	 * The decoded data-perfpdf attribute of a figure.
	 *
	 * @param string $html The figure's HTML.
	 * @return array<string, mixed>
	 */
	private function data_of( string $html ): array {
		preg_match( '/data-perfpdf="([^"]*)"/', $html, $m );
		return json_decode( html_entity_decode( $m[1] ), true );
	}

	public function test_attributes_reach_the_viewer() {
		$id  = $this->pdf();
		$out = do_shortcode( '[performant_pdf_viewer id="' . $id . '" layout="page" height="600px" download="no"]' );

		$this->assertStringContainsString( 'data-perfpdf-state="waiting"', $out );
		$this->assertStringContainsString( 'style="--perfpdf-height:600px"', $out );
		$data = $this->data_of( $out );
		$this->assertSame( 'page', $data['layout'] );
		$this->assertFalse( $data['download'] );
	}

	public function test_toolbar_and_sidebar_attributes_reach_the_json() {
		$id   = $this->pdf();
		$data = $this->data_of( do_shortcode( '[performant_pdf_viewer id="' . $id . '" toolbar="bottom" sidebar="hide"]' ) );

		$this->assertSame( 'bottom', $data['toolbar'] );
		$this->assertSame( 'hide', $data['sidebar'] );
		$this->assertSame( 'always', $data['toolbar_show'] );
		$this->assertSame( 'inline', $data['display'] );
	}

	public function test_new_attributes_left_out_or_not_allowed_give_the_site_defaults() {
		$id       = $this->pdf();
		$data     = $this->data_of( do_shortcode( '[performant_pdf_viewer id="' . $id . '"]' ) );
		$wrong    = $this->data_of( do_shortcode( '[performant_pdf_viewer id="' . $id . '" toolbar="top-left" toolbar_show="" sidebar="Open" display="popupp"]' ) );
		$defaults = array(
			'toolbar'      => 'top',
			'toolbar_show' => 'always',
			'sidebar'      => 'closed',
			'display'      => 'inline',
		);

		foreach ( $defaults as $key => $default ) {
			$this->assertSame( $default, $data[ $key ] );
			$this->assertSame( $default, $wrong[ $key ] );
		}
	}

	public function test_invalid_height_falls_back_to_the_site_default() {
		$id  = $this->pdf();
		$out = do_shortcode( '[performant_pdf_viewer id="' . $id . '" height="tall"]' );

		$this->assertStringContainsString( 'style="--perfpdf-height:80vh"', $out );
	}

	public function test_output_equals_the_block_markup() {
		$id       = $this->pdf();
		$expected = Markup::render(
			$id,
			array(
				'layout'   => 'page',
				'height'   => '600px',
				'download' => 'no',
			)
		);
		$out      = do_shortcode( '[performant_pdf_viewer id="' . $id . '" layout="page" height="600px" download="no"]' );

		$this->assertSame( $expected, $out );
	}

	public function test_missing_or_non_numeric_id_prints_nothing_for_a_visitor() {
		$this->assertSame( '', do_shortcode( '[performant_pdf_viewer id="abc"]' ) );
		$this->assertSame( '', do_shortcode( '[performant_pdf_viewer]' ) );
	}

	public function test_unknown_attribute_changes_nothing() {
		$id    = $this->pdf();
		$plain = do_shortcode( '[performant_pdf_viewer id="' . $id . '"]' );
		$other = do_shortcode( '[performant_pdf_viewer id="' . $id . '" color="red"]' );

		$this->assertSame( $plain, $other );
	}

	public function test_enclosed_content_is_ignored() {
		$id    = $this->pdf();
		$plain = do_shortcode( '[performant_pdf_viewer id="' . $id . '"]' );
		$other = do_shortcode( '[performant_pdf_viewer id="' . $id . '"]hello[/performant_pdf_viewer]' );

		$this->assertSame( $plain, $other );
	}

	public function test_classic_content_holds_the_figure_once_without_wpautop_markup() {
		$id   = $this->pdf();
		$post = self::factory()->post->create(
			array(
				'post_content' => '[performant_pdf_viewer id="' . $id . '" layout="page"]',
			)
		);

		// The classic editor's content path: shortcodes, then paragraphs (the_content's priorities 11 and 10).
		$content = wpautop( do_shortcode( get_post_field( 'post_content', $post ) ) );

		$this->assertSame( 1, substr_count( $content, 'data-perfpdf-state="waiting"' ) );
		// wpautop may normalise the placeholder's own break, but must add none of its own.
		$this->assertSame( 1, substr_count( $content, '<br' ) );
		$this->assertDoesNotMatchRegularExpression( '#<p>\s*<figure|</figure>\s*</p>#', $content );
		$this->assertStringContainsString( 'perfpdf__link', $content );
	}

	public function test_one_viewer_adds_at_most_two_queries() {
		$id = $this->pdf();
		add_option( ViewerSettings::OPTION, ViewerSettings::DEFAULTS, '', true );
		wp_cache_flush();
		wp_load_alloptions(); // A real request has the autoloaded options before any viewer prints.
		$queries = array();
		add_filter(
			'query',
			function ( $sql ) use ( &$queries ) {
				$queries[] = $sql;
				return $sql;
			}
		);

		do_shortcode( '[performant_pdf_viewer id="' . $id . '"]' );
		remove_all_filters( 'query' );

		$this->assertLessThanOrEqual( 2, count( $queries ) );
	}
}
