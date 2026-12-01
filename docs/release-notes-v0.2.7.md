jmd starts ~20% faster (renderer boot ~36% faster), and reliably carries settings, view state, and window size/position over to the next launch.

## Download

| File | For |
| --- | --- |
| `jmd-0.2.7-arm64.dmg` | macOS — Apple Silicon |

If you are on v0.2.0 or later, there is nothing to download: jmd offers this
update on its own shortly after launch, or from Check for Updates… in the jmd
menu.

Apple Silicon only on macOS; the Intel (x64) build has been discontinued. The
macOS build is signed with a Developer ID certificate and notarized by Apple,
so it opens without a Gatekeeper warning.

The other files attached here — the zip, its blockmap and `latest-mac.yml` —
are what the updater reads. They are not something to download by hand.

No Windows build accompanies this one; it is built on a separate machine and
may be added to this release later.

## What changed since v0.2.6

- **Faster startup.** Cut the initial renderer bundle by 35% (929 KB → 604 KB)
  by lazy-loading Vim mode, fenced-code language definitions, the Markdown
  renderer/sanitizer on blank launches, HTML-to-Markdown conversion, HTML
  export, and the Settings/About dialogs. The main process now creates and
  loads the window before building the native menu, and avoids boot-time
  `getComputedStyle()` forced recalculations and redundant saves.

- **Reliable settings and view persistence.** Settings, layout, theme, wide
  width, Vim mode, shortcuts, and window bounds (size, position, and maximized
  state) are now stored durably in `userData/settings.json` and flushed
  synchronously when closing the last tab or quitting — fixing cases where
  closing via `Cmd+W` dropped `localStorage` changes before Chromium flushed
  them. Existing `localStorage` settings are migrated automatically on first
  launch. Also fixed a boot ordering issue where `layout: 'editor'` could be
  overwritten back to `split`.

## Updating from v0.1.2 or earlier

Those builds have no updater in them, so there is nothing to run: download the
dmg and replace the app in `/Applications` one last time.

## Settings

Settings live outside the app itself: `~/Library/Application Support/jmd` on
macOS. Updating — by hand or through the updater — keeps them.
