<?php
/**
 * The Elementor widget: the settings mapping, and output that is the shortcode's (SPEC F11).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Assets;
use Performant\PdfViewer\Integrations\ElementorWidget;
use Performant\PdfViewer\Markup;
use Performant\PdfViewer\Shortcode;
use WP_UnitTestCase;

require_once __DIR__ . '/fixtures/elementor-stubs.php';

/**
 * Covers Integrations\ElementorWidget, on a stub of Elementor's widget base class.
 */
class ElementorWidgetTest extends WP_UnitTestCase {

	public function set_up() {
		parent::set_up();
		Assets::reset();
		Assets::register_assets();
		Markup::reset();
		Shortcode::register();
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
	 * Makes report.pdf in the Media Library.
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
	 * What the widget prints for these settings.
	 *
	 * @param array<string, mixed> $settings The widget's settings.
	 */
	private function widget_html( array $settings ): string {
		ob_start();
		( new ElementorWidget( array( 'settings' => $settings ) ) )->render();
		return (string) ob_get_clean();
	}

	/**
	 * Settings as Elementor saves a widget left at its defaults.
	 *
	 * @return array<string, mixed>
	 */
	private function defaults(): array {
		return array(
			'pdf'          => array(
				'url' => '',
				'id'  => '',
			),
			'layout'       => '',
			'height'       => '',
			'height_value' => '',
			'height_unit'  => 'px',
			'page'         => '',
			'download'     => '',
			'print'        => '',
			'toolbar'      => '',
			'toolbar_show' => '',
			'sidebar'      => '',
			'display'      => '',
		);
	}

	public function test_use_site_default_values_are_left_out() {
		$this->assertSame( array(), ElementorWidget::own_from_settings( $this->defaults() ) );
	}

	public function test_set_values_are_passed() {
		$settings = array_merge(
			$this->defaults(),
			array(
				'layout'       => 'page',
				'height'       => 'custom',
				'height_value' => '50',
				'height_unit'  => 'vh',
				'page'         => '3',
				'download'     => 'hide',
				'print'        => 'show',
				'toolbar'      => 'bottom',
				'toolbar_show' => 'hover',
				'sidebar'      => 'open',
				'display'      => 'popup',
			)
		);

		$this->assertEquals(
			array(
				'layout'       => 'page',
				'height'       => '50vh',
				'page'         => 3,
				'download'     => false,
				'print'        => true,
				'toolbar'      => 'bottom',
				'toolbar_show' => 'hover',
				'sidebar'      => 'open',
				'display'      => 'popup',
			),
			ElementorWidget::own_from_settings( $settings )
		);
	}

	public function test_a_height_value_without_custom_is_left_out() {
		$settings = array_merge( $this->defaults(), array( 'height_value' => '600' ) );
		$this->assertSame( array(), ElementorWidget::own_from_settings( $settings ) );
	}

	public function test_the_output_is_the_shortcodes() {
		$id       = $this->pdf();
		$settings = array_merge(
			$this->defaults(),
			array(
				'pdf'          => array(
					'id'  => $id,
					'url' => wp_get_attachment_url( $id ),
				),
				'height'       => 'custom',
				'height_value' => 600,
				'height_unit'  => 'px',
			)
		);

		$widget = $this->widget_html( $settings );
		Markup::reset();
		$shortcode = do_shortcode( '[performant_pdf_viewer id="' . $id . '" height="600px"]' );

		$this->assertStringContainsString( 'data-perfpdf=', $widget );
		$this->assertSame( $shortcode, $widget );
	}

	public function test_no_pdf_prints_nothing_for_a_visitor() {
		wp_set_current_user( 0 );
		$this->assertSame( '', $this->widget_html( $this->defaults() ) );
	}

	public function test_no_pdf_prints_the_note_for_an_editor() {
		$editor = self::factory()->user->create( array( 'role' => 'editor' ) );
		wp_set_current_user( $editor );
		$this->go_to( get_permalink( self::factory()->post->create( array( 'post_author' => $editor ) ) ) );
		the_post();
		$html = $this->widget_html( $this->defaults() );

		$this->assertStringContainsString( 'perfpdf-note', $html );
		$this->assertSame( Markup::render( 0, array() ), $html );
	}

	public function test_popup_sidebar_and_toolbar_reach_the_viewer_data() {
		$settings = array_merge(
			$this->defaults(),
			array(
				'pdf'     => array( 'id' => $this->pdf() ),
				'display' => 'popup',
				'sidebar' => 'open',
				'toolbar' => 'bottom',
			)
		);
		$html     = $this->widget_html( $settings );

		preg_match( '/data-perfpdf="([^"]*)"/', $html, $m );
		$data = json_decode( html_entity_decode( $m[1] ), true );
		$this->assertStringContainsString( 'data-perfpdf-state="popup"', $html );
		$this->assertSame( 'open', $data['sidebar'] );
		$this->assertSame( 'bottom', $data['toolbar'] );
	}

	public function test_widget_and_shortcode_share_the_cap() {
		add_filter( 'perfpdf_max_viewers', static fn() => 2 );
		$id       = $this->pdf();
		$settings = array_merge( $this->defaults(), array( 'pdf' => array( 'id' => $id ) ) );

		$first  = $this->widget_html( $settings );
		$second = do_shortcode( '[performant_pdf_viewer id="' . $id . '"]' );
		$third  = $this->widget_html( $settings );

		$this->assertStringContainsString( 'data-perfpdf-state="waiting"', $first );
		$this->assertStringContainsString( 'data-perfpdf-state="waiting"', $second );
		$this->assertStringContainsString( 'data-perfpdf-state="link-only"', $third );
	}

	public function test_the_controls_are_the_block_sidebars() {
		$controls = ( new ElementorWidget( array() ) )->stub_controls;

		$this->assertSame( array( 'application/pdf' ), $controls['pdf']['media_types'] );
		foreach ( array( 'layout', 'height', 'download', 'print', 'toolbar', 'toolbar_show', 'sidebar', 'display' ) as $key ) {
			$this->assertSame( '', $controls[ $key ]['default'], $key );
			$this->assertSame( 'Use site default', reset( $controls[ $key ]['options'] ), $key );
			$this->assertSame( '', array_key_first( $controls[ $key ]['options'] ), $key );
		}
		$this->assertSame( 'Toolbar visibility', $controls['toolbar_show']['label'] );
		$this->assertSame( 'Start page', $controls['page']['label'] );
	}
}
