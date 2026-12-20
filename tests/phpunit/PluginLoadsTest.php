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
}
