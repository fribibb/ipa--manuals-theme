# ipam theme

Custom theme for the IP Australia Manuals site (Patents, Trade marks, Designs,
Plant breeder's rights). Base theme: `bootstrap_barrio`.

## Local development

See `docker-compose.yml` and `docker/` at the repo root (one level above
`docroot/`) for a local Docker stack (PHP/Apache, MariaDB, Adminer).

## No build step

CSS/JS here are plain, hand-editable files (`css/app.css`, `js/app.js`,
etc.) — there's no compiler to run. Browser scripts use ES2020.
`legacy-build/` holds the old webpack/node-sass toolchain and its SCSS/JS
source, kept for historical reference only; nothing reads from it.

## Content this theme depends on but doesn't own

Three separate things live _outside_ this git repo and are stitched in via
either a symlink or a Drupal config value. All three exist because parts of
this site's content are managed by other systems (an Azure Function App, and
site admins directly) that shouldn't need a code deploy to take effect.
**None of the three should ever be `git add -f`'d or otherwise force-tracked
— that's what turned the `nav/` symlink into stale plain files once
already.**

### 1. `templates/_includes/nav/` — per-manual nav HTML fragments

An Azure Function App maintains `menu_design.html`, `menu_patent.html`, etc.
in `/mnt/drupal/nav` on the server, and the page templates include them
directly, e.g. (`layout/page--design.html.twig`):

```twig
<div class="col-lg-3 nested-nav">
    {% include directory ~ '/templates/_includes/nav/menu_design.html' %}
</div>
```

`templates/_includes/nav` is meant to be a **symlink to `/mnt/drupal/nav`**,
gitignored so git never manages its contents. Run the setup script to
(re)create it:

```bash
docroot/themes/custom/ipam/scripts/setup-nav-symlink.sh
```

- If `/mnt/drupal/nav` exists (the real server), it links straight to it —
  zero lag, the Function App's updates show up immediately.
- Otherwise (local dev, CI, anywhere without that mount), it links to
  `templates/_includes/nav-fallback/` instead — a static, git-tracked
  snapshot, so the theme still renders something reasonable without the
  mount. **It will go stale** (no automatic updates); it's a fallback for
  rendering the theme locally, not a substitute for the real content.

  As of this writing, `nav-fallback/` only has `menu_design.html`,
  `menu_patent.html`, `menu_pbr.html` and `menu_trademark.html` — the
  designs-beta/old-patent/patent-beta variants are gone (lost before this
  fallback was created), but so are the `page--designsbeta.html.twig` /
  `page--patentbeta.html.twig` templates that used to include them, so
  nothing currently references the missing ones. If those page types come
  back, their nav fragments will need to too.

**Why this needs a script instead of just committing a real symlink:** a
symlink's target is a literal, fixed string — it can't be "correct on the
server, and something else locally." See the git history / PR discussion
around when this was set up for the fuller reasoning.

### 2. Custom CSS — theme setting, not a file

Previously `overrides.css` was a symlink to a file in Azure storage, loaded
as the last stylesheet in `<head>` so site admins could tweak CSS without a
deploy. That had the same git-tracking problem as `nav/`, plus it lived in
storage that wasn't really the theme's to own.

It's now a **"Custom CSS" textarea** at _Appearance → Settings → ipam_,
stored in the `ipam.settings` config (`ipam_custom_css`) and rendered
directly in a `<style>` tag at the end of `<head>` — see
`ipam_preprocess_html()` in `ipam.theme` and `templates/layout/html.html.twig`.
Takes effect immediately on save (no cache clear needed:
`ipam_preprocess_html()` declares a `config:ipam.settings` cache tag).

Reaching that form requires the "Administer themes" permission — treat it
as trusted-user input, since the CSS is output unescaped (there's nothing
meaningful to escape; it's CSS, not markup).

### 3. `sites/default/files/{design,patent,designsbeta,trademark,pbr}`

Symlinks to `/mnt/drupal/<manual>/`, holding per-manual uploaded files.
These are outside this theme entirely (under `sites/default/files`, which is
gitignored wholesale) and aren't managed by anything in this repo — nothing
to do here, just documenting that they exist and follow the same "don't
force-track a symlink" rule as everything else on this list.

## Theme settings (Appearance → Settings → ipam)

- **Enable breadcrumbs** — toggles `js/breadcrumbs.js`, which builds
  `#breadcrumb-container` from `.nested-nav`. Defaults on.
- **Custom CSS** — see above.

## Coding standards and linting

Use Docker for PHP, Composer and local containers. Use the Node version in
`.nvmrc`. Run `npm ci` and `npm run composer -- install` to install the lint tools,
then `npm run lint` to check the code or `npm run format` to format it.

Run `npm run lint:conflicts` before and after changes or dependency installs.
It checks ignored dependencies and Git metadata too. Review reported copies,
save any differing contents outside the repo, and remove only confirmed
duplicates while keeping the unnumbered originals. Keep conflict copies out
of commits.

Include regression coverage for behaviour changes. Where practical, verify
that the new check fails against the original code in a disposable local
fixture. Use read-only requests for production checks. See
[theme tests](tests/README.md) for how to run them.
