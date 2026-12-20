<?php
/**
 * Cli: `wp performant-pdf status`, the status lines for the shell (SPEC F6, §9).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

use WP_CLI;
use WP_CLI\Utils;

/**
 * Reads only: the same lines as the settings screen, with no write and no outbound request.
 */
final class Cli {

	const EXIT_RED            = 1;
	const EXIT_UNKNOWN_FORMAT = 2;

	const FORMATS = array( 'table', 'json' );
	const COLUMNS = array( 'check', 'result', 'detail' );

	/**
	 * The command callback: prints the five rows and exits 1 when a line is red, 2 for an unknown format.
	 *
	 * --format is read here and not declared in the synopsis, so an unknown value reaches us and exits 2, not 1.
	 *
	 * @param array<int, string>   $args       Positional arguments; none.
	 * @param array<string, mixed> $assoc_args The --format option.
	 */
	public static function status( array $args, array $assoc_args ): void {
		$format = (string) ( $assoc_args['format'] ?? 'table' );
		if ( ! self::format_is_known( $format ) ) {
			WP_CLI::error(
				sprintf(
					/* translators: %s: the format the person asked for. */
					__( 'Unknown format "%s". Use table or json.', 'performant-pdf-viewer' ),
					$format
				),
				false
			);
			WP_CLI::halt( self::EXIT_UNKNOWN_FORMAT );
			return;
		}
		$rows = self::rows();
		Utils\format_items( $format, $rows, self::COLUMNS );
		$code = self::exit_code( $rows );
		if ( 0 !== $code ) {
			WP_CLI::halt( $code );
		}
	}

	/**
	 * The five rows, in this order: library, uploads_host, plugins_host, pdfjs_version, pdf_count.
	 *
	 * @return list<array{check: string, result: string, detail: string}>
	 */
	public static function rows(): array {
		$lines = array();
		foreach ( Status::problems() as $problem ) {
			$lines[ $problem['key'] ] = $problem['text'];
		}
		$version = LibraryCheck::version();
		return array(
			self::line( 'library', 'error', $lines ),
			self::line( 'uploads_host', 'warning', $lines ),
			self::line( 'plugins_host', 'warning', $lines ),
			array(
				'check'  => 'pdfjs_version',
				'result' => '' !== $version ? $version : 'missing',
				'detail' => '',
			),
			array(
				'check'  => 'pdf_count',
				'result' => (string) Status::pdf_count(),
				'detail' => '',
			),
		);
	}

	/**
	 * The exit code for these rows: 1 when any row is an error (red), else 0; a warning is not red.
	 *
	 * @param list<array{check: string, result: string, detail: string}> $rows The rows.
	 */
	public static function exit_code( array $rows ): int {
		foreach ( $rows as $row ) {
			if ( 'error' === $row['result'] ) {
				return self::EXIT_RED;
			}
		}
		return 0;
	}

	/**
	 * Whether --format names one of the formats we print.
	 *
	 * @param string $format The value given, or the default.
	 */
	public static function format_is_known( string $format ): bool {
		return in_array( $format, self::FORMATS, true );
	}

	/**
	 * One check's row: its status line's colour and text when that line fires, else ok with no detail.
	 *
	 * @param string               $check  The check's name.
	 * @param string               $level  The result when the line fires: error or warning.
	 * @param array<string,string> $lines  The status texts by line key.
	 * @return array{check: string, result: string, detail: string}
	 */
	private static function line( string $check, string $level, array $lines ): array {
		if ( isset( $lines[ $check ] ) ) {
			return array(
				'check'  => $check,
				'result' => $level,
				'detail' => $lines[ $check ],
			);
		}
		return array(
			'check'  => $check,
			'result' => 'ok',
			'detail' => '',
		);
	}
}
