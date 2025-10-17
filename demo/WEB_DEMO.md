Public Web Demo (no backend)

This static page lets anyone try the policy checks in a browser. It mirrors the offline demo’s PASS/FAIL logic (without ZK proving or on‑chain steps).

Where it lives
- Files: `web/index.html`, `web/style.css`, `web/app.js`

Run locally
- Double‑click `web/index.html` to open in your browser.
- Or serve it: `npx serve web` and open the shown URL.

Publish a public URL with GitHub Pages
1) Push this repo to GitHub.
2) In the repo, go to Settings → Pages.
3) Under “Build and deployment”, set:
   - Source: “Deploy from a branch”
   - Branch: `main` (or your default) and folder: `/root`
4) Save. Then set “Custom path” (if available) to `/web` so Pages serves the `web/` folder.
5) Wait for Pages to build. Your URL will look like:
   - `https://<your-user>.github.io/<repo-name>/web/`

What users see
- A simple UI to set policy and trade inputs, with buttons for a passing and failing trade.
- Output shows PASS/FAIL and a small JSON result.

Notes
- This page intentionally skips ZK proving for simplicity. For the full on‑chain flow, users should run the repo locally.

