=== Performant PDF Viewer ===
Contributors: performantweb
Tags: pdf, pdf viewer, embed pdf, pdf block, document viewer
Requires at least: 6.8
Tested up to: 7.2
Requires PHP: 8.0
Stable tag: 0.1.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Show a PDF on a page, with search, working links, download and full screen. Works on phones; nothing loads from other sites.

== Description ==

Performant PDF Viewer shows a PDF from your Media Library on a page. The viewer and the PDF come from your own site, and visitors get a plain link to the file if their browser can't show it.

Add the PDF Viewer block, use the shortcode, or (with Elementor) use the PDF Viewer widget. Then choose:

* Continuous scroll, or one page at a time, starting from the page you pick.
* A height from 200px to 3000px, or from 20vh to 100vh.
* A toolbar at the top or bottom of the viewer, or at both places, or none. It is always shown, or shown on hover and focus.
* Zoom, page number and jump to page, search with a match count, clickable links inside the PDF, and text selection.
* Download, Print and Full screen buttons. Download and Print can be hidden for one viewer or for the whole site.
* A sidebar with page thumbnails and the PDF's own contents, opened by a button, open at the start, or left out.
* A pop-up mode, where the PDF opens in a dialog from a button.
* Password-protected PDFs: visitors type the password on the page. The viewer does not store it.

The viewer fits the width on phones, and full screen works everywhere. A visitor who can't see the viewer, or has scripts turned off, still gets a working link to the PDF.

== External services ==

The plugin and the viewer contact no outside service. The viewer library, its worker and its fonts and character maps are files inside the plugin, served from your site. Nothing is loaded from another host.

The status screen has a "Learn more" link that opens the FAQ on WordPress.org when you click it. The plugin sends nothing by itself.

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
* `toolbar`: `top`, `bottom`, `both` or `none`.
* `toolbar_show`: `always` or `hover`.
* `sidebar`: `closed` (a button opens it), `open` (open at the start when the viewer is 600 pixels wide or more) or `hide`.
* `display`: `inline` (on the page) or `popup` (a button opens the PDF in a dialog).

A setting you leave out, or give a value that isn't allowed, uses the site default. Any other attribute is ignored.

= What happens to the shortcode when the plugin is deactivated? =

When the plugin is deactivated, a page with the shortcode shows the shortcode's text, as WordPress does for any shortcode whose plugin is off. The block keeps a working link instead, so we recommend the block.

= What happens to a password-protected PDF? =

The viewer asks for the password on the page, in a form. The password is used only to open the PDF in the visitor's browser; it is not stored and not sent to us. After a wrong password the form asks again.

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

= Does the plugin store anything about visitors? =

No. The viewer sets no cookies, uses no browser storage, and keeps no count or log of who read which PDF. The plugin adds suggested privacy-policy text under Settings → Privacy.

== Changelog ==

= 0.1.0 =
* First release. Shows a PDF from your Media Library on a page, with the PDF Viewer block, the `[performant_pdf_viewer]` shortcode, or the PDF Viewer widget for Elementor (3.5.0 or later). Without Elementor, nothing of the widget loads.
* Continuous scroll or one page at a time, a start page, and a height you choose. The pages open at fit width.
* Toolbar with zoom, page number, jump to page, search with a match count, Download, Print and Full screen. The toolbar can sit at the top or bottom, or at both places, or be hidden, and can show always or on hover and focus.
* Download and Print buttons can be hidden for one viewer or for the whole site.
* Full screen uses the browser's full screen. Where that isn't available, such as on phones, the viewer fills the window.
* A start page that isn't the first opens at the top of the viewer on phones as well as on desktop.
* Sidebar with page thumbnails, loaded when first opened, and the PDF's own contents when the PDF has them.
* Pop-up mode: a button opens the PDF in a dialog.
* Password-protected PDFs ask for the password on the page.
* Links inside a PDF are announced to screen readers by their page number or their web address.
* If a PDF can't be shown, visitors see a message and a plain link to the file.
* Shortcode `[performant_pdf_viewer]` with the same settings as the block.
* Read-only Shortcode field in a PDF's details in the Media Library, to copy from.
* Settings → PDF Viewer: the status of the viewer, the site defaults for every setting, a box to keep your settings when the plugin is deleted, and a Copy diagnostics text for support requests. The Copy diagnostics text holds no Media Library file names, titles or addresses.
* A Performant PDF Viewer section in Tools → Site Health → Info.
* `wp performant-pdf status` for the command line, as a table or JSON.
* Nothing is loaded from another site, nothing is stored about visitors, and the plugin sends nothing to us.
* The download leaves out the developer tools, including the agent folder `.claude`.
