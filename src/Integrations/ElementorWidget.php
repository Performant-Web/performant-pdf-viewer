<?php
/**
 * The Elementor widget "PDF Viewer": its controls, and its output through Markup (SPEC F11).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Integrations;

use Elementor\Controls_Manager;
use Elementor\Widget_Base;
use Performant\PdfViewer\Markup;

/**
 * The control labels are the block sidebar's (src/blocks/pdf-viewer/edit.js), word for word.
 */
final class ElementorWidget extends Widget_Base {

	/**
	 * The select settings passed to Markup as they are, when not left at "Use site default".
	 */
	private const CHOICES = array( 'layout', 'toolbar', 'toolbar_show', 'sidebar', 'display' );

	/**
	 * The widget's name in Elementor's data.
	 */
	public function get_name(): string {
		return 'performant_pdf_viewer';
	}

	/**
	 * The widget's title in Elementor's panel.
	 */
	public function get_title(): string {
		return __( 'PDF Viewer', 'performant-pdf-viewer' );
	}

	/**
	 * The widget's keywords in Elementor's search.
	 *
	 * @return string[]
	 */
	public function get_keywords(): array {
		return array( 'pdf', 'document', 'viewer' );
	}

	/**
	 * The viewer's own values, as the shortcode builds them: a value left at "Use site default" is left out.
	 *
	 * @param array<string, mixed> $settings The widget's settings, from Elementor.
	 * @return array<string, mixed>
	 */
	public static function own_from_settings( array $settings ): array {
		$own = array();
		foreach ( self::CHOICES as $key ) {
			if ( isset( $settings[ $key ] ) && is_string( $settings[ $key ] ) && '' !== $settings[ $key ] ) {
				$own[ $key ] = $settings[ $key ];
			}
		}

		$value = $settings['height_value'] ?? '';
		if ( 'custom' === ( $settings['height'] ?? '' ) && is_numeric( $value ) ) {
			$own['height'] = (int) $value . ( 'vh' === ( $settings['height_unit'] ?? '' ) ? 'vh' : 'px' );
		}

		$page = $settings['page'] ?? '';
		if ( is_numeric( $page ) && (int) $page >= 1 ) {
			$own['page'] = (int) $page;
		}

		foreach ( array( 'download', 'print' ) as $key ) {
			$flag = $settings[ $key ] ?? '';
			if ( 'show' === $flag || 'hide' === $flag ) {
				$own[ $key ] = 'show' === $flag;
			}
		}

		return $own;
	}

	/**
	 * The attachment ID of the chosen PDF; 0 when none is chosen.
	 *
	 * @param array<string, mixed> $settings The widget's settings, from Elementor.
	 */
	public static function id_from_settings( array $settings ): int {
		$media = $settings['pdf'] ?? array();

		return is_array( $media ) ? absint( $media['id'] ?? 0 ) : 0;
	}

	/**
	 * Print the viewer. Markup is the one place that prints a viewer, so its output is already escaped.
	 */
	public function render(): void {
		$settings = $this->get_settings_for_display();
		$settings = is_array( $settings ) ? $settings : array();

		echo Markup::render( self::id_from_settings( $settings ), self::own_from_settings( $settings ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Markup escapes every value it prints.
	}

	/**
	 * The controls, in the block sidebar's order.
	 */
	protected function register_controls(): void {
		$this->start_controls_section(
			'section_pdf',
			array(
				'label' => __( 'PDF', 'performant-pdf-viewer' ),
				'tab'   => Controls_Manager::TAB_CONTENT,
			)
		);

		$this->add_control(
			'pdf',
			array(
				'label'       => __( 'PDF', 'performant-pdf-viewer' ),
				'type'        => Controls_Manager::MEDIA,
				'media_types' => array( 'application/pdf' ),
			)
		);

		$this->select(
			'layout',
			__( 'Layout', 'performant-pdf-viewer' ),
			array(
				'scroll' => __( 'Continuous scroll', 'performant-pdf-viewer' ),
				'page'   => __( 'One page at a time', 'performant-pdf-viewer' ),
			)
		);
		$this->height_controls();

		$this->add_control(
			'page',
			array(
				'label' => __( 'Start page', 'performant-pdf-viewer' ),
				'type'  => Controls_Manager::NUMBER,
				'min'   => 1,
				'step'  => 1,
			)
		);

		$this->choice_controls();
		$this->end_controls_section();
	}

	/**
	 * Height: "Use site default" or "Custom", then the value and unit for Custom.
	 */
	private function height_controls(): void {
		$this->select( 'height', __( 'Height', 'performant-pdf-viewer' ), array( 'custom' => __( 'Custom', 'performant-pdf-viewer' ) ) );

		$this->add_control(
			'height_value',
			array(
				'label'     => __( 'Height value', 'performant-pdf-viewer' ),
				'type'      => Controls_Manager::NUMBER,
				'min'       => 20,
				'max'       => 3000,
				'condition' => array( 'height' => 'custom' ),
			)
		);

		$this->add_control(
			'height_unit',
			array(
				'label'     => __( 'Unit', 'performant-pdf-viewer' ),
				'type'      => Controls_Manager::SELECT,
				'default'   => 'px',
				'options'   => array(
					'px' => 'px',
					'vh' => 'vh',
				),
				'condition' => array( 'height' => 'custom' ),
			)
		);
	}

	/**
	 * Download, print, toolbar, toolbar visibility, sidebar and display.
	 */
	private function choice_controls(): void {
		$flag = array(
			'show' => __( 'Show', 'performant-pdf-viewer' ),
			'hide' => __( 'Hide', 'performant-pdf-viewer' ),
		);
		$this->select( 'download', __( 'Download button', 'performant-pdf-viewer' ), $flag );
		$this->select( 'print', __( 'Print button', 'performant-pdf-viewer' ), $flag );
		$this->select(
			'toolbar',
			__( 'Toolbar position', 'performant-pdf-viewer' ),
			array(
				'top'    => __( 'Top', 'performant-pdf-viewer' ),
				'bottom' => __( 'Bottom', 'performant-pdf-viewer' ),
				'both'   => __( 'Both', 'performant-pdf-viewer' ),
				'none'   => __( 'None', 'performant-pdf-viewer' ),
			)
		);
		$this->select(
			'toolbar_show',
			__( 'Toolbar visibility', 'performant-pdf-viewer' ),
			array(
				'always' => __( 'Always shown', 'performant-pdf-viewer' ),
				'hover'  => __( 'Show on hover or focus', 'performant-pdf-viewer' ),
			)
		);
		$this->select(
			'sidebar',
			__( 'Sidebar', 'performant-pdf-viewer' ),
			array(
				'closed' => __( 'Closed, with a button', 'performant-pdf-viewer' ),
				'open'   => __( 'Open at the start', 'performant-pdf-viewer' ),
				'hide'   => __( 'No sidebar', 'performant-pdf-viewer' ),
			)
		);
		$this->select(
			'display',
			__( 'Display', 'performant-pdf-viewer' ),
			array(
				'inline' => __( 'On the page', 'performant-pdf-viewer' ),
				'popup'  => __( 'In a pop-up', 'performant-pdf-viewer' ),
			)
		);
	}

	/**
	 * A select control with "Use site default" first and default.
	 *
	 * @param string                $id      The setting's key.
	 * @param string                $label   The control's label.
	 * @param array<string, string> $options The values and their labels, after "Use site default".
	 */
	private function select( string $id, string $label, array $options ): void {
		$this->add_control(
			$id,
			array(
				'label'   => $label,
				'type'    => Controls_Manager::SELECT,
				'default' => '',
				'options' => array( '' => __( 'Use site default', 'performant-pdf-viewer' ) ) + $options,
			)
		);
	}
}
