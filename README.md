# InternetReceipt website

Standalone static marketing site for InternetReceipt. React, TypeScript, Vite and Tailwind. All artwork and fonts are local. The site has no extension connection, account, backend, analytics or persistent demo state.

## Local development

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Run `npm run build` to type-check and generate the static site, then `npm run preview` to review it.

The build pre-renders HTML for the homepage, privacy, support and 404 pages. Only the homepage hydrates. The sample print editor and Weekly Wrapped load on demand. Support uses native disclosure elements.

## Cloudflare Pages

Connect the separate website repository. Build with `npm run build` from the repository root and publish `dist`. Use Node 24. The public address is `https://internetreceipt.pages.dev/`. Set `SITE_URL` to override it if the domain changes. No Functions, secrets or bindings are needed. Leave analytics and third-party script injection disabled.

### Before publishing

- Publisher details are approved and included in `src/Pages.tsx`. Aman Sharma is the publisher, the privacy and support contact is `amansharmaofficial27@gmail.com`, and the policy takes effect on 21 December 2026.
- Match the six sections in `src/policy.html` against the approved bundled extension policy at `tracker/public/privacy.html`. The website adds a hosting note and omits the bundled copy label.
- Check the public paths `/privacy` and `/support` directly. Keep the Coming soon action until Chrome Web Store approval. When approved, use the verified listing URL and update launch copy in the homepage and Support.

## Demo checks

All examples in `src/samples.ts` and `src/Wrapped.tsx` are fictional. When changing them, check the extension's personality precedence, totals and visible evidence. Run through all eight days and personalities. Test the nine style and format combinations, name visibility, resetting the selection, personality-only output, zoom and PNG download. Always keep the fictional label in downloads.

Test keyboard and touch navigation, reduced motion, narrow screens, zoom, dialog focus return and offline use of the information pages once loaded. Review the static headers in `public/_headers` before adding any external resources.
