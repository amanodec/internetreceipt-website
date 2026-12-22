# InternetReceipt marketing setup

Keep website metrics off until the release and measurement setup are approved. No extension update, website GA script, cookie or tracking ID is required.

## 1. Choose campaign links

Use one value each for `utm_source`, `utm_medium` and `utm_campaign`. They must match [the public label list](../src/campaign.ts) exactly. Missing, duplicate, unknown or malformed values discard the entire set. Add new public labels there and rebuild before using them. Never put personal information or per-click identifiers in URLs. Hosting infrastructure receives the initial request before the browser cleans the address.

- Instagram example `https://internetreceipt.pages.dev/personality?utm_source=instagram&utm_medium=organic_social&utm_campaign=night_owl_reel`
- YouTube example `https://internetreceipt.pages.dev/get?utm_source=youtube&utm_medium=video&utm_campaign=night_owl_short`

## 2. Configure Cloudflare after approval

1. In [Workers & Pages](https://dash.cloudflare.com/), open the InternetReceipt Pages project and select **Production**. Leave Preview disabled.
2. Under **Settings → Bindings → Add → Analytics Engine**, set the variable name to `ANALYTICS` and dataset to `internetreceipt_events`. Save. See [Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/).
3. When ready to collect counts, open **Settings → Variables and Secrets → Add**. Set the plaintext variable `VITE_ENABLE_METRICS` to `1`. It must reach both the Vite build and Pages Functions runtime. Leave unset or set to `0` to disable. [Cloudflare build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/)
4. After release approval, rebuild and deploy from the repository root with `npm run build`, output `dist`, and the root `functions/` directory included. A static folder upload alone misses the collector. Rebuild after flag changes.
5. Open a tagged quiz, finish it and follow a handoff link. Check the browser Network panel for POST `/api/e`. Expect 204 when accepted, 400 for rejected input, 503 for a missing dataset binding. With metrics off, the browser sends no event and the disabled handler returns 404.
6. Verify actual rows. For the [Analytics Engine SQL API](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/), create an account-scoped token under **API Tokens → Create Custom Token** with **Account → Account Analytics → Read**. Keep it outside the site. POST the SQL below as the request body to `https://api.cloudflare.com/client/v4/accounts/<account_id>/analytics_engine/sql` using a Bearer token. The table appears after the first write.

```sql
SELECT blob1 AS event, blob6 AS source, blob7 AS medium, blob8 AS campaign,
       SUM(_sample_interval) AS actions
FROM internetreceipt_events
WHERE timestamp >= NOW() - INTERVAL '1' DAY
GROUP BY event, source, medium, campaign
ORDER BY actions DESC
```

Blob 2 is the page, 3 the broad device group, 4 is blank and 5 is the interaction label. Count actions, not unique people. Calendar downloads and shares do not prove a desktop return.

## 3. Enable Chrome Web Store GA4

1. In the [Developer Dashboard](https://chrome.google.com/webstore/devconsole), select **InternetReceipt → Store listing → Additional metrics → Opt in to Google Analytics**. If already enabled, use the existing property.
2. After Google's confirmation, open [Google Analytics](https://analytics.google.com/) with your publisher account. Select the store-managed property for InternetReceipt.
3. Create a free-form exploration. Use **Session source**, **Session medium** and **Session campaign** as rows, **Event name** as columns and **Event count** as values. Filter to `page_view` and `install`.
4. After a real tagged visit and accepted install, allow 24 to 48 hours for attribution. Compare the campaign totals with website counts. Google measures the store separately. There is no person-level link between a phone, laptop and installation. Typed addresses, stripped tags and later searches can lose attribution. Forwarded links retain the original campaign.

[Chrome Web Store GA4 documentation](https://developer.chrome.com/docs/webstore/google-analytics)
