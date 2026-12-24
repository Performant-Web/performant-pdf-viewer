<?php
/**
 * Test-only wp_mail() logger (QUALITY §3 `no-email.spec`). tests/ never ships.
 *
 * tests/e2e/org/no-email.spec.ts copies this file into the tests site's wp-content/mu-plugins and
 * removes it, and its log, afterwards. It short-circuits wp_mail() on `pre_wp_mail` (nothing is
 * sent) and writes one JSON line per call to wp-content/perfpdf-mail.jsonl. Setting the option
 * `perfpdf_lab_send_mail` makes it send one itself, so the spec can be shown to fail.
 *
 * @package Performant\PdfViewer
 */

add_filter(
	'pre_wp_mail',
	static function ( $short_circuit, $atts ) {
		$line = array(
			'to'      => $atts['to'] ?? '',
			'subject' => (string) ( $atts['subject'] ?? '' ),
		);
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- a test-only log.
		file_put_contents( WP_CONTENT_DIR . '/perfpdf-mail.jsonl', wp_json_encode( $line ) . "\n", FILE_APPEND | LOCK_EX );
		return true;
	},
	PHP_INT_MAX,
	2
);

if ( get_option( 'perfpdf_lab_send_mail' ) ) {
	add_action( 'init', static fn() => wp_mail( 'nobody@example.test', 'Test-only mail', 'x' ) );
}
