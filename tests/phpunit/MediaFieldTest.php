<?php
/**
 * MediaField: the read-only Shortcode field in a PDF's attachment details (SPEC F2).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Admin\MediaField;
use Performant\PdfViewer\Assets;
use Performant\PdfViewer\Markup;
use Performant\PdfViewer\Shortcode;
use WP_UnitTestCase;

/**
 * Covers Admin\MediaField.
 */
class MediaFieldTest extends WP_UnitTestCase {

	public function set_up() {
		parent::set_up();
		Assets::reset();
		Assets::register_assets();
		Markup::reset();
		Shortcode::register();
		add_filter( 'attachment_fields_to_edit', array( MediaField::class, 'add' ), 10, 2 );
		wp_dequeue_style( 'perfpdf-viewer' );
		wp_dequeue_script_module( 'perfpdf-loader' );
	}

	public function tear_down() {
		remove_filter( 'attachment_fields_to_edit', array( MediaField::class, 'add' ), 10 );
		wp_dequeue_style( 'perfpdf-viewer' );
		wp_dequeue_script_module( 'perfpdf-loader' );
		Markup::reset();
		Assets::reset();
		parent::tear_down();
	}

	/**
	 * Makes an attachment of the given type.
	 *
	 * @param string $mime  The MIME type.
	 * @param string $file  The file name.
	 * @return int The attachment ID.
	 */
	private function attachment( string $mime, string $file ): int {
		return self::factory()->attachment->create_object(
			$file,
			0,
			array(
				'post_mime_type' => $mime,
				'post_title'     => 'Annual report 2026',
				'post_status'    => 'inherit',
			)
		);
	}

	/**
	 * The attachment-details fields WordPress builds for an attachment, our field included.
	 *
	 * @param int $id The attachment ID.
	 * @return array<string, array<string, mixed>>
	 */
	private function fields( int $id ): array {
		return get_attachment_fields_to_edit( get_post( $id ) );
	}

	/**
	 * The decoded value attribute of the field's input.
	 *
	 * @param string $html The field's HTML.
	 * @return string
	 */
	private function value_of( string $html ): string {
		preg_match( '/value="([^"]*)"/', $html, $matches );
		return html_entity_decode( $matches[1] ?? '', ENT_QUOTES );
	}

	public function test_pdf_gets_a_readonly_shortcode_field_with_its_id(): void {
		$id     = $this->attachment( 'application/pdf', 'report.pdf' );
		$fields = $this->fields( $id );

		$this->assertArrayHasKey( 'perfpdf_shortcode', $fields );
		$this->assertSame( 'Shortcode', $fields['perfpdf_shortcode']['label'] );

		$html = $fields['perfpdf_shortcode']['html'];
		$this->assertStringContainsString( 'readonly', $html );
		$this->assertStringNotContainsString( 'name=', $html );
		$this->assertSame(
			'[performant_pdf_viewer id="' . $id . '"]',
			$this->value_of( $html )
		);
	}

	public function test_the_field_text_is_a_working_shortcode(): void {
		$id     = $this->attachment( 'application/pdf', 'report.pdf' );
		$value  = $this->value_of( $this->fields( $id )['perfpdf_shortcode']['html'] );
		$output = do_shortcode( $value );

		$this->assertStringContainsString( 'data-perfpdf-state="waiting"', $output );
	}

	public function test_other_file_types_get_no_shortcode_field(): void {
		$id = $this->attachment( 'image/jpeg', 'photo.jpg' );

		$this->assertArrayNotHasKey( 'perfpdf_shortcode', $this->fields( $id ) );
	}

	public function test_no_script_or_style_of_ours_is_enqueued_on_media_screens(): void {
		$id = $this->attachment( 'application/pdf', 'report.pdf' );
		$this->fields( $id );

		// WordPress's own hook; core reads the current screen, so set one for each media screen.
		set_current_screen( 'upload' );
		do_action( 'admin_enqueue_scripts', 'upload.php' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound
		set_current_screen( 'attachment' );
		do_action( 'admin_enqueue_scripts', 'post.php' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound

		foreach ( array_merge( wp_scripts()->queue, wp_styles()->queue ) as $handle ) {
			$this->assertStringStartsNotWith( 'perfpdf', $handle );
		}
	}
}
