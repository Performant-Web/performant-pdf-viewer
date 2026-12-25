<?php
/**
 * LibraryCheck: the bundled PDF.js files against the manifest (SPEC F6, §12 P5).
 *
 * @package Performant\PdfViewer
 */

// phpcs:disable WordPress.WP.AlternativeFunctions -- The fixtures are plain files written to a temporary folder.

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\LibraryCheck;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use WP_UnitTestCase;

/**
 * Covers LibraryCheck. Each test builds its own folder under the system temp dir.
 */
class LibraryCheckTest extends WP_UnitTestCase {

	const MANIFEST_PROBLEM = 'assets/vendor/pdfjs/manifest.json';
	const WORKER_PROBLEM   = 'assets/vendor/pdfjs/build/pdf.worker.min.mjs';
	const LIBRARY_PROBLEM  = 'assets/vendor/pdfjs/build/pdf.mjs';

	/**
	 * The temporary library folder for this test.
	 *
	 * @var string
	 */
	private string $dir;

	public function set_up() {
		parent::set_up();
		$this->dir = sys_get_temp_dir() . '/perfpdf-library-' . uniqid();
		mkdir( $this->dir . '/build', 0777, true );
		file_put_contents( $this->dir . '/build/pdf.mjs', 'library code' );
		file_put_contents( $this->dir . '/build/pdf.worker.min.mjs', 'worker code' );
		$this->write_manifest( '4.0.1', array( 'build/pdf.mjs', 'build/pdf.worker.min.mjs' ) );
	}

	public function tear_down() {
		$this->remove_dir( $this->dir );
		parent::tear_down();
	}

	public function test_complete_folder_gives_null_and_the_version() {
		$this->assertNull( $this->first() );
		$this->assertSame( '4.0.1', $this->version() );
	}

	public function test_same_size_byte_change_names_that_file() {
		file_put_contents( $this->dir . '/build/pdf.worker.min.mjs', 'worker c0de' );
		$this->assertSame( self::WORKER_PROBLEM, $this->first() );
	}

	public function test_truncated_file_names_that_file() {
		file_put_contents( $this->dir . '/build/pdf.worker.min.mjs', 'worker' );
		$this->assertSame( self::WORKER_PROBLEM, $this->first() );
	}

	public function test_deleted_file_names_that_file() {
		unlink( $this->dir . '/build/pdf.mjs' );
		$this->assertSame( self::LIBRARY_PROBLEM, $this->first() );
	}

	public function test_both_changed_gives_the_first_by_manifest_order() {
		file_put_contents( $this->dir . '/build/pdf.mjs', 'library c0de' );
		file_put_contents( $this->dir . '/build/pdf.worker.min.mjs', 'worker c0de' );
		$this->assertSame( self::LIBRARY_PROBLEM, $this->first() );
	}

	public function test_a_later_check_sees_a_changed_file() {
		$this->assertNull( $this->first() );
		file_put_contents( $this->dir . '/build/pdf.mjs', 'library c0de' );
		$this->assertSame( self::LIBRARY_PROBLEM, $this->first() );
	}

	public function test_missing_manifest_names_the_manifest() {
		unlink( $this->dir . '/manifest.json' );
		$this->assertSame( self::MANIFEST_PROBLEM, $this->first() );
		$this->assertSame( '', $this->version() );
	}

	/**
	 * Manifest bodies that are not usable, each of which names the manifest.
	 *
	 * @return array<string,array{0:string}>
	 */
	public function invalid_manifests() {
		$hash = str_repeat( 'a', 64 );
		return array(
			'empty file'           => array( '' ),
			'invalid JSON'         => array( '{' ),
			'a JSON list'          => array( '[]' ),
			'files not a list'     => array( '{"files":"x"}' ),
			'entry path ../'       => array( '{"version":"1","files":[{"path":"../x","size":1,"sha256":"' . $hash . '"}]}' ),
			'entry path absolute'  => array( '{"version":"1","files":[{"path":"/etc/x","size":1,"sha256":"' . $hash . '"}]}' ),
			'entry without size'   => array( '{"version":"1","files":[{"path":"build/pdf.mjs","sha256":"' . $hash . '"}]}' ),
			'entry with short sha' => array( '{"version":"1","files":[{"path":"build/pdf.mjs","size":1,"sha256":"abc"}]}' ),
		);
	}

	/**
	 * An unusable manifest names the manifest and has no version.
	 *
	 * @dataProvider invalid_manifests
	 *
	 * @param string $body The manifest file's contents.
	 */
	public function test_unusable_manifest_names_the_manifest( $body ) {
		file_put_contents( $this->dir . '/manifest.json', $body );
		$this->assertSame( self::MANIFEST_PROBLEM, $this->first() );
		$this->assertSame( '', $this->version() );
	}

	public function test_empty_files_list_is_complete() {
		file_put_contents( $this->dir . '/manifest.json', '{"version":"1","files":[]}' );
		$this->assertNull( $this->first() );
		$this->assertSame( '1', $this->version() );
	}

	/**
	 * SPEC §10: LibraryCheck on the bundled folder takes under 100 ms (the median of 5 runs).
	 *
	 * Nightly only (bin/check --full): the wall clock of a shared runner is a trend, not a PR gate (DECISIONS row 109).
	 *
	 * @group nightly
	 */
	public function test_library_check_on_the_bundled_folder_is_under_100_ms() {
		if ( ! is_file( PERFPDF_DIR . '/' . LibraryCheck::MANIFEST_PROBLEM ) ) {
			$this->markTestSkipped( 'assets/vendor/pdfjs/manifest.json is missing (PDF.js is not bundled yet, #14).' );
		}
		$times = array();
		for ( $run = 0; $run < 5; $run++ ) {
			$start   = microtime( true );
			$problem = LibraryCheck::first_problem();
			$times[] = ( microtime( true ) - $start ) * 1000;
			$this->assertNull( $problem, 'The bundled library must match its manifest before it can be timed.' );
		}
		sort( $times );
		$median = $times[2];
		fwrite( STDERR, sprintf( "\nLibraryCheck median of 5 runs: %.1f ms\n", $median ) ); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_fwrite -- The number is the test's report.
		$this->assertLessThan( 100, $median, sprintf( 'LibraryCheck median was %.1f ms; SPEC §10 allows under 100 ms.', $median ) );
	}

	/**
	 * Run first_problem() on the temporary folder.
	 *
	 * @return string|null
	 */
	private function first() {
		return $this->without_warnings( fn() => LibraryCheck::first_problem( $this->dir ) );
	}

	/**
	 * Run version() on the temporary folder.
	 *
	 * @return string
	 */
	private function version(): string {
		return $this->without_warnings( fn() => LibraryCheck::version( $this->dir ) );
	}

	/**
	 * Run a call and fail the test if it raised any PHP warning or notice.
	 *
	 * @param callable $call The call to run.
	 * @return mixed The call's result.
	 */
	private function without_warnings( callable $call ) {
		$warnings = array();
		// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_set_error_handler -- The test asserts that no PHP warning is raised.
		set_error_handler(
			function ( $number, $message ) use ( &$warnings ) {
				$warnings[] = $message;
				return true;
			}
		);
		$result = $call();
		restore_error_handler();
		$this->assertSame( array(), $warnings, 'LibraryCheck must not raise PHP warnings or notices.' );
		return $result;
	}

	/**
	 * Write a manifest listing the given files with their real sizes and hashes.
	 *
	 * @param string   $version The version string.
	 * @param string[] $paths   Paths relative to the temporary folder, in manifest order.
	 */
	private function write_manifest( string $version, array $paths ): void {
		$files = array();
		foreach ( $paths as $path ) {
			$files[] = array(
				'path'   => $path,
				'size'   => filesize( $this->dir . '/' . $path ),
				'sha256' => hash_file( 'sha256', $this->dir . '/' . $path ),
			);
		}
		$manifest = array(
			'version' => $version,
			'files'   => $files,
		);
		file_put_contents( $this->dir . '/manifest.json', json_encode( $manifest ) );
	}

	/**
	 * Delete a folder and everything in it.
	 *
	 * @param string $path The folder.
	 */
	private function remove_dir( string $path ): void {
		if ( ! is_dir( $path ) ) {
			return;
		}
		$items = new RecursiveIteratorIterator(
			new RecursiveDirectoryIterator( $path, RecursiveDirectoryIterator::SKIP_DOTS ),
			RecursiveIteratorIterator::CHILD_FIRST
		);
		foreach ( $items as $item ) {
			$item->isDir() ? rmdir( $item->getPathname() ) : unlink( $item->getPathname() );
		}
		rmdir( $path );
	}
}

// phpcs:enable WordPress.WP.AlternativeFunctions
