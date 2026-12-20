<?php
/**
 * Test-only: the leftover scan of QUALITY §3.1 for tests/e2e/org/lifecycle.spec.ts. Run with
 * `wp eval-file <this file>`, with the plugin inactive or uninstalled: it uses no plugin code.
 *
 * Prints a JSON list of what still carries our prefix, each as `<where>:<name>`: options and network
 * options, user and post meta keys, cron hooks on any site, Action Scheduler groups, tables, and an
 * uploads folder.
 *
 * @package Performant\PdfViewer
 */

// phpcs:disable WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.NamingConventions.PrefixAllGlobals -- a test-only scan.

global $wpdb;
$perfpdf_like  = '%' . $wpdb->esc_like( 'perfpdf' ) . '%';
$perfpdf_found = array();
$perfpdf_scan  = static function ( string $where, string $sql ) use ( $wpdb, &$perfpdf_found ) {
	foreach ( (array) $wpdb->get_col( $sql ) as $name ) {
		$perfpdf_found[] = $where . ':' . $name;
	}
};

$perfpdf_sites = is_multisite() ? get_sites(
	array(
		'fields' => 'ids',
		'number' => 0,
	)
) : array( get_current_blog_id() );
foreach ( $perfpdf_sites as $perfpdf_site ) {
	if ( is_multisite() ) {
		switch_to_blog( (int) $perfpdf_site );
	}
	$perfpdf_scan( 'option', $wpdb->prepare( "SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s", $perfpdf_like ) );
	$perfpdf_scan( 'postmeta', $wpdb->prepare( "SELECT DISTINCT meta_key FROM {$wpdb->postmeta} WHERE meta_key LIKE %s", $perfpdf_like ) );
	wp_cache_delete( 'cron', 'options' );
	foreach ( (array) _get_cron_array() as $perfpdf_hooks ) {
		foreach ( array_keys( (array) $perfpdf_hooks ) as $perfpdf_hook ) {
			if ( false !== strpos( (string) $perfpdf_hook, 'perfpdf' ) ) {
				$perfpdf_found[] = 'cron:' . $perfpdf_hook;
			}
		}
	}
	// Tables named with this site's prefix: the database also holds other installs' (Plugin Check's `wp_pc_`).
	$perfpdf_scan( 'table', $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $wpdb->prefix . 'perfpdf' ) . '%' ) );
	$perfpdf_groups = $wpdb->prefix . 'actionscheduler_groups';
	if ( $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $perfpdf_groups ) ) ) ) {
		$perfpdf_scan( 'actionscheduler_group', $wpdb->prepare( "SELECT slug FROM {$perfpdf_groups} WHERE slug LIKE %s", $perfpdf_like ) );
	}
	if ( is_multisite() ) {
		restore_current_blog();
	}
}
if ( is_multisite() ) {
	$perfpdf_scan( 'sitemeta', $wpdb->prepare( "SELECT DISTINCT meta_key FROM {$wpdb->sitemeta} WHERE meta_key LIKE %s", $perfpdf_like ) );
}
$perfpdf_scan( 'usermeta', $wpdb->prepare( "SELECT DISTINCT meta_key FROM {$wpdb->usermeta} WHERE meta_key LIKE %s", $perfpdf_like ) );
foreach ( (array) glob( wp_upload_dir( null, false )['basedir'] . '/*perfpdf*' ) as $perfpdf_path ) {
	$perfpdf_found[] = 'uploads:' . basename( (string) $perfpdf_path );
}

$perfpdf_found = array_values( array_unique( $perfpdf_found ) );
sort( $perfpdf_found );
echo wp_json_encode( $perfpdf_found );
