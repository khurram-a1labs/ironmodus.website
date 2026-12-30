# IronModus website

Plain HTML, CSS and JavaScript. No build step.

- `index.html`: homepage
- `privacy.html`: privacy notice
- `assets/`: styles, script, font and logo
- `img/`: photos, with sources and licences in `CREDITS.md`
- `vercel.json`: keeps the review site out of search engines

## Put it on GitHub
1. Create a new repository, or open the existing one.
2. In an existing repository, first delete the files from the earlier package: `version-1.html`, `version-2.html`, `version-3.html` and everything in the old `assets/` and `img/` folders.
3. Choose **Add file > Upload files**, then drag in everything inside this folder (not the folder itself).
4. Click **Commit changes**. `index.html` should show at the top level.

## Deploy on Vercel
1. Choose **Add New > Project** and import the repository.
2. Set **Framework Preset** to **Other**. Leave the build settings empty.
3. Click **Deploy**. If the project is already connected, Vercel updates the same link by itself.

## Before the final launch
- Remove the `X-Robots-Tag` header in `vercel.json` and the `robots` tag in both pages, so search engines can find the site.
- The walkthrough form sends nothing on a review address. On `ironmodus.com` it posts to `/api/walkthrough`, which still has to be built.
- The copy needs approval, and the financing section needs legal review.
