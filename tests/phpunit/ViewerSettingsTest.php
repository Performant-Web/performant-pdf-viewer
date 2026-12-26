<?php
/**
 * Viewer settings: site defaults, allowed values and the per-viewer merge (SPEC §8, §9, F3).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\ViewerSettings;
use WP_UnitTestCase;

/**
 * Covers ViewerSettings.
 */
class ViewerSettingsTest extends WP_UnitTestCase {

	const ATTACHMENT_ID = 4242;

	public function tear_down() {
		delete_option( ViewerSettings::OPTION );
		remove_all_filters( 'perfpdf_viewer_settings' );
		parent::tear_down();
	}

	public function test_option_name_and_defaults_match_the_spec() {
		$this->assertSame( 'perfpdf_settings', ViewerSettings::OPTION );
		$this->assertSame(
			array(
				'layout'       => 'scroll',
				'height'       => '80vh',
				'download'     => true,
				'print'        => true,
				'toolbar'      => 'top',
				'toolbar_show' => 'always',
				'sidebar'      => 'closed',
				'display'      => 'inline',
			),
			ViewerSettings::DEFAULTS
		);
	}

	public function test_missing_option_gives_the_defaults() {
		$this->assertSame( ViewerSettings::DEFAULTS, ViewerSettings::site_defaults() );
	}

	public function test_stored_values_keep_only_the_four_keys_and_drop_invalid_ones() {
		update_option(
			ViewerSettings::OPTION,
			array(
				'layout' => 'page',
				'height' => '5px',
				'extra'  => 1,
			)
		);

		$defaults = ViewerSettings::site_defaults();

		$this->assertSame( 'page', $defaults['layout'] );
		$this->assertSame( '80vh', $defaults['height'] );
		$this->assertArrayNotHasKey( 'extra', $defaults );
		$this->assertSame( array( 'layout', 'height', 'download', 'print', 'toolbar', 'toolbar_show', 'sidebar', 'display' ), array_keys( $defaults ) );
	}

	public function test_a_non_array_option_gives_the_defaults() {
		update_option( ViewerSettings::OPTION, 'nonsense' );
		$this->assertSame( ViewerSettings::DEFAULTS, ViewerSettings::site_defaults() );
	}

	public function test_viewer_values_win_and_missing_ones_come_from_the_site_defaults() {
		$settings = ViewerSettings::for_viewer(
			array(
				'layout'   => 'page',
				'height'   => '600px',
				'download' => 'no',
			),
			self::ATTACHMENT_ID
		);

		$this->assertSame(
			array(
				'layout'       => 'page',
				'height'       => '600px',
				'page'         => 1,
				'download'     => false,
				'print'        => true,
				'toolbar'      => 'top',
				'toolbar_show' => 'always',
				'sidebar'      => 'closed',
				'display'      => 'inline',
			),
			$settings
		);
	}

	public function test_each_allowed_value_of_the_new_settings_is_kept() {
		$allowed = array(
			'toolbar'      => array( 'top', 'bottom', 'both', 'none' ),
			'toolbar_show' => array( 'always', 'hover' ),
			'sidebar'      => array( 'closed', 'open', 'hide' ),
			'display'      => array( 'inline', 'popup' ),
		);

		foreach ( $allowed as $key => $values ) {
			foreach ( $values as $value ) {
				$settings = ViewerSettings::for_viewer( array( $key => $value ), self::ATTACHMENT_ID );
				$this->assertSame( $value, $settings[ $key ], "{$key}={$value} should be kept." );
			}
		}
	}

	public function test_values_not_allowed_for_the_new_settings_fall_back_to_the_site_default() {
		$not_allowed = array( 'top-left', 'Open', 'sideways', '', null, 1, true );

		foreach ( array( 'toolbar', 'toolbar_show', 'sidebar', 'display' ) as $key ) {
			foreach ( $not_allowed as $value ) {
				$settings = ViewerSettings::for_viewer( array( $key => $value ), self::ATTACHMENT_ID );
				$this->assertSame( ViewerSettings::DEFAULTS[ $key ], $settings[ $key ], "{$key} should fall back." );
			}
		}
	}

	public function test_a_v01_option_reads_the_new_settings_as_their_defaults() {
		update_option(
			ViewerSettings::OPTION,
			array(
				'layout'   => 'page',
				'height'   => '600px',
				'download' => false,
				'print'    => true,
			)
		);

		$defaults = ViewerSettings::site_defaults();

		$this->assertSame( 'top', $defaults['toolbar'] );
		$this->assertSame( 'always', $defaults['toolbar_show'] );
		$this->assertSame( 'closed', $defaults['sidebar'] );
		$this->assertSame( 'inline', $defaults['display'] );
	}

	public function test_filter_returning_a_toolbar_that_is_not_allowed_gives_top() {
		add_filter(
			'perfpdf_viewer_settings',
			static function ( $settings ) {
				$settings['toolbar'] = 'sideways';
				return $settings;
			}
		);

		$settings = ViewerSettings::for_viewer( array( 'toolbar' => 'bottom' ), self::ATTACHMENT_ID );

		$this->assertSame( 'top', $settings['toolbar'] );
	}

	public function test_viewer_merge_uses_the_stored_site_defaults() {
		update_option(
			ViewerSettings::OPTION,
			array(
				'print'  => false,
				'height' => '500px',
			)
		);

		$settings = ViewerSettings::for_viewer( array(), self::ATTACHMENT_ID );

		$this->assertFalse( $settings['print'] );
		$this->assertSame( '500px', $settings['height'] );
		$this->assertSame( 'scroll', $settings['layout'] );
	}

	public function test_heights_that_are_not_allowed_fall_back_to_the_site_default() {
		foreach ( array( 'tall', '120vh', '199px', '3001px', '19vh', '600 px', '600PX', '60.5vh', '' ) as $height ) {
			$settings = ViewerSettings::for_viewer( array( 'height' => $height ), self::ATTACHMENT_ID );
			$this->assertSame( '80vh', $settings['height'], "Height {$height} should fall back." );
		}
	}

	public function test_allowed_heights_are_kept() {
		foreach ( array( '200px', '3000px', '20vh', '100vh' ) as $height ) {
			$settings = ViewerSettings::for_viewer( array( 'height' => $height ), self::ATTACHMENT_ID );
			$this->assertSame( $height, $settings['height'] );
		}
	}

	public function test_leading_zeros_in_a_height_are_normalised() {
		$this->assertSame( '600px', ViewerSettings::normalise_height( '0600px' ) );
		$this->assertNull( ViewerSettings::normalise_height( 600 ) );
	}

	public function test_page_accepts_positive_integers_and_digit_strings() {
		$this->assertSame( 5, ViewerSettings::for_viewer( array( 'page' => 5 ), self::ATTACHMENT_ID )['page'] );
		$this->assertSame( 5, ViewerSettings::for_viewer( array( 'page' => '5' ), self::ATTACHMENT_ID )['page'] );
	}

	public function test_page_below_one_or_not_a_number_gives_one() {
		foreach ( array( 0, -1, 'abc', '0' ) as $page ) {
			$this->assertSame( 1, ViewerSettings::for_viewer( array( 'page' => $page ), self::ATTACHMENT_ID )['page'] );
		}
	}

	public function test_download_and_print_accept_booleans_and_yes_no_only() {
		$settings = ViewerSettings::for_viewer(
			array(
				'download' => 'yes',
				'print'    => false,
			),
			self::ATTACHMENT_ID
		);
		$this->assertTrue( $settings['download'] );
		$this->assertFalse( $settings['print'] );

		$settings = ViewerSettings::for_viewer(
			array(
				'download' => 'no',
				'print'    => true,
			),
			self::ATTACHMENT_ID
		);
		$this->assertFalse( $settings['download'] );
		$this->assertTrue( $settings['print'] );
	}

	public function test_download_and_print_other_values_fall_back_to_the_site_default() {
		foreach ( array( 'Yes', '1', 1 ) as $value ) {
			$settings = ViewerSettings::for_viewer(
				array(
					'download' => $value,
					'print'    => $value,
				),
				self::ATTACHMENT_ID
			);
			$this->assertTrue( $settings['download'] );
			$this->assertTrue( $settings['print'] );
		}
	}

	public function test_filter_value_that_is_not_allowed_falls_back_to_the_site_default() {
		add_filter(
			'perfpdf_viewer_settings',
			static function ( $settings ) {
				$settings['height'] = '9999px';
				return $settings;
			}
		);

		$settings = ViewerSettings::for_viewer( array( 'height' => '600px' ), self::ATTACHMENT_ID );

		$this->assertSame( '80vh', $settings['height'] );
	}

	public function test_filter_value_that_is_allowed_is_kept_and_receives_the_attachment_id() {
		$received_id = null;
		add_filter(
			'perfpdf_viewer_settings',
			static function ( $settings, $attachment_id ) use ( &$received_id ) {
				$received_id        = $attachment_id;
				$settings['layout'] = 'page';
				return $settings;
			},
			10,
			2
		);

		$settings = ViewerSettings::for_viewer( array(), self::ATTACHMENT_ID );

		$this->assertSame( 'page', $settings['layout'] );
		$this->assertSame( self::ATTACHMENT_ID, $received_id );
	}

	public function test_sanitize_keeps_the_stored_value_for_a_value_that_is_not_allowed() {
		update_option( ViewerSettings::OPTION, array( 'height' => '600px' ) );

		$sanitised = ViewerSettings::sanitize_site_defaults(
			array(
				'height' => '5px',
				'layout' => 'page',
			)
		);

		$this->assertSame( '600px', $sanitised['height'] );
		$this->assertSame( 'page', $sanitised['layout'] );
		$this->assertSame( array( 'layout', 'height', 'download', 'print', 'toolbar', 'toolbar_show', 'sidebar', 'display' ), array_keys( $sanitised ) );
	}

	public function test_sanitize_keeps_the_default_height_when_nothing_is_stored() {
		$sanitised = ViewerSettings::sanitize_site_defaults( array( 'height' => '5px' ) );
		$this->assertSame( '80vh', $sanitised['height'] );
	}
}
