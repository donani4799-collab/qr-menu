# The Olive Café — QR Menu (Phase 3)

A free, static GitHub Pages frontend connected to the public, read-only Google Apps Script menu endpoint.

## Included
- Responsive café menu interface
- Live menu retrieval via JSONP
- Category navigation and text search
- Veg / non-veg filter
- Availability and sold-out display
- Local cart with quantity controls and localStorage persistence
- Restaurant and table label from query parameters

## Important
This is Phase 3: menu browsing and cart only. The checkout button is intentionally disabled from submitting orders. Phase 4 will add a secure order API, server-side price and availability validation, duplicate-submit protection, and simultaneous-order handling.

The frontend does not contain spreadsheet credentials or any write access.

## Publish on GitHub Pages
1. Create a **public** repository named `olive-cafe-qr-menu`.
2. Upload all files and folders from this ZIP to the repository root.
3. Open repository **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**.
5. Select branch `main`, folder `/(root)`, then Save.
6. Wait for GitHub Pages to publish the site.

GitHub Pages may take several minutes to publish after the first setup.

## Test
- Open the published site in an incognito window.
- Confirm menu data loads from Google Sheets.
- Try category filters, search, sold-out item, and cart quantity controls.
- Try a table URL such as `?r=olive&t=T01`. The table label is informational at this phase; restaurant routing is a later multi-restaurant enhancement.

## Configuration
The Apps Script endpoint is in `assets/js/api.js`. If the deployment URL changes, update `API_URL` there.
