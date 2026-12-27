<?php
/**
 * Smoke test: the plugin bootstraps inside WordPress.
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Plugin;
use WP_UnitTestCase;

/**
 * Covers the bootstrap file.
 */
class PluginLoadsTest extends WP_UnitTestCase {

	public function test_constants_are_defined() {
		$this->assertTrue( defined( 'PERFPDF_VERSION' ) );
		$this->assertTrue( defined( 'PERFPDF_FILE' ) );
		$this->assertTrue( defined( 'PERFPDF_DIR' ) );
		$this->assertFileExists( PERFPDF_FILE );
	}

	public function test_version_constant_matches_the_header_and_the_readme() {
		$data = get_plugin_data( PERFPDF_FILE, false, false );
		$this->assertSame( $data['Version'], PERFPDF_VERSION );
		$this->assertStringContainsString( 'Stable tag: ' . PERFPDF_VERSION . "\n", (string) file_get_contents( PERFPDF_DIR . '/readme.txt' ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- A local file.
	}

	public function test_classes_autoload() {
		$this->assertTrue( class_exists( Plugin::class ) );
	}

	public function test_boot_runs_once() {
		Plugin::boot();
		$this->assertSame( 1, did_action( 'perfpdf_loaded' ) );
	}

	/**
	 * The Integrations classes loaded so far.
	 *
	 * @return string[]
	 */
	private function integrations_loaded(): array {
		return array_values(
			array_filter(
				get_declared_classes(),
				static fn( string $name ): bool => str_starts_with( $name, 'Performant\\PdfViewer\\Integrations\\' )
			)
		);
	}

	public function test_without_elementor_no_integrations_class_loads() {
		// This test describes a stack without Elementor. On one with it active, the claim does not apply, so skip rather than fail.
		if ( did_action( 'elementor/loaded' ) > 0 ) {
			$this->markTestSkipped( 'Elementor is active in this PHPUnit run.' );
		}
		$this->assertGreaterThan( 0, did_action( 'plugins_loaded' ) );
		$this->assertSame( array(), $GLOBALS['perfpdf_integrations_at_boot'], 'Loaded during plugins_loaded and init.' );

		// A front-end render with a viewer loads none either (ElementorWidgetTest may have loaded the widget already; count only new ones).
		$before = $this->integrations_loaded();
		$pdf    = self::factory()->attachment->create_object(
			'report.pdf',
			0,
			array(
				'post_mime_type' => 'application/pdf',
				'post_status'    => 'inherit',
			)
		);
		$post   = self::factory()->post->create( array( 'post_content' => '[performant_pdf_viewer id="' . $pdf . '"]' ) );
		$this->go_to( get_permalink( $post ) );
		ob_start();
		the_post();
		the_content();
		ob_end_clean();
		$this->assertSame( $before, $this->integrations_loaded() );
	}
}
