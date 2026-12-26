<?php
/**
 * Viewer settings: the site defaults, the allowed values, and the merge of a viewer's own values over them (SPEC §8, §9).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer;

/**
 * Pure logic: nothing here prints, queries beyond one option read, or hooks anything.
 *
 * Invalid values never raise an error or a notice; they fall back silently, because the page must still show the PDF.
 */
final class ViewerSettings {

	const OPTION = 'perfpdf_settings';

	/**
	 * Keys and site defaults. The v0.2 keys (toolbar, toolbar_show, sidebar, display) are read from a v0.1 option as these defaults.
	 */
	const DEFAULTS = array(
		'layout'       => 'scroll',
		'height'       => '80vh',
		'download'     => true,
		'print'        => true,
		'toolbar'      => 'top',
		'toolbar_show' => 'always',
		'sidebar'      => 'closed',
		'display'      => 'inline',
	);

	/**
	 * The site defaults: the stored option, keeping only the four settings and any allowed value.
	 *
	 * @return array<string, mixed>
	 */
	public static function site_defaults(): array {
		$stored = get_option( self::OPTION, self::DEFAULTS );

		return self::clean_all( is_array( $stored ) ? $stored : array(), self::DEFAULTS );
	}

	/**
	 * Save-time check of the site defaults: an allowed value replaces the stored one, anything else keeps it.
	 *
	 * @param array<string, mixed> $input Values from the settings form.
	 * @return array<string, mixed>
	 */
	public static function sanitize_site_defaults( array $input ): array {
		return self::clean_all( $input, self::site_defaults() );
	}

	/**
	 * A viewer's settings: its own allowed values over the site defaults, then the filter, then validated again.
	 *
	 * @param array<string, mixed> $own           Values from the block or the shortcode.
	 * @param int                  $attachment_id The PDF's attachment ID, passed to the filter.
	 * @return array<string, mixed>
	 */
	public static function for_viewer( array $own, int $attachment_id ): array {
		$base      = self::site_defaults();
		$fallbacks = array(
			'layout'       => $base['layout'],
			'height'       => $base['height'],
			'page'         => 1,
			'download'     => $base['download'],
			'print'        => $base['print'],
			'toolbar'      => $base['toolbar'],
			'toolbar_show' => $base['toolbar_show'],
			'sidebar'      => $base['sidebar'],
			'display'      => $base['display'],
		);

		$settings = self::clean_all( $own, $fallbacks );

		/**
		 * Filters a viewer's settings before they are printed. A value that isn't allowed falls back again.
		 *
		 * @param array $settings      The viewer's settings.
		 * @param int   $attachment_id The PDF's attachment ID.
		 */
		/**
		 * Any plugin may return anything from the filter.
		 *
		 * @var mixed $filtered
		 */
		$filtered = apply_filters( 'perfpdf_viewer_settings', $settings, $attachment_id );

		return self::clean_all( is_array( $filtered ) ? $filtered : array(), $fallbacks );
	}

	/**
	 * A height as stored and printed: whole pixels from 200 to 3000, or whole view heights from 20 to 100.
	 *
	 * @param mixed $value The value to check.
	 * @return string|null The normalised height, or null when it isn't allowed.
	 */
	public static function normalise_height( $value ): ?string {
		if ( ! is_string( $value ) || ! preg_match( '/^(\d+)(px|vh)$/D', $value, $matches ) ) {
			return null;
		}

		$number = (int) $matches[1];
		$unit   = $matches[2];
		$range  = 'px' === $unit ? array( 200, 3000 ) : array( 20, 100 );

		if ( $number < $range[0] || $number > $range[1] ) {
			return null;
		}

		return $number . $unit;
	}

	/**
	 * Validates every key of the fallbacks: an allowed value of the input, or the fallback.
	 *
	 * @param array<string, mixed> $input     Values to check.
	 * @param array<string, mixed> $fallbacks The value used for each key that isn't allowed, keyed by setting.
	 * @return array<string, mixed> Only the keys of $fallbacks, in their order.
	 */
	private static function clean_all( array $input, array $fallbacks ): array {
		$clean = array();
		foreach ( $fallbacks as $key => $fallback ) {
			$clean[ $key ] = self::clean( (string) $key, $input[ $key ] ?? null, $fallback );
		}

		return $clean;
	}

	/**
	 * One value checked against its setting's allowed values (SPEC §8).
	 *
	 * @param string $key      The setting.
	 * @param mixed  $value    The value to check.
	 * @param mixed  $fallback Used when the value isn't allowed.
	 * @return mixed
	 */
	private static function clean( string $key, $value, $fallback ) {
		switch ( $key ) {
			case 'layout':
				return in_array( $value, array( 'scroll', 'page' ), true ) ? $value : $fallback;
			case 'height':
				return self::normalise_height( $value ) ?? $fallback;
			case 'page':
				return self::page_number( $value ) ?? $fallback;
			case 'toolbar':
				return in_array( $value, array( 'top', 'bottom', 'both', 'none' ), true ) ? $value : $fallback;
			case 'toolbar_show':
				return in_array( $value, array( 'always', 'hover' ), true ) ? $value : $fallback;
			case 'sidebar':
				return in_array( $value, array( 'closed', 'open', 'hide' ), true ) ? $value : $fallback;
			case 'display':
				return in_array( $value, array( 'inline', 'popup' ), true ) ? $value : $fallback;
			default:
				return self::flag( $value ) ?? $fallback;
		}
	}

	/**
	 * A page number of 1 or more, from an integer or from a string of digits (the shortcode).
	 *
	 * @param mixed $value The value to check.
	 * @return int|null
	 */
	private static function page_number( $value ): ?int {
		if ( is_int( $value ) ) {
			return $value >= 1 ? $value : null;
		}
		if ( is_string( $value ) && ctype_digit( $value ) && (int) $value >= 1 ) {
			return (int) $value;
		}

		return null;
	}

	/**
	 * A show or hide flag: true or false (the block), or yes or no (the shortcode), compared exactly.
	 *
	 * @param mixed $value The value to check.
	 * @return bool|null
	 */
	private static function flag( $value ): ?bool {
		if ( is_bool( $value ) ) {
			return $value;
		}
		if ( 'yes' === $value ) {
			return true;
		}
		if ( 'no' === $value ) {
			return false;
		}

		return null;
	}
}
