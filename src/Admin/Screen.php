<?php
/**
 * Settings → PDF Viewer (SPEC F6).
 *
 * @package Performant\PdfViewer\Admin
 */

namespace Performant\PdfViewer\Admin;

use Performant\PdfViewer\Lifecycle;
use Performant\PdfViewer\Status;
use Performant\PdfViewer\ViewerSettings;

/**
 * The one settings screen: rendered by the server, saved through the Settings API. No script, no PDF.js.
 */
final class Screen {

	public const SLUG  = 'performant-pdf-viewer';
	public const GROUP = 'perfpdf';
	public const HOOK  = 'settings_page_performant-pdf-viewer';

	/**
	 * Hook the screen up.
	 */
	public static function register(): void {
		add_action( 'admin_menu', array( self::class, 'add_menu' ) );
		add_action( 'admin_init', array( self::class, 'register_settings' ) );
		add_action( 'admin_enqueue_scripts', array( self::class, 'enqueue' ) );
		add_filter( 'option_page_capability_' . self::GROUP, array( self::class, 'capability' ) );
		add_filter( 'wp_default_autoload_value', array( self::class, 'default_autoload' ), 10, 2 );
	}

	/**
	 * The capability that opens and saves the screen.
	 */
	public static function capability(): string {
		/**
		 * Filters the capability needed for Settings → PDF Viewer.
		 *
		 * @param string $capability Default manage_options.
		 */
		return (string) apply_filters( 'perfpdf_capability', 'manage_options' );
	}

	/**
	 * Add the one submenu under Settings.
	 */
	public static function add_menu(): void {
		add_options_page(
			__( 'PDF Viewer', 'performant-pdf-viewer' ),
			__( 'PDF Viewer', 'performant-pdf-viewer' ),
			self::capability(),
			self::SLUG,
			array( self::class, 'render' )
		);
	}

	/**
	 * Register the two options with the Settings API.
	 */
	public static function register_settings(): void {
		register_setting(
			self::GROUP,
			ViewerSettings::OPTION,
			array(
				'type'              => 'array',
				'show_in_rest'      => false,
				'sanitize_callback' => array( self::class, 'sanitize_defaults' ),
			)
		);
		register_setting(
			self::GROUP,
			Lifecycle::KEEP_OPTION,
			array(
				'type'              => 'integer',
				'show_in_rest'      => false,
				'sanitize_callback' => array( self::class, 'sanitize_keep' ),
			)
		);
	}

	/**
	 * Save-time check of the defaults; a bad height keeps the stored one and says why, once.
	 *
	 * @param mixed $input The submitted values.
	 * @return array<string, mixed>
	 */
	public static function sanitize_defaults( $input ): array {
		$input = is_array( $input ) ? $input : array();

		if ( isset( $input['height'] ) && null === ViewerSettings::normalise_height( $input['height'] ) ) {
			$already = array_filter(
				get_settings_errors( ViewerSettings::OPTION ),
				static fn( $error ) => 'perfpdf_height' === $error['code']
			);
			if ( array() === $already ) {
				add_settings_error(
					ViewerSettings::OPTION,
					'perfpdf_height',
					__( 'Enter a height from 200px to 3000px, or from 20vh to 100vh.', 'performant-pdf-viewer' )
				);
			}
		}

		return ViewerSettings::sanitize_site_defaults( $input );
	}

	/**
	 * The keep box: 1 when ticked, 0 otherwise.
	 *
	 * @param mixed $value The submitted value.
	 */
	public static function sanitize_keep( $value ): int {
		return empty( $value ) ? 0 : 1;
	}

	/**
	 * Keep the keep-settings option out of the autoloaded options (SPEC §9).
	 *
	 * @param mixed  $autoload The default.
	 * @param string $option   The option name.
	 * @return mixed
	 */
	public static function default_autoload( $autoload, $option ) {
		return Lifecycle::KEEP_OPTION === $option ? false : $autoload;
	}

	/**
	 * The screen's own style, on its own screen only.
	 *
	 * @param string $hook_suffix The admin page.
	 */
	public static function enqueue( $hook_suffix ): void {
		if ( self::HOOK !== $hook_suffix ) {
			return;
		}
		wp_enqueue_style( 'perfpdf-admin', plugins_url( 'assets/admin.css', PERFPDF_FILE ), array(), PERFPDF_VERSION );
	}

	/**
	 * Print the screen.
	 */
	public static function render(): void {
		$header   = Status::header();
		$settings = ViewerSettings::site_defaults();
		$layouts  = array(
			'scroll' => __( 'Continuous scroll', 'performant-pdf-viewer' ),
			'page'   => __( 'One page at a time', 'performant-pdf-viewer' ),
		);
		?>
		<div class="wrap">
			<h1><?php esc_html_e( 'PDF Viewer', 'performant-pdf-viewer' ); ?></h1>
			<div class="perfpdf-status perfpdf-status--<?php echo esc_attr( $header['level'] ); ?>">
				<p>
					<?php echo esc_html( $header['text'] ); ?>
					<?php if ( ! empty( $header['learn_more'] ) ) : ?>
						<a href="<?php echo esc_url( $header['learn_more'] ); ?>"><?php esc_html_e( 'Learn more', 'performant-pdf-viewer' ); ?></a>
					<?php endif; ?>
				</p>
			</div>
			<form method="post" action="options.php">
				<?php settings_fields( self::GROUP ); ?>
				<h2><?php esc_html_e( 'Defaults', 'performant-pdf-viewer' ); ?></h2>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><?php esc_html_e( 'Layout', 'performant-pdf-viewer' ); ?></th>
						<td><?php self::radios( 'layout', (string) $settings['layout'], $layouts ); ?></td>
					</tr>
					<tr>
						<th scope="row"><label for="perfpdf-height"><?php esc_html_e( 'Height', 'performant-pdf-viewer' ); ?></label></th>
						<td><input type="text" id="perfpdf-height" class="small-text" name="<?php echo esc_attr( ViewerSettings::OPTION ); ?>[height]" value="<?php echo esc_attr( (string) $settings['height'] ); ?>" /></td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Download button', 'performant-pdf-viewer' ); ?></th>
						<td><?php self::flag_radios( 'download', (bool) $settings['download'] ); ?></td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Print button', 'performant-pdf-viewer' ); ?></th>
						<td><?php self::flag_radios( 'print', (bool) $settings['print'] ); ?></td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Toolbar position', 'performant-pdf-viewer' ); ?></th>
						<td><?php self::radios( 'toolbar', (string) $settings['toolbar'], Status::choices( 'toolbar' ) ); ?></td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Toolbar visibility', 'performant-pdf-viewer' ); ?></th>
						<td><?php self::radios( 'toolbar_show', (string) $settings['toolbar_show'], Status::choices( 'toolbar_show' ) ); ?></td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Sidebar', 'performant-pdf-viewer' ); ?></th>
						<td><?php self::radios( 'sidebar', (string) $settings['sidebar'], Status::choices( 'sidebar' ) ); ?></td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Display', 'performant-pdf-viewer' ); ?></th>
						<td><?php self::radios( 'display', (string) $settings['display'], Status::choices( 'display' ) ); ?></td>
					</tr>
				</table>
				<p><?php esc_html_e( "A viewer's own settings, chosen in the block or the shortcode, win over these.", 'performant-pdf-viewer' ); ?></p>
				<p>
					<label>
						<input type="hidden" name="<?php echo esc_attr( Lifecycle::KEEP_OPTION ); ?>" value="0" />
						<input type="checkbox" name="<?php echo esc_attr( Lifecycle::KEEP_OPTION ); ?>" value="1" <?php checked( (bool) get_option( Lifecycle::KEEP_OPTION ) ); ?> />
						<?php esc_html_e( 'Keep settings when the plugin is deleted', 'performant-pdf-viewer' ); ?>
					</label>
				</p>
				<?php submit_button(); ?>
			</form>
			<h2 id="perfpdf-diagnostics-title"><?php esc_html_e( 'Copy diagnostics', 'performant-pdf-viewer' ); ?></h2>
			<textarea class="large-text code" rows="12" readonly aria-labelledby="perfpdf-diagnostics-title"><?php echo esc_textarea( Status::diagnostics() ); ?></textarea>
			<p class="description"><?php esc_html_e( 'Select all of this text, copy it, and paste your diagnostics into your support request.', 'performant-pdf-viewer' ); ?></p>
		</div>
		<?php
	}

	/**
	 * A Show / Hide radio pair for a button setting, with F1's help text.
	 *
	 * @param string $key   The setting.
	 * @param bool   $shown Whether the button is shown now.
	 */
	private static function flag_radios( string $key, bool $shown ): void {
		self::radios(
			$key,
			$shown ? 'yes' : 'no',
			array(
				'yes' => __( 'Show', 'performant-pdf-viewer' ),
				'no'  => __( 'Hide', 'performant-pdf-viewer' ),
			)
		);
		echo '<p class="description">' . esc_html__( "Hiding the button doesn't stop anyone saving the PDF: their browser receives the whole file to show it, and the link under the viewer opens it.", 'performant-pdf-viewer' ) . '</p>';
	}

	/**
	 * Radio inputs for one setting.
	 *
	 * @param string               $key     The setting.
	 * @param string               $current The current value.
	 * @param array<string,string> $choices Value => label.
	 */
	private static function radios( string $key, string $current, array $choices ): void {
		echo '<fieldset>';
		foreach ( $choices as $value => $label ) {
			printf(
				'<label><input type="radio" name="%1$s[%2$s]" value="%3$s" %4$s /> %5$s</label><br />',
				esc_attr( ViewerSettings::OPTION ),
				esc_attr( $key ),
				esc_attr( (string) $value ),
				checked( $current, (string) $value, false ), // phpcs:ignore WordPress.Security.EscapeOutput -- checked() returns a fixed attribute.
				esc_html( $label )
			);
		}
		echo '</fieldset>';
	}
}
