<?php
/**
 * Block: registration and the server-side render of every F3 state.
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Assets;
use Performant\PdfViewer\Block;
use Performant\PdfViewer\Markup;
use Performant\PdfViewer\ViewerSettings;
use WP_Block_Type_Registry;
use WP_UnitTestCase;

/**
 * Covers Block.
 */
class BlockTest extends WP_UnitTestCase {

	public function set_up() {
		parent::set_up();
		Assets::reset();
		Assets::register_assets();
		Markup::reset();
		if ( ! WP_Block_Type_Registry::get_instance()->is_registered( 'performant/pdf-viewer' ) ) {
			Block::register();
		}
	}

	public function tear_down() {
		Markup::reset();
		Assets::reset();
		remove_all_filters( 'perfpdf_max_viewers' );
		remove_all_filters( 'upload_dir' );
		wp_dequeue_style( 'perfpdf-viewer' );
		wp_dequeue_script_module( 'perfpdf-loader' );
		parent::tear_down();
	}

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
	 * Post content for the block with the given attributes JSON.
	 *
	 * @param string $json Attributes JSON.
	 */
	private function content( string $json ): string {
		return '<!-- wp:performant/pdf-viewer ' . $json . ' --><figure class="wp-block-performant-pdf-viewer"><a href="http://example.org/x.pdf">Saved text</a></figure><!-- /wp:performant/pdf-viewer -->';
	}

	/**
	 * Render saved markup through do_blocks().
	 *
	 * @param string $json Attributes JSON.
	 */
	private function render( string $json ): string {
		return do_blocks( $this->content( $json ) );
	}

	private function data_of( string $html ): array {
		preg_match( '/data-perfpdf="([^"]*)"/', $html, $m );
		return json_decode( html_entity_decode( $m[1] ), true );
	}

	public function test_block_type_is_registered() {
		$type = WP_Block_Type_Registry::get_instance()->get_registered( 'performant/pdf-viewer' );
		$this->assertSame( 'media', $type->category );
		$this->assertSame( 'PDF Viewer', $type->title );
		foreach ( array( 'id', 'layout', 'height', 'page', 'download', 'print', 'url', 'text' ) as $name ) {
			$this->assertArrayHasKey( $name, $type->attributes );
			$this->assertArrayNotHasKey( 'default', $type->attributes[ $name ] );
		}
		$enums = array(
			'toolbar'      => array( 'top', 'bottom', 'both', 'none' ),
			'toolbar_show' => array( 'always', 'hover' ),
			'sidebar'      => array( 'closed', 'open', 'hide' ),
			'display'      => array( 'inline', 'popup' ),
		);
		foreach ( $enums as $name => $values ) {
			$this->assertSame( $values, $type->attributes[ $name ]['enum'] );
			$this->assertArrayNotHasKey( 'default', $type->attributes[ $name ] );
		}
		$this->assertSame( array( 'wide', 'full' ), $type->supports['align'] );
		$this->assertTrue( $type->supports['spacing']['margin'] );
		$this->assertFalse( $type->supports['html'] );
	}

	public function test_new_settings_render_and_fall_back_to_site_defaults() {
		$id       = $this->pdf();
		$defaults = ViewerSettings::site_defaults();

		$data = $this->data_of( $this->render( '{"id":' . $id . ',"toolbar":"bottom","display":"popup"}' ) );
		$this->assertSame( 'bottom', $data['toolbar'] );
		$this->assertSame( 'popup', $data['display'] );
		$this->assertSame( $defaults['toolbar_show'], $data['toolbar_show'] );
		$this->assertSame( $defaults['sidebar'], $data['sidebar'] );

		$data = $this->data_of( $this->render( '{"id":' . $id . '}' ) );
		foreach ( array( 'toolbar', 'toolbar_show', 'sidebar', 'display' ) as $name ) {
			$this->assertSame( $defaults[ $name ], $data[ $name ] );
		}
	}

	public function test_renders_waiting_figure_once() {
		$id  = $this->pdf();
		$out = $this->render( '{"id":' . $id . '}' );

		$this->assertStringContainsString( 'data-perfpdf-state="waiting"', $out );
		$this->assertStringContainsString( '--perfpdf-height:80vh', $out );
		$this->assertStringContainsString( 'Annual report 2026 (PDF, 1.2 MB)', $out );
		$this->assertSame( 1, substr_count( $out, '<a ' ) );
		$this->assertStringNotContainsString( 'Saved text', $out );
	}

	public function test_align_and_margin_reach_the_figure() {
		$id  = $this->pdf();
		$out = $this->render( '{"id":' . $id . ',"align":"wide"}' );
		$this->assertStringContainsString( 'alignwide', $out );

		$out = $this->render( '{"id":' . $id . ',"style":{"spacing":{"margin":{"top":"20px"}}}}' );
		$this->assertStringContainsString( 'margin-top:20px', $out );
	}

	public function test_own_values_reach_data() {
		$id   = $this->pdf();
		$data = $this->data_of( $this->render( '{"id":' . $id . ',"layout":"page","height":"600px","download":false}' ) );
		$this->assertSame( 'page', $data['layout'] );
		$this->assertSame( '600px', $data['height'] );
		$this->assertFalse( $data['download'] );

		$data = $this->data_of( $this->render( '{"id":' . $id . ',"height":"120vh"}' ) );
		$this->assertSame( '80vh', $data['height'] );
	}

	public function test_missing_pdf_note_is_for_editors_only() {
		wp_set_current_user( 0 );
		$this->assertStringNotContainsString( 'perfpdf', $this->render( '{"id":999999}' ) );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->assertStringContainsString( 'perfpdf-note', $this->render( '{"id":999999}' ) );
	}

	public function test_no_id_is_state_one() {
		wp_set_current_user( 0 );
		$this->assertStringNotContainsString( 'perfpdf', $this->render( '{}' ) );
	}

	public function test_other_host() {
		$id = $this->pdf();
		add_filter(
			'upload_dir',
			static function ( $dir ) {
				$dir['baseurl'] = 'https://cdn.example.net/uploads';
				return $dir;
			}
		);
		$out = $this->render( '{"id":' . $id . ',"align":"full"}' );
		$this->assertStringContainsString( 'data-perfpdf-state="other-host"', $out );
		$this->assertStringContainsString( 'alignfull', $out );
	}

	public function test_block_and_shortcode_share_the_cap() {
		$id = $this->pdf();
		add_filter( 'perfpdf_max_viewers', static fn() => 20 );
		for ( $i = 0; $i < 10; $i++ ) {
			$this->assertStringContainsString( 'waiting', $this->render( '{"id":' . $id . '}' ) );
			$this->assertStringContainsString( 'waiting', do_shortcode( '[performant_pdf_viewer id="' . $id . '"]' ) );
		}
		$this->assertStringContainsString( 'data-perfpdf-state="link-only"', $this->render( '{"id":' . $id . '}' ) );
	}

	public function test_registers_from_build_with_an_editor_script() {
		$type = WP_Block_Type_Registry::get_instance()->get_registered( 'performant/pdf-viewer' );
		$this->assertNotEmpty( $type->editor_script_handles );
		$this->assertFileExists( PERFPDF_DIR . '/build/index.js' );
		$this->assertFileExists( PERFPDF_DIR . '/build/block.json' );
	}

	public function test_inline_editor_data() {
		$data = Block::editor_data();
		$this->assertArrayHasKey( 'defaults', $data );
		$this->assertSame( ViewerSettings::site_defaults(), $data['defaults'] );
		$this->assertSame( wp_parse_url( home_url(), PHP_URL_HOST ), $data['siteHost'] );
		$this->assertArrayHasKey( 'sitePort', $data );
		$this->assertEquals( Assets::module_data(), $data['loader'] );
		$this->assertSame( 'perfpdf-viewer', WP_Block_Type_Registry::get_instance()->get_registered( 'performant/pdf-viewer' )->editor_style_handles[0] );

		$handle = WP_Block_Type_Registry::get_instance()->get_registered( 'performant/pdf-viewer' )->editor_script_handles[0];
		$before = wp_scripts()->get_data( $handle, 'before' );
		$this->assertStringContainsString( 'window.perfpdfEditor = ', implode( '', (array) $before ) );
	}

	public function test_nothing_enqueued_on_a_page_without_a_viewer() {
		$this->go_to( '/' );
		$this->assertFalse( wp_script_is( 'performant-pdf-viewer-editor-script', 'enqueued' ) );
		$this->assertFalse( wp_style_is( 'perfpdf-viewer', 'enqueued' ) );
		$this->assertFalse( wp_script_is( 'perfpdf-loader', 'enqueued' ) );
	}
}
