<?php
/**
 * Signatures of the WP-CLI calls in src/Cli.php and src/Plugin.php, for PHPStan only. WP-CLI is not a dependency.
 *
 * @package Performant\PdfViewer
 */

namespace {
	class WP_CLI {
		/**
		 * @param array<string, mixed> $args
		 */
		public static function add_command( string $name, $callable, array $args = array() ): void {}

		public static function error( $message, $exit = true ): void {}

		public static function halt( int $return_code ): void {}
	}
}

namespace WP_CLI\Utils {
	/**
	 * @param list<array<string, mixed>> $items
	 * @param list<string>               $fields
	 */
	function format_items( string $format, array $items, array $fields ): void {}
}
