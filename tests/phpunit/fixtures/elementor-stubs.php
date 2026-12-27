<?php
/**
 * The smallest part of Elementor's widget API that ElementorWidget uses, for PHPUnit and PHPStan without Elementor.
 *
 * Signatures as in Elementor 4.4.4 (includes/base/widget-base.php, includes/base/controls-stack.php,
 * includes/managers/controls.php). The settings a test passes stand in for the editor's.
 *
 * @package Performant\PdfViewer
 */

// phpcs:disable Generic.Files.OneObjectStructurePerFile.MultipleFound, WordPress.NamingConventions, Squiz.Commenting, Generic.Commenting, Generic.CodeAnalysis.UnusedFunctionParameter -- A stub of another plugin's classes.

namespace Elementor;

if ( ! class_exists( Widget_Base::class, false ) ) {

	class Controls_Manager {
		const TAB_CONTENT = 'content';
		const MEDIA       = 'media';
		const SELECT      = 'select';
		const NUMBER      = 'number';
	}

	abstract class Widget_Base {

		/**
		 * @var array<string, mixed>
		 */
		protected $stub_settings = array();

		/**
		 * @var array<string, array<string, mixed>>
		 */
		public $stub_controls = array();

		/**
		 * @param array<string, mixed> $data Elementor's element data; `settings` holds the controls' values.
		 * @param array<string, mixed>|null $args Unused.
		 */
		public function __construct( $data = array(), $args = null ) {
			$this->stub_settings = isset( $data['settings'] ) && is_array( $data['settings'] ) ? $data['settings'] : array();
			$this->register_controls();
		}

		abstract public function get_name();

		protected function register_controls() {}

		protected function render() {}

		/**
		 * @param string|null $setting_key Unused.
		 * @return mixed
		 */
		public function get_settings_for_display( $setting_key = null ) {
			return $this->stub_settings;
		}

		/**
		 * @param string $section_id Unused.
		 * @param array<string, mixed> $args Unused.
		 * @return void
		 */
		public function start_controls_section( $section_id, array $args = array() ) {}

		/**
		 * @return void
		 */
		public function end_controls_section() {}

		/**
		 * @param string $id The control's key.
		 * @param array<string, mixed> $args The control's arguments.
		 * @param array<string, mixed> $options Unused.
		 * @return bool
		 */
		public function add_control( $id, array $args, $options = array() ) {
			$this->stub_controls[ $id ] = $args;
			return true;
		}
	}
}
