# Wrappify-Insta

Private, client-side Instagram "year in review" dashboard. Drop in your Meta Accounts Center export (`.zip` or extracted folder, HTML or JSON) and explore messages, Reels watch pace, top creators, audience insights, and account footprint directly in your browser.

## Privacy

- Archive files are parsed in a local Web Worker; no Instagram data is uploaded to any server.
- DM message text, cookies, device IDs, GPS coordinates, and synced contacts are skipped. Emails, IPv4 addresses, and phone-like strings are redacted on a best-effort basis.
- Vercel Web Analytics counts anonymous page views only (no Instagram data or identifiers). See the in-app **Privacy policy** dialog for details.
- Parsed summaries stay in memory unless you click **Remember** (stores sanitized summary JSON in IndexedDB on this device).

## Development

```bash
npm install
npm run dev          # start Vite dev server
npm run test:parser  # run parser test suite (synthetic HTML & JSON fixtures)
npm run build        # production build to dist/
```

Optional: place an Instagram export `.zip` or extracted `instagram-*` folder in the repo root (gitignored) to include it in `npm run test:parser` sanity checks.

## Notes

- Export language should be set to **English** in Meta Accounts Center so HTML timestamps and labels parse cleanly.
- Activity logs are filtered to **2026** by default; if an archive has no 2026 activity, all dates are kept and the dominant year is shown.
- Meta periodically updates export schemas — if something fails to parse, please [open an issue](https://github.com/RoyGalaxy/wrappify-instas/issues) (without attaching personal export files).

## Disclaimer

Wrappify-Insta is an independent open-source project and is not affiliated with, sponsored by, or endorsed by Instagram or Meta Platforms, Inc.

## License

[MIT](LICENSE)
