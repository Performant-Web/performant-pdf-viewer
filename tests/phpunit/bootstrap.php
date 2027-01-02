<?php
/**
 * PHPUnit bootstrap: loads the WordPress test suite (wp-env tests-cli sets WP_TESTS_DIR) and the plugin.
 *
 * @package Performant\PdfViewer
 */

$perfpdf_tests_dir = getenv( 'WP_TESTS_DIR' );
if ( ! $perfpdf_tests_dir ) {
	$perfpdf_tests_dir = '/wordpress-phpunit';
}

if ( ! file_exists( $perfpdf_tests_dir . '/includes/functions.php' ) ) {
	fwrite( STDERR, "WordPress test suite not found in {$perfpdf_tests_dir}. Run the tests inside wp-env (see CLAUDE.md).\n" ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fwrite, WordPress.Security.EscapeOutput.OutputNotEscaped
	exit( 1 );
}

// The WordPress test suite reads this exact name.
define( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH', dirname( __DIR__, 2 ) . '/vendor/yoast/phpunit-polyfills' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound

require_once $perfpdf_tests_dir . '/includes/functions.php';
require_once __DIR__ . '/accessible.php';

// WooCommerce, when the site has it (bin/dev up with WOOCOMMERCE=on); its tests skip without it.
$perfpdf_woocommerce = dirname( __DIR__, 3 ) . '/woocommerce/woocommerce.php';

tests_add_filter(
	'muplugins_loaded',
	static function () use ( $perfpdf_woocommerce ) {
		if ( file_exists( $perfpdf_woocommerce ) ) {
			require $perfpdf_woocommerce;
		}
		require dirname( __DIR__, 2 ) . '/performant-pdf-viewer.php';
	}
);

// WooCommerce's tables in the test database, as its own test suite creates them.
tests_add_filter(
	'setup_theme',
	static function () {
		if ( class_exists( 'WC_Install' ) ) {
			WC_Install::install();
			// Headers are already sent in a test run: no session cookie at logout.
			add_filter( 'woocommerce_set_cookie_enabled', '__return_false' );
		}
	}
);

require $perfpdf_tests_dir . '/includes/bootstrap.php';

// get_plugin_data() for the header tests.
require_once ABSPATH . 'wp-admin/includes/plugin.php';

// Which Integrations classes WordPress's own load (plugins_loaded, init) left loaded, before any test loads one (PluginLoadsTest).
$GLOBALS['perfpdf_integrations_at_boot'] = array_values(
	array_filter(
		get_declared_classes(),
		static fn( string $name ): bool => str_starts_with( $name, 'Performant\\PdfViewer\\Integrations\\' )
	)
);
