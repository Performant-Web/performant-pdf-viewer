<?php
/**
 * Test-only German labels (SPEC §12 edge cases). tests/ never ships (.distignore).
 *
 * tests/e2e/edge-cases.spec.ts copies this file into the tests site's wp-content/mu-plugins and
 * removes it afterwards. It returns long German label texts through `perfpdf_labels`, so no
 * language pack is downloaded and nothing leaves the site.
 *
 * @package Performant\PdfViewer
 */

add_filter(
	'perfpdf_labels',
	static function ( $labels ) {
		if ( ! is_array( $labels ) ) {
			return $labels;
		}
		return array_merge(
			$labels,
			array(
				'loading'        => 'Das PDF-Dokument wird geladen…',
				'loadingPercent' => 'Das PDF-Dokument wird geladen… %d%%',
				'region'         => 'PDF-Dokument: %s',
				'controls'       => 'Steuerelemente des PDF-Dokuments',
				'pages'          => 'Seitenübersicht',
				'previousPage'   => 'Vorherige Seite',
				'nextPage'       => 'Nächste Seite',
				'pageNumber'     => 'Seitenzahleingabe',
				'zoomOut'        => 'Verkleinern',
				'zoomIn'         => 'Vergrößern',
				'zoom'           => 'Vergrößerungsstufe',
				'fitWidth'       => 'Seitenbreite anpassen',
				'fitPage'        => 'Ganze Seite anzeigen',
				'search'         => 'Durchsuchen',
				'searchField'    => 'Im PDF-Dokument suchen',
				'download'       => 'Das PDF-Dokument herunterladen',
				'print'          => 'Das PDF-Dokument drucken',
				'fullScreen'     => 'Vollbildanzeige',
				'exitFullScreen' => 'Vollbildanzeige beenden',
			)
		);
	}
);
