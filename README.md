# InternetReceipt website

Standalone static marketing site for InternetReceipt. React, TypeScript, Vite and Tailwind. All artwork and fonts are local. The site has no extension connection, account or persistent demo state. Approved marketing labels travel in links. An optional Pages Function counts aggregate actions, disabled by default.

## Local development

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Run `npm run build` to type-check and generate the static site, then `npm run preview` to review it.

The build pre-renders the homepage, quiz, handoff, privacy, support and 404 pages. All except the 404 page hydrate to preserve approved campaign links. Support uses native disclosures.

## Cloudflare Pages

Connect the separate website repository. Build with `npm run build` from the repository root and publish `dist`. Use Node 24. The public address is `https://internetreceipt.pages.dev/`. Set `SITE_URL` to override it if the domain changes. Leave metrics and third-party script injection disabled until approved. The [marketing setup guide](docs/marketing-setup.md) explains the optional Analytics Engine binding, flag and store reporting.

### Before publishing

- Publisher details are approved and included in `src/Pages.tsx`. Aman Sharma is the publisher, the privacy and support contact is `amansharmaofficial27@gmail.com`, and the policy takes effect on 21 December 2026.
- Match the six sections in `src/policy.html` against the approved bundled extension policy at `tracker/public/privacy.html`. The website adds a hosting note and omits the bundled copy label.
- Check the public paths `/privacy` and `/support` directly. Confirm that the homepage and Support link to the live Chrome Web Store listing.

## Campaign checks

Run `node tests/campaign.mjs` for URL and collector validation. After a production build with metrics disabled, run `node tests/journeys.mjs` with Chrome installed and Playwright available locally or through `NODE_PATH`. The browser test intercepts requests, uses a second in-memory frontend build with metrics enabled, and writes only to a mock dataset.

## Demo checks

All examples in `src/samples.ts` and `src/Wrapped.tsx` are fictional. When changing them, check the extension's personality precedence, totals and visible evidence. Run through all eight days and personalities. Test the nine style and format combinations, name visibility, resetting the selection, personality-only output, zoom and PNG download. Always keep the fictional label in downloads.

Test keyboard and touch navigation, reduced motion, narrow screens, zoom, dialog focus return and offline use of the information pages once loaded. Review the static headers in `public/_headers` before adding any external resources.
