# Rolling back Performant PDF Viewer

This page is for site owners and for whoever runs a site's updates. It says how to go back to an earlier version, what the plugin leaves in the database, and what deactivating it stops. Each claim is checked against `uninstall.php`, `src/Lifecycle.php` and `src/Admin/Screen.php`.

## Going back to the previous zip

1. Get the zip of the version you want. On WordPress.org, open the plugin's page, choose **Advanced View**, and download the earlier version from the list of previous versions. Keep a copy of the zip for each version you run, so you can go back without searching for it.
2. In **Plugins → Add New → Upload Plugin**, choose the zip and press **Replace current with uploaded**.
3. Check **Settings → PDF Viewer**: the status line at the top should be green, and your defaults should be as you left them.

Settings are kept when you roll back. Nothing migrates between versions today: the stored schema number (`perfpdf_db_version`) is `1`, and no migration runs. A version with a migration will say so in its readme changelog, and its rollback note will say what to do first.

Version 0.1.0 is the first release, so there is no earlier version to go back to yet; the steps above apply to later releases. A later version adds viewer settings (toolbar, toolbar visibility, sidebar and display) to `perfpdf_settings`. Going back to a version that does not know them keeps them stored, and that version ignores them. See SPEC §14.

If the old zip is not available, deactivate the plugin, then delete it. Tick "Keep settings when the plugin is deleted" first if you want your defaults back when you install it again.

## What the plugin stores

Everything the plugin writes is an option. It writes nothing else: no database table, no post or user meta, no transient, no scheduled event, no file in the uploads folder, and no cookie.

| Option | Written when | Autoloaded | Removed by uninstall |
| --- | --- | --- | --- |
| `perfpdf_db_version` | activation, or the first admin request on a site | yes | yes |
| `perfpdf_settings` | activation (the site defaults), or saving the settings screen | yes | yes, unless "Keep settings" is ticked |
| `perfpdf_keep_data` | saving the "Keep settings" box (`1` when ticked) | no | yes |

On multisite, each site has its own three options, and uninstall removes them site by site.

Two things are outside the plugin's options:

* **Blocks and shortcodes in your pages.** These stay in your posts and pages as you wrote them. The block keeps the plain link to the PDF that it saved. The shortcode stays as text (see below).
* **Elementor widget data.** A page built with the PDF Viewer widget keeps the file's ID and the viewer settings in Elementor's own page data. The plugin does not remove them on uninstall. Without the plugin, Elementor cannot show the widget.

The suggested privacy-policy text the plugin offers (Settings → Privacy) is not stored by the plugin. If your site copied it into its privacy policy page, that text stays there as your site's content.

## What deactivating stops

Deactivating stops the viewer and nothing else:

* No hook runs in the background, so nothing needs stopping and nothing is deleted. Settings, options and pages are kept.
* A page with the **block** shows the plain link saved in it, as before.
* A page with the **shortcode** shows the shortcode's text, as WordPress does for any shortcode whose plugin is off.
* Settings → PDF Viewer is not shown while the plugin is off, so change its settings before you deactivate if you need to.

## What uninstalling removes

Deleting the plugin runs `uninstall.php`. It deletes `perfpdf_settings`, `perfpdf_keep_data` and `perfpdf_db_version`, unless "Keep settings when the plugin is deleted" was ticked, in which case `perfpdf_settings` is kept. It never changes a post, a block, a shortcode, an attachment or a PDF file.

If the plugin's requirements are not met (PHP or WordPress too old), uninstall does nothing at all, and the options stay.
