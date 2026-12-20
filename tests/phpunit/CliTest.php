<?php
/**
 * Cli: the rows and exit codes of `wp performant-pdf status` (SPEC F6, §12).
 *
 * @package Performant\PdfViewer
 */

// phpcs:disable WordPress.WP.AlternativeFunctions -- The library fixture is plain files written to a temporary folder.

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Cli;
use Performant\PdfViewer\LibraryCheck;
use Performant\PdfViewer\Status;
use WP_UnitTestCase;

/**
 * Covers Cli. WP-CLI is not loaded in PHPUnit, so the command's callback is not run; its rows and codes are.
 */
class CliTest extends WP_UnitTestCase {

	const WORKER = 'assets/vendor/pdfjs/build/pdf.worker.min.mjs';

	/**
	 * The temporary library folder for this test.
	 *
	 * @var string
	 */
	private string $dir;

	public function set_up() {
		parent::set_up();
		$this->dir = sys_get_temp_dir() . '/perfpdf-cli-' . uniqid();
		mkdir( $this->dir . '/build', 0777, true );
		file_put_contents( $this->dir . '/build/pdf.mjs', 'library code' );
		file_put_contents( $this->dir . '/build/pdf.worker.min.mjs', 'worker code' );
		$files = array();
		foreach ( array( 'build/pdf.mjs', 'build/pdf.worker.min.mjs' ) as $path ) {
			$files[] = array(
				'path'   => $path,
				'size'   => filesize( $this->dir . '/' . $path ),
				'sha256' => hash_file( 'sha256', $this->dir . '/' . $path ),
			);
		}
		file_put_contents(
			$this->dir . '/manifest.json',
			wp_json_encode(
				array(
					'version' => '4.0.1',
					'files'   => $files,
				)
			)
		);
		Status::reset( $this->dir );
	}

	public function tear_down() {
		Status::reset();
		remove_all_filters( 'upload_dir' );
		remove_all_filters( 'plugins_url' );
		foreach ( array( '/build/pdf.mjs', '/build/pdf.worker.min.mjs', '/manifest.json' ) as $file ) {
			if ( is_file( $this->dir . $file ) ) {
				unlink( $this->dir . $file );
			}
		}
		rmdir( $this->dir . '/build' );
		rmdir( $this->dir );
		parent::tear_down();
	}

	public function test_everything_passing_gives_five_rows_in_order_and_exit_0() {
		$this->pdf();
		$rows = Cli::rows();

		$this->assertSame( array( 'library', 'uploads_host', 'plugins_host', 'pdfjs_version', 'pdf_count' ), array_column( $rows, 'check' ) );
		$this->assertSame( 'ok', $rows[0]['result'] );
		$this->assertSame( 'ok', $rows[1]['result'] );
		$this->assertSame( 'ok', $rows[2]['result'] );
		$bundled = LibraryCheck::version();
		$this->assertSame( '' !== $bundled ? $bundled : 'missing', $rows[3]['result'] );
		$this->assertSame( '1', $rows[4]['result'] );
		foreach ( $rows as $row ) {
			$this->assertSame( '', $row['detail'], 'A passing line or a value row has no detail.' );
		}
		$this->assertSame( 0, Cli::exit_code( $rows ) );
	}

	public function test_uploads_on_another_host_is_a_warning_naming_the_host_and_exit_0() {
		add_filter(
			'upload_dir',
			static function ( $dirs ) {
				$dirs['baseurl'] = 'https://cdn.example.test/uploads';
				$dirs['url']     = 'https://cdn.example.test/uploads' . $dirs['subdir'];
				return $dirs;
			}
		);
		$rows = Cli::rows();

		$this->assertSame( 'warning', $rows[1]['result'] );
		$this->assertStringContainsString( 'cdn.example.test', $rows[1]['detail'] );
		$this->assertSame( 'ok', $rows[0]['result'] );
		$this->assertSame( 0, Cli::exit_code( $rows ) );
	}

	public function test_plugins_on_another_host_is_a_warning_and_exit_0() {
		add_filter(
			'plugins_url',
			static function () {
				return 'https://cdn.example.test/plugins';
			}
		);
		$rows = Cli::rows();

		$this->assertSame( 'warning', $rows[2]['result'] );
		$this->assertStringContainsString( 'cdn.example.test', $rows[2]['detail'] );
		$this->assertSame( 0, Cli::exit_code( $rows ) );
	}

	public function test_one_changed_byte_in_the_worker_is_an_error_naming_the_file_and_exit_1() {
		file_put_contents( $this->dir . '/build/pdf.worker.min.mjs', 'worker codE' );
		Status::reset( $this->dir );
		$rows = Cli::rows();

		$this->assertSame( 'error', $rows[0]['result'] );
		$this->assertStringContainsString( self::WORKER, $rows[0]['detail'] );
		$this->assertSame( 1, Cli::exit_code( $rows ) );
	}

	public function test_a_warning_alone_is_not_red() {
		$warning = array(
			'check'  => 'uploads_host',
			'result' => 'warning',
			'detail' => 'x',
		);
		$error   = array(
			'check'  => 'library',
			'result' => 'error',
			'detail' => 'x',
		);
		$this->assertSame( 0, Cli::exit_code( array( $warning ) ) );
		$this->assertSame( 1, Cli::exit_code( array( $error ) ) );
	}

	public function test_only_table_and_json_are_known_formats_and_unknown_is_exit_2() {
		$this->assertTrue( Cli::format_is_known( 'table' ) );
		$this->assertTrue( Cli::format_is_known( 'json' ) );
		$this->assertFalse( Cli::format_is_known( 'yaml' ) );
		$this->assertSame( 2, Cli::EXIT_UNKNOWN_FORMAT );
		$this->assertSame( 1, Cli::EXIT_RED );
	}

	public function test_the_command_is_registered_only_under_wp_cli() {
		$source = file_get_contents( dirname( __DIR__, 2 ) . '/src/Plugin.php' );
		$this->assertStringContainsString( "defined( 'WP_CLI' ) && WP_CLI", $source );
		$this->assertStringContainsString( "'performant-pdf status'", $source );
	}

	/**
	 * Creates one PDF in the Media Library.
	 */
	private function pdf(): int {
		return self::factory()->attachment->create_object(
			'report.pdf',
			0,
			array(
				'post_mime_type' => 'application/pdf',
				'post_title'     => 'Annual report 2026',
				'post_status'    => 'inherit',
			)
		);
	}
}

// phpcs:enable WordPress.WP.AlternativeFunctions
