<?php
/**
 * LibraryCheck: compares the bundled PDF.js files with the manifest (SPEC F6, §9, §12 P5).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * Reads only. Runs on each visit to the settings screen, so nothing is cached between calls.
 */
final class LibraryCheck {

	const FOLDER           = 'assets/vendor/pdfjs';
	const MANIFEST_PROBLEM = self::FOLDER . '/manifest.json';

	/**
	 * The first bundled file that is missing or changed, or the manifest when it is unusable.
	 *
	 * The manifest's own order decides "first". The result is a path relative to the plugin folder.
	 *
	 * @param string|null $dir The library folder; the bundled one when null.
	 * @return string|null Null when the library is complete.
	 */
	public static function first_problem( ?string $dir = null ): ?string {
		$dir      = $dir ?? self::default_dir();
		$manifest = self::valid_manifest( $dir );
		if ( null === $manifest ) {
			return self::MANIFEST_PROBLEM;
		}
		foreach ( $manifest['files'] as $entry ) {
			if ( ! self::matches( $dir . '/' . $entry['path'], $entry ) ) {
				return self::FOLDER . '/' . $entry['path'];
			}
		}
		return null;
	}

	/**
	 * The manifest's version, or an empty string when the manifest is missing or invalid.
	 *
	 * @param string|null $dir The library folder; the bundled one when null.
	 */
	public static function version( ?string $dir = null ): string {
		$manifest = self::valid_manifest( $dir ?? self::default_dir() );
		return null !== $manifest && is_string( $manifest['version'] ?? null ) ? $manifest['version'] : '';
	}

	/**
	 * The decoded manifest when it is usable, else null.
	 *
	 * @param string $dir The library folder.
	 * @return array<string,mixed>|null
	 */
	private static function valid_manifest( string $dir ): ?array {
		$path = $dir . '/manifest.json';
		// Plain json_decode: wp_json_file_decode() raises a notice on invalid JSON, and this check must stay silent.
		$body = is_file( $path ) && is_readable( $path ) ? file_get_contents( $path ) : false; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- A local file under the plugin folder.
		$data = is_string( $body ) ? json_decode( $body, true ) : null;
		if ( ! is_array( $data ) || ! isset( $data['files'] ) || ! is_array( $data['files'] ) ) {
			return null;
		}
		foreach ( $data['files'] as $entry ) {
			if ( ! self::valid_entry( $entry ) ) {
				return null;
			}
		}
		return $data;
	}

	/**
	 * Whether a manifest entry has a safe relative path, an integer size and a SHA-256 hex digest.
	 *
	 * @param mixed $entry One item of the manifest's files list.
	 */
	private static function valid_entry( $entry ): bool {
		if ( ! is_array( $entry ) || ! isset( $entry['path'], $entry['size'], $entry['sha256'] ) ) {
			return false;
		}
		$path = $entry['path'];
		return is_string( $path ) && '' !== $path && '/' !== $path[0] && ! str_contains( $path, '..' )
			&& is_int( $entry['size'] )
			&& is_string( $entry['sha256'] ) && 1 === preg_match( '/^[0-9a-f]{64}$/i', $entry['sha256'] );
	}

	/**
	 * Whether a file exists, is readable, and has the manifest's size and SHA-256.
	 *
	 * The size is compared first, so a size mismatch costs no hash.
	 *
	 * @param string              $file  The file's full path.
	 * @param array<string,mixed> $entry The manifest entry.
	 */
	private static function matches( string $file, array $entry ): bool {
		if ( ! is_file( $file ) || ! is_readable( $file ) || filesize( $file ) !== $entry['size'] ) {
			return false;
		}
		$hash = hash_file( 'sha256', $file );
		return is_string( $hash ) && strtolower( $hash ) === strtolower( $entry['sha256'] );
	}

	/**
	 * The bundled library folder.
	 */
	private static function default_dir(): string {
		return PERFPDF_DIR . '/' . self::FOLDER;
	}
}
