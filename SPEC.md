# SPEC: Performant PDF Viewer

<!-- This file moves to a public repo. Facts about other plugins only: nothing about the companies behind them, and nothing about our plans. -->

| Field | Value |
| --- | --- |
| Slug | `performant-pdf-viewer` (free on WordPress.org when checked 2026-12-17; recheck before submission) |
| Status | draft |
| Category | business-sites |
| Last updated | 2026-12-25 |
| Minimum versions | WordPress 6.8, PHP 8.0 (factory `research/PRODUCTION_PROFILE.md`) |
| Research | factory `research/performant-pdf-viewer.md` (figures of 2026-12-17), rechecked in §4 and §16 |
| Taste and defaults | factory [`design-guidance.md`](https://github.com/Performant-Web/factory/blob/main/design-guidance.md) |
| Prefix | `perfpdf_` (options, hooks, CSS classes and data attributes use `perfpdf`); REST `performant-pdf/v1` (reserved: v0.1 registers no route); namespace `Performant\PdfViewer`; CLI `wp performant-pdf` |

## 1. One-liner

Show a PDF on a page, with search, working links, download and full screen. Works on phones; nothing loads from other sites.

(124 characters.)

## 2. The problem and who has it

A small business, school, club or council puts PDFs on its site: a menu, a brochure, a price list, an agenda, a report. A plain link sends visitors away to a download; a browser's own viewer inside the page doesn't work on phones (§16, PDFObject's browser-support guide). The popular viewer plugins either keep the basics (download, search, clickable links, continuous scroll) for their paid versions, or show the PDF through Google's or Microsoft's viewer, which means the file is handed to another company.

| User | Job they hire it for | How they'll judge it |
| --- | --- | --- |
| Site owner or editor | Put a PDF from the Media Library on a page in one step, and have it look right in the theme | Pick the file, see it in the editor, publish; it fills the column on desktop and on a phone |
| Site visitor, often on a phone | Read the PDF without leaving the page, find a word in it, follow its links, download it | Pages appear quickly, scroll and zoom work with a thumb, search finds the word, links go where they say |
| Agency or developer | Add PDFs to a client site without slowing every page, adding a consent problem or a branded viewer | No script on pages without a PDF, nothing from another host on any page, no plugin name on the visitor's page |

## 3. Evidence: the pains we fix

From the low-star reviews of the category's top five plugins (67 reviews, 13% from the last 24 months; the newest 30 read in full, factory research of 2026-12-17) and the plugin pages read on the dates in §16. The category's users are mostly content (1–2★ share about 6%), so the pains are few and specific. Reviews are cited by title.

| # | Pain | Source links | Our answer |
| --- | --- | --- | --- |
| P1 | The basics cost extra. The most-installed viewer's page says its free version has no download button, links in the PDF can't be clicked, and there is no search, continuous scroll or jump to page; those, and full screen on phones, are in its paid plans | [PDF Embedder](https://wordpress.org/plugins/pdf-embedder/); reviews ["Basic features"](https://wordpress.org/support/topic/basic-features-2/), ["Made long time free feature premium paid"](https://wordpress.org/support/topic/made-long-time-free-feature-premium-paid/) | All of these are in v0.1 (F5) |
| P2 | Unusable on phones | reviews ["Unusable on mobile"](https://wordpress.org/support/topic/unusable-on-mobile/), ["Does not work on mobile"](https://wordpress.org/support/topic/does-not-work-on-mobile-23/) (reloads, then crashes); PDFObject: mobile browsers don't show a PDF inside a page | The viewer draws the pages itself, fits the width, draws only the pages near the screen with a cap on canvas size, and has full screen that works on every phone (F5); tested on phone profiles (§12) |
| P3 | Only a fixed pixel width | review ["So basic it's unusable"](https://wordpress.org/support/topic/so-basic-its-unusable/) | Always the full width of the content column (wide and full alignment in block themes); height in pixels or as a share of the window (F3) |
| P4 | A plugin's logo on the visitor's page; review requests that never stop | reviews ["Unneeded advertisements"](https://wordpress.org/support/topic/unneeded-advertisements/), ["The request for reviews never ceases"](https://wordpress.org/support/topic/the-request-for-reviews-never-ceases/) | No name, logo or link of ours on the page (Must never 4); no notices outside our screen (STANDARDS N1) |
| P5 | The viewer breaks after an update with "API version does not match the Worker version" | review ["Does not work"](https://wordpress.org/support/topic/does-not-work-1579/) | Our own copy of the library, never one another script put on the page; every library file's address carries its version; the settings screen checks the files are complete (F4, F6) |
| P6 | The PDF is shown through another company's viewer | [Embed Any Document](https://wordpress.org/plugins/embed-any-document/): its page says it "uses Google Docs Viewer and Microsoft Office Online's services to display the documents" | Everything comes from the site itself: the library is bundled and the file never leaves the site (Must never 1) |

## 4. Competitors and our angle

| Plugin | Active installs | Last updated | Rating | Does well | Falls short |
| --- | --- | --- | --- | --- | --- |
| [PDF Embedder](https://wordpress.org/plugins/pdf-embedder/) | 300,000+ | "4 months ago" on the page copy of 2026-12-18; 2026-08-14 in the factory research | 4.7/5 (535: 476 five-star, 20, 10, 5, 24 one-star; 5% are 1–2★) | The closest product: a PDF.js viewer with a block and a shortcode, responsive, live preview in the editor, site-wide defaults, self-hosted | Download button, clickable links, continuous scroll, phone full screen, jump to page and search are in the paid plans; free width and height are a pixel number or `max`; requires WordPress 6.6, PHP 7.4; bundles PDF.js 2.16.105 (its page) |
| [DearFlip](https://wordpress.org/plugins/3d-flipbook-dflip-lite/) | 200,000+ | "3 months ago" on the page copy of 2026-12-19; 2026-09-09 in the factory research | 4.8/5 (199: 189, 2, 1, 1, 6; 4% are 1–2★) | Flipbook and viewer modes built on PDF.js, page thumbnails, table of contents, a download on/off switch, on-demand page loading | Clickable links in the PDF are in its Pro version; search and print are not mentioned on its page; requires WordPress 4.6, PHP 5.3 |
| [EmbedPress](https://wordpress.org/plugins/embedpress/) | 100,000+ | "5 days ago" on the page copy of 2026-12-19 | 4.8/5 (308: 292, 3, 3, 1, 9; 3% are 1–2★) | Embeds PDFs and many other sources; its changelog lists lazy loading, open at a page, print and download buttons, full screen and a flipbook mode | A general embed plugin; text search is not mentioned on its page; custom branding is Pro, and the page is unclear on which analytics are free; requires WordPress 6.2, PHP 7.4 |
| [Embed Any Document](https://wordpress.org/plugins/embed-any-document/) | 50,000+ | 2026-12-17 in the factory research; latest changelog entry 2026-08-07 on the page copy of 2026-12-05 | 4.2/5 (92: 64, 7, 6, 4, 11; 16% are 1–2★) | Embeds PDF and Office files | Shows files through Google Docs Viewer or Microsoft Office Online, or the browser's own viewer; the file must be publicly reachable; Google's viewer is limited to 8 MB |

Also in the category (factory research, 2026-12-17, not rechecked): [3D FlipBook](https://wordpress.org/plugins/interactive-3d-flipbook-powered-physics-engine/) (70,000+, 4.8/5 from 182) and [Embed PDF Viewer](https://wordpress.org/plugins/embed-pdf-viewer/) (20,000+, 4.7/5 from 19).

**Our angle in one sentence:** a plain, fast PDF viewer that does the whole job for free (scroll, search, working links, download, full screen), works on phones, loads nothing until the reader reaches it, and never sends the file or the visitor to anyone else.

This is a well-served category with content users. We do not try to out-feature the flipbooks; we are the simpler, lighter and more private choice for one job.

**Parity with the closest competitor's free version** (PDF Embedder, page copy of 2026-12-18; the description only, the plugin was not installed).

| Their free version | Ours | Where |
| --- | --- | --- |
| Inline viewer sized to the layout, responsive | v0.1: always the column's width, with wide and full alignment | F3 |
| Live preview in the block editor | v0.1 | F1 |
| Previous and next page buttons | v0.1 | F5 |
| Zoom when the content is too small | v0.1: zoom in and out, Fit width, Fit page, fixed percentages | F5 |
| Self-hosted, no Google Docs Viewer or other service | v0.1 | Must never 1 |
| Site-wide defaults under Settings, overridden per embed | v0.1 | F6, F3 |
| Shortcode and block, usable in builders, membership, shop and course plugins | v0.1: one block, one shortcode | F1, F2 |
| Unlimited PDFs across posts, pages and custom post types | v0.1, any post type whose content runs blocks or shortcodes; 20 viewers per page, then plain links (a filter raises it) | F3 |
| Width and height as pixels or `max` | v0.1: width is the column's; height in pixels or as a share of the window | F3 |
| Toolbar at the top, bottom, both or none; on hover or always | v0.1: at the top, always shown; other positions later | §7 |
| PDFs from another folder on the site or from another site's address | not doing in v1: Media Library only (§7) | §7 |
| *Paid in theirs:* download button | v0.1 | F5 |
| *Paid in theirs:* clickable links, internal and external | v0.1 | F5 |
| *Paid in theirs:* continuous scroll | v0.1, the default | F5 |
| *Paid in theirs:* full screen on phones | v0.1 | F5 |
| *Paid in theirs:* jump to page | v0.1 | F5 |
| *Paid in theirs:* full-text search | v0.1 | F5 |
| *Paid in theirs:* view and download tracking | not doing: nothing is recorded about visitors (Must never 3) | §7 |
| *Paid in theirs:* Elementor widget | later; the shortcode works in Elementor's shortcode widget in v0.1 | F2, §11 |
| *Paid in theirs:* secure viewing and watermarks | not doing: a viewer cannot stop a visitor saving a file their browser has already received (Must never 6) | §7 |
| *Paid in theirs:* automatic thumbnails | later | §7 |

Other free features in the category, for completeness: a download on/off switch (DearFlip) is v0.1 (F5); page thumbnails and a table of contents (DearFlip) are later; print and open-at-a-page (EmbedPress) are v0.1 (F5, F3); lazy loading (EmbedPress) is v0.1 and always on (F4); flipbooks (DearFlip, 3D FlipBook, EmbedPress), galleries of PDFs and Office files (EmbedPress, Embed Any Document) are not doing (§7).

**Parity, v0.2.** The rows above that say "later" and need nothing outside the site, written as v0.2 features. Facts about the other plugins are the ones in the table above.

| Their version | Ours | Where |
| --- | --- | --- |
| Toolbar at the top, bottom, both or none; on hover or always (PDF Embedder, free) | **v0.2**: top, bottom, both or none; always shown or on hover and focus | F7 |
| *Paid in theirs:* Elementor widget (PDF Embedder) | **v0.2**: a PDF Viewer widget in Elementor, free; the shortcode in Elementor's shortcode widget keeps working | F11 |
| Page thumbnails and a table of contents (DearFlip) | **v0.2**: a sidebar with page thumbnails and the PDF's own contents, from the same file | F8 |

## 5. Search keywords

| Field | Value |
| --- | --- |
| Head keyword phrase (in the name) | PDF Viewer |
| Tags (up to 5) | pdf, pdf viewer, embed pdf, pdf block, document viewer |
| Other phrases for the readme | embed pdf in wordpress; pdf viewer with download button; pdf viewer for mobile; pdf search; pdf not showing on mobile; show pdf on page |

How these were chosen: the category's plugins are found by "pdf viewer" and "embed pdf" (their names, factory research); the readme phrases are the research's seed searches. No competitor's name is a tag (factory `NAMING.md` rule 4). Volumes were not measured.

## 6. Must never

On top of STANDARDS §1. Checked against §4: rule 1 matches the closest competitor (self-hosted); rule 2 is stricter than the category's lazy loading, which is optional elsewhere; rule 6 differs from paid "secure" options in the category, which this plugin does not offer (§7).

1. **Load anything from another host, or hand the file to anyone.** Every address the plugin prints or passes to the browser is on the site's own host as WordPress gives it (`plugins_url()` for our files and the bundled PDF.js, the file URL for the PDF), and the viewer is not started for a PDF that isn't same site (F3). No CDN, no Google or Microsoft viewer, no fonts from elsewhere. The site itself makes no outside request for this plugin, ever (request-log test on every viewer test). If the owner's own setup moves files to another host (a CDN plugin rewriting addresses, a redirect on the server), that is their configuration; the status screen says so when it can see it (F6).
2. **Load the viewer where it isn't needed.** A page without a viewer gets no markup, style or script of ours and +0 queries. A page with a viewer loads only the small loader and style until a viewer is near view (F4); PDF.js and the PDF are requested only then.
3. **Record anything about visitors.** No cookies, no `localStorage`, `sessionStorage` or IndexedDB entries, no view or download counts, no request back to the site other than fetching files, and no database write in a front-end request (cookie, storage and query-log tests).
4. **Put our name on the visitor's page.** No visible text, logo, link or "powered by" of ours in the viewer or its fallback. Class names and data attributes are not visible and may carry the `perfpdf` prefix.
5. **Change a post's content.** Activation, deactivation, uninstall and upgrades never edit posts, blocks or attachments. Pages fall back on their own (§14).
6. **Promise protection.** No text in the plugin, its readme or its screens says or implies that the plugin protects a PDF, or that a PDF can't be downloaded, copied or printed. Hiding the Download or Print button is described as hiding a button and nothing more (F1's help text). The test (§12, `strings.test`) scans every string in the `.pot` file and the readme, case ignored, for these phrases: "protect your", "protects your", "protected from", "copy protection", "download protection", "prevent download", "prevents download", "prevent copying", "disable download", "can't be downloaded", "cannot be downloaded", "secure", "watermark". The only strings allowed to mention downloading being stopped are, exactly: F1's help text, and the readme FAQ entry "Can I stop visitors downloading a PDF?" with the answer "No. To show a PDF, a visitor's browser receives the whole file, so a viewer can't stop anyone saving it. You can hide the Download and Print buttons; that hides the buttons and nothing more."
7. **Leave a visitor without the file.** Whatever fails (the library, the PDF, the browser), the plain link to the file is on the page and works, including with scripts off. Errors are caught and shown as a state (F4); none escapes to the console from our code.
8. **Run code from a PDF.** The library runs with evaluation off (`isEvalSupported: false`, the fix advised for CVE-2024-4367) and without PDF scripting; forms are shown as they would print, not filled in.

## 7. Scope

| Capability | In v0.1 |
| --- | --- |
| A block with a live preview in the editor, and a shortcode | yes, one of each |
| PDFs from the site's own Media Library | yes |
| Continuous scroll or one page at a time; start page | yes |
| Zoom, page number and jump to page, search with match count, clickable internal and external links, text selection | yes |
| Download, Print and Full screen buttons; Download and Print can be hidden per viewer or site-wide | yes |
| Phones: fits the width, full screen everywhere, large touch targets | yes |
| Loads only when a viewer is near view; a plain link always, and alone when scripts are off | yes |
| Site defaults, status, Copy diagnostics, Site Health info, WP-CLI status | yes |

The plugin does the whole job of showing a PDF on a page, and all of it is free: no account, no card, no key.

**Not doing (v1), and why:**
- **PDFs from another site's address** (a CDN, a cloud drive, another domain). The visitor's browser would contact that host, which sees the visitor's address and the page they read, and the browser refuses to let a page read a file from another host unless that host allows it (PDF.js FAQ; DearFlip's page says cloud-drive links can't be set up for it). v0.1 shows only files the site itself serves. A Media Library whose files are served from another host (offloaded media) gets the plain link, with a note to editors (F3).
- **View or download counts, or anything else about who read what** (Must never 3).
- **"Protection":** disabling right-click, copy or download, watermarks, encryption. To show a PDF, the browser must receive the whole file; a viewer can hide buttons but cannot stop a visitor saving what their browser already has (Must never 6).
- **Flipbook effects, galleries or listings of many documents, and Office files:** each is a different product. This plugin shows one PDF per block.
- **PDFs that need a password:** shown as the plain link with a message (F4) in v0.1; entering the password in the page comes in v0.2 (F9).
- **Annotations and form filling:** later, from support requests. (Thumbnails, the contents sidebar, toolbar positions, the Elementor widget, the pop-up mode and passwords were in this list for v0.1; they are v0.2, F7 to F11 below.)
- **Choosing PDFs by address in the shortcode:** the shortcode takes a Media Library ID only, so every viewer points at a file the site knows.

**v0.2 scope.** Everything below is free, makes no outside connection, adds no dependency and stores nothing new about anyone. v0.1 stays as written above; each line here is marked **v0.2**.

| Capability | In v0.2 |
| --- | --- |
| **v0.2** Toolbar at the top, bottom, both or none; always shown or on hover and focus (was "other positions later") | yes (F7) |
| **v0.2** Page thumbnails and a table of contents sidebar (was "later") | yes (F8) |
| **v0.2** Entering a PDF's password in the page (was "later") | yes (F9) |
| **v0.2** A pop-up (lightbox) mode (was "later") | yes (F10) |
| **v0.2** An Elementor widget (was "later") | yes (F11) |
| **v0.2** Site defaults for the four new viewer settings | yes (F12) |

## 8. User flows and acceptance criteria

Each flow says where its code lives (namespace `Performant\PdfViewer`, under `src/`; front-end modules under `assets/`; the block's editor code under `src/blocks/pdf-viewer/`, built to `build/`), its empty and error states, and what it leaves out. The settings screen needs `manage_options` (filter `perfpdf_capability`); adding a viewer needs whatever the post editor needs (`edit_posts`), and choosing or uploading a file needs `upload_files`, as WordPress decides. v0.1 is done when every box is ticked.

**Build order.** Milestone 1: `Lifecycle`, `Attachment`, `ViewerSettings`, `Markup`, `Assets`, `Shortcode`, the vendored PDF.js with its manifest, `loader.js` and `viewer.js` showing pages with Fit width (F2 without the Media Library field, F3, F4), and the PDF lab (§12). Open questions 1 to 3 (§15) are settled in this milestone. Milestone 2: the toolbar: pages, zoom, search, links, download, print, full screen, keyboard and phone layout (F5); open question 4 is checked here. Milestone 3: the block with its editor preview and the Media Library field (F1, F2); open question 5 is settled here. Milestone 4: the settings screen, status header, `LibraryCheck`, Copy diagnostics, Site Health, WP-CLI and the multisite suite (F6).

**Words used below.**
- *A PDF* is a Media Library attachment whose `post_mime_type` is `application/pdf` and whose status is not `trash`.
- *The file URL* is `wp_get_attachment_url()` for that attachment, passed through `set_url_scheme()` so it uses the page's scheme.
- *Same site*: the file URL's host and port equal those of `home_url()`.
- *A viewer* is one block or shortcode rendered in a page's content.
- *The plain link* is `<a href="{file URL}">{title} (PDF, {size})</a>`. The title is the attachment's title, or its file name when the title is empty. The size is `size_format( filesize, 1 )` from the attachment metadata's `filesize`; when that is missing the text is `{title} (PDF)`. Text filter: `perfpdf_link_text`.
- *The stage* is the box where the pages are drawn. *Near view*: any part of the stage is within 600 CSS pixels of the browser's visible area.
- *Viewer settings* are the values in the table below; *site defaults* are the ones set in F6.

| Viewer setting | Block attribute | Shortcode attribute | Allowed values | When missing or not allowed |
| --- | --- | --- | --- | --- |
| The PDF | `id` (integer) | `id` | an attachment ID | state `not-found` (F3) |
| Layout | `layout` | `layout` | `scroll` (continuous) or `page` (one page at a time) | site default (`scroll`) |
| Height | `height` | `height` | whole numbers: `200px` to `3000px`, or `20vh` to `100vh` | site default (`80vh`) |
| Start page | `page` (integer) | `page` | 1 or more; above the page count opens the last page | 1 |
| Download button | `download` (boolean) | `download` | block `true`/`false`; shortcode `yes`/`no` | site default (shown) |
| Print button | `print` (boolean) | `print` | as Download | site default (shown) |

`ViewerSettings` merges a viewer's own values over the site defaults, drops any value that isn't allowed (silently on the page; the block editor offers only allowed values), and passes the result through the filter `perfpdf_viewer_settings( array $settings, int $attachment_id )`, then validates again. A block attribute the editor left at "Use site default" is not stored, so changing the site default changes those viewers.

**F1 The block.** Code: `src/blocks/pdf-viewer/` (`block.json`, `edit.js`, `save.js`, built with `@wordpress/scripts`), `Block` (PHP registration and render callback). The block `performant/pdf-viewer`, title "PDF Viewer", category `media`, keywords "pdf", "document", "embed". Inserting it shows WordPress's media placeholder limited to `application/pdf`: Upload, Media Library, and no "Insert from URL". Choosing a PDF stores `id` and shows the live preview (the same viewer as on the page, F4 and F5, without the near-view wait). The sidebar has: the file's title and size with "Replace"; Layout (Use site default, Continuous scroll, One page at a time); Height (Use site default, or a number with the unit `px` or `vh`, within the limits above); Start page; Download button and Print button, each "Use site default", "Show" or "Hide", with the help text "Hiding the button doesn't stop anyone saving the PDF: their browser receives the whole file to show it, and the link under the viewer opens it." The block supports `align` (wide, full) and margin; colours and fonts come from the theme. `save.js` builds the figure with `useBlockProps.save()`, and every front-end state of the block (F3) merges `get_block_wrapper_attributes()` into the figure, so the align class and the margin style appear on the page; the shortcode prints the classes of F3 only.

*Saved markup.* `save.js` stores the plain link as it is when saved: `<figure class="wp-block-performant-pdf-viewer"><a href="{file URL}">{link text}</a></figure>`. The block has two more attributes, `url` (from the link's `href`, `source: attribute`) and `text` (the link's text, `source: html`), read from that markup and so not written into the block comment; the editor fills them when a file is chosen or replaced, from the media item's `source_url`, title and `media_details.filesize`. The editor formats the size by the same rule as PHP's `size_format( $bytes, 1 )` (base 1024; B, KB, MB, GB; one decimal), checked against PHP for 0, 1,023, 1,024, 1,258,291 and 5,368,709,120 bytes in a test. The saved text does not pass through `perfpdf_link_text`, which applies only to the link printed on the front end. On the front end the render callback replaces it with F3's output, built from the attachment as it is now (a moved or renamed file shows its current address). If the plugin is inactive, WordPress shows the saved markup, so the page keeps a working link (§16, block editor handbook). Any later change to `save.js` keeps the old markup valid through the block's `deprecated` list (STANDARDS N7).

*What the editor knows.* `Block` passes the editor script one inline object (`wp_add_inline_script`): the same data the front end's loader receives (F4: the base URL, the relative paths of our modules and PDF.js's files and folders, and the labels), plus the site defaults and the site's host and port. The editor compares a chosen file's `source_url` with that host to decide same site.

*States in the editor.* No file chosen: the placeholder. The file is not same site: no preview, and the state 2 note in its place. The chosen ID is no longer a PDF: "This PDF is no longer in the Media Library. Choose another file." with Replace. The preview fails: the F4 error text, followed for `error-load` by "Check that the file opens in your browser. A damaged or partly uploaded file can't be shown; upload it again."

- [ ] Given the block inserted (no alignment, no margin) and the fixture `report.pdf` (title "Annual report 2026", `filesize` 1,258,291) chosen from the Media Library, when the post is saved, then the post content holds exactly `<figure class="wp-block-performant-pdf-viewer"><a href="{its URL}">Annual report 2026 (PDF, 1.2 MB)</a></figure>` inside the block comment, with `{"id":<its ID>}` as the only attribute in the block comment.
- [ ] Given the same block, then the editor shows the first page of `report.pdf` in the preview within the block.
- [ ] Given the media placeholder, then a JPEG cannot be chosen and there is no "Insert from URL".
- [ ] Given Height set to `120vh` in the sidebar, then the control refuses it and keeps the earlier value.
- [ ] Given the plugin deactivated, when the post is viewed, then the page shows the saved link "Annual report 2026 (PDF, 1.2 MB)" and it opens the file.

**F2 The shortcode and the Media Library field.** Code: `Shortcode`, `Admin\MediaField`. The shortcode `[performant_pdf_viewer id="123"]` takes the attributes in the table above and produces exactly what the block produces (F3). The attachment details of a PDF, in the Media Library grid and edit screens, show a read-only text field "Shortcode" holding `[performant_pdf_viewer id="<ID>"]`, for the user to select and copy; there is no Copy button, so no script of ours loads on those screens (STANDARDS §4.2). The field is not shown for other file types. Out of scope: a classic-editor toolbar button (WordPress's "Add Media" inserts a plain link as always).
- [ ] Given `[performant_pdf_viewer id="<report.pdf ID>" layout="page" height="600px" download="no"]`, then the viewer opens one page at a time, the stage is 600 pixels high, and there is no Download button.
- [ ] Given `[performant_pdf_viewer id="<report.pdf ID>" height="tall"]`, then the height is the site default and nothing else changes.
- [ ] Given a PDF's attachment details, then the Shortcode field shows `[performant_pdf_viewer id="<its ID>"]`; given a JPEG's, then the field is absent.
- [ ] Given the shortcode in Elementor's shortcode widget and in the classic editor, then the viewer renders and works in each.

**F3 Rendering a viewer on the page.** Code: `Attachment` (resolves an ID), `ViewerSettings`, `Markup` (prints), `Assets` (enqueues). Starts when WordPress renders the block or the shortcode. Order: resolve the attachment; decide the state, the first matching line of the table below; print; enqueue our assets only for state `waiting`.

| # | State (`data-perfpdf-state`) | When | Visitor sees | A logged-in user who can edit this post also sees |
| --- | --- | --- | --- | --- |
| 1 | `not-found` | no PDF has this ID (missing, trashed, not a PDF, or 0) | nothing: no markup at all | a box: "PDF Viewer: there is no PDF with ID {id} in the Media Library. Edit this page to choose another file." |
| 2 | `other-host` | the file URL is not same site | the plain link only | under the link: "This PDF is served from {host}, so it shows as a link. The viewer opens files from this site's own address only." |
| 3 | `link-only` | the request is a feed (`is_feed()`), or this request already printed 20 `waiting` viewers (filter `perfpdf_max_viewers`) | the plain link only | nothing more |
| 4 | `waiting` | otherwise | the stage, then the plain link | nothing more |

*The cap.* One counter per request covers the block and the shortcode, and counts only `waiting` outputs. Content rendered twice in one request (some SEO plugins render it to build a description) counts twice; a site that hits the cap that way raises it with the filter.

*Who sees the notes.* "A logged-in user who can edit this post" means `current_user_can( 'edit_post', get_the_ID() )` when there is a current post, and `current_user_can( 'edit_theme_options' )` for a viewer in a template, template part, widget or anywhere without a current post.

*Markup for states 1 to 3*, with every value escaped. State 1, for that user only (others get nothing): `<p class="perfpdf-note" role="note">{state 1 text}</p>`. States 2 and 3:

```html
<figure class="perfpdf wp-block-performant-pdf-viewer" data-perfpdf-state="other-host|link-only">
  <p class="perfpdf__link"><a href="{file URL}">{link text}</a></p>
  <p class="perfpdf-note" role="note">{state 2 text, for that user only}</p>
</figure>
```

The `waiting` output, with every value escaped:

```html
<figure class="perfpdf wp-block-performant-pdf-viewer [alignwide|alignfull]" data-perfpdf-state="waiting"
        data-perfpdf="{&quot;url&quot;:…,&quot;title&quot;:…,&quot;layout&quot;:…,&quot;height&quot;:…,&quot;page&quot;:…,&quot;download&quot;:…,&quot;print&quot;:…}"
        style="--perfpdf-height:80vh">
  <div class="perfpdf__stage">
    <p class="perfpdf__placeholder">{title}<br>{PDF, size}</p>
  </div>
  <p class="perfpdf__link"><a href="{file URL}">{link text}</a></p>
</figure>
```

The stage takes the viewer's height only when scripts can run: `viewer.css` hides it, and shows it at that height under `@media (scripting: enabled)` or once `loader.js` adds the class `perfpdf--js` to the figure, whichever comes first. So with scripts off the visitor sees the plain link alone. Our style and loader are enqueued once per request, however many viewers it has. On a singular view, `Assets` looks at the queried post's content during `wp_enqueue_scripts` (no query: the post is already loaded) and, when it contains our block or shortcode, enqueues `viewer.css` in the head, so the space is reserved from the first paint. Elsewhere (a classic theme's archive, a widget, a template part), the style comes with the first viewer and may print in the footer, so the space can be reserved a moment late; block themes render the content before the head, so there it is in the head too.
- [ ] Given a page with no viewer, then the page has no markup, style or script of ours and +0 queries (active vs inactive).
- [ ] Given a page with one `report.pdf` viewer, then the HTML has the `waiting` figure above with `--perfpdf-height:80vh`, the plain link "Annual report 2026 (PDF, 1.2 MB)", `loader.js` and `viewer.css` once, and no other file of ours.
- [ ] Given `id="999999"`, then a logged-out visitor's HTML contains no `perfpdf` markup, and an editor of the post sees the state 1 note.
- [ ] Given the uploads URL filtered to `https://cdn.example.test/…`, then the visitor sees the plain link to that address, no script of ours is enqueued, and an editor sees the state 2 note naming `cdn.example.test`.
- [ ] Given 21 shortcodes on one page, then 20 are `waiting` viewers and the 21st is `link-only`.
- [ ] Given the post's RSS feed, then each viewer is the plain link only.
- [ ] Given a title containing `"<b>Q&A</b>"`, then it is printed as text in the link, the placeholder and the data attribute, never as markup.

**F4 Loading the viewer in the browser.** Code: `assets/loader.js` (a script module enqueued with `wp_enqueue_script_module`), `assets/viewer.js`, the bundled PDF.js (`assets/vendor/pdfjs/`). `Assets` passes the URLs `viewer.js` needs (as one base URL plus paths relative to it: our modules and PDF.js's four first-loaded files (the library, its worker, the viewer components and their stylesheet), each file with `?ver=<version>`; and PDF.js's `cmaps/`, `standard_fonts/` and, when the release has them, `wasm/` folders, without a query, because PDF.js adds file names to a folder's address) and the visitor-facing labels to the loader through WordPress's `script_module_data_{$module_id}` filter (filter `perfpdf_labels` changes the labels).

1. `loader.js` adds `perfpdf--js` to each `waiting` figure and watches its stage with an `IntersectionObserver` (root margin `600px 0px`). Nothing else happens until a stage is near view.
2. When one is, the loader sets that figure's state to `loading` and imports `viewer.js` (once per page; later viewers reuse it). `viewer.js` imports our other modules and PDF.js from the URLs it was given, adds `pdf_viewer.css` once, and creates one PDF.js worker from our bundled worker file, shared by every viewer on the page.
3. It opens the PDF with `isEvalSupported: false`, PDF scripting off, range requests allowed, streaming off and auto-fetch off (so only the parts needed for the pages shown are downloaded, when the server allows byte ranges; a server that refuses ranges sends the whole file, and the percentage shows its progress), and the cMap, font and wasm folders above. While loading, the stage says "Loading the PDF…", then "Loading the PDF… {n}%" once the total size is known.
4. When the document is open, it builds the toolbar (F5) and the pages, at Fit width, at the start page, and sets the state to `ready`.

*Large files.* There is no size limit. A large file shows the loading percentage, then the pages; memory is held down by drawing only the pages near the screen and by the canvas cap (F5). The plain link is there throughout.

*Our own copy only.* `viewer.js` uses only the PDF.js modules it imported itself. It never uses a `pdfjsLib` (or any other PDF.js object) that another script put on the page, and leaves any such global as it found it (§15.3). Another plugin's copy of the worker code can sit on the page as `globalThis.pdfjsWorker` with a `WorkerMessageHandler` property; PDF.js then runs that code on the main thread instead of starting a worker, which is how a mismatch like P5's arises. So while `viewer.js` creates the shared worker and opens a document, it hides any `globalThis.pdfjsWorker` and puts it back afterwards (the property name is confirmed in milestone 1, §15.3).

*Browser states*, set on the figure; the plain link stays under the stage in each:

| # | State | When | Stage shows |
| --- | --- | --- | --- |
| 5 | `loading` | from the import until the document opens | "Loading the PDF…" (with "{n}%" when known) |
| 6 | `ready` | the document opened | the toolbar and the pages |
| 7 | `error-password` | PDF.js asks for a password | "This PDF needs a password, so it can't be shown here. Open it with the link below." |
| 8 | `error-library` | before importing, the loader's feature check fails (the browser features the pinned build needs: `IntersectionObserver`, `Worker`, `Promise.withResolvers`, `structuredClone`, `ReadableStream` and `AbortController`; §15.1), or importing our modules or PDF.js throws; any failure after both succeed is `error-load` | "The PDF viewer could not start in this browser. Open the PDF with the link below." |
| 9 | `error-load` | any other failure while opening or drawing the document (missing file, server error, damaged file) | "This PDF could not be shown here. Open it with the link below." |

Error texts are in an element with `role="status"`. In states 7 to 9 the stage gives up its reserved height and shrinks to the message, with the plain link under it. A browser that does not run script modules never runs the loader, so the visitor keeps the plain link; with `@media (scripting: enabled)` true but no module support, the stage shows the placeholder text (title and size) above the link.
- [ ] Given a page with a `report.pdf` viewer 3,000 pixels below the fold, when the page loads, then the request log has `loader.js` and `viewer.css` from the site and no request for `viewer.js`, any PDF.js file or `report.pdf`; when the visitor scrolls to within 600 pixels of the stage, then those are requested, every one from the site's host.
- [ ] Given two viewers of `report.pdf` and `text-12.pdf` on one page, both scrolled into view, then each of our modules and each of PDF.js's four first-loaded files (the worker included) is requested exactly once.
- [ ] Given the PDF lab answers `report.pdf` with 404, then the state is `error-load` with its text, the plain link is present, and the console has no uncaught error.
- [ ] Given `password.pdf`, then the state is `error-password` with its text, and no password field is shown.
- [ ] Given `broken.pdf` (truncated), then the state is `error-load`.
- [ ] Given the lab blocks PDF.js's worker file (its name is settled in §15.1), then the state is `error-load` (the worker is needed to open the document), and the plain link works; given the lab blocks `viewer.js`, then the state is `error-library`.
- [ ] Given a test script that sets `globalThis.pdfjsLib` to a fake object before our loader runs, then our viewer reaches `ready` with `report.pdf`, and afterwards `globalThis.pdfjsLib` is still the same fake object.
- [ ] Given a test script that, before our loader runs, sets `globalThis.pdfjsWorker` to a fake object whose `WorkerMessageHandler` records every access to it in a test log, then our viewer reaches `ready` with `report.pdf`, the request log shows our bundled worker file requested and started, the test log shows no access to the fake's `WorkerMessageHandler`, and afterwards `globalThis.pdfjsWorker` is still the same fake object.
- [ ] Given JavaScript disabled, then the stage takes no space and the plain link is the only visible part of the viewer.
- [ ] Given a viewer inside an element hidden with `display: none` that is shown later, then nothing loads while hidden, and the viewer loads at Fit width when shown.

**F5 Reading: the toolbar and the pages.** Code: `assets/toolbar.js` (controls and keyboard), `assets/print.js`, `assets/fullscreen.js`, `assets/viewer.js` (pages, links, search wiring, through PDF.js's viewer components: the page viewer, the link service and the find controller). The figure becomes a region named "PDF: {title}" (`role="region"`, `aria-label`), holding the toolbar (`role="group"`, `aria-label="PDF controls"`, every control its own tab stop, no arrow-key handling; it sits inside the stage's height and wraps onto a second row when the controls don't fit on one, as on a 320- or 412-pixel phone), the pages area (focusable, `tabindex="0"`, labelled "Pages"), and a polite live region for announcements. `viewer.js` gives PDF.js's viewer components a localisation object built from our labels (`perfpdf_labels`), so their own visitor-facing strings are ours and translated; no PDF.js locale file is shipped or requested (§15.2).

| Control | Accessible name | What it does | Hidden when |
| --- | --- | --- | --- |
| Previous page, Next page | "Previous page", "Next page" | go one page back or forward; disabled on the first or last page | never |
| Page number field and "of {n}" | "Page number" | shows the page most in view; Enter jumps to the typed page. A number outside 1 to {n} restores the current page and announces "Enter a page from 1 to {n}." | never |
| Zoom out, Zoom in | "Zoom out", "Zoom in" | steps through 50, 75, 100, 125, 150, 200, 300%; disabled at the ends | never |
| Zoom choice | "Zoom" | Fit width (default), Fit page, and the seven percentages | the viewer is under 600 CSS pixels wide |
| Search field, Previous match, Next match, result | "Search in this PDF", "Previous match", "Next match" | finds text ignoring case and accents, highlights every match, shows and announces "{i} of {n}" or "No matches"; Enter is next, Shift+Enter previous, Escape clears | under 600 pixels wide, it is behind a "Search" button that shows it and moves focus into it |
| Download | "Download the PDF" | a link to the file URL with the `download` attribute | the viewer's Download setting is "hide" |
| Print | "Print the PDF" | see *Print* below | the viewer's Print setting is "hide" |
| Full screen | "Full screen" / "Exit full screen" (`aria-pressed`) | see *Full screen* below | never |

*Pages.* Layout `scroll` shows the pages one under another; `page` shows one at a time (PDF.js's page scroll mode), and Previous and Next turn the page. Text can be selected. Links in the PDF work: a link to a page in the same PDF moves there; a link to a web address opens it in a new tab with `rel="noopener noreferrer"` (filter `perfpdf_external_link_target`, `new` or `same`). Only pages near the screen are drawn. On a touch screen (`(pointer: coarse)` matches) or when the smaller of `screen.width` and `screen.height` is under 768, checked when the viewer opens and not changed by turning the phone, the canvas of a page is capped at 4,194,304 pixels (2048 × 2048) and the page is scaled up from it, so a phone does not run out of memory on a large page (§15.2). When the viewer's width changes (window resized, phone turned, full screen), Fit width or Fit page is worked out again; a percentage is kept.

*Pinch.* The viewer adds no pinch-to-zoom of its own and does not block the browser's (it leaves `touch-action` alone); a pinch zooms the whole page as the browser does. The zoom buttons redraw the pages sharply.

*Keyboard.* Tab order: the toolbar's controls in the order of the table, then the pages area, then the plain link. In the pages area, the arrow keys, Page Up, Page Down, Home and End scroll; in `page` layout, Page Up and Page Down turn the page. Focus is always visible (a 2-pixel outline in the theme's text colour). No key is captured outside the viewer, and none inside it except as listed. Every control is at least 24 × 24 CSS pixels, and at least 44 × 44 on a touch screen (`pointer: coarse`). The toolbar mirrors in right-to-left languages.

*Announcements* (the live region): the page after Previous, Next or a jump ("Page 4 of 12"); search results; errors from the page field. Scrolling announces nothing.

*Print.* When the browser reports a built-in PDF viewer (`navigator.pdfViewerEnabled` is true), Print loads the file URL in a hidden frame on the same page and calls its print command; otherwise, or if that fails (the frame has not loaded within 10 seconds, or its print command throws), it opens the file URL in a new tab, where the browser offers its own print and save. If the browser blocks that tab, the live region says "Open the PDF with the link below to print it." (§15.4).

*Full screen.* When `document.fullscreenEnabled` is true, the button puts the viewer (figure) in full screen with the Fullscreen API; otherwise the viewer fills the window: fixed position, the full visible height, above the page, with the page behind it not scrolling. Escape or the button leaves either mode, and focus returns to the button. In the fill-the-window mode, Escape pressed in a search field with text clears the search only, and a second Escape leaves the mode; in the browser's own full screen, the browser leaves full screen on Escape whatever we do. While in full screen, Tab stays inside the viewer.
- [ ] Given `text-12.pdf` (12 pages) in a viewer 1,000 pixels wide, when it is ready, then page 1's width is within 40 pixels of the pages area's inner width, the page field shows 1 and "of 12", and Previous page is disabled.
- [ ] Given the page field, when 7 is typed and Enter pressed, then page 7's top is within 10 pixels of the pages area's top and "Page 7 of 12" is announced; when 15 is typed, then the field shows the current page again and "Enter a page from 1 to 12." is announced.
- [ ] Given the search field, when "lighthouse" is searched (the fixture has it once each on pages 2, 5 and 11), then "1 of 3" is shown and page 2's match is highlighted; Enter twice shows "3 of 3" on page 11; Shift+Enter shows "2 of 3"; "Lighthouse" and "lighthóuse" find the same three; "zebra" shows "No matches".
- [ ] Given the link on page 1 to page 7, when it is pressed, then page 7 is in view; given the link on page 3 to `https://example.test/`, then a new tab opens at that address (the lab intercepts it).
- [ ] Given Download set to "hide", then there is no Download control, and the plain link under the viewer is still there.
- [ ] Given Print in Chromium with the lab's stubbed print command, then a hidden frame with the file URL is created and print is called once; given `navigator.pdfViewerEnabled` false, then a new tab opens at the file URL.
- [ ] Given Full screen pressed in Chromium, then the figure is the full-screen element; Escape leaves it and focus is on the Full screen button. Given the iPhone profile (WebKit), then the viewer fills the window, the page behind does not scroll, and the button leaves it.
- [ ] Given `layout="page"`, then one page shows at a time and Next page shows page 2.
- [ ] Given `page="5"`, then the viewer opens at page 5; given `page="40"` on the 12-page fixture, then it opens at page 12.
- [ ] Given keyboard only, then Tab reaches every visible, enabled control in the order of the table (a control that can't be used, such as Previous page on page 1, is a native `disabled` button and is skipped), then the pages area, then the plain link; every control has the accessible name in the table; a link the PDF draws has a name too (its page label, "Page 7", for a link to a page of the PDF, or its web address, for a link to a site; #84); axe-core reports no serious or critical violation on the page with a ready viewer.
- [ ] Given the Android profile (Chromium, 412 pixels wide), then the zoom choice is hidden, the search field is behind the Search button, and every control is at least 44 × 44 pixels.
- [ ] Given `long-200.pdf` (200 pages) on the iPhone profile, when the visitor scrolls from page 1 to page 200, then the viewer stays `ready`, never more than the number of page canvases §15.2 settles exist at once, and no canvas is larger than 4,194,304 pixels.
- [ ] Given the site in Arabic (`rtl`), then the toolbar is mirrored and Next page points left.

**F6 Settings screen, status, WP-CLI.** Code: `Admin\Screen` (CORE C3), `Status`, `LibraryCheck`, `Cli`. Settings → PDF Viewer, one screen, rendered by the server, saved through WordPress's Settings API (nonce and `manage_options`).

- **Status header** (`Status`), the first matching line:

| Colour | Condition | Text | Cleared when |
| --- | --- | --- | --- |
| red | `LibraryCheck` finds `assets/vendor/pdfjs/manifest.json` missing, unreadable or not valid JSON ({first file} is then that path), or a bundled file missing or different from it (size or SHA-256) | "The viewer's files are incomplete or changed: {first file}. Delete the plugin and install it again from Plugins → Add New." with "Learn more" | the check passes (it runs on each visit to the screen) |
| amber | the uploads base URL (`wp_get_upload_dir()['baseurl']`) is not same site | "Your Media Library files are served from {host}, not from {site host}, so PDFs show as plain links. The viewer opens files from this site's own address only." with "Learn more" | the hosts match |
| amber | `plugins_url()` is not same site | "This plugin's files are served from {host}, not from {site host}. The viewer may not start, because browsers limit scripts from another host; PDFs then show as plain links." with "Learn more" | the hosts match |
| green | otherwise | "Ready. Add the PDF Viewer block to a page, or copy a PDF's shortcode from the Media Library. {n} PDFs in your Media Library." | — |

- **Defaults** (the only settings; design-guidance 13): Layout (Continuous scroll, default; One page at a time); Height (`80vh` default, with the same limits as viewers; a value outside them is refused with "Enter a height from 200px to 3000px, or from 20vh to 100vh." and the earlier value kept); Download button (Show, default; Hide) and Print button (Show, default; Hide), each with F1's help text. One line under them: "A viewer's own settings, chosen in the block or the shortcode, win over these."
- **Foot of the screen:** "Keep settings when the plugin is deleted" (off), and Copy diagnostics (CORE C8), also in Site Health → Info: the plugin's and PDF.js's versions, the defaults, the status lines with their condition (the uploads and plugin hosts given only as "same site: yes/no"), and the number of PDFs in the Media Library. No Media Library file names, titles or addresses (the red line may name a bundled library file by its path inside the plugin).

The screen loads its own small style only; no PDF.js on it. "Learn more" links to the plugin's FAQ on WordPress.org (`https://wordpress.org/plugins/performant-pdf-viewer/#faq`), filter `perfpdf_learn_more_url`; the FAQ has one entry per status line. Empty state: there is none; with no PDFs, the green line says "0 PDFs in your Media Library."

WP-CLI (a person at the shell counts as the owner): `wp performant-pdf status [--format=table|json]`, columns `check` (`library`, `uploads_host`, `plugins_host`, `pdfjs_version`, `pdf_count`), `result` (`ok`, `warning`, `error`, or the value), `detail` (the status text). Exit codes: 0 when no line is red (a warning included); 1 when a line is red; 2 for an unknown `--format`. WP-CLI's own argument errors exit 1 before our code runs.

- [ ] Given a subscriber or a logged-out request, then Settings → PDF Viewer is refused, and saving the form without the nonce changes nothing.
- [ ] Given one byte changed in the bundled worker file, then the screen shows the red line naming it, and `wp performant-pdf status` exits 1.
- [ ] Given the uploads URL filtered to another host, then the uploads amber line names that host, and the CLI exits 0 with `uploads_host` `warning`.
- [ ] Given Height saved as `5px`, then the error text is shown and the stored default stays `80vh`.
- [ ] Given the site default Download set to Hide, then a block left at "Use site default" has no Download control, and a block set to "Show" keeps it.
- [ ] Given Copy diagnostics, then the text has the versions and settings, and none of the fixture's file names or titles.

## v0.2 (second version): F7 to F12

*Added after v0.1, which is not changed.* v0.2 issues do not wait for v0.1's release (ROADMAP). The v0.1 rules apply to every v0.2 feature: Must never 1 to 8, F3's states and cap, F4's loading, F5's keyboard, touch-target and announcement rules. A v0.2 line that differs from a v0.1 line says so.

**Build order (v0.2).** Milestone 5: the four new viewer settings in `ViewerSettings` with their block controls, shortcode attributes and F12 defaults, then F7 (toolbar position and visibility). Milestone 6: F9 (password) and F10 (pop-up). Milestone 7: F8 (sidebar). Milestone 8: F11 (Elementor widget); open question 8 (§15) is settled first. Open questions 6 and 7 are settled in the milestones that name them.

**New viewer settings (v0.2).** Same rules as the v0.1 table: a missing or not allowed value silently becomes the site default; `ViewerSettings` merges, validates, filters (`perfpdf_viewer_settings`) and validates again; a block attribute left at "Use site default" is not stored. The block's saved markup does not change, because these attributes live in the block comment, not in the saved link.

| Viewer setting | Block attribute | Shortcode attribute | Allowed values | When missing or not allowed |
| --- | --- | --- | --- | --- |
| Toolbar position | `toolbar` | `toolbar` | `top`, `bottom`, `both`, `none` | site default (`top`) |
| Toolbar visibility | `toolbar_show` | `toolbar_show` | `always`, `hover` | site default (`always`) |
| Sidebar | `sidebar` | `sidebar` | `closed` (a button opens it), `open` (open at the start when the viewer is 600 CSS pixels wide or more), `hide` (no sidebar and no button) | site default (`closed`) |
| Display | `display` | `display` | `inline`, `popup` | site default (`inline`) |

The viewer's JSON in `data-perfpdf` gains `toolbar`, `toolbar_show`, `sidebar` and `display`. Roles and capabilities are as in v0.1: no new capability, and no new permission state.

**F7 Toolbar position and visibility (v0.2).** Code: `assets/toolbar.js` and `assets/viewer.css` (both v0.1 components, extended), `ViewerSettings`, the block's sidebar. A viewer's toolbar goes where `toolbar` says:

| Value | What the visitor sees |
| --- | --- |
| `top` | all controls in one bar above the pages (as in v0.1) |
| `bottom` | all controls in one bar below the pages |
| `both` | the top bar holds Search, Download, Print and Full screen (and the Sidebar button, F8); the bottom bar holds Previous page, the page field, Next page, Zoom out, Zoom in and the Zoom choice. Every control exists once |
| `none` | no toolbar. The pages and the plain link only |

*Visibility.* With `always` a bar is shown as in v0.1. With `hover` a bar is hidden (transparent, not removed from the page) until the pointer is over the viewer or focus is inside the toolbar, and it is drawn over the edge of the pages, so nothing moves when it appears. On a touch screen or any device where `(hover: none)` matches, `hover` behaves as `always`, because there is no hover.

*Rules.* The bars sit inside the viewer's height; pages take the rest, and Fit width and Fit page are worked out from that area (also when the bars appear or go). Tab order follows what is on the screen: the top bar, the pages area, the bottom bar, then the plain link. With `none`, the pages area still takes the keyboard keys of F5, and the controls that only the toolbar offered (search, download, print, full screen, zoom, page field, sidebar) are not available; the plain link under the viewer opens the file. With `none`, the `sidebar` setting is ignored. In a pop-up (F10) the dialog's Close button is not part of the toolbar, so it stays with `none`. The bars wrap and mirror as in F5; every control keeps its F5 size and accessible name.
- [ ] Given `toolbar="bottom"`, then the toolbar is below the pages, Tab reaches the pages area before the first control, and every F5 control is present once.
- [ ] Given `toolbar="both"`, then Search, Download, Print and Full screen are in the top bar and Previous page, the page field, Next page and the zoom controls in the bottom bar, and no control appears twice.
- [ ] Given `toolbar="none"`, then no toolbar exists, the arrow keys, Page Up, Page Down, Home and End still scroll the pages area, and the plain link is under the viewer.
- [ ] Given `toolbar_show="hover"` on a desktop profile, then the toolbar is transparent until the pointer is over the viewer; Tab into it shows it; and the pages do not move when it appears (the first page's top is the same in both states).
- [ ] Given `toolbar_show="hover"` on the iPhone profile, then the toolbar is shown, as with `always`.
- [ ] Given `toolbar="top-left"`, then the position is the site default and nothing else changes.

**F8 Page thumbnails and contents (v0.2).** Code: new `assets/sidebar.js`, with `assets/toolbar.js` (the button) and `assets/viewer.css`. When `sidebar` is not `hide` and a toolbar exists, the toolbar's first control is a button "Sidebar" (`aria-pressed`, `aria-controls` the panel). The panel is beside the pages, on the reading start side (it mirrors in right-to-left languages), 160 to 240 CSS pixels wide. In a viewer under 600 CSS pixels wide it covers the pages instead, and Escape or the button closes it and puts focus on the button. Its header has two buttons, "Pages" and "Contents" (`aria-pressed`, two tab stops, no arrow-key handling); "Pages" is shown first.

*Pages.* One button per page, named "Page {n}", with a small picture of the page; the current page has `aria-current="page"`; pressing one goes to that page, as the page field does, and announces "Page {n} of {total}". Pictures are drawn only for buttons near view inside the panel, at most 20 at a time, each canvas at most 160 CSS pixels wide, and are released when far away. *Contents.* The PDF's own outline as a nested list; each entry that points to a page of the PDF is a link-style button that goes there, an entry that points to a web address is a link opened as in F5 (same `rel`, same filter), and an entry whose target can't be worked out is plain text. The Contents button is shown only when the PDF has an outline.

*Loading.* `sidebar.js` is not requested until the sidebar is first opened (with `sidebar="open"`, until the viewer has opened its document), and it uses only the document the viewer already has, so the sidebar makes no request for the PDF's pages beyond what drawing thumbnails needs from the same file.

*States.* **Empty:** a PDF with no outline shows only "Pages", with no Contents button. **Error:** a thumbnail that can't be drawn shows an empty box with its name, and the viewer, the other thumbnails and the reading keep working; a failure to load `sidebar.js` turns the Sidebar button off with the message "The sidebar could not be opened." in the live region, and nothing else changes; neither sets an error state on the figure. **Permission:** none; nothing is stored, so the open or closed state is not remembered.
- [ ] Given `sidebar="closed"` and `text-12.pdf` in a viewer 1,000 pixels wide, then no request for `sidebar.js` is made while the sidebar is closed; when the Sidebar button is pressed, `sidebar.js` is requested once, 12 buttons "Page 1" to "Page 12" exist, and "Page 1" has `aria-current="page"`.
- [ ] Given the Pages list, when "Page 7" is pressed, then page 7's top is within 10 pixels of the pages area's top and "Page 7 of 12" is announced.
- [ ] Given `long-200.pdf`, when the sidebar is open and scrolled to the end, then never more than 20 thumbnail canvases exist at once and none is wider than 160 CSS pixels.
- [ ] Given `contents-12.pdf`, then the Contents button is present, and pressing the entry "Chapter 2" shows page 9.
- [ ] Given `report.pdf`, which has no outline, then the Contents button is absent and the Pages list works.
- [ ] Given `sidebar="open"` in a viewer 1,000 pixels wide, then the panel is open when the viewer is ready; given 412 pixels wide, then it starts closed.
- [ ] Given the iPhone profile and the sidebar open, then it covers the pages, Escape closes it and focus is on the Sidebar button.
- [ ] Given `sidebar="hide"`, or `toolbar="none"`, then there is no Sidebar button and no request for `sidebar.js`.
- [ ] Given the lab blocks `sidebar.js`, then the live region says "The sidebar could not be opened.", the state stays `ready`, the console has no uncaught error, and the plain link works.
- [ ] Given the site in Arabic, then the panel is on the right and the Sidebar button's order is mirrored with the toolbar.

**F9 A PDF that needs a password (v0.2).** Code: new `assets/password.js`, with `assets/viewer.js` (which answers PDF.js's password request, §15.6). **This replaces v0.1's state 7 and its criterion**, which stay above as the record of v0.1: in v0.2, when PDF.js asks for a password, the viewer does not give up but shows the form below, in a new browser state.

| # | State | When | Stage shows |
| --- | --- | --- | --- |
| 10 | `password` | PDF.js asks for a password, the first time or after a wrong one | "This PDF needs a password." with a field labelled "Password" (`type="password"`, `autocomplete="off"`), a button "Open the PDF", and, after a wrong one, "That password didn't work. Try again." in an element with `role="status"` |

*Rules.* The visitor types the password in the page; it is passed to PDF.js in memory and to nothing else: not in an address, not in a request of ours, not in a cookie or any browser storage, not in the console, not in a log (Must never 3). The field is cleared once the document opens or the form is removed. An empty field announces "Enter the password." and asks nothing of PDF.js. There is no limit on attempts: the check happens in the visitor's browser, so there is nothing to slow down, and the plugin offers no protection, only a way to enter the password the file's own author set (Must never 6). On a correct password the state goes to `loading`, then `ready`. After a wrong one, focus returns to the field. A visitor who has no password leaves through the plain link, which stays under the stage as in F4. Other failures stay as F4 says (`error-load`, `error-library`). The form is also shown in the block editor's preview, and inside a pop-up (F10). The form's controls are at least 24 × 24 pixels, 44 × 44 on a touch screen, and keyboard-reachable: field, button, then the plain link.
- [ ] Given `password.pdf`, then the state is `password` with the field, the button and the text "This PDF needs a password.", and the plain link is under it.
- [ ] Given a wrong password entered, then the state is still `password`, "That password didn't work. Try again." is shown and announced, and focus is in the field; given the right one (the fixture's password is set in the generator), then the state goes to `ready` and the pages show.
- [ ] Given an empty field and the button, then "Enter the password." is announced and the state is `password`.
- [ ] Given the password was entered, then the request log has no request whose address or body contains it, and no cookie, `localStorage`, `sessionStorage` or IndexedDB entry exists, and the page's console has no message containing it.
- [ ] Given the lab blocks the worker file while a password is asked for, then the state is `error-load` and the plain link works.
- [ ] Given `broken.pdf`, then the state is `error-load`, not `password`.

**F10 Pop-up (lightbox) mode (v0.2).** Code: new `assets/popup.js`, with `assets/loader.js`, `Markup` and `assets/viewer.css`. With `display="popup"` the viewer is a button and a dialog instead of a stage on the page. F3's order is as in v0.1 with one change: after states 1 to 3, a viewer with `display` `popup` is state 11 and one with `inline` is state 4.

| # | State (`data-perfpdf-state`) | When | Visitor sees |
| --- | --- | --- | --- |
| 11 | `popup` | not states 1 to 3, and `display` is `popup` | a button "Open the PDF: {title}" (shown only when scripts can run and the browser has the `<dialog>` element's `showModal`), then the plain link; no stage, no reserved height |

```html
<figure class="perfpdf wp-block-performant-pdf-viewer" data-perfpdf-state="popup" data-perfpdf="{…}">
  <p class="perfpdf__open"><button type="button" hidden>{Open the PDF: title}</button></p>
  <p class="perfpdf__link"><a href="{file URL}">{link text}</a></p>
</figure>
```

*Behaviour.* A state 11 viewer counts toward the 20-viewer cap. Nothing loads for it when it is near view; only `loader.js` and `viewer.css`, which marks the figure and shows the button. Pressing the button loads `popup.js` and `viewer.js` once each (and PDF.js, as F4), creates one `<dialog>` for the page, opens it with `showModal()`, and starts the viewer in the dialog's stage, as in F4, at the dialog's size (the window less a margin of 2vh and 2vw). The dialog is named "PDF: {title}", has a Close button ("Close") as its first control, the viewer's toolbar and pages, and a copy of the plain link under the stage. The page behind does not scroll and cannot be reached (the dialog is modal). Escape closes the dialog, except in a search field with text, where it clears the search and a second Escape closes it. On close, the viewer is closed (`close( figure )`, §15.5), and focus returns to the button that opened it. Opening it again starts at the start page. Full screen is not offered in a pop-up (the dialog already fills the window). Only one pop-up is open at a time.

*States.* **Empty/not available:** a browser without `showModal` or with scripts off never shows the button; the plain link is the viewer (Must never 7). **Error:** the F4 error states and F9's password state show in the dialog's stage, with the dialog's own copy of the plain link under them, so the visitor is never left without the file; the Close button always works. **Permission:** none. In the block editor, the preview of a `popup` block is the inline preview, with the note "On the page this opens in a pop-up." beneath it.
- [ ] Given `display="popup"` and `report.pdf` 3,000 pixels below the fold, when the page loads and is scrolled to the button, then the request log shows `loader.js` and `viewer.css` only: no `popup.js`, `viewer.js`, PDF.js file or `report.pdf`.
- [ ] Given the button pressed, then `popup.js`, `viewer.js`, the four PDF.js files and the PDF are each requested once, from the site's host, a modal dialog named "PDF: Annual report 2026" is open, the first control is Close, and the state is `ready`.
- [ ] Given the dialog open, then the page behind does not scroll; Tab stays inside the dialog; Escape closes it and focus is on the button that opened it.
- [ ] Given the search field with "lighthouse" typed and Escape pressed, then the search clears and the dialog stays open; a second Escape closes it.
- [ ] Given the dialog closed and the button pressed again, then the viewer opens at the start page and no module or PDF.js file is requested again.
- [ ] Given two `popup` viewers on one page, then pressing the second one's button after closing the first opens the second PDF; only one dialog exists in the page.
- [ ] Given `display="popup"` and a browser where `showModal` is missing (the lab removes it), then the button stays hidden and the plain link is the only visible part.
- [ ] Given `display="popup"` and the lab answering `report.pdf` with 404, then the dialog shows the F4 `error-load` text and a plain link, and Close works.
- [ ] Given the post's RSS feed, then a `popup` viewer is the plain link only.

**F11 Elementor widget (v0.2).** Code: new `src/Integrations/Elementor.php` (registers the widget, and only when Elementor is active) and `src/Integrations/ElementorWidget.php` (the widget's controls and output). The widget "PDF Viewer" has a control for the PDF, limited to PDFs in the Media Library, and a control for each viewer setting of F3 and of v0.2 (layout, height, start page, download, print, toolbar, toolbar visibility, sidebar, display), each with "Use site default". Its output is exactly what the shortcode produces for the same values (F3's states, cap, escaping and notes; the editor's note in state 1 and 2 shows for whoever can edit the page), by calling `Markup`, so there is one place that prints a viewer. Nothing of ours loads on a page without a viewer, with or without Elementor active; with Elementor not active, `src/Integrations/` is not loaded and there is no notice (§15.8). The shortcode in Elementor's shortcode widget still works (F2).

*States.* **Empty:** no PDF chosen, so `id` 0: state 1 (nothing on the page; the editor note, in Elementor's editor, tells the editor to choose a file). **Error:** as F3 and F4. **Permission:** Elementor decides who can edit a page; the widget adds no capability and registers no route. If Elementor's editor can't run our modules in its preview, the preview shows the placeholder with the file's title and size, and the page itself is unaffected (§15.8). A page built with the widget while Elementor is later deactivated shows nothing from the widget; the content is Elementor's and is never changed by us (Must never 5).
- [ ] Given Elementor active and a page built with the widget, `report.pdf` chosen and Height `600px`, then the page's viewer is the same markup as `[performant_pdf_viewer id="<id>" height="600px"]`, byte for byte except the widget's wrapper, and it works as F4 and F5 say.
- [ ] Given the widget with no PDF chosen, then a logged-out visitor's HTML contains no `perfpdf` markup, and the editor note is shown in Elementor's editor.
- [ ] Given Elementor not active, then no `Integrations` class is loaded (class-loaded check) and the front end has +0 queries and no markup of ours without a viewer.
- [ ] Given a page with the widget and the shortcode in Elementor's shortcode widget, then both viewers work and count toward the 20-viewer cap.
- [ ] Given the widget with `display` set to `popup`, `sidebar` to `open` and `toolbar` to `bottom`, then the viewer behaves as F7, F8 and F10 say.

**F12 Settings screen additions (v0.2).** Code: `Admin\Screen`, `Status` (v0.1 components, extended), `Cli`. Defaults gain four rows under the F6 defaults, in this order and with the same Settings API, nonce and `manage_options` as F6: Toolbar position (Top, default; Bottom; Both; None); Toolbar visibility (Always shown, default; Show on hover or focus); Sidebar (Closed, with a button, default; Open at the start; No sidebar); Display (On the page, default; In a pop-up). A value outside the lists is refused and the earlier value kept, by the same rule as Height. The line under the defaults ("A viewer's own settings…") still applies. Copy diagnostics and Site Health → Info add the four defaults, and nothing else is added; no status line and no `wp performant-pdf status` column is added. Empty and error states are F6's; the screen still loads its own small style only.
- [ ] Given the four new defaults saved as Bottom, Show on hover or focus, Open at the start and In a pop-up, then a block left at "Use site default" behaves as `toolbar="bottom"`, `toolbar_show="hover"`, `sidebar="open"` and `display="popup"`; a block that sets its own values keeps them.
- [ ] Given a request to save with `toolbar` set to `sideways`, then nothing is saved for it and the earlier value stays.
- [ ] Given a subscriber or a logged-out request, then saving the new defaults is refused, as F6.
- [ ] Given Copy diagnostics, then the text has the four defaults and none of the fixture's file names or titles.

## 9. Design

- **Components** (18, one job each; CORE excluded):

| Component | Job |
| --- | --- |
| `src/Lifecycle.php` | activation, the version option, uninstall, privacy-policy text (CORE C12, C13) |
| `src/Attachment.php` | turns an ID into a PDF (file URL, title, size, same site or not) or a reason it isn't one |
| `src/ViewerSettings.php` | merges a viewer's values over the site defaults, validates, runs the filter |
| `src/Markup.php` | prints the states of F3, the stage and the plain link |
| `src/Assets.php` | registers and enqueues the loader module and `viewer.css` once per request; passes URLs and labels |
| `src/Block.php` | registers the block and its render callback |
| `src/Shortcode.php` | the shortcode |
| `src/Admin/MediaField.php` | the Shortcode field in a PDF's attachment details |
| `src/Admin/Screen.php` | Settings → PDF Viewer: defaults, keep-settings box, the foot |
| `src/Status.php` | the status lines, Site Health info, the diagnostics content |
| `src/LibraryCheck.php` | compares the bundled PDF.js files with the manifest |
| `src/Cli.php` | `wp performant-pdf status` |
| `src/blocks/pdf-viewer/` | the block's editor code: placeholder, sidebar, preview, saved markup, deprecations |
| `assets/loader.js` | marks figures, watches for near view, imports the viewer |
| `assets/viewer.js` | opens the PDF with our PDF.js, draws pages, links and search, sets the states |
| `assets/toolbar.js` | the controls, keyboard and announcements |
| `assets/print.js` | Print and its new-tab fallback |
| `assets/fullscreen.js` | full screen and the fill-the-window fallback |

  Plus `assets/admin.css` (the settings screen's own style: the status header's coloured edge) and `assets/viewer.css` (the stage, placeholder, toolbar and states; CSS custom properties `--perfpdf-height`, `--perfpdf-toolbar-bg`, `--perfpdf-toolbar-fg`, `--perfpdf-focus`, defaulting to the theme's colours) and the vendored library below.
- **CORE:** C1, C2, C3, C8, C12, C13. Not used: C4 (no routes), C5 (no background work), C6 (nothing runs in the background, so nothing to log), C7 (no outside requests). How CORE reaches this repo is settled when the repo is created.
- **The bundled library.** PDF.js by Mozilla, Apache License 2.0 (its repository), pinned to one release. The release's prebuilt files from the `pdfjs-dist` package are committed under `assets/vendor/pdfjs/` unchanged: the library, its worker and its viewer components with their stylesheet (file names in §15.1; the `legacy/` build), the `cmaps/`, `standard_fonts/` and, if present, `wasm/` folders, and its `LICENSE`. A dev-only script `bin/update-pdfjs <version>` copies them from the exact `pdfjs-dist` version pinned in `package.json` and writes `assets/vendor/pdfjs/manifest.json` (version; each file's path, size and SHA-256; the gzipped size of the four files loaded first: the library, its worker, the viewer components and their stylesheet). A check (`vendor-sync`, a step of `bin/check --gate` and `--full`, which CI's `dev-check` runs; `bin/update-pdfjs --check`) fails when the folder and the manifest differ from that package, so a Dependabot bump of `pdfjs-dist` fails until the folder is regenerated in the same PR. The readme names the library, its version, its licence and links to that release's source (WordPress.org guideline 4). Our own front-end modules are plain ES modules, shipped as written, with no build step. Nothing is loaded from a CDN, at run time or at build time on the site.
- **Data.**

| Setting / stored data | Where stored | Default | Removed on uninstall? |
| --- | --- | --- | --- |
| Site defaults: `layout`, `height`, `download`, `print` | option `perfpdf_settings` (autoload on; one array, under 200 bytes), created with the defaults on activation, or on a site's first admin request when missing (§14), so a front-end request never misses it | `scroll`, `80vh`, shown, shown | yes, unless "Keep settings" |
| Keep settings on uninstall | option `perfpdf_keep_data` (autoload off) | off | yes |
| Version, for migrations | option `perfpdf_db_version` (autoload on; CORE C12) | set on activation | yes |
| Viewer settings | in each post's content (block attributes or shortcode), never in our options | — | never: the content is the site's (Must never 5) |

  No custom table, no transient, no post meta, no user meta, no scheduled event, no uploads folder, no event log. Nothing is stored in a front-end request.
- **REST.** None of our own in v0.1: the block uses WordPress's media routes, the screen saves through the Settings API, and Copy diagnostics is a server-printed text area. The namespace `performant-pdf/v1` is reserved.
- **Hooks for developers** (public API, STANDARDS N7). Filters: `perfpdf_capability` (the settings screen); `perfpdf_viewer_settings( array $settings, int $attachment_id )`; `perfpdf_max_viewers` (20); `perfpdf_link_text( string $text, int $attachment_id )`; `perfpdf_labels( array $labels )` (every visitor-facing string); `perfpdf_external_link_target` (`new` or `same`); `perfpdf_learn_more_url( string $url, string $status_line )`. No action.
- **Admin UI.** One submenu, Settings → PDF Viewer (STANDARDS N2). No notice anywhere else; the media field is part of WordPress's own attachment details for PDFs only. The admin assets load only on our screen and, for the block, in the block editor.
- **Component → flows map.**

| Component (path) | Flows (§8) | Roles |
| --- | --- | --- |
| `src/Attachment.php`, `src/ViewerSettings.php`, `src/Markup.php`, `src/Assets.php` | F2, F3, F4 | logged-out visitor, editor (state notes) |
| `src/Block.php`, `src/blocks/pdf-viewer/` | F1, F3 | editor, author, administrator |
| `src/Shortcode.php` | F2, F3 | editor, logged-out visitor |
| `src/Admin/MediaField.php` | F2 | author, editor |
| `assets/loader.js`, `assets/viewer.js`, `assets/vendor/pdfjs/` | F4, F5, F1 (preview) | logged-out visitor, editor |
| `assets/toolbar.js`, `assets/print.js`, `assets/fullscreen.js`, `assets/viewer.css` | F5 | logged-out visitor (desktop and phone profiles) |
| `src/Admin/Screen.php`, `src/Status.php`, `src/LibraryCheck.php` | F6 | administrator, subscriber (refused) |
| `src/Cli.php` | F6 | shell user |
| `src/Lifecycle.php` | §14 | administrator, network administrator |

**v0.2 additions to the components.** The v0.1 text above is unchanged; these are added (18 + 5 = 23, CORE excluded):

| Component | Job |
| --- | --- |
| `assets/sidebar.js` | page thumbnails and the contents list (F8); loaded when the sidebar is first opened |
| `assets/password.js` | the password form and its wrong-password message (F9); loaded when PDF.js asks for a password |
| `assets/popup.js` | the dialog, its Close button and focus handling (F10); loaded when a pop-up button is first pressed |
| `src/Integrations/Elementor.php` | registers the Elementor widget when Elementor is active (F11) |
| `src/Integrations/ElementorWidget.php` | the widget's controls and output, through `Markup` (F11) |

The toolbar's positions (F7) extend `assets/toolbar.js` and `assets/viewer.css`; the four new settings extend `ViewerSettings`, `Markup`, `Admin\Screen` and `Status`.

- **v0.2 data.** `perfpdf_settings` gains four keys: `toolbar` (`top`), `toolbar_show` (`always`), `sidebar` (`closed`), `display` (`inline`). Same option, same autoload, no new option, table, transient, meta or event; the option stays well under the 300-byte autoload budget. A missing key reads as its default, and nothing is written for it until the owner saves the screen. Viewer settings stay in the post's content. Uninstall removes the same three options as in v0.1 (§14).
- **v0.2 hooks.** None added: the new visitor-facing strings pass through `perfpdf_labels`, and the new settings through `perfpdf_viewer_settings`.
- **v0.2 flows map.**

| Component (path) | Flows (§8) | Roles |
| --- | --- | --- |
| `assets/toolbar.js`, `assets/viewer.css` (extended) | F7, F8 | logged-out visitor |
| `assets/sidebar.js` | F8 | logged-out visitor |
| `assets/password.js` | F9 | logged-out visitor, editor (preview) |
| `assets/popup.js` | F10 | logged-out visitor |
| `src/Integrations/Elementor.php`, `src/Integrations/ElementorWidget.php` | F11, F3 | editor in Elementor, logged-out visitor |
| `src/ViewerSettings.php`, `src/Markup.php`, `src/Admin/Screen.php`, `src/Status.php` (extended) | F7 to F12 | administrator, editor |

## 10. Performance budget

| Context | Budget | How measured |
| --- | --- | --- |
| Front-end page without a viewer (active vs inactive) | +0 queries, and no script, style or markup of ours (PR gate); time judged nightly | QUALITY.md §5 and the org pain suite's front-end check |
| A page with viewers (the request where the product does its job) | at most 2 queries of ours per viewer, in any state (`link-only` and `other-host` still resolve the attachment); the settings read no query (autoloaded); no HTTP request; no database write | a test on that page with the perf mu-plugin's per-caller count |
| That page before any viewer is near view | exactly 2 requests of ours: `loader.js` (2 KB or less gzipped) and `viewer.css` (4 KB or less gzipped); the module data (one base URL, relative paths and the labels) under 2,048 bytes raw, in English on the test site; no request for PDF.js, our other modules or the PDF; no request to another host | Playwright request log on the small fixture; the build's size check |
| When the first viewer is near view | our modules `viewer.js`, `toolbar.js`, `print.js`, `fullscreen.js` together 16 KB or less gzipped, one request each; PDF.js's four first-loaded files (the library, its worker, the viewer components and their stylesheet), one request each, whose served bytes equal the manifest's size and SHA-256 (they change only with a version bump, `vendor-sync`; their gzipped total, 680,415 bytes, is in the manifest as `gzip_first_loaded`, §15.1); then the PDF's own requests (one or more, by byte range when the server allows), and cMap, font or wasm files only when the document needs them. Every request to the site's host | request log; the build's size check |
| A second viewer on the same page | no request for our modules or PDF.js's four files (one worker is shared by every viewer on the page); only its PDF's requests, and any cMap, font or wasm file its own document needs that the page has not fetched yet | request log |
| First page shown after near view, `report.pdf` (1.2 MB), Chromium on the CI runner | under 2 seconds (nightly, recorded as a trend) | Playwright timing, nightly |
| Our settings screen | 4 queries of ours or fewer; `LibraryCheck` under 100 ms (nightly) | perf harness |
| Autoloaded options | under 300 bytes together | autoload test (STANDARDS §4.3) |
| Background work | none | — |

**v0.2 additions** (the rows above are unchanged):

- The v0.2 budgets, on the same pages and measured the same way as the v0.1 rows: with the four new settings at their defaults, a page's first-load requests are exactly those above.
- Page before any viewer is near view: still exactly 2 requests of ours, `loader.js` at 2 KB or less gzipped (the pop-up button, F10, is handled in `popup.js`, and `loader.js` only marks the figure and unhides the button) and `viewer.css` at 4.5 KB or less gzipped; the module data under 3,072 bytes raw (the new labels), in English. A `display="popup"` viewer near view still requests nothing more.
- When the first viewer is near view: `viewer.js`, `toolbar.js`, `print.js` and `fullscreen.js` together 17 KB or less gzipped. `sidebar.js` 4 KB or less gzipped, requested only when the sidebar is first opened. `password.js` 1 KB or less gzipped, only when a password is asked for. `popup.js` 2 KB or less gzipped, only when a pop-up button is first pressed. Each requested once per page, from the site's host.
- A page with viewers: still at most 2 queries of ours per viewer, in any state (state 11 included), no HTTP request and no write. A page built with the Elementor widget costs the same as the shortcode on it; a site without Elementor loads none of `src/Integrations/`.
- Thumbnails: at most 20 canvases at once, each 160 CSS pixels wide or less, on every device (F8).

## 11. Compatibility

- Versions: the `PRODUCTION_PROFILE.md` floors and matrix.
- **Browsers, and what is tested where.** In CI with Playwright: Chromium, Firefox and WebKit on desktop sizes; WebKit with an iPhone device profile and Chromium with an Android (Pixel) profile, for the F4 and F5 criteria as follows: a criterion that names a browser, a profile or a width runs only there; the keyboard Tab-order criterion runs on the three desktop projects; every other F4 and F5 criterion runs in all five. WebKit in Playwright stands in for Safari but is not Safari: at each release, a person runs the F5 criteria by hand on a real iPhone in Safari (the current and the previous iOS major version), a real Android phone in Chrome, and Safari on a Mac (QUALITY.md §7). Which Safari versions the bundled build supports is settled in §15.1.
- Runs alongside the factory conflict set, plus LiteSpeed Cache with JavaScript deferral or delay on (the viewer may start at the visitor's first interaction instead of on scroll; the placeholder and the plain link are there meanwhile), and a page that loads another plugin's copy of PDF.js, both as a `pdfjsLib` global and as a `pdfjsWorker` global (F4's two criteria, also in the nightly conflict run).
- Themes and builders: a block theme (wide and full alignment), a classic theme, Elementor (shortcode widget), the classic editor (shortcode), and Oxygen (shortcode; checked by hand at release, not in CI). The viewer's CSS is scoped to `.perfpdf` and uses the theme's fonts and colours.
- A site whose Content-Security-Policy allows scripts and workers from its own host (`script-src 'self'; worker-src 'self'`) works for the text fixtures (a test sets that header).
- Multisite: supported, each site with its own settings. Network activation creates nothing at once; each site's two options are created on its first admin request (§14), and defaults apply until a site saves its settings.
- Editors: the block in the block editor; the shortcode in the classic editor, widgets that run shortcodes, and builders.
- WooCommerce: nothing specific; a viewer in a product description works like any content.

- **v0.2.** The pop-up needs `HTMLDialogElement.prototype.showModal`; a browser without it keeps the plain link (F10). The sidebar, password form and pop-up are tested on the same five Playwright projects as F5, and the F5 rules for which criterion runs where (§11 above) apply to F7 to F10. The Elementor widget (F11) is tested on a block theme and a classic theme with Elementor installed on the test site as a dev-only plugin (the same install that §11's Elementor line already needs); the Elementor editor's own screens are checked by hand at release (QUALITY.md §7), because their behaviour is not set in this file (§15.8).

## 12. Tests that prove it

**The PDF lab.** A dev-only mu-plugin and fixtures stand in for real files and browsers: the fixture script `tests/fixtures/pdfs/` makes our own PDFs, with no third-party content: `report.pdf` (title "Annual report 2026", 3 pages, padded with an embedded image so the file is exactly 1,258,291 bytes, which is also its `filesize` metadata), `big-100.pdf` (made in the nightly run only: about 100 MB, 50 pages of large images), `text-12.pdf` (12 pages; "lighthouse" once each on pages 2, 5 and 11; a link on page 1 to page 7; a link on page 3 to `https://example.test/`), `long-200.pdf` (200 pages), `scanned-3.pdf` (images only, no text), `password.pdf`, `broken.pdf` (truncated), `cjk.pdf` (needs a cMap) and `mixed.pdf` (portrait and landscape pages). The server-side part is a dev-only mu-plugin (`tests/e2e/fixtures/pdf-lab.php`) that only filters the uploads URL to another host (option `perfpdf_lab_uploads_host`), because Apache serves the files without PHP. The rest runs in the browser through Playwright (`tests/e2e/utils/pdf-lab.ts`): making a file answer 404 or 500, blocking a request (the worker, `viewer.js`), serving a file whole without byte-range support, and stubbing the print command. The generator is plain Node with no library (`node tests/fixtures/pdfs/make.mjs`, `--big` for `big-100.pdf`), writes to the git-ignored `tests/fixtures/pdfs/out/`, and its output is byte-identical on every run; `labPdf()` puts a file in the Media Library. Playwright's phone profiles are desktop engines at phone sizes, so the lab sets, before our code runs: `document.fullscreenEnabled` to false on the iPhone profile (so the fill-the-window path is the one tested there), and `navigator.pdfViewerEnabled` to true or false as each Print criterion says (headless Chromium reports false). Playwright keeps a request log of every host the browser contacts and a log of cookies and storage. Live services are never called (QUALITY.md §4); there are none to call.

**JavaScript unit tests** use Node's built-in runner (`node --test 'tests/js/*.test.mjs'`, run by `bin/check`'s "Node tests" step), not Jest, so no dependency is added; the generator's self-test is `tests/js/fixtures.test.mjs`.

| Pain # / flow # | Test (type, file) | Passes when |
| --- | --- | --- |
| P1, F5 | Playwright `reading.spec` | every F5 criterion: download, links, continuous scroll, full screen, jump to page and search work with default settings; no licence code is in the build |
| P2, F5 | Playwright `phones.spec` (iPhone and Android profiles) | the phone criteria of F5: fit width, full screen or fill-the-window, touch targets, the 200-page scroll with the canvas cap |
| P3, F3 | Playwright `sizing.spec` | the viewer fills the column at 320, 768 and 1,280 pixels wide; wide and full alignment in a block theme; `600px` and `80vh` heights |
| P4, Must never 4 | the org pain suite; Playwright `no-branding.spec` | no notice outside our screen; the visible text and link addresses of a viewer in every state contain no "Performant" and no link to our site |
| P5 | Playwright `isolation.spec`; PHPUnit `LibraryCheckTest` | the fake-`pdfjsLib` and fake-`pdfjsWorker` criteria; every file we name (our modules and PDF.js's four first-loaded files (the library, its worker, the viewer components and their stylesheet)) is requested with `?ver=`; a changed file turns the status red |
| P6, Must never 1 | request log in every Playwright spec | every request from a page with a viewer goes to the site's host; the site makes no outbound request (`pre_http_request` log) on activation, rendering, the screen or the CLI |
| Must never 2 | `frontend-zero.spec` (org); Playwright `lazy.spec` | +0 queries and nothing of ours without a viewer; the F4 near-view criterion |
| Must never 3 | Playwright `no-storage.spec`; query log | after loading, searching, zooming and full screen: no new cookie, no `localStorage`, `sessionStorage` or IndexedDB entry, no request other than GET for files; no INSERT, UPDATE or DELETE in the front-end request |
| Must never 5 | PHPUnit `LifecycleTest` | activation, deactivation and uninstall leave `post_content` and attachments byte-for-byte unchanged |
| Must never 6 | `strings.test` (scan of the `.pot` file and readme) | no string contains a phrase from Must never 6's list (case ignored); the help text and the FAQ entry are exactly Must never 6's allowed strings |
| Must never 7 | Playwright `fallback.spec` | the plain link is present and works in every state 2 to 9, and with JavaScript off |
| Must never 8 | Node test runner `viewer.test.mjs` | the options passed to PDF.js have `isEvalSupported: false` and no scripting |
| F1 | Playwright `block.spec`; PHPUnit `BlockTest` | every F1 criterion, including the saved markup byte for byte and the deactivated page |
| F2 | PHPUnit `ShortcodeTest`, `MediaFieldTest`; Playwright `embed.spec` | every F2 criterion; Elementor and the classic editor |
| F3 | PHPUnit `AttachmentTest`, `ViewerSettingsTest`, `MarkupTest` | every line of the F3 state table; values escaped; the 20-viewer cap; the feed |
| F4 | Node test runner `loader.test.mjs`; Playwright `lazy.spec`, `errors.spec` | every F4 criterion and browser state |
| F5 | Playwright `reading.spec`, `keyboard.spec`, `a11y.spec`, `rtl.spec` | every F5 criterion; axe-core clean |
| F6 | Playwright `screen.spec`, `permissions.spec`; PHPUnit `StatusTest`, `CliTest` | the status-header table, first line wins; refusals; exit codes |
| §14 | upgrade and uninstall suites (CORE C12, C14) | the leftover scan finds none of our options; posts unchanged |

Edge cases to test, each with its expected result: a one-page PDF (Previous and Next disabled); a 0-byte file with the PDF type (`error-load`); search in `scanned-3.pdf` ("No matches"); `cjk.pdf` (draws its text, loading a cMap from the site); `mixed.pdf` (landscape pages fit the width too); two viewers of the same PDF on one page (both work); a viewer in a closed tab or accordion (loads when opened); Full screen pressed twice quickly (ends in one mode, focus on the button); a site with `home_url()` on `www.` and uploads on the bare domain (state `other-host`, the plain link); an attachment trashed after it was embedded (state 1; the visitor sees nothing); a 300-character title (wraps; the region name holds it all); the start page beyond the page count (the last page); the plain link and toolbar in German (long words wrap, nothing overflows); `big-100.pdf` on the iPhone profile with the lab refusing byte ranges, nightly (the state goes from `loading` with a rising percentage to `ready` or `error-load`, the plain link stays, and Playwright sees no page crash).

**v0.2 tests.** New fixtures, from the same generator, byte-identical on every run: `contents-12.pdf` (12 pages; an outline of "Introduction" to page 1, "Chapter 1" to page 4 with the child "Section 1.1" to page 6, and "Chapter 2" to page 9); `password.pdf` (v0.1's) has its password set in the generator; `report.pdf`, `text-12.pdf` and `long-200.pdf` have no outline. The lab also removes `HTMLDialogElement.prototype.showModal` and blocks `sidebar.js`, `password.js` and `popup.js` on request.

| Pain # / flow # | Test (type, file) | Passes when |
| --- | --- | --- |
| F7 | Playwright `toolbar.spec`; PHPUnit `ViewerSettingsTest` | every F7 criterion; unknown values fall back to the site default |
| F8 | Playwright `sidebar.spec`, `a11y.spec`; Node `sidebar.test.mjs` | every F8 criterion; the 20-canvas cap; axe-core clean with the sidebar open |
| F9, Must never 3 | Playwright `password.spec`, `no-storage.spec` | every F9 criterion; the password appears in no request, storage entry or console message |
| F10 | Playwright `popup.spec`, `lazy.spec`, `keyboard.spec` | every F10 criterion; the near-view budget with a pop-up viewer |
| F11 | PHPUnit `ElementorWidgetTest`; Playwright `elementor.spec` | every F11 criterion; no `Integrations` class loaded without Elementor |
| F12 | PHPUnit `ScreenTest`, `StatusTest`; Playwright `screen.spec`, `permissions.spec` | every F12 criterion |
| Must never 2, 7 | `frontend-zero.spec` (org); Playwright `fallback.spec` | the plain link is present and works in every v0.2 state (10 and 11 included) and with JavaScript off; +0 queries without a viewer |
| Must never 6 | `strings.test` | the new labels (sidebar, password, pop-up) contain no phrase from Must never 6's list |
| Must never 1, 3 | request log and storage log in every v0.2 spec | every request goes to the site's host; no new cookie or storage entry |

Edge cases to test, each with its expected result: `toolbar="none"` with `sidebar="open"` (no sidebar, no toolbar); `toolbar="both"` on 320 pixels (both bars wrap, nothing overflows); a pop-up opened from inside a closed accordion's content (opens normally); a pop-up viewer in Full screen state (the button is absent); a password PDF in a pop-up (the form shows in the dialog, focus in the field); a 300-character title in the pop-up's name and button (wraps; the dialog's name holds it all); a PDF with an outline that has 2,000 entries (the Contents list is built when the Contents button is first pressed, and the viewer stays ready); `sidebar="open"` with a one-page PDF (one thumbnail); the widget and the block for the same PDF on one page (both work).

## 13. Privacy, security and outside connections

- **Requests made by the site itself:** none, for any feature. The readme's "External services" section says so.
- **Requests made by a visitor's browser:** only to the site's own host, for our files, the bundled PDF.js files and the PDF itself, when a viewer is near view (F4). Opening the plain link, the Download link or a web link inside the PDF is the visitor's own choice; a web link goes wherever the PDF's author pointed it.
- Nothing is ever sent to us. No account with us, no card, no email address asked for.
- **Personal data stored:** none. Nothing is recorded about visitors: no cookies, no browser storage, no counts, no logs (Must never 3). No exporter or eraser is needed. `Lifecycle` adds privacy-policy text (CORE C13): "The PDF viewer loads everything from this site and stores nothing about visitors: no cookies and no record of who viewed a PDF."
- **Security beyond STANDARDS §3:** the only input on the front end is a viewer's settings, written by people who can edit the post: the ID passes `absint`, and every other value is checked against F3's list before use. The block and the shortcode show only attachments that are PDFs, so an author cannot point a viewer at another kind of file or another address. Files in the Media Library are already public by address, so a viewer exposes nothing new. Every value printed is escaped (`esc_url`, `esc_attr`, `esc_html`, and `wp_json_encode` for the data attribute). The library runs without eval and without PDF scripting (Must never 8). External links in a PDF get `rel="noopener noreferrer"`. A PDF.js security advisory is handled under STANDARDS §3.8: the pinned version is bumped and released as a security patch.

- **v0.2.** Adds no personal data and no outside connection, and nothing is sent to us. The password in F9 lives only in the visitor's browser memory while it is passed to PDF.js. Elementor's own data for the widget is Elementor's, in its own storage, and holds only a file ID and the viewer settings, no more than a shortcode does. `Lifecycle`'s privacy-policy text is unchanged. Security: the four new values are checked against the lists above before use, as every other value; the widget escapes every value through `Markup`, as the shortcode does; the dialog and the sidebar's contents list print the PDF's own entry names as text, never as markup, and an outline entry's web address passes the same check and `rel` as a link in the PDF (F5).

## 14. Install, upgrade, deactivate, uninstall

- **Activate:** sets `perfpdf_db_version` and creates `perfpdf_settings` with the defaults (both autoloaded). Creates nothing else, makes no request and shows no notice. After network activation, and for a site added later, both options are created on that site's first admin request (`admin_init`) if missing, never in a front-end request (Must never 3); until then the defaults apply, and the §10 front-end query budget allows that site one extra query for the missing option.
- **Upgrade:** versioned, idempotent migrations keyed on `perfpdf_db_version` (CORE C12); v0.1 is the first version. A new PDF.js version arrives with a plugin update, and its new `?ver=` makes browsers fetch the new files (P5).
- **Deactivate:** nothing runs in the background, so there is nothing to stop; everything is kept. A page with the block shows the link saved in it (F1). A page with the shortcode shows the shortcode's text, as WordPress does for any shortcode whose plugin is off; the readme says so and recommends the block for that reason.
- **Uninstall:** deletes `perfpdf_settings`, `perfpdf_keep_data` and `perfpdf_db_version`. With "Keep settings" ticked, `perfpdf_settings` stays. Posts, blocks, shortcodes and PDFs are never touched (Must never 5), so pages behave as after deactivation.
- **Multisite:** each site has its own settings; uninstall walks the sites 100 at a time.

- **v0.2.** No data migrates and nothing is deleted. A site updated to v0.2 keeps its `perfpdf_settings` as it is; the four new keys are read as their defaults until the owner saves the screen, and `perfpdf_db_version` is unchanged (no migration runs). Downgrading to v0.1 leaves the extra keys in the option, which v0.1 ignores. Uninstall is as in v0.1.

## 15. Open questions

1. **Which PDF.js release, which files, and which build.** *Settled in milestone 1 (issue #14).* Release: `pdfjs-dist` 6.5.438, the newest stable on 2026-12-24 (npm and GitHub agree), pinned exactly in `package.json`. Build: **legacy**. The package states no minimum Safari (its README points to the project's wiki); reading its code, the modern build calls `Promise.try`, `Uint8Array.fromBase64`, `Map.prototype.getOrInsertComputed` and `Promise.withResolvers` as the browser's own, and `Promise.try` first shipped in Safari 18.2, above Safari 18.0 of the previous iOS major version (18) on 2026-12-24. The `legacy/` build carries polyfills for those, except `Promise.withResolvers` (Safari 17.4), which the loader checks, so it runs on Safari 17.4 and later. Files shipped under `assets/vendor/pdfjs/`: `legacy/build/pdf.min.mjs` (library), `legacy/build/pdf.worker.min.mjs` (worker), `legacy/web/pdf_viewer.mjs` (viewer components), `legacy/web/pdf_viewer.css` (their stylesheet), `cmaps/`, `standard_fonts/`, `wasm/` and `LICENSE`, listed with SHA-256 in `manifest.json`; no source maps, no `web/images/`. The four first-loaded files are 680,415 bytes gzipped together (each gzipped on its own, `gzip -9`). The loader checks `IntersectionObserver`, `Worker`, `Promise.withResolvers`, `structuredClone`, `ReadableStream` and `AbortController` before importing (F4 state 8).
2. **The page viewer's option names in the pinned release (6.5.438, legacy).** *Partly settled in milestone 1 (issue #15); the canvas cap, scroll mode and external link target are settled in milestone 2.* `getDocument()`: `url`, `isEvalSupported: false`, `disableRange: false`, `disableStream: true`, `disableAutoFetch: true`, `cMapUrl` and `cMapPacked: true`, `standardFontDataUrl`, `wasmUrl`, `enableXfa: false`, `worker` (the one shared `PDFWorker`). `PDFViewer`: `textLayerMode: 1`, `scriptingManager: null` (scripting off), `annotationMode: AnnotationMode.ENABLE`, `l10n` (our object: PDF.js's page viewer asks for one string, `pdfjs-page-landmark`, which we answer from our `page` label; no locale file is requested). The page buffer is fixed in the release: `max( 10, 2 × visible pages + 1 )` pages stay drawn (`DEFAULT_CACHE_SIZE = 10`, not an option); F5's `long-200.pdf` criterion uses that number.
3. **How the pinned release reaches for other copies on the page.** *Settled in milestone 1 (issue #15).* `web/pdf_viewer.mjs` reads `globalThis.pdfjsLib` once, while it loads (it destructures it), and `build/pdf.min.mjs` sets that global itself. So `viewer.js` keeps the earlier value (or its absence) before importing the library, sets `globalThis.pdfjsLib` to our library module for the import of the viewer components, and puts the earlier value back (or deletes the global) after both. The main-thread worker check is `globalThis.pdfjsWorker?.WorkerMessageHandler`, as expected, so F4's fake object is right as written. The shared worker is made from our own file as a module `Worker` handed to `PDFWorker` as its `port` (no `GlobalWorkerOptions.workerSrc`), and `globalThis.pdfjsWorker` is hidden while the worker and each document are created. A worker that cannot start is caught by its `error` event, which gives `error-load`.
4. **Print through a hidden frame** in desktop Safari and Firefox. *Milestone 2 answer: no browser is singled out. The 10-second fallback and the fallback on a thrown print error are the safety net in every browser, so a failing browser reaches the new-tab path on its own. The check in real desktop Safari and Firefox is the release's hand check (§11); only a failure there would send a browser straight to the new tab.*
5. **How the editor preview runs inside the block editor's iframe canvas** (the viewer modules and `pdf_viewer.css` must reach the iframe's document). *Settled in milestone 3 (issue #34).* The block's `editorStyle` is the registered `perfpdf-viewer` handle (`viewer.css`), which WordPress loads into the canvas iframe. `preview.js` builds the figure in the canvas document and imports `viewer.js` once from the editor window (the worker and the PDF.js imports stay there); `viewer.js` adds `pdf_viewer.css` to `figure.ownerDocument.head` (once per document) and builds the page viewer's container in that document. `viewer.js` exports `close( figure )`, which the preview calls before it opens again. The F1 preview criterion is the test.

6. **PDF.js in the pinned release (v0.2).** *Password part settled in milestone 6 (issue #105, 2026-12-26); the sidebar thumbnail part settled in milestone 7 (issue #112, 2026-12-26); the outline part settled in milestone 7 (issue #113, 2026-12-26).* **Password:** read in `assets/vendor/pdfjs/legacy/build/pdf.min.mjs` (6.5.438). The loading task has an `onPassword` property (`null` by default). When the worker sends `PasswordRequest`, the library calls `onPassword( updatePassword, code )`; `code` is `1` (`NEED_PASSWORD`) for the first request and `2` (`INCORRECT_PASSWORD`) after a wrong password, and the callback is called again for each new attempt on the same task. `updatePassword( string )` answers with the password; `updatePassword( anError )` makes the load fail with that error. Without an `onPassword`, the load fails at once with a `PasswordException`. So `viewer.js` sets `task.onPassword`, imports `password.js` and shows the form (`code === 2` adds the wrong-password message); it keeps no copy of the password. **Thumbnails (settled 2026-12-26):** the vendored `assets/vendor/pdfjs/legacy/web/pdf_viewer.mjs` (6.5.438) exports `AnnotationLayerBuilder, DownloadManager, EventBus, FindState, GenericL10n, LinkTarget, PDFFindController, PDFHistory, PDFLinkService, PDFPageView, PDFScriptingManager, PDFSinglePageViewer, PDFViewer, ProgressBar, RenderingStates, ScrollMode, SimpleLinkService, SpreadMode, StructTreeLayerBuilder, TextLayerBuilder, XfaLayerBuilder, parseQueryString`: no thumbnail viewer and no outline viewer. So `sidebar.js` draws each thumbnail with the page object's own `render()` on its own canvas; no new PDF.js file, no manifest change. **Outline (settled 2026-12-26):** the same export list (`pdf_viewer.mjs`, 6.5.438) has no outline viewer, so `sidebar.js` reads the outline with the document's `getOutline()` (asked once, when the panel first opens, to decide whether Contents is shown) and resolves each entry's destination itself with `getDestination` and `getPageIndex`, the path `viewer.js` uses for links; the list is built when Contents is first pressed. *Asked before it was settled:* How the pinned release (6.5.438, legacy) asks for a password (the document loading task's password callback, and how it tells a first request from a wrong password), and whether its viewer components include a thumbnail viewer and an outline viewer that work with our localisation object and without a locale file, or whether `sidebar.js` draws thumbnails with the page object's own render call and reads the outline from the document. The files are checked in `assets/vendor/pdfjs/` before the code is written; no new PDF.js file is added to the manifest.
7. **The `<dialog>` element's floor (v0.2).** *Settled in milestone 6 (issue #111, 2026-12-26).* From MDN's browser-compatibility data for `HTMLDialogElement.showModal()` (https://developer.mozilla.org/docs/Web/API/HTMLDialogElement/showModal, read on 2026-12-26 from the `browser-compat-data` file `api/HTMLDialogElement.json`): Chrome 37, Firefox 98, Safari 15.4 (Chrome and Firefox for Android and Safari on iOS the same as their desktop versions). Our floor (§15.1) is Safari 17.4, and the loader's checks need browsers newer than Chrome 37 and Firefox 98, so every supported browser has `showModal()`; F10 needs no change and §11 needs no line. The button's own check (`showModal` is a function) stays for odd environments.
8. **Elementor's widget interface (v0.2).** *Settled 2026-12-27 (#114), from Elementor 4.4.4's source as installed from wordpress.org, which the lead counts as its documentation for P5:* The hook that registers a widget, the base class, the minimum Elementor version that has them, the media control and whether it can be limited to PDFs, whether a widget's output is calculated in Elementor's editor preview and whether our modules can run in it. Read from Elementor's developer documentation and recorded here with the date; nothing about Elementor beyond §4 and §11 is assumed above. If the preview can't run our modules, F11's placeholder note applies.
   - **Registering:** the action `elementor/widgets/register`, passed the `Widgets_Manager`, whose `register( Widget_Base $widget_instance )` adds the widget (`includes/managers/widgets.php`: `do_action( 'elementor/widgets/register', $this )`, `@since 3.5.0`; the older `elementor/widgets/widgets_registered` is deprecated since 3.5.0). `elementor/loaded` fires once, from `Plugin::instance()` as Elementor's file loads (`includes/plugin.php`), so before our `plugins_loaded`; `Plugin` checks `did_action( 'elementor/loaded' )` and otherwise waits for it.
   - **Base class:** `abstract class \Elementor\Widget_Base` (`includes/base/widget-base.php`), with `get_name()` abstract and `register_controls()` / `render()` to override (`includes/base/controls-stack.php`). Controls are `Controls_Manager::MEDIA`, `SELECT` and `NUMBER` (`includes/managers/controls.php`). **Minimum Elementor: 3.5.0**, the first with both the hook and `register()`; older Elementor shows no widget and nothing breaks.
   - **Media control:** `media_types` defaults to `[ 'image' ]` (`includes/controls/media.php`, `get_default_settings()`), and the editor's media frame uses the first type as the Media Library's type filter (`assets/js/editor.min.js`, `getLibraryType()`), so `media_types => [ 'application/pdf' ]` limits the choice to PDFs. A non-PDF ID that reaches `render()` anyway is state 1, as the shortcode's.
   - **Editor preview:** a widget without a `content_template()` is rendered on the server: `render()` runs in the preview, with edit mode on (`Widgets_Manager::ajax_render_widget()` → `Document::render_element()`), and the widget's output goes through `render_content()`, which drops empty output and wraps the rest in Elementor's wrapper (`includes/base/widget-base.php`). The preview page loads our modules as any front-end page with a viewer does; whether they run on HTML Elementor re-renders over AJAX after a control changes is not in the source, so the placeholder (the file's title and size, printed by `Markup` in every `waiting` figure) is what an editor sees until the viewer starts, and the Elementor editor is checked by hand at release (§11).

## 16. Sources

- PDF Embedder: https://wordpress.org/plugins/pdf-embedder/ (version 5.0.2; 300,000+; ratings by star; requires WordPress 6.6, PHP 7.4; free and paid features; width and height values; bundles PDF.js 2.16.105; page copy of 2026-12-18, read 2026-12-19). Last-updated 2026-08-14 from factory `research/performant-pdf-viewer.md` (2026-12-17).
- DearFlip: https://wordpress.org/plugins/3d-flipbook-dflip-lite/ (version 2.4.37; 200,000+; ratings by star; requires WordPress 4.6, PHP 5.3; free and Pro features; cross-domain files need permission and cloud-drive links can't be set up for it; page copy of 2026-12-19). Last-updated 2026-09-09 from the factory research.
- EmbedPress: https://wordpress.org/plugins/embedpress/ (version 4.8.1; 100,000+; ratings by star; requires WordPress 6.2, PHP 7.4; PDF features in the description and changelog; Pro features; page copy of 2026-12-19).
- Embed Any Document: https://wordpress.org/plugins/embed-any-document/ (version 2.7.14; 50,000+; ratings by star; Google Docs Viewer and Microsoft Office Online; 8 MB limit; page copy of 2026-12-05, read 2026-12-19). Last-updated 2026-12-17 from the factory research.
- 3D FlipBook and Embed PDF Viewer: factory research (2026-12-17), not rechecked.
- Low-star review themes and the linked reviews: factory `research/performant-pdf-viewer.md` (67 reviews, 2026-12-17).
- PDF.js: https://github.com/mozilla/PDF.js (licence "Apache-2.0"; the `pdfjs-dist` package; the legacy build for older browsers; page copy of 2026-10-05) and https://github.com/mozilla/pdf.js/releases (v6.5.438 marked latest, 1 November; v6.4.299, 3 October; v6.3.289, 29 August; the v6.0.227 notes raise the minimum supported browsers; page copy of 2026-11-03), read 2026-12-19. npm: https://npmjs.com/package/pdfjs-dist (latest 5.4.54, Apache-2.0, 35.7 MB unpacked; undated page copy, read 2026-12-19).
- PDF.js FAQ (a 2018 revision of the wiki): https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions/e81e9207c1d6a90d9e89f517ce3bf25f3d8d8f90 (PDF.js cannot read files from other hosts without CORS; it may use HTTP range requests when the server allows; read 2026-12-19).
- CVE-2024-4367: https://github.com/advisories/GHSA-wgrm-67xf-hhpq (pdfjs-dist 4.1.392 and earlier; fixed in 4.2.67; workaround `isEvalSupported: false`; high, 8.8; read 2026-12-19).
- Inline PDFs on phones: https://pdfobject.com/guide/browser-support (mobile browsers, iPhone and iPad included, don't support PDFs inside a page; read 2026-12-19).
- Fullscreen API support: https://caniuse.com/fullscreen (partial on Safari on iOS; supported on desktop Safari from 16.4, Chrome for Android, Samsung Internet; read 2026-12-19).
- Saved block markup when a plugin is off: https://developer.wordpress.org/block-editor/getting-started/fundamentals/static-dynamic-rendering/ (a dynamic block's saved HTML is shown when the block is deactivated; core blocks save markup and change it with a render callback; read 2026-12-19).
- WordPress.org plugin guidelines 1, 4 and 8: https://developer.wordpress.org/plugins/wordpress-org/detailed-plugin-guidelines/ (GPL-compatible code; source available or linked; JavaScript and CSS included locally; read 2026-12-19).
