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

== External services ==

The plugin and the viewer contact no outside service. The viewer library, its worker and its fonts and character maps are files inside the plugin, served from your site. Nothing is loaded from another host.

== Third-party library ==

This plugin bundles PDF.js by Mozilla, version 6.5.438, under the Apache License 2.0. Source: https://github.com/mozilla/pdf.js/tree/v6.5.438. The files in `assets/vendor/pdfjs/` are the release's built files from the `pdfjs-dist` package, unchanged.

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

= What does "The viewer's files are incomplete or changed" mean? =

The status screen (Settings → PDF Viewer) shows this in red: "The viewer's files are incomplete or changed: {first file}. Delete the plugin and install it again from Plugins → Add New." A file of the PDF.js library that ships with the plugin is missing, or differs from the released file. This often follows an interrupted update, or a file edited on the server.

To fix it, tick "Keep settings when the plugin is deleted" under Settings → PDF Viewer to keep your defaults. Then delete the plugin and install it again from Plugins → Add New. Your pages and PDFs are not touched.

= Why do my PDFs show as plain links? =

The status screen shows this in amber: "Your Media Library files are served from {host}, not from {site host}, so PDFs show as plain links. The viewer opens files from this site's own address only."

The Media Library is served from another address: an offload or CDN plugin rewrites the addresses, or the site is reached as `www.` while its uploads use the bare domain. The viewer opens a PDF only from this site's own address, because a browser would otherwise contact another host with the visitor's address and the page they read. Visitors still get a working link to the file. To show PDFs in the viewer, serve the Media Library from this site's own address.

= What does "This plugin's files are served from …" mean? =

The status screen shows this in amber: "This plugin's files are served from {host}, not from {site host}. The viewer may not start, because browsers limit scripts from another host; PDFs then show as plain links."

A CDN or a rewrite rule moves the plugin's own files to another address. To fix it, serve the plugin's files from this site's own address. Until then, visitors still get a working link to each PDF.

= Can I stop visitors downloading a PDF? =

No. To show a PDF, a visitor's browser receives the whole file, so a viewer can't stop anyone saving it. You can hide the Download and Print buttons; that hides the buttons and nothing more.

== Changelog ==

= 0.1.0 =
* In development.
* A PDF Viewer widget for Elementor (3.5.0 or later), with the block's settings; it prints the same viewer as the shortcode. Nothing of it loads on a site without Elementor.
* A Sidebar button opens a panel of page thumbnails (loaded only when first opened); a thumbnail is drawn only near view.
* The sidebar's Contents button shows the PDF's own outline as a list (built when first pressed); it is absent when the PDF has none.
* Bundles PDF.js 6.5.438 (Apache License 2.0), self-hosted, with a manifest of every file's size and SHA-256.
* The viewer opens a PDF with the bundled PDF.js and shows its pages at Fit width, from the start page, with a message and the plain link when the file cannot be shown.
* `wp performant-pdf status` for the shell: the status lines as a table or JSON, with exit codes 0, 1 and 2.
* PDF Viewer block in the editor: choose a PDF from the Media Library, set layout, height, start page and the Download and Print buttons in the sidebar. The saved post holds a plain link to the file, so it still works if the plugin is turned off.
* Shortcode `[performant_pdf_viewer id="..."]` with the block's settings.
* Links inside the PDF are announced by their page ("Page 7") or by their web address, for screen readers.
* Full screen button: the browser's full screen, or the viewer fills the window where that isn't available (phones); on phones and small screens a page's canvas is capped at 4,194,304 pixels.
* A read-only Shortcode field in a PDF's attachment details in the Media Library, to copy from.
* Status checks behind the settings screen's header (viewer files complete, Media Library and plugin files served from this site), a Performant PDF Viewer section in Tools → Site Health → Info, and the Copy diagnostics text, which holds no file names, titles or addresses.
* Settings → PDF Viewer: the status header, the defaults (layout, height, Download and Print buttons), a box to keep settings when the plugin is deleted, and the Copy diagnostics text.
