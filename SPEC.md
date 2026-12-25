# SPEC: Performant PDF Viewer

<!-- This file moves to a public repo. Facts about other plugins only: nothing about the companies behind them, and nothing about our plans. -->

| Field | Value |
| --- | --- |
| Slug | `performant-pdf-viewer` (free on WordPress.org when checked 2026-12-17; recheck before submission) |
| Status | draft |
| Category | business-sites |
| Last updated | 2026-12-19 |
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
- **PDFs that need a password:** shown as the plain link with a message (F4); entering the password in the page is later.
- **Thumbnails, a table of contents sidebar, toolbar positions, an Elementor widget, a pop-up (lightbox) mode, annotations and form filling:** later, from support requests.
- **Choosing PDFs by address in the shortcode:** the shortcode takes a Media Library ID only, so every viewer points at a file the site knows.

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

## 11. Compatibility

- Versions: the `PRODUCTION_PROFILE.md` floors and matrix.
- **Browsers, and what is tested where.** In CI with Playwright: Chromium, Firefox and WebKit on desktop sizes; WebKit with an iPhone device profile and Chromium with an Android (Pixel) profile, for the F4 and F5 criteria as follows: a criterion that names a browser, a profile or a width runs only there; the keyboard Tab-order criterion runs on the three desktop projects; every other F4 and F5 criterion runs in all five. WebKit in Playwright stands in for Safari but is not Safari: at each release, a person runs the F5 criteria by hand on a real iPhone in Safari (the current and the previous iOS major version), a real Android phone in Chrome, and Safari on a Mac (QUALITY.md §7). Which Safari versions the bundled build supports is settled in §15.1.
- Runs alongside the factory conflict set, plus LiteSpeed Cache with JavaScript deferral or delay on (the viewer may start at the visitor's first interaction instead of on scroll; the placeholder and the plain link are there meanwhile), and a page that loads another plugin's copy of PDF.js, both as a `pdfjsLib` global and as a `pdfjsWorker` global (F4's two criteria, also in the nightly conflict run).
- Themes and builders: a block theme (wide and full alignment), a classic theme, Elementor (shortcode widget), the classic editor (shortcode), and Oxygen (shortcode; checked by hand at release, not in CI). The viewer's CSS is scoped to `.perfpdf` and uses the theme's fonts and colours.
- A site whose Content-Security-Policy allows scripts and workers from its own host (`script-src 'self'; worker-src 'self'`) works for the text fixtures (a test sets that header).
- Multisite: supported, each site with its own settings. Network activation creates nothing at once; each site's two options are created on its first admin request (§14), and defaults apply until a site saves its settings.
- Editors: the block in the block editor; the shortcode in the classic editor, widgets that run shortcodes, and builders.
- WooCommerce: nothing specific; a viewer in a product description works like any content.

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

## 13. Privacy, security and outside connections

- **Requests made by the site itself:** none, for any feature. The readme's "External services" section says so.
- **Requests made by a visitor's browser:** only to the site's own host, for our files, the bundled PDF.js files and the PDF itself, when a viewer is near view (F4). Opening the plain link, the Download link or a web link inside the PDF is the visitor's own choice; a web link goes wherever the PDF's author pointed it.
- Nothing is ever sent to us. No account with us, no card, no email address asked for.
- **Personal data stored:** none. Nothing is recorded about visitors: no cookies, no browser storage, no counts, no logs (Must never 3). No exporter or eraser is needed. `Lifecycle` adds privacy-policy text (CORE C13): "The PDF viewer loads everything from this site and stores nothing about visitors: no cookies and no record of who viewed a PDF."
- **Security beyond STANDARDS §3:** the only input on the front end is a viewer's settings, written by people who can edit the post: the ID passes `absint`, and every other value is checked against F3's list before use. The block and the shortcode show only attachments that are PDFs, so an author cannot point a viewer at another kind of file or another address. Files in the Media Library are already public by address, so a viewer exposes nothing new. Every value printed is escaped (`esc_url`, `esc_attr`, `esc_html`, and `wp_json_encode` for the data attribute). The library runs without eval and without PDF scripting (Must never 8). External links in a PDF get `rel="noopener noreferrer"`. A PDF.js security advisory is handled under STANDARDS §3.8: the pinned version is bumped and released as a security patch.

## 14. Install, upgrade, deactivate, uninstall

- **Activate:** sets `perfpdf_db_version` and creates `perfpdf_settings` with the defaults (both autoloaded). Creates nothing else, makes no request and shows no notice. After network activation, and for a site added later, both options are created on that site's first admin request (`admin_init`) if missing, never in a front-end request (Must never 3); until then the defaults apply, and the §10 front-end query budget allows that site one extra query for the missing option.
- **Upgrade:** versioned, idempotent migrations keyed on `perfpdf_db_version` (CORE C12); v0.1 is the first version. A new PDF.js version arrives with a plugin update, and its new `?ver=` makes browsers fetch the new files (P5).
- **Deactivate:** nothing runs in the background, so there is nothing to stop; everything is kept. A page with the block shows the link saved in it (F1). A page with the shortcode shows the shortcode's text, as WordPress does for any shortcode whose plugin is off; the readme says so and recommends the block for that reason.
- **Uninstall:** deletes `perfpdf_settings`, `perfpdf_keep_data` and `perfpdf_db_version`. With "Keep settings" ticked, `perfpdf_settings` stays. Posts, blocks, shortcodes and PDFs are never touched (Must never 5), so pages behave as after deactivation.
- **Multisite:** each site has its own settings; uninstall walks the sites 100 at a time.

## 15. Open questions

1. **Which PDF.js release, which files, and which build.** *Settled in milestone 1 (issue #14).* Release: `pdfjs-dist` 6.5.438, the newest stable on 2026-12-24 (npm and GitHub agree), pinned exactly in `package.json`. Build: **legacy**. The package states no minimum Safari (its README points to the project's wiki); reading its code, the modern build calls `Promise.try`, `Uint8Array.fromBase64`, `Map.prototype.getOrInsertComputed` and `Promise.withResolvers` as the browser's own, and `Promise.try` first shipped in Safari 18.2, above Safari 18.0 of the previous iOS major version (18) on 2026-12-24. The `legacy/` build carries polyfills for those, except `Promise.withResolvers` (Safari 17.4), which the loader checks, so it runs on Safari 17.4 and later. Files shipped under `assets/vendor/pdfjs/`: `legacy/build/pdf.min.mjs` (library), `legacy/build/pdf.worker.min.mjs` (worker), `legacy/web/pdf_viewer.mjs` (viewer components), `legacy/web/pdf_viewer.css` (their stylesheet), `cmaps/`, `standard_fonts/`, `wasm/` and `LICENSE`, listed with SHA-256 in `manifest.json`; no source maps, no `web/images/`. The four first-loaded files are 680,415 bytes gzipped together (each gzipped on its own, `gzip -9`). The loader checks `IntersectionObserver`, `Worker`, `Promise.withResolvers`, `structuredClone`, `ReadableStream` and `AbortController` before importing (F4 state 8).
2. **The page viewer's option names in the pinned release (6.5.438, legacy).** *Partly settled in milestone 1 (issue #15); the canvas cap, scroll mode and external link target are settled in milestone 2.* `getDocument()`: `url`, `isEvalSupported: false`, `disableRange: false`, `disableStream: true`, `disableAutoFetch: true`, `cMapUrl` and `cMapPacked: true`, `standardFontDataUrl`, `wasmUrl`, `enableXfa: false`, `worker` (the one shared `PDFWorker`). `PDFViewer`: `textLayerMode: 1`, `scriptingManager: null` (scripting off), `annotationMode: AnnotationMode.ENABLE`, `l10n` (our object: PDF.js's page viewer asks for one string, `pdfjs-page-landmark`, which we answer from our `page` label; no locale file is requested). The page buffer is fixed in the release: `max( 10, 2 × visible pages + 1 )` pages stay drawn (`DEFAULT_CACHE_SIZE = 10`, not an option); F5's `long-200.pdf` criterion uses that number.
3. **How the pinned release reaches for other copies on the page.** *Settled in milestone 1 (issue #15).* `web/pdf_viewer.mjs` reads `globalThis.pdfjsLib` once, while it loads (it destructures it), and `build/pdf.min.mjs` sets that global itself. So `viewer.js` keeps the earlier value (or its absence) before importing the library, sets `globalThis.pdfjsLib` to our library module for the import of the viewer components, and puts the earlier value back (or deletes the global) after both. The main-thread worker check is `globalThis.pdfjsWorker?.WorkerMessageHandler`, as expected, so F4's fake object is right as written. The shared worker is made from our own file as a module `Worker` handed to `PDFWorker` as its `port` (no `GlobalWorkerOptions.workerSrc`), and `globalThis.pdfjsWorker` is hidden while the worker and each document are created. A worker that cannot start is caught by its `error` event, which gives `error-load`.
4. **Print through a hidden frame** in desktop Safari and Firefox. *Milestone 2 answer: no browser is singled out. The 10-second fallback and the fallback on a thrown print error are the safety net in every browser, so a failing browser reaches the new-tab path on its own. The check in real desktop Safari and Firefox is the release's hand check (§11); only a failure there would send a browser straight to the new tab.*
5. **How the editor preview runs inside the block editor's iframe canvas** (the viewer modules and `pdf_viewer.css` must reach the iframe's document). *Settled in milestone 3 (issue #34).* The block's `editorStyle` is the registered `perfpdf-viewer` handle (`viewer.css`), which WordPress loads into the canvas iframe. `preview.js` builds the figure in the canvas document and imports `viewer.js` once from the editor window (the worker and the PDF.js imports stay there); `viewer.js` adds `pdf_viewer.css` to `figure.ownerDocument.head` (once per document) and builds the page viewer's container in that document. `viewer.js` exports `close( figure )`, which the preview calls before it opens again. The F1 preview criterion is the test.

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
