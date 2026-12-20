<?php
/**
 * Attachment: turns an attachment ID into a PDF (file URL, title, size, same site or not) or nothing (SPEC F3, §8).
 *
 * @package Performant\PdfViewer
 */

namespace Performant\PdfViewer\Tests;

use Performant\PdfViewer\Attachment;
use WP_UnitTestCase;

/**
 * Covers Attachment.
 */
class AttachmentTest extends WP_UnitTestCase {

	/**
	 * The SQL seen through the 'query' filter during the query-budget test.
	 *
	 * @var string[]
	 */
	private $queries = array();

	public function tear_down() {
		remove_all_filters( 'upload_dir' );
		remove_all_filters( 'home_url' );
		remove_all_filters( 'perfpdf_link_text' );
		remove_all_filters( 'query' );
		unset( $_SERVER['HTTPS'] );
		parent::tear_down();
	}

	/**
	 * Makes a PDF in the Media Library, with its metadata's filesize when given.
	 *
	 * @param string   $title    The post title.
	 * @param int|null $filesize The filesize for the metadata, or null for none.
	 * @return int The attachment ID.
	 */
	private function pdf( string $title = 'Annual report 2026', ?int $filesize = 1258291 ): int {
		$id = self::factory()->attachment->create_object(
			'report.pdf',
			0,
			array(
				'post_mime_type' => 'application/pdf',
				'post_title'     => $title,
				'post_status'    => 'inherit',
			)
		);
		if ( null !== $filesize ) {
			wp_update_attachment_metadata( $id, array( 'filesize' => $filesize ) );
		}
		return $id;
	}

	/**
	 * Sets a column directly, because WordPress fills in some titles and statuses itself on insert.
	 *
	 * @param int    $id     The post ID.
	 * @param string $column The posts column.
	 * @param string $value  The new value.
	 */
	private function set_column( int $id, string $column, string $value ): void {
		global $wpdb;
		$wpdb->update( $wpdb->posts, array( $column => $value ), array( 'ID' => $id ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery
		clean_post_cache( $id );
	}

	/**
	 * Points the uploads base URL at another address.
	 *
	 * @param string $baseurl The uploads base URL.
	 */
	private function upload_base( string $baseurl ): void {
		add_filter(
			'upload_dir',
			static function ( $dirs ) use ( $baseurl ) {
				$dirs['baseurl'] = $baseurl;
				return $dirs;
			}
		);
	}

	public function test_pdf_has_link_text_with_title_and_size() {
		$attachment = Attachment::resolve( $this->pdf() );

		$this->assertInstanceOf( Attachment::class, $attachment );
		$this->assertSame( 'Annual report 2026', $attachment->title() );
		$this->assertSame( 1258291, $attachment->bytes() );
		$this->assertSame( '1.2 MB', $attachment->size_text() );
		$this->assertSame( 'Annual report 2026 (PDF, 1.2 MB)', $attachment->link_text() );
	}

	public function test_missing_filesize_gives_link_text_without_size() {
		$attachment = Attachment::resolve( $this->pdf( 'Annual report 2026', null ) );

		$this->assertNull( $attachment->bytes() );
		$this->assertNull( $attachment->size_text() );
		$this->assertSame( 'Annual report 2026 (PDF)', $attachment->link_text() );
	}

	public function test_empty_title_falls_back_to_the_file_name() {
		$id = $this->pdf();
		$this->set_column( $id, 'post_title', '' );

		$attachment = Attachment::resolve( $id );

		$this->assertSame( 'report.pdf', $attachment->title() );
		$this->assertSame( 'report.pdf (PDF, 1.2 MB)', $attachment->link_text() );
	}

	public function test_zero_missing_jpeg_trashed_and_non_attachment_resolve_to_null() {
		$jpeg    = self::factory()->attachment->create_object(
			'photo.jpg',
			0,
			array(
				'post_mime_type' => 'image/jpeg',
				'post_status'    => 'inherit',
			)
		);
		$trashed = $this->pdf();
		$this->set_column( $trashed, 'post_status', 'trash' );
		$post = self::factory()->post->create();

		$this->assertNull( Attachment::resolve( 0 ) );
		$this->assertNull( Attachment::resolve( -5 ) );
		$this->assertNull( Attachment::resolve( 999999 ) );
		$this->assertNull( Attachment::resolve( $jpeg ) );
		$this->assertNull( Attachment::resolve( $trashed ) );
		$this->assertNull( Attachment::resolve( $post ) );
	}

	public function test_uploads_on_another_host_is_not_same_site() {
		$this->upload_base( 'https://cdn.example.test/wp-content/uploads' );

		$attachment = Attachment::resolve( $this->pdf() );

		$this->assertFalse( $attachment->is_same_site() );
		$this->assertSame( 'cdn.example.test', $attachment->host() );
	}

	public function test_same_host_is_same_site() {
		$attachment = Attachment::resolve( $this->pdf() );

		$this->assertTrue( $attachment->is_same_site() );
		$this->assertSame( 'example.org', $attachment->host() );
	}

	public function test_www_and_bare_domain_are_different_sites() {
		add_filter(
			'home_url',
			static function () {
				return 'http://www.example.org';
			}
		);

		$this->assertFalse( Attachment::resolve( $this->pdf() )->is_same_site() );
	}

	public function test_explicit_default_port_is_same_site() {
		$this->upload_base( 'http://example.org:80/wp-content/uploads' );

		$this->assertTrue( Attachment::resolve( $this->pdf() )->is_same_site() );
	}

	public function test_different_port_is_not_same_site() {
		$this->upload_base( 'http://example.org:8080/wp-content/uploads' );

		$this->assertFalse( Attachment::resolve( $this->pdf() )->is_same_site() );
	}

	public function test_file_url_follows_the_page_scheme() {
		$_SERVER['HTTPS'] = 'on';

		$attachment = Attachment::resolve( $this->pdf() );

		$this->assertStringStartsWith( 'https://', $attachment->url() );
		$this->assertTrue( $attachment->is_same_site() );
	}

	public function test_link_text_filter_changes_the_text_and_receives_the_id() {
		$id       = $this->pdf();
		$received = null;
		add_filter(
			'perfpdf_link_text',
			static function ( $text, $attachment_id ) use ( &$received ) {
				$received = $attachment_id;
				return 'Custom text';
			},
			10,
			2
		);

		$this->assertSame( 'Custom text', Attachment::resolve( $id )->link_text() );
		$this->assertSame( $id, $received );
	}

	public function test_is_same_site_url_ignores_host_case() {
		$this->assertTrue( Attachment::is_same_site_url( 'http://EXAMPLE.org/wp-content/uploads' ) );
	}

	public function test_is_same_site_url_rejects_another_port() {
		$this->assertFalse( Attachment::is_same_site_url( 'http://example.org:8080/wp-content/uploads' ) );
	}

	public function test_is_same_site_url_rejects_www_against_the_bare_domain() {
		$this->assertFalse( Attachment::is_same_site_url( 'http://www.example.org/wp-content/uploads' ) );
	}

	public function test_resolve_makes_at_most_two_queries_and_no_writes() {
		$id = $this->pdf();
		wp_cache_flush();
		// A page has already loaded the autoloaded options before a viewer runs; warm them so the count is ours only.
		home_url();
		wp_upload_dir();
		add_filter(
			'query',
			function ( $query ) {
				$this->queries[] = $query;
				return $query;
			}
		);
		global $wpdb;
		$before = $wpdb->num_queries;

		Attachment::resolve( $id );

		$this->assertLessThanOrEqual( 2, $wpdb->num_queries - $before );
		foreach ( $this->queries as $query ) {
			$this->assertDoesNotMatchRegularExpression( '/^\s*(INSERT|UPDATE|DELETE|REPLACE|ALTER|CREATE|DROP)\b/i', $query );
		}
	}
}
