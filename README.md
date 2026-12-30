# IronModus website: design versions

Plain HTML, CSS and JavaScript. No build step.

| Page | File |
|---|---|
| Start page for reviewers | `index.html` |
| Version 1, Field | `version-1.html` |
| Version 2, Daylight | `version-2.html` |
| Version 3, Studio | `version-3.html` |
| Privacy notice | `privacy.html` |

- `assets/base.css` is shared by all versions. Version 1 also uses `field.css` and `field.js`; versions 2 and 3 use `site.js`. `v1.css`, `v2.css` and `v3.css` hold each version's own look.
- `img/` holds the photos. Sources and licences are in `CREDITS.md`.
- `vercel.json` keeps the review site out of search engines.

## Put it on GitHub
1. Create a new repository.
2. Choose **Add file > Upload files**, then drag in everything inside this folder (not the folder itself).
3. Click **Commit changes**. `index.html` should show at the top level of the repository.

## Deploy on Vercel
1. Choose **Add New > Project** and import the repository.
2. Set **Framework Preset** to **Other**. Leave the build settings empty.
3. Click **Deploy**.

## Before the final launch
- Keep the chosen version as `index.html`, and remove the other versions and the version bar.
- Remove the `X-Robots-Tag` header in `vercel.json` and the `robots` tag in each page, so search engines can find the site.
- The walkthrough form sends nothing on a review address. On `ironmodus.com` it posts to `/api/walkthrough`, which still has to be built.
