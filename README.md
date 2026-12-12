# QuickR

QuickR turns a URL into a styled QR code: pick a design preset, colors, an optional center logo, margin and size,
then download it as PNG or SVG. Everything runs in the browser: the URL and logo never leave the page, and there are
no network calls after it loads.

## Development

Requires the Node version in `package.json` `engines`.

```sh
npm ci          # install dependencies
npm run dev     # start the dev server
npm test        # run unit tests
npm run build   # type-check and build into dist/
```

## Deployment

`.github/workflows/deploy.yml` tests and builds pushes to `main` and pull requests, and publishes `main` to GitHub Pages.
Enable it once in the repository: **Settings → Pages → Source: GitHub Actions**.
