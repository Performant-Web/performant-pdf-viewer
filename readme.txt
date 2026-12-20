=== Performant PDF Viewer ===
Tags: pdf, pdf viewer, embed pdf, pdf block, document viewer
Requires at least: 6.8
Tested up to: 7.2
Requires PHP: 8.0
Stable tag: 0.1.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Show a PDF on a page, with search, working links, download and full screen. Works on phones; nothing loads from other sites.

== Description ==

Performant PDF Viewer is in development and not yet released.

== Frequently Asked Questions ==

= How do I use the shortcode? =

Copy a PDF's shortcode from its details in the Media Library, or type `[performant_pdf_viewer id="123"]` with the attachment ID. The shortcode takes the same settings as the block:

* `id`: the PDF's attachment ID (required).
* `layout`: `scroll` (continuous) or `page` (one page at a time).
* `height`: from `200px` to `3000px`, or from `20vh` to `100vh`.
* `page`: the start page, 1 or more.
* `download` and `print`: `yes` or `no`.

A setting you leave out, or give a value that isn't allowed, uses the site default. Any other attribute is ignored.

= What happens to the shortcode when the plugin is deactivated? =

When the plugin is deactivated, a page with the shortcode shows the shortcode's text, as WordPress does for any shortcode whose plugin is off. The block keeps a working link instead, so we recommend the block.

= Can I check the viewer from the command line? =

Yes: `wp performant-pdf status` prints the status lines (viewer files, Media Library and plugin hosts, PDF.js version, number of PDFs). Add `--format=json` for JSON. It exits 0 when no line is red (a warning is not red), 1 when the viewer's files are incomplete or changed, and 2 for an unknown format.

== Changelog ==

= 0.1.0 =
* In development.
* `wp performant-pdf status` for the shell: the status lines as a table or JSON, with exit codes 0, 1 and 2.
* Shortcode `[performant_pdf_viewer id="..."]` with the block's settings.
* A read-only Shortcode field in a PDF's attachment details in the Media Library, to copy from.
* Status checks behind the settings screen's header (viewer files complete, Media Library and plugin files served from this site), a Performant PDF Viewer section in Tools → Site Health → Info, and the Copy diagnostics text, which holds no file names, titles or addresses.
* Settings → PDF Viewer: the status header, the defaults (layout, height, Download and Print buttons), a box to keep settings when the plugin is deleted, and the Copy diagnostics text.
