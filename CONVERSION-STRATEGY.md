# InternetReceipt Mobile-to-Desktop Conversion Strategy

> **Status:** Strategy & design specification only. No production website files have been modified.  
> **Companion interactive prototype:** [docs/conversion-prototype.html](docs/conversion-prototype.html) (standalone, non-production, uses the repo's real fonts, tokens, and character artwork; open directly in any browser).  
> **Evidence tags used throughout:**  
> - **`[Verified in repo]`**, confirmed directly from source files, CSS, `_headers`, `prerender.mjs`, or existing Playwright screenshots in this repository.  
> - **`[Verified external]`**, confirmed from platform documentation, browser specs, pricing pages, or peer-reviewed research.  
> - **`[Industry estimate]`**, directional benchmark band from published growth literature, not a guaranteed outcome.  
> - **`[Hypothesis]`**, creative or conversion thesis to validate with real traffic and physical-device QA.

---

## Executive Summary

**The core thesis:** Mobile-to-desktop conversion fails on **timing and context**, not merely persuasion. Someone watching an Instagram Reel on the train who genuinely wants InternetReceipt has high *motivation* and zero *ability* to install a desktop Chrome extension. Sending them straight to `chromewebstore.google.com` converts peak interest into a dead end, wastes Google's OAuth flow inside an isolated in-app browser, and guarantees they forget by the time they open a laptop.

Three decisions carry almost all the leverage in this strategy:

1. **Channel-Routed Dual Funnel (not a single one-size-fits-all landing page).** High-intent visitors (YouTube descriptions, pinned comments, reply links, "link in comment") land on **`/get`**, a focused desktop handoff screen. Cold discovery visitors (Instagram bio, Stories, X posts, share loops) land on **`/personality`**, a zero-splash, 15-second, 4-question quiz that is genuinely fun even if they never install. The existing homepage **`/`** stays intact with only surgical, device-aware upgrades.
2. **The Scheduled "Pickup Slip" (Implementation Intentions, not "Send now").** Research shows pairing intent with a specific future time beats vague follow-through reminders. Instead of emailing a link immediately (which gets swiped away on a phone lockscreen), `/get` defaults to the user's own evening or morning laptop window (**`Tonight · 8 pm`** or **`Tomorrow · 9 am`**) with a 1-tap override to **`Right now`**, backed by a zero-storage Cloudflare Pages Function (Phase 2) or zero-backend native share/copy handoff (Phase 1, \$0).
3. **The Open-Loop "Bet Against Yourself" Quiz.** Standard viral quizzes close the curiosity loop completely: people laugh, post their result card, and leave. `/personality` delivers an **ungated, genuinely delightful result receipt** clearly stamped **`QUIZ ESTIMATE`**, then opens a sharper loop right below it: *"You called yourself The Minimalist. Think Chrome agrees?"*, turning passive self-identification into a wager that only 30 minutes of real desktop browsing can settle.

**Phased reality check:** Ship **Phase 1 (zero backend, \$0/mo, zero PII)** first to fix broken mobile links, enable attribution, fix broken Instagram PNG saving, and test `/personality` virality immediately. Only add **Phase 2 (custom domain ~\$10–15/yr + Resend scheduled email + Turnstile)** once traffic justifies email infrastructure and you have a custom domain capable of SPF/DKIM/DMARC authentication.

---

## 1. Existing Experience Audit & Conversion Weaknesses

> **Inspection scope note:** Live Chrome DevTools remote debugging was unavailable during this audit (`DevToolsActivePort` not active), so site observations below are grounded directly in the full production codebase (`src/`, `public/`, `prerender.mjs`, `index.html`) plus the existing Playwright renders in `output/playwright/` (`fixed12800.png`, `fixed3900.png`–`fixed3903.png`, `navigation1280.png`, `navigation390.png`, `noToggle.png`). Chrome Web Store mobile UI and in-app browser restrictions are sourced from verified platform documentation and flagged for live physical-device confirmation in Section 8.

### 1.1 Assets worth protecting `[Verified in repo]`

The existing site is already remarkably distinctive and well-engineered. Conversion improvements must amplify these strengths rather than flattening them into generic SaaS patterns:

- **Tactile hero & physical metaphor:** The browser-window receipt printer (`src/Printer.tsx:9-103`), draggable tear-off gesture (`src/Tearable.tsx:14-122`), and synthesized 25-tooth perforation audio (`src/sound.ts:24-45`) immediately communicate *what* the product does without a paragraph of copy.
- **Eight high-craft characters × 3 paper stocks:** `collector`, `owl`, `rabbit`, `regular`, `diver`, `explorer`, `surfer`, and `minimalist` already exist as crisp transparent woodcut PNGs in `Original`, `Midnight`, and `Terminal` variants (`public/assets/*-{original,midnight,terminal}.png`, 22KB–40KB each).
- **Canvas exporter matching the extension:** `src/print.ts:5-143` already renders crisp `1080×1350` (Portrait), `1080×1920` (Story), and `1080×1080` (Square) PNG receipts client-side using bundled `Geist` and `Geist Mono` fonts.
- **Weekly Wrapped story preview:** `src/Wrapped.tsx:48-145` features a slick 4-scene morphing bar chart that visually teaches the weekly value prop in under 10 seconds.
- **Credible privacy posture & voice:** Radical, verifiable restraint (`src/App.tsx:194-205`, `src/policy.html:1-52`). Copy is dry, observant, warm, and anti-corporate (*"Your internet, itemized."*, *"Lost a tab?"*, *"Free. Works offline. No account."*).
- **Lightweight static footprint:** Main bundle `dist/assets/index-*.js` is ~242KB uncompressed, `Editor` (6.3KB) and `Wrapped` (3.1KB) load lazily on demand, CSS is ~31KB, and `/privacy` and `/support` ship with zero client JS (`prerender.mjs:84`).

### 1.2 Seven conversion weaknesses (ranked by severity)

| # | Severity | Weakness & Exact Location | Consumer Impact | Evidence |
|---|---|---|---|---|
| 1 | **Critical** | **Dead-end mobile "Add to Chrome" links** (`src/App.tsx:210-213`, `src/App.tsx:241-244`) | Both primary install buttons link directly to `chromeStoreUrl` (`https://chromewebstore.google.com/detail/internetreceipt/hcdfeccpnkgknjkcbpjaojkdndnohlmn`) with zero device or browser detection. Mobile Instagram/TikTok/X in-app browser visitors hit an isolated, signed-out WebView where extensions cannot install and Google sign-in throws `Error 403: disallowed_useragent`. | `[Verified in repo]` + `[Verified external]` |
| 2 | **Critical** | **Total attribution blindness** (`public/_headers:3`, `src/links.ts:1`) | `Referrer-Policy: no-referrer` strips referring origin on outbound clicks, and `chromeStoreUrl` carries zero `utm_*` parameters. Even if someone clicks through on desktop and installs, Chrome Web Store GA4 cannot tell whether they came from the homepage header, footer, Instagram, YouTube, or X. | `[Verified in repo]` + `[Verified external]` |
| 3 | **High** | **Peak-intent leaks inside both interactive demos** (`src/Editor.tsx:217-229`, `src/Wrapped.tsx:112-142`) | The two highest-motivation moments on the entire site (right after tearing a receipt & playing with the share editor, and on Scene 4 of Weekly Wrapped (*"Keep the week."*)) offer **zero** path to install or save for desktop. The user's only options are `Save sample PNG`, `Replay`, or `Close`. | `[Verified in repo]` |
| 4 | **High** | **Broken PNG save inside Instagram iOS `WKWebView`** (`src/Editor.tsx:218-226`) | `<a href={proof.url} download="InternetReceipt-fictional-sample.png">` uses a `data:image/png;base64,...` URI. In Instagram's iOS `WKWebView`, the HTML `download` attribute is ignored or fails silently, breaking the signature sharing demo on the primary mobile acquisition channel. | `[Verified in repo]` + `[Verified external]` |
| 5 | **High** | **Passive personality showcase** (`src/App.tsx:65-126`) | The lime section opens a magnetic curiosity hook (*"Who are you online?"*) and immediately resolves it with a passive `01 / 08` gallery carousel. Visitors glance at The Night Owl, maybe click twice, and never invest in finding out *their own* archetype. | `[Verified in repo]` |
| 6 | **Medium** | **Mobile above-the-fold framing & hero CTA gap** (`src/App.tsx:142-176`, `src/styles.css:537-691`) | The hero's primary lime button is `"Print another day"`. It’s fun, but there is no desktop handoff CTA anywhere in the hero. On a 390px phone inside Instagram's in-app browser (~724px usable viewport after top/bottom chrome), header (`70px`) + hero padding (`46px`) + 2-line `h1` + copy + actions push the receipt's totals, personality stamp, character, and `"Pull to tear"` handle below the fold. At `<=365px`, the header Chrome icon is hidden (`src/styles.css:671-673`). | `[Verified in repo]` |
| 7 | **Medium** | **Domain recall, email blocker & post-install activation cliff** (`prerender.mjs:12`, `src/Pages.tsx:44-50, 65-67`, `src/policy.html:9-15`) | (a) `internetreceipt.pages.dev` is awkward to say aloud in YouTube/Reels voiceovers and **cannot** send authenticated transactional email (no custom SPF/DKIM/DMARC on `*.pages.dev`). (b) Post-install, Chrome displays the alarming ***"Read your browsing history"*** permission dialog; tracking stays **OFF** until the user clicks *Start tracking*; and the first personality requires **≥30 min, ≥3 sites, and ≥5 visits**. Unprepared users bounce at the permission prompt or uninstall thinking it's broken. | `[Verified in repo]` + `[Verified external]` |

---

## 2. Research Findings & Real-World References

### 2.1 Behavioral psychology foundations

| Principle & Source | Key Evidence | Direct Design Application | Tag |
|---|---|---|---|
| **Fogg Behavior Model** ($B = MAP$, B.J. Fogg, 2009) | Behavior occurs only when **M**otivation, **A**bility, and a **P**rompt converge simultaneously. | On mobile, Motivation can peak after a Reel while desktop-install Ability = `0`. Asking to install *now* wastes motivation. Scheduling a prompt for laptop hours aligns Prompt with Ability = `1`. | `[Verified external]` |
| **Implementation Intentions** (Gollwitzer & Sheeran, 2006; Milkman et al., 2011 *PNAS*) | Meta-analysis of 94 studies found an effect size of **`d = 0.65`** (95% CI [0.60, 0.70]) for specific *if–then* plans. In Milkman et al.'s field study, prompting **date + time** raised flu vaccination **+4.2 percentage points** above the 33.1% control rate (significant), whereas date-only (+1.5 pp) was *not* significant. | Replacing vague *"Send link now"* with concrete timing pills (**`Tonight · 8 pm`** / **`Tomorrow · 9 am`**) anchors the install to a real desktop cue instead of burying an email in the mobile inbox. | `[Verified external]` |
| **Information Gap Theory** (Loewenstein, 1994) | Curiosity acts as cognitive deprivation triggered by a **priming dose** plus an unresolved gap between what you know and want to know. | Do *not* gate quiz results (causes distrust and kills sharing). Instead, reveal the result as **`QUIZ ESTIMATE`**, creating a new, sharper gap between *who you think you are* and *what your real tabs prove*. | `[Verified external]` |
| **Choice Overload** (Iyengar & Lepper, 2000) | In the classic field study, 30% of shoppers purchased from a **6-jam** display versus **3%** from a **24-jam** display. Too many equal options suppress action. | `/get` must have **one** unmistakable primary action per device context. Offering email + calendar + WhatsApp + copy + CWS as five competing buttons guarantees paralysis. | `[Verified external]` |
| **IKEA Effect** (Norton, Mochon & Ariely, 2012) | Participants valued items they helped construct ~**63% more**, *strictly contingent on successful completion*. | Answering 4 fast questions that visibly print onto a personal receipt tape, then toggling paper stock (`Original` / `Midnight` / `Terminal`), creates lightweight ownership *before* the install ask. | `[Verified external]` |
| **Social Transmission** (Berger & Milkman, 2012 *JMR*) | High-arousal emotions (awe, amusement, surprise) and **identity signaling** drive sharing far more than neutral utility or low-arousal emotions. | Playful, screenshot-worthy self-recognition (*"I didn't need to be called out like this"*) + a clean Story-sized visual badge outperforms earnest productivity messaging on Instagram and X. | `[Verified external]` |

### 2.2 Real-world product references

#### A. Desktop-first / cross-device handoff patterns
- **Raycast, Cursor, Granola (`[Verified external]`):** Keep mobile landing pages stripped down and honest. Acknowledge desktop context immediately rather than pretending a mobile page can install a desktop binary; offer a single-input email handoff or clean copy/share action with high visual contrast.
- **Grammarly (`[Verified external]`):** Textbook OS/browser-aware CTA swapping dynamically changes the primary action based on platform so users never click a button their current browser cannot execute.
- **Figma & Miro (`[Verified external]`):** Graceful read-only degradation on mobile rather than a hard wall. Let visitors inspect and appreciate the artifact on their phone while surfacing a calm *"Continue on desktop"* / *"Email me this link"* handoff.
- **Arc & Loom (`[Verified external]`):** Frame cross-device continuity around *zero-friction continuation*, not account creation.
- **Anti-pattern to avoid:** Corporate SaaS *"Enter your work email to get a download link"* forms that quietly enroll visitors into drip sequences. Because InternetReceipt's entire brand promise is *"No account. No tracking."*, the email field must visually and verbally prove it is a **single-use courier**, never a lead-gen trap.
- **Directional industry benchmarks (`[Industry estimate]`, *not* product guarantees):** Published cross-device productivity benchmarks typically cite **3%–8%** mobile visitor click-to-handoff intent, **85%–95%** email delivery, and **~30%** desktop open/click completion for immediate *"email me the link"* sends (vs. higher completion for push/timed reminders). Even a 5% handoff rate × 30% desktop click × 40% CWS install ≈ **0.6% mobile-to-install**, which sounds small until you compare it to **~0.0%–0.1%** from a raw dead-end Chrome Web Store link in Instagram's browser.

#### B. Viral receipt & personality quiz loops
- **Receiptify (`[Verified external]`):** Proved that wrapping invisible personal behavior in a **skeuomorphic vertical receipt** triggers instant visual recognition and Story/X sharing year-round, riding the cultural groove carved by Spotify Wrapped.
- **CakeResume, *"What Cake R U?"*, Cosmos Persona, Ktestone (`[Verified external]`):** Generated millions of zero-ad organic participants by combining (1) short scenario questions, (2) quirky, non-clinical illustrated archetypes, (3) dense, aesthetic **Instagram Story-proportioned share cards**, and (4) playful compatibility/pairings that sparked peer-to-peer *"Add Yours"* chains.
- **The fatal flaw of most brand quizzes (and how we fix it):** Viral quizzes routinely drive massive *impressions* and negligible *product activation* because (a) the curiosity loop finishes on the result card and (b) the quiz metaphor is disconnected from the product (knowing you're a Tiramisu doesn't make you need a job board). InternetReceipt has a rare unfair advantage: **the 8 quiz characters are literally the 8 real outputs of the Chrome extension**. The quiz doesn't decorate the product. It *predicts* it.

### 2.3 In-app browser & Chrome Web Store compatibility matrix `[Verified external]`

| Capability | Instagram iOS (`WKWebView`) | Instagram Android | TikTok / X / YT IAB | iOS Safari | Android Chrome |
|---|---|---|---|---|---|
| HTTPS `fetch()` POST (Reminder API) | Works | Works | Works | Works | Works |
| `navigator.share({ text, url })` | Mixed / restricted* | Usually works | Varies by host app | Works | Works |
| `navigator.share({ files: [PNG] })` | **Unreliable / fails** | Partial | Unreliable | Works (iOS 15+) | Works |
| `navigator.clipboard.writeText()` | Works on user gesture (fallback needed) | Works on gesture | Works on gesture | Works | Works |
| `<a download>` PNG data URL | **Broken / ignored** | Spotty / blocked | Spotty | Works (opens/downloads) | Works |
| `.ics` calendar file download | **Broken (shows raw text)** | Spotty | Spotty | Works (Apple Calendar) | Works |
| `calendar.google.com/calendar/render` | **Login wall / OAuth blocked** | Login wall / OAuth risk | Login wall | Works if logged in | Works if logged in |
| `mailto:` link | **Blocked / fails silently** | `ERR_UNKNOWN_URL_SCHEME` risk | Often blocked | Works | Works |
| `wa.me` link | Opens web interstitial, blocks auto-app jump | Mixed | Mixed | Works | Works |
| **CWS "Add to Desktop"** | **Broken (signed-out + Google `403 disallowed_useragent`)** | **Broken (isolated profile)** | **Broken (isolated profile)** | Requires Google sign-in | Works *only* if signed into synced desktop Chrome |

*\*Exact `navigator.share` behavior inside Instagram iOS/Android changes across app builds; always feature-detect and verify on real hardware before launch (Section 8.4).*

### 2.4 Definitive verdict on Chrome Web Store "Add to Desktop" `[Verified external]`

- **What it actually does:** On mobile, Google Chrome **cannot** run desktop extensions. On `chromewebstore.google.com`, **"Add to Desktop"** does *not* install on the phone. It remotely queues the extension to install on a desktop Chrome profile signed into the **same Google account** the next time that computer opens.
- **Why it fails as a primary mobile CTA for social traffic:**
  1. **Inside Instagram/TikTok/Facebook in-app browsers:** The WebView does not share Chrome's Google session cookies. Asking visitors to sign into Google fails with **`Error 403: disallowed_useragent`** (Google explicitly blocks OAuth inside embedded WebViews).
  2. **On iOS Safari / Firefox / Arc / Brave / multi-profile work users:** Visitors are either not signed into Google in mobile Safari, or their *personal* phone Google account differs from their *laptop* Chrome profile, queuing the extension to nowhere or never prompting at all.
  3. **Zero user confirmation ritual:** Even when it works, there is no sense of *when* it will appear and no chance to pre-inoculate Chrome's *"Read your browsing history"* dialog.
- **Recommendation:** **Never** make Chrome Web Store "Add to Desktop" the mobile primary CTA. Surface it strictly as a quiet tertiary link (*"Just browsing? View Chrome Web Store listing ↗"*) for visitors who already prefer remote queuing in their external mobile browser.

---

## 3. Alternative Acquisition Journeys & Trade-Offs

### 3.1 Five architectures compared

| Journey Model | Mobile-to-Desktop Conversion | Privacy & Trust Fit | Instagram IAB Reliability | Infra Cost (10k visits/mo) | Viral $K$-Factor | Verdict |
|---|---|---|---|---|---|---|
| **A. Direct CWS / "Add to Desktop"** (current baseline) | Very low (dead end) | High | Broken | \$0 | None | **Reject** |
| **B. Zero-Backend Handoff** (`navigator.share` → WhatsApp Self-Chat / Notes + Copy + Short URL) | Low–Medium (relies on self-recall) | **Highest** (zero PII, `connect-src 'none'`) | Good (clipboard/copy always works) | **\$0** | Low | **Ship in Phase 1** |
| **C. `/get` Scheduled Pickup Slip** (Pages Function + Turnstile + stateless Resend `scheduledAt`) | **Highest** (timed cue arrives on laptop inbox) | High (zero DB storage, one-shot courier) | **Excellent** (plain HTTPS POST) | \$0–\$20/mo + domain | Low | **Add in Phase 2** |
| **D. `/personality` Open-Loop Quiz + Inline Handoff** | Medium per visitor, **high total** via shares | **Highest** (client-side only, ungated) | Excellent (long-press Story card fix) | \$0 | **Highest** | **Ship in Phase 1** |
| **E. Channel-Routed Phased Hybrid** (`B + D` → add `C`) | **Highest overall** | **High** (zero-email option always visible) | **Excellent** | **\$0 Phase 1 → ~\$1/mo–\$20/mo Phase 2** | **Highest** | **Recommended** |

### 3.2 Challenging the initial brief aggressively

| Initial Hypothesis | Challenge / Pushback | Better Recommendation |
|---|---|---|
| Offer email, scheduled reminders, native share, copy, calendar, AND CWS "Add to Desktop" on `/get` | Six visible options replicate Iyengar & Lepper's 24-jam paralysis. Half of them break inside Instagram iOS `WKWebView`. | **One primary CTA per device state.** Secondary options live quietly below a dashed receipt divider. Hide `.ics` / Google Calendar inside in-app browsers altogether; keep CWS as a tiny tertiary text link. |
| "Email yourself the link" = send immediately | Immediate self-emails land on the phone lockscreen the user is *already holding* and get archived or forgotten 6 hours later. | Default to smart local-time **scheduled delivery** (`Tonight · 8 pm` before 7 pm; `Tomorrow · 9 am` after 7 pm), with a 1-tap pill for `Right now`. |
| Build an engaging intro screen for `/personality` | Every tap before Q1 bleeds cold Instagram/TikTok traffic who just tapped a bio link out of mild curiosity. | **Zero splash screen.** Render the headline + **Q1's 4 tappable answer rows directly above the fold** at 390px. |
| Send all social traffic to the homepage `/` or `/get` | Cold Reel viewers don't know they want a Chrome extension yet; high-intent YouTube viewers don't want a quiz in front of the install button. | **Route by intent:** Bio/cold discovery → `/personality`. Video descriptions/pinned replies/DMs → `/get`. Keep `/` for search, direct visitors, and brand showcase. |
| Make the quiz feel "honest and accurate" | Too accurate closes the loop. Users smile, screenshot, and never install. | Frame the result unmistakably as **`QUIZ ESTIMATE`**, playful, flattering-but-honest, *and explicitly unverified*, then offer the *"Think Chrome agrees?"* wager to verify it with real tabs. |

### 3.3 Explicitly rejected ideas

- **SMS or WhatsApp bot reminders:** Per-message cost, carrier/template compliance, phone-number collection feels deeply incompatible with a privacy-first browsing tool.
- **Mobile "browsing tracker" PWA:** iOS and Android sandboxes prohibit web apps and browsers from tracking time spent in other apps or browsers. Don't promise what the OS forbids.
- **Email-gated quiz results:** Destroys the exact trust advantage InternetReceipt owns and kills organic Story sharing overnight.
- **Forced "Open in Safari" blocking overlay:** High bounce rate in Instagram/TikTok IAB. Instead, engineer `/get` and `/personality` to *work cleanly inside the in-app browser* (HTTPS POST, copy, long-press `<img>` save), reserving browser-escape hints only for actions that truly need it.

### 3.4 Brutal self-critique: 5 ways this strategy could fail

1. **Resend free-tier 100/day hard cap trips during a viral Reel.**  
   *Mitigation:* Never show an ugly 500 error. On HTTP 429 or daily-cap exhaustion, `/api/remind` returns `{ fallback: 'share' }`, the UI gracefully slides up a calm receipt note (*"Our courier hit today's free limit. Copy or share your slip instead."*), and you receive one daily-cap alert so you can flip to Resend Pro (\$20/mo) or SES immediately.
2. **Privacy-brand cognitive dissonance.** A privacy-maximalist *"No account. Works offline."* product asking for an email address can trigger suspicion if framed poorly.  
   *Mitigation:* Keep email strictly optional, put *"Sent once. Never stored. No mailing list."* directly beneath the button, never store raw email addresses anywhere (salted daily SHA-256 hash only for rate limiting), and always keep **Share / Copy** one tap away with zero email required.
3. **Cold-domain email deliverability.** A brand-new domain sending transactional mail can land in Gmail Promotions or Spam.  
   *Mitigation:* Plain-text-first HTML receipt with zero tracking pixels, zero external images, strict SPF/DKIM/DMARC, single clean link, conversational sender (`InternetReceipt <slip@yourdomain>`), and send a small warm-up batch across Gmail/Outlook/iCloud before any major creator drop.
4. **Quiz-to-install decay.** People love the quiz, laugh, share, and install rate sits below 1%.  
   *Mitigation:* Measure `quiz_complete → slip_submit / cws_click → GA4 install`. If the post-quiz install ratio lags badly after the first 2,000 completions, tighten the contrast between *quiz guess* and *real receipt* (e.g., show a tiny blurred preview of what a real 3-hour receipt reveals vs. the quiz card) and test Experiment #2.
5. **Dark-funnel undercounting.** Users remember the brand name, Google `"InternetReceipt Chrome"` on their laptop later, and install without clicking the tracked link.  
   *Mitigation:* Track total CWS installs alongside GA4 UTM-attributed installs weekly (Section 7.2) so you don't kill a high-performing Instagram Reel that is driving unattributed search installs.

---

## 4. Recommended Screen-by-Screen Consumer Experience

### 4.1 Channel-to-route architecture

```mermaid
flowchart TD
  IG["Instagram / TikTok Bio & Stories"] --> P["/personality (Zero-Splash Quiz)"]
  YT["YouTube Desc, Pinned Replies & X Links"] --> G["/get (Device-Aware Pickup Slip)"]
  SEO["Google / Direct"] --> H["/ (Existing Homepage + Surgical Bridges)"]

  P --> R["Result Receipt: QUIZ ESTIMATE"]
  R --> S["1080x1920 Story Card + ?from=id Referral"]
  S -. "Organic peer loop" .-> P
  R --> B["Bet Against Yourself: 'Think Chrome agrees?'"]

  B --> |"Mobile"| G_M["Inline Pickup Slip (guess=id)"]
  B --> |"Desktop Chromium"| CWS["Chrome Web Store (+ UTMs)"]

  H --> |"Desktop Chromium"| CWS
  H --> |"Mobile / Non-Chromium"| G
  H --> |"Personalities link"| P

  G --> |"Desktop Chromium"| CWS
  G --> |"Desktop Safari/Firefox"| COPY["Copy link for Chrome"]
  G --> |"Mobile (Phase 2)"| SLIP["Scheduled Email Receipt (Tonight 8pm / Tomorrow 9am / Now)"]
  G --> |"Mobile (Phase 1)"| SHARE["Native Share / Copy Short URL"]

  SLIP --> |"Arrives on laptop"| GO["/go?m=email_tonight&g=id"]
  GO --> |"Desktop Chromium"| CWS
  GO --> |"Still on mobile"| WAIT["Leave unread until laptop"]
```

---

### 4.2 Route 1: `/get`, The Pickup Slip

#### State 1A: Desktop Chromium (Chrome, Brave, Arc, Edge, Vivaldi)

```text
+---------------------------------------------------------------+
|  [icon] InternetReceipt              How it works  Privacy    |
+---------------------------------------------------------------+
|                                                               |
|            Your laptop is ready.                              |
|            One click to add InternetReceipt to Chrome.        |
|                                                               |
|     +---------------------------------------------------+     |
|     |  [chrome]  Add to Chrome for free                   |     |  <- Lime primary, hard shadow
|     +---------------------------------------------------+     |
|     [lock] Free · Works offline · No account                  |
|                                                               |
|     - - - - - - - - - - - - - - - - - - - - - - - - - - -     |
|     BEFORE YOU CLICK INSTALL                                  |
|     Chrome will say "Read your browsing history."             |
|     We never read past history or incognito. Tracking stays   |
|     OFF until you click Start tracking.                       |
|     First personality unlocks after 30 min & 3 sites.         |
|     - - - - - - - - - - - - - - - - - - - - - - - - - - -     |
|     (If ?guess=owl): Testing prediction: The Night Owl        |
|                                                               |
+---------------------------------------------------------------+
```

#### State 1B: Desktop Non-Chromium (Safari, Firefox)

Same calm single-column layout:
- Headline: **`Built for Chrome.`** (subline: *"Also runs on Arc, Brave, Edge, and Vivaldi."*)
- Primary lime button: **`Copy link for Chrome`** → flips to **`Copied ✓ Paste into Chrome`**
- Secondary text links: `View Chrome Web Store listing ↗` · `Get Chrome ↗`
- Same 3-line privacy receipt strip underneath.

#### State 1C: Mobile (390px, Instagram/TikTok/X/YT IAB & Standard Mobile Browser)

```text
+------------------------------------+
| [icon] InternetReceipt        Quiz |
+------------------------------------+
|                                    |
|  Save this for                     |
|  your laptop.                      |
|  Chrome extensions can't run on    |
|  phones. We'll remind you once     |
|  you're at your desk.              |
|                                    |
|  +------------------------------+  |
|  | InternetReceipt              |  |  <- Crisp paper card
|  | PICKUP SLIP  ·  DESKTOP      |  |     (serrated bottom edge)
|  | - - - - - - - - - - - - - -  |  |
|  | (If ?guess=owl)              |  |
|  | Bet: The Night Owl           |  |
|  | - - - - - - - - - - - - - -  |  |
|  | WHEN SHOULD IT ARRIVE?       |  |
|  | [Tonight · 8pm*] [Tmrw · 9a] |  |  <- Smart local default
|  |                  [Right now] |  |
|  |                              |  |
|  | [ you@example.com          ] |  |
|  |                              |  |
|  | +--------------------------+ |  |
|  | | Print pickup slip        | |  |  <- Single lime primary
|  | +--------------------------+ |  |
|  | Sent once. Never stored.     |  |
|  | No mailing list.             |  |
|  | \/\/\/\/\/\/\/\/\/\/\/\/\/\/ |  |
|  +------------------------------+  |
|                                    |
|  - - - - - OR NO EMAIL - - - - -   |
|  [ Send via Share / Notes  ↗ ]     |  <- Uses navigator.share
|  [ Copy link ]                     |  <- Always works in IAB
|  (Non-IAB only): Add to calendar   |  <- Hidden inside IG/TT IAB
|  (Mobile Chrome only): Hint about  |
|    Share → Send to your devices    |
|                                    |
|  Just browsing? Chrome Web Store ↗ |  <- Quiet tertiary escape
+------------------------------------+
```

- **Phase 1 (Zero-Backend) adaptation:** Before Phase 2 email infrastructure goes live, the paper card swaps the email input for a single lime **`Send to myself`** button (triggers native `navigator.share` with a pre-written laptop note + short URL, falling back to `Copy link` immediately if `navigator.share` is unavailable), plus the spoken URL cue: *"Or type `internetreceipt.app/get` in Chrome."*

#### Confirmation State ("Pickup Slip Printed")

```text
+------------------------------------+
|  +------------------------------+  |
|  |       [PRINTED]  (red stamp) |  |  <- Subtle ink stamp anim
|  | Pickup slip queued.          |  |
|  | - - - - - - - - - - - - - -  |  |
|  | Arrival ..... Tonight 8:00pm |  |
|  | Destination ... y***@ex..com |  |  <- Masked locally; never
|  | Cost .................. Free |  |     echoed back from DB
|  | Emails stored ........... 0  |  |
|  | - - - - - - - - - - - - - -  |  |
|  | Handed to our courier and    |  |
|  | erased from this page.       |  |
|  | \/\/\/\/\/\/\/\/\/\/\/\/\/\/ |  |
|  +------------------------------+  |
|                                    |
|  Got 15 seconds?                   |
|  Guess your browsing personality ↗ |  <- Natural bridge to /personality
+------------------------------------+
```

#### The Scheduled Email Receipt (Plain-Text-First HTML, Zero Tracking Pixels)

**Subject (no quiz):** `Your InternetReceipt pickup slip`  
**Subject (from quiz, e.g. Owl):** `Are you really The Night Owl? Your laptop link`

```text
------------------------------------------
InternetReceipt
DESKTOP PICKUP SLIP
------------------------------------------
You asked us to drop this off when you're
back on your laptop.

(If from quiz):
Your quiz guess: THE NIGHT OWL
Let's see if 30 minutes of real tabs agree.

  [  Open in Chrome Web Store →  ]
  (links to /go?m=email_tonight&g=owl)

------------------------------------------
What Chrome will show:
"Read your browsing history." That's just
the browser warning for the tabs API.
We never read past history or incognito,
and tracking stays OFF until you click
"Start tracking."
------------------------------------------
One email. No list. Nothing stored.
Wrong link or still on your phone?
Leave this unread until you're at a desk.
```

#### Smart `/go` Return Route
- Query params: `/go?m=<medium>&g=<optional CharacterId>&s=<optional source>`.
- **Desktop Chromium:** Logs anonymous aggregate return count (no IP/email/cookie) and `302` redirects immediately to `chromeStoreUrl` with exact UTMs:
  `?utm_source=pickup_slip&utm_medium=email_tonight&utm_campaign=quiz_owl` (or `direct_get` when no quiz guess).
- **Mobile or Non-Chromium Desktop:** Intercepts cleanly with a 1-card paper screen (*"Still on your phone? Leave this email unread until you open your laptop."* + `Copy link for Chrome`). Never drops a mobile user into a dead Chrome Web Store tab.

---

### 4.3 Route 2: `/personality`, The 15-Second Tab Audit

#### Screen 2A: Zero-Splash Opening Hook (Q1 directly above the fold on 390px)

```text
+------------------------------------+
| [icon] InternetReceipt     01 / 04 |
+------------------------------------+
| (If ?from=collector):              |
| [ Your friend got The Tab Collector|
|   What are you?                  ] |  <- Compact lime badge
|                                    |
|  Which internet                    |
|  creature are you?                 |
|  4 honest questions. No email.     |
|                                    |
|  --------------------------------  |
|  Q1 · TABS OPEN RIGHT NOW          |
|                                    |
|  +------------------------------+  |
|  | 1–3. I close things like an  |  |  <- >=48px touch target;
|  |      adult.                  |  |     tap advances instantly
|  +------------------------------+  |     (no "Next" button!)
|  +------------------------------+  |
|  | 5–10. Mostly my usual        |  |
|  |       comfort spots.         |  |
|  +------------------------------+  |
|  +------------------------------+  |
|  | 15–25. One link kept leading |  |
|  |        to another.           |  |
|  +------------------------------+  |
|  +------------------------------+  |
|  | Just favicons. Half are from |  |
|  | last night.                  |  |
|  +------------------------------+  |
|                                    |
|  - - - LIVE RECEIPT TAPE - - - -   |  <- Prints 1 short line
|  (empty until first tap)           |     per answer (IKEA effect)
+------------------------------------+
```

#### Complete 4-Question Copy & 4-Axis Vector Scoring Model `[Verified mathematically]`

**Why we redesigned the scoring system (instead of deleting two questions):** Naive 2-trait point tables across 4 questions × 8 archetypes produce ~30% raw ties and dump undecided visitors onto whichever archetype sits first in a precedence list. Instead, every answer maps directly onto the **four real behavioral axes InternetReceipt tracks in `src/samples.ts`**: `[tabs, focus, variety, night]`.

- `tabs`: `-2` (1–3 closed) ↔ `+2` (40+ favicons)
- `focus`: `-2` (rapid tab flipping) ↔ `+2` (long uninterrupted lock-in)
- `variety`: `-2` (same comfort regulars) ↔ `+2` (brand-new domains / curiosity links)
- `night`: `-2` (lid shut early) ↔ `+2` (10 pm–5 am late-night gravity)

**The 8 Personality Prototypes (mirroring `src/samples.ts`):**

| Character ID | `[tabs, focus, variety, night]` | Telemetry Anchor (`src/samples.ts`) |
|---|---|---|
| `collector` | `[ 2.0, -0.5,  0.4,  0.2]` | 47 tabs opened |
| `owl` | `[ 0.1,  0.2, -0.1,  2.0]` | 2 of 3 hours 10 pm–5 am (longest 52m) |
| `rabbit` | `[ 0.3,  1.6,  1.6,  0.4]` | 75% on one curiosity site (Wikipedia) |
| `regular` | `[-0.3, -0.3, -2.0,  0.1]` | 18 of 30 visits to same comfort site |
| `diver` | `[-0.5,  2.0, -0.4, -0.3]` | 56m uninterrupted single-tab stretch |
| `explorer` | `[ 0.4, -0.6,  2.0, -0.5]` | 10 unique sites in 12 visits |
| `surfer` | `[ 0.3, -2.0,  0.4,  0.2]` | 36 visits across 6 sites in 2h |
| `minimalist` | `[-2.0,  0.4, -0.6, -0.7]` | 3 sites, 5 tabs, 90m done |

**The 4 Questions (each option uses clean zero-sum integers; sum across all 16 options = `[0, 0, 0, 0]`):**

| Q | Prompt & Short Tape Label | A | B | C | D |
|---|---|---|---|---|---|
| **Q1** | **How many tabs are open on your laptop right now?** *(Tape: `TABS`)* | `1–3. I close things like an adult.` *(short: `1–3 tabs`)* → `[-2, 1, -1, -1]` | `5–10. Mostly my usual comfort spots.` *(short: `5–10 tabs`)* → `[-1, 0, -2, 0]` | `15–25. One link kept leading to another.` *(short: `15–25 tabs`)* → `[1, 0, 2, 0]` | `Just favicons. Half are from last night.` *(short: `Favicons only`)* → `[2, -1, 1, 1]` |
| **Q2** | **Someone watches your screen for an hour. What do they see?** *(Tape: `HOUR`)* | `One tab, locked in, zero switching.` *(short: `1 tab locked`)* → `[-1, 2, -1, 0]` | `Twelve links deep into a 1978 footnote.` *(short: `1978 spiral`)* → `[0, 2, 2, 1]` | `Flicking between video, chat, and music.` *(short: `Rapid flip`)* → `[1, -2, 0, 0]` | `Ten brand-new websites, zero repeats.` *(short: `10 new sites`)* → `[0, -2, 2, -1]` |
| **Q3** | **It’s 11:45 pm. You open Chrome for “one quick thing.”** *(Tape: `11:45PM`)* | `Lid shut by 11:50 pm. Peacefully asleep.` *(short: `Shut 11:50p`)* → `[-2, 1, -1, -2]` | `I check the exact site I closed 90s ago.` *(short: `90s reflex`)* → `[0, -1, -2, 0]` | `I save five tabs for tomorrow-me to read.` *(short: `+5 for tmrw`)* → `[2, -1, 1, 0]` | `Suddenly it’s 2:10 am and the room is blue.` *(short: `2:10 am`)* → `[0, 1, 0, 2]` |
| **Q4** | **Chrome wants to restart for an update. Instant reaction?** *(Tape: `UPDATE`)* | `Panic. Those 30 tabs are my active memory.` *(short: `Tab panic`)* → `[2, 0, 0, 0]` | `Not at 1:30 am. I’m finally awake.` *(short: `Not at 1:30a`)* → `[0, 1, 0, 2]` | `Sure. I’ll just reopen my usual 3 sites.` *(short: `Reopen 3`)* → `[-1, 1, -2, -1]` | `Clean slate! Fresh room to bounce around.` *(short: `Clean slate`)* → `[-1, -2, 1, -1]` |

**Scoring Algorithm:**
1. Sum the 4 chosen option vectors into user vector `v = [tabs, focus, variety, night]`.
2. For each personality `id`, compute the unit-normalized dot product: `score(id) = dot(v, PROFILES[id] / ||PROFILES[id]||)` (mathematically rank-identical to cosine similarity against `PROFILES[id]`).
3. Pick the highest `score(id)` (deterministic fallback tie-break: extension precedence `collector > owl > rabbit > regular > diver > explorer > surfer > minimalist`, never triggered across any of the 256 combinations).
4. **No fake precision:** The receipt footer omits pseudo-scientific `% match` numbers (per Section 5.1) and renders `Predicted by quiz · Not real browsing data` cleanly below the 4 personalized receipt lines (`TABS`, `HOUR`, `11:45PM`, `UPDATE`).

**Exhaustive 256-Combination Audit (`4^4 = 256` combinations verified with Node):**
- **Axis sums across all 16 options:** `[0, 0, 0, 0]` (zero structural drift on every axis).
- **Exact ties:** **`0 / 256` (`0.00%`)**; near-ties (`margin < 0.05`): only **`4 / 256` (`1.56%`)**.
- **Degenerate zero vectors:** **`0 / 256`**; negative/weak winners: **`0 / 256`** (minimum winning cosine across all 256 combinations is **`0.495`**).
- **Absurdity invariants:** **`0 / 256`** (`1–3 tabs` + `Shut 11:50p` never yields `collector` or `owl`; `2:10 am` + `Not at 1:30a` never yields `minimalist`; `Favicons only` + `Tab panic` never yields `minimalist`).
- **Canonical + nuanced persona validation:** **`16 / 16` pass** (all 8 pure personas + all 8 nuanced variants).
- **Reachability & Distribution (all 8 archetypes cleanly reachable):**
  - `collector`: **43 (16.8%)** · `minimalist`: **42 (16.4%)** · `diver`: **36 (14.1%)** · `surfer`: **31 (12.1%)** · `regular`: **28 (10.9%)** · `explorer`: **27 (10.5%)** · `owl`: **26 (10.2%)** · `rabbit`: **23 (9.0%)**.
- **Honest bias & trade-off note:** `collector` (16.8%) and `minimalist` (16.4%) occupy slightly wider cones than `rabbit` (9.0%) because single-axis tab-count extremes are easier to hit cleanly than compound curiosity-spiral diagonals (`+focus`, `+variety`, `+night`). The `night` axis carries slightly lower raw squared-energy (`18` vs. `26–30`) intentionally so daytime respondents aren't misclassified as Night Owls unless they actually select late-night signals.

#### Screen 2B: Result Receipt, Share Card & Open-Loop Bridge

```text
+------------------------------------+
| [icon] InternetReceipt      Retake |
+------------------------------------+
|  +------------------------------+  |
|  | InternetReceipt              |  |
|  | QUIZ ESTIMATE · NOT REAL DATA|  |  <- Mandatory honesty label
|  | - - - - - - - - - - - - - -  |  |
|  |     [ owl-original.png ]     |  |  <- Swaps live with stock
|  |       "I'm going to bed      |  |
|  |            early."           |  |
|  |                              |  |
|  |  [   THE NIGHT OWL   ]       |  |  <- Lime stamp
|  |  You promise 11:50 pm and    |  |
|  |  somehow watch the room turn |  |
|  |  blue. Quiet hours hit hard. |  |
|  | - - - - - - - - - - - - - -  |  |
|  | Tabs ....... Favicons only   |  |  <- Personalized from Q1–Q4
|  | Hour ....... 1978 spiral     |  |
|  | 11:45 pm ... 2:10 am         |  |
|  | Update ..... Not at 1:30a    |  |
|  | - - - - - - - - - - - - - -  |  |
|  | (If ?from=collector):        |  |
|  | PAIR MATCH · You + Collector |  |
|  | 64 open tabs at 2:14 am and  |  |
|  | nobody is going to sleep.    |  |
|  | - - - - - - - - - - - - - -  |  |
|  | Predicted by quiz            |  |
|  | \/\/\/\/\/\/\/\/\/\/\/\/\/\/ |  |
|  +------------------------------+  |
|                                    |
|  Paper: [Original*] [Midnight]     |  <- Reuses public/assets/*-{stock}.png
|         [Terminal]                 |
|                                    |
|  +------------------------------+  |
|  | [share] Share result card    |  |  <- 1080x1920 Story PNG default
|  +------------------------------+  |     (iOS IAB: long-press <img> sheet!)
|  [ Challenge a friend  ↗ ]         |  <- Copies ?from=owl referral link
|                                    |
|  - - - - - PROVE IT - - - - - - -  |
|                                    |
|  Think Chrome agrees?              |
|  You guessed The Night Owl. Let's  |
|  see what 30 minutes of real tabs  |
|  actually print.                   |
|  (Mobile: inline Pickup Slip here  |
|   with Tonight 8pm / Tmrw / Now!)  |
|  (Desktop Chrome: Add to Chrome)   |
+------------------------------------+
```

**Instagram iOS `WKWebView` Safe Card Export:**
- Generate the 1080px canvas PNG via the same `Geist` / `Geist Mono` renderer pattern in `src/print.ts`, stamping **`QUIZ ESTIMATE · internetreceipt.app/personality`** at the bottom edge so even linkless Instagram Story screenshots carry attribution.
- Tapping **`Share result card`**:
  1. If `navigator.canShare?.({ files: [file] })` is true **and** not flagged as Instagram iOS IAB → open native share sheet directly with the PNG file + short caption + `?from=<id>` URL.
  2. Otherwise (including Instagram iOS `WKWebView`) → open a clean full-bleed modal displaying `<img src={dataUrl}>` with calm caption: **`Long-press your receipt → Save to Photos`**, plus a 1-tap `Copy caption & link` pill underneath. *Never* rely on `<a download>` in iOS IAB.
- **Pair-Match Table:** Static unordered pairs with replacement = $\binom{8+1}{2} = 36$ crisp 1-line verdicts stored client-side (~2.5KB, zero PII).

---

### 4.4 Route 3: Existing Homepage (`/`), Surgical Upgrades Only

Preserve the homepage layout, copy cadence, printer animation, and visual identity intact. Apply only **four surgical edits**:

1. **Device-aware install buttons** (`src/App.tsx:210-213, 241-244`):
   - Desktop Chromium → keep direct `Add to Chrome` pointing to `chromeStoreUrl` with UTMs (`utm_source=website&utm_medium=home_header` or `home_final`).
   - Mobile & Desktop Non-Chromium → point to `/get` labeled **`Get for desktop`** (header) and **`Save for desktop`** (final band).
2. **One quiet link in Personalities** (`src/App.tsx:88-95`): Below the intro copy, add **`Take the 15-second quiz ↗`** → `/personality`.
3. **Peak-intent bridges inside demos** (`src/Editor.tsx:217-229`, `src/Wrapped.tsx:112-142`):
   - Below `Save sample PNG` in the Share Editor: subtle link **`Want to print your real day? →`** (CWS on desktop Chrome / `/get` on mobile).
   - Scene 4 of Weekly Wrapped: quiet secondary link below the mini receipt: **`See your real week →`**.
4. **Fix `Editor.tsx` PNG saving in Instagram iOS IAB:** Reuse the same `navigator.share` / long-press `<img>` sheet helper from `/personality`.

**Explicit "Do Not Touch" guardrails:** No sticky mobile bottom bar, no exit-intent popup, no email input on `/`, no changes to hero headline or printer illustration, no changes to `src/policy.html`.

---

## 5. Proposed Copy, Visual Hierarchy & Interaction Design

### 5.1 Brand voice rules

| Do (matches existing repo) | Don't (breaks trust & taste) |
|---|---|
| Dry, observant, concise (*"Your internet, itemized."*, *"Lost a tab?"*) | Hype, exclamation marks, growth-bro copy (*"Unlock your TRUE browsing superpower!"*) |
| Honest about estimates and limits (*"Quiz estimate · Not real data"*) | Fake precision (*"94.7% scientific match"*) |
| Receipt/print metaphors used sparingly (*"Pickup slip"*, *"Printed"*) | Over-themed gimmicks on every button or sentence |
| Calm permission honesty (*"Sent once. Never stored. No mailing list."*) | Dark-pattern guilt (*"No thanks, I hate knowing where my time goes"*) |
| Reassuring, zero-pressure CTAs (*"Save this for your laptop."*) | False urgency (*"Offer expires tonight!"*, *"Only 3 spots!"*) |

### 5.2 Complete production copy deck

#### `/get`
- **Desktop Chromium headline:** `Your laptop is ready.` / Sub: `One click to add InternetReceipt to Chrome.` / Primary: `Add to Chrome for free`
- **Desktop Chromium pre-inoculation:** `Chrome will ask to “Read your browsing history.” We never read past history or incognito, and tracking stays off until you click Start tracking. Your first personality appears after 30 minutes and 3 sites.`
- **Desktop Non-Chromium headline:** `Built for Chrome.` / Sub: `Also runs on Arc, Brave, Edge, and Vivaldi.` / Primary: `Copy link for Chrome` → `Copied. Paste in Chrome`
- **Mobile headline:** `Save this for your laptop.` / Sub: `Chrome extensions can’t run on phones. We’ll remind you once you’re at your desk.`
- **Timing pills:** `Tonight · 8 pm` · `Tomorrow · 9 am` · `Right now`
- **Email placeholder:** `you@example.com` · **Primary button:** `Print pickup slip`
- **Trust line:** `Sent once. Never stored. No mailing list.`
- **Phase 1 zero-backend primary button:** `Send to myself` (pre-filled share text: `Install InternetReceipt on Chrome when you're at your laptop: https://internetreceipt.app/get`)
- **Confirmation heading:** `Pickup slip queued.` / Sub: `Handed to our courier and erased from this page.`
- **Daily-cap fallback (HTTP 429):** `Today’s email courier is full. Use Share or Copy below. Same laptop link, zero wait.`
- **Rate-limit copy:** `That inbox already got two slips today. Check spam, or copy the link below.`
- **Tertiary escape:** `Just browsing? View Chrome Web Store listing ↗`

#### `/personality`
- **Headline:** `Which internet creature are you?` / Sub: `4 honest questions. 15 seconds. No email.`
- **Friend referral badge (`?from=<id>`):** `Your friend got {Character Title} · What are you?`
- **8 Quiz-Estimate Verdicts** *(paired with existing `characters[id].title` & `caption` in `src/characters.ts`)*:
  - **The Tab Collector:** `You keep tabs like backup plans. Closing one feels like losing a future version of yourself.`
  - **The Night Owl:** `You promise an early night and somehow watch the bedroom turn blue. The quiet hours own you.`
  - **The Rabbit Holer:** `One innocent question turns into a 1978 footnote and a map of a town you’ll never visit.`
  - **The Regular:** `Thirty websites out there, and you still visit the same three like a neighborhood café.`
  - **The Deep Diver:** `When the tab is right, the clock disappears. Zero switching until the thing is actually done.`
  - **The Explorer:** `Every link is a doorway. You rarely land on the same page twice in the same afternoon.`
  - **The Channel Surfer:** `Six tabs, constant motion, always half a second away from seeing what else is on.`
  - **The Minimalist:** `Rare sighting. You open the tab, finish the job, and close the lid without looking back.`
- **Sample Pair-Match lines (subset of full 36-pair static client table):**
  - `collector + owl`: `64 open tabs at 2:14 am and nobody is sleeping.`
  - `collector + minimalist`: `One keeps the evidence; the other deletes the crime scene.`
  - `owl + rabbit`: `Peak productivity happens at 1:40 am on a topic neither of you needed.`
  - `regular + surfer`: `Same three comfort tabs, flipped at twice the legal speed.`
  - `diver + explorer`: `One brings focus. The other brings twenty shiny detours.`
  - Same-pair (`id + id`, e.g., `collector + collector`): `Double trouble. Neither of you has seen the edge of your tab bar since 2024.`
- **Share card caption:** `I got {Title} on the InternetReceipt tab audit (quiz estimate). What are you?`
- **Open-loop bridge:** `Think Chrome agrees?` / Sub: `You guessed {Title}. See what 30 minutes of real tabs actually print.`

### 5.3 Visual hierarchy, motion, accessibility & performance

- **Reuse exact repo tokens:** `--canvas: #f7f5ed`, `--ink: #171717`, `--lime: #ddf568`, `--quiet: #625f57`, `Geist` display/body, `Geist Mono` tabular receipt metadata, `.primary` lime button with `0 3px 0 var(--ink)` hard shadow.
- **Visual distinction between real/sample vs. quiz:** Real homepage samples keep `"Fictional sample"`; quiz outputs always stamp **`QUIZ ESTIMATE`** in monospace above the fold and **`Predicted by quiz · Not real data`** at the bottom.
- **Motion:** Brief thermal print feed on quiz result reveal and receipt-stub stamp animation on `/get` confirmation, reusing existing `ink` / `feed` / `stamp-print` CSS keyframes. Fully disabled under `@media (prefers-reduced-motion: reduce), (forced-colors: active)`.
- **Accessibility:** Minimum `44–48px` tap targets on all quiz rows, timing pills, and buttons; `aria-live="polite"` step & confirmation announcements; full keyboard arrow/enter navigation; high-contrast focus outlines (`#2455bf`, matching `src/styles.css:88-91`); semantic `<fieldset>` / `role="radiogroup"` on timing chips.
- **Performance:** Code-split `/get` and `/personality` via `lazy()` (or dedicated Vite entry chunks) so the homepage JS payload does not grow beyond a tiny device-detection helper (<1KB). Keep `/privacy` and `/support` strictly **zero-JS** (`prerender.mjs:84`).

---

## 6. Technical Feasibility, Infrastructure, Security, Privacy & Costs

### 6.1 Static + edge architecture (stays in this exact repo)

- **`prerender.mjs` extension:** Add `/get` and `/personality` to the `pages` array with dedicated `<title>`, meta descriptions, and OG/Twitter image cards (so links shared on X, Discord, WhatsApp, and iMessage unfurl cleanly!). Keep the hydration `<script type="module">` on `/`, `/get`, and `/personality`; continue stripping it from `/privacy`, `/support`, and `/404`.
- **Cloudflare Pages Functions (Phase 2. zero separate server):**
  - `functions/api/remind.ts` validates Turnstile token, checks salted-hash KV rate limits, maps `guess` through strict `CharacterId` allowlist and `timing` through `{ tonight, tomorrow, now }` enum, constructs immutable receipt email server-side, calls Resend API with `scheduledAt`, discards email immediately after handoff, returns `{ ok, scheduledFor }` (or `{ ok: false, fallback: 'share' }` on 429).
  - `functions/go.ts` reads `User-Agent` (Desktop Chromium vs. Mobile/Other), increments optional anonymous aggregate counter, and issues `302` redirect to `chromeStoreUrl` with UTMs or renders a clean mobile hold page.
  - `functions/api/e.ts` is an optional anonymous event collector writing allowlisted keys to **Workers Analytics Engine** (100k writes/day free).
- **Per-path CSP in `public/_headers`:** Preserve the strict `connect-src 'none'` guarantee on `/`, `/privacy`, and `/support`! Scope looser `connect-src 'self' https://challenges.cloudflare.com` (and Turnstile script source) **strictly** to `/get` and `/personality`.

### 6.2 Custom domain prerequisite `[Verified external]`

You **cannot** send SPF/DKIM/DMARC-authenticated email from `internetreceipt.pages.dev` because you do not control DNS on Cloudflare's `pages.dev` apex.
- **Cost:** Register a short, memorable custom domain via **Cloudflare Registrar** (wholesale pricing, typically ~**\$10–\$15/year** for `.app`/`.com`, no markup), e.g., `internetreceipt.app` or `getreceipt.app` (also fixes spoken recall on Reels/YouTube!).
- **Critical DNS gotcha:** When adding Resend verification CNAME records in Cloudflare DNS, set proxy status to **DNS only (gray cloud)**. Orange-cloud proxying breaks DKIM/domain verification.

### 6.3 Email provider & infrastructure cost matrix `[Verified external]`

| Option | Free Tier | Scheduling Support | Monthly Cost @ 1k / 10k / 50k slips | Trade-Offs |
|---|---|---|---|---|
| **Zero-Backend Share/Copy (Phase 1)** | Unlimited | N/A (manual) | **\$0 / \$0 / \$0** | Best privacy & launch speed; lower timed recall than scheduled email. |
| **Resend** *(Recommended Phase 2)* | **3,000/mo, 100/day hard cap**, up to 3 custom domains | **Native `scheduledAt` (up to 30 days) on Free tier** | **\$0** (≤100/day) / **\$20** / **\$20** (Pro: 50k/mo) | Zero queue infra needed; hardest bottleneck is the **100/day free cap** on viral spikes. |
| **Brevo** | 300/day (~9k/mo) | Supports scheduling | **\$0** / **\$9** (Starter 5k+) / varies | Higher free daily cap than Resend, but free emails carry a **Brevo logo footer** (clashes with receipt craft). |
| **Cloudflare Email Sending** | Free only to verified addresses | Needs Workflows / Queues + D1 | **\$5** (Workers Paid incl. 3k) / **\$7.45** / **\$21.45** | Keeps everything in Cloudflare, but adds scheduling queue complexity and requires Workers Paid (\$5/mo). |
| **Amazon SES** | General AWS credits only (new accts) | Needs Queue / D1 / EventBridge | **~\$0.10–\$0.16/1k** (+ \$5 Workers) | Cheapest at massive scale, highest ops friction (IAM, bounce/complaint SNS). |
| **Postmark** | 100/mo | Via custom queue | **\$15** / **\$15** (10k) / higher | Elite deliverability, but free cap (100/mo) is too tight for launch day. |

**Viral spike playbook (Resend Free):** Pair Resend Free with the automatic HTTP 429 → `{ fallback: 'share' }` UI path on day one. Upgrade to Resend Pro (\$20/mo) only on the day a video actually crosses ~70 slips/day, zero premature SaaS spend.

### 6.4 Five-layer abuse prevention & zero-storage privacy

1. **Cloudflare Turnstile (Free, unlimited, zero-PII):** Invisible/Managed widget prevents scripted email bombing without CAPTCHA puzzles.
2. **Salted daily recipient hash in Cloudflare KV (24h TTL):** Store only `SHA-256(normalizedEmail + dailyRotatingSecret)` → counter (max **2 slips/recipient/day**). Blocks harassment bombing while storing **zero raw email addresses**.
3. **Salted IP hash rate limit (1h / 24h TTL):** Max **3/hr** and **6/day** per salted IP hash.
4. **Strict immutable server template:** Accept only `{ email, timing, guess, turnstileToken }`. Reject freeform text fields completely to make it impossible to abuse `/api/remind` as a phishing or spam relay.
5. **Hygiene checks:** Strict RFC syntax check, reject role accounts (`abuse@`, `postmaster@`, `noreply@`), optional compact disposable-domain denylist, and zero retry loops on hard bounces.

> **Important transparency note on retention:** Resend itself retains transactional API logs/metadata temporarily per its account retention settings (and queues scheduled emails until delivery). The exact website promise should read: *"Sent once. We don’t store your email or add you to a list. Our email courier holds the address only to deliver this message per its retention policy."*

### 6.5 Privacy policy impact

- Keep **`src/policy.html` completely unchanged**. It continues to describe the offline, zero-network Chrome extension exclusively.
- Update only the website `<aside>` in `src/Pages.tsx:20-23` when Phase 2 launches:
  > *"This website is hosted on Cloudflare Pages. Interactive samples and the personality quiz run locally in your browser. If you request an optional laptop reminder email, your address is passed once to our email courier solely to deliver that message and is never saved to a database or mailing list. We record cookie-free aggregate page and button counts with no IP addresses, cross-site tracking, or personal identifiers."*

---

## 7. Privacy-Conscious Funnel Measurement & Experiments

### 7.1 Four-layer measurement (never confusing clicks with installs)

| Layer | What It Measures | Tool & Cost | Personal Data Collected |
|---|---|---|---|
| **1. Website micro-conversions** | `page_view`, `quiz_q1`, `quiz_complete`, `card_save`, `friend_share`, `slip_submit`, `slip_fallback`, `native_share`, `copy_link`, `cws_click` | **Cloudflare Workers Analytics Engine** (100k writes/day free) via `/api/e` | **None**, no cookies, no IP, no user ID, no session fingerprint. Only allowlisted event name, route, coarse device class (`ig_ios`, `ig_android`, `tt_iab`, `mob_safari`, `mob_chrome`, `desk_chromium`, `desk_other`), `guess` ID, and `timing` pill. |
| **2. Cross-device handoff return** | How many scheduled/shared slips actually get reopened on a **Desktop Chromium** browser | `/go` edge route logging return counts + passing `utm_*` to CWS | **None** (coarse medium + optional `CharacterId` only). |
| **3. Actual installations** | Real store-listing views (`view_item`) → accepted Chrome installs (`install`) segmented by `utm_source` / `utm_medium` / `utm_campaign` | **Official CWS Developer Dashboard → GA4 opt-in** (runs exclusively on Google's CWS domain; zero scripts on site or extension; 2-mo retention) `[Verified external]` | Handled by Google on CWS; zero site/extension telemetry added. |
| **4. True activation proxies** | Did installers keep it past Day 1 & actually use it? | CWS Dashboard **Weekly Active Users**, **Day-1 uninstall rate**, CWS review themes, organic real-receipt social tags | Aggregate counts only to preserve the extension's zero-network promise. |

**Standardized UTM convention:**
- Direct homepage header/footer: `utm_source=website&utm_medium=home_header|home_final&utm_campaign=direct`
- Direct `/get` desktop: `utm_source=get&utm_medium=desktop_chromium&utm_campaign=<direct|quiz_id>`
- Scheduled pickup slip: `utm_source=pickup_slip&utm_medium=<email_tonight|email_tomorrow|email_now>&utm_campaign=<direct|quiz_id>`
- Phase 1 share/copy: `utm_source=handoff&utm_medium=<native_share|copy_link>&utm_campaign=<direct|quiz_id>`

### 7.2 Accounting for blind spots

- **Dark funnel:** Some users see a Reel or finish the quiz, never save a link, and search `"InternetReceipt Chrome"` manually on their laptop later.
- **Ad-blocker loss on CWS GA4:** Desktop Chromium users with aggressive ad/tracker blockers (~15%–30% `[Industry estimate]`) will install without firing the GA4 `install` event.
- **Weekly reconciliation:**  
  `Dark-funnel + blocked installs ≈ Total CWS Dashboard Installs − Sum(GA4 UTM-attributed installs)`  
  Track both attributed efficiency *and* total store velocity during every content push.

### 7.3 Five sequenced experiments (indie-scale traffic)

Run **one experiment at a time** (avoiding low-power multivariate soup). Only call a winner once each variant reaches meaningful volume (~500+ visits or ~100+ slips, ~1–2 weeks per push).

| # | Hypothesis | Variants | Primary Metric | Guardrail |
|---|---|---|---|---|
| **1** | Smart evening scheduling lifts actual laptop opens over immediate delivery. | **A:** Default `Tonight · 8 pm` (or `Tomorrow · 9 am`) vs. **B:** Default `Right now` | Desktop CWS `install` per 100 submitted slips | Email submission rate doesn't crater |
| **2** | Framing the quiz-to-install ask as a *bet* beats a utility promise. | **A:** *"Think Chrome agrees?"* vs. **B:** *"Get your real daily receipts."* | `slip_submit + cws_click` per 100 quiz completions | Completion/share rate stays steady |
| **3** | Routing cold Instagram bio/Reel clicks to `/personality` outperforms `/get` once secondary shares are included. | **A:** `/personality` vs. **B:** `/get` (alternate weekly or per Reel pair) | Total attributed installs per 1,000 bio/link clicks (incl. `?from=` referrals) | Cost of attention / Day-1 uninstall rate |
| **4** | Two-line Chrome permission pre-inoculation lowers permission shock. | **A:** With *"Read your browsing history"* reassurance vs. **B:** Without | CWS `install / view_item` ratio & Day-1 uninstall rate | Email bounce / spam reports |
| **5** | Defaulting mobile result cards to `9:16 Story` drives more organic reshares than `4:5 Portrait`. | **A:** `1080×1920` Story default vs. **B:** `1080×1350` Portrait default | `card_save` + downstream `?from=` referral opens | Canvas render errors on low-end mobile |

---

## 8. Prioritised Implementation Roadmap & QA Checklist

### 8.1 Roadmap

- **Phase 0. Prerequisites & Baseline (Days 1–2, ~\$10–\$15/yr if adding email)**
  1. Enable **Google Analytics opt-in** in the Chrome Web Store Developer Dashboard (takes 2 minutes; captures real `install` events by UTM immediately).
  2. Run the physical-device baseline check (Section 8.2) on the current site inside Instagram iOS & Android to record exact current CWS mobile behavior.
  3. Optionally register a short custom domain via Cloudflare Registrar (`internetreceipt.app` / similar) to unlock both spoken recall and Phase 2 authenticated email.

- **Phase 1. Zero-Backend Launch (Week 1, \$0/mo recurring, zero PII)**
  1. Create a small shared `src/device.ts` helper (<1KB) detecting Chromium desktop, non-Chromium desktop, mobile browser, and known IABs (`Instagram`, `FBAN`, `FB_IAB`, `TikTok`, `Twitter`).
  2. Add `/get` v1 (device-aware Desktop Chromium install + Desktop non-Chromium copy + Mobile zero-backend `Send to myself` / `Copy link` + pre-inoculation card + quiet tertiary CWS link).
  3. Add `/personality` v1 (zero-splash Q1, 4-question, 4-axis vector scoring with 0/256 ties, all 8 characters, 3-stock `1080px` canvas Story card with iOS IAB long-press `<img>` fallback, `?from=` referral + 36 static pair-matches, inline handoff).
  4. Apply the 4 surgical homepage edits (device-aware buttons with UTMs, quiz link in Personalities, demo exit bridges in `Editor.tsx` & `Wrapped.tsx`, iOS IAB-safe save in `Editor.tsx`).
  5. Update `prerender.mjs` to prerender `/get` and `/personality` with dedicated OG/Twitter tags (keep `/privacy` and `/support` zero-JS).
  - *Ship and drive initial Instagram/YouTube/X posts immediately to validate quiz shareability before spending on email infra.*

- **Phase 2. Custom Domain + Scheduled Pickup Slip (Week 2, \$0/mo free tier → \$20/mo only if >100 slips/day)**
  1. Configure Resend custom domain (remember **DNS only / gray cloud** on Cloudflare CNAMEs) + SPF/DKIM/DMARC + small inbox warm-up.
  2. Add Cloudflare Pages Functions: `functions/api/remind.ts` (Turnstile + KV salted daily hashes + immutable receipt template + `scheduledAt` + 429 fallback), `functions/go.ts`, and `functions/api/e.ts` (Workers Analytics Engine).
  3. Upgrade `/get` mobile primary action and `/personality` inline bridge to the Scheduled Pickup Slip (keeping Phase 1 Share/Copy right below the dashed rule).
  4. Scope `public/_headers` per path so `/`, `/privacy`, and `/support` keep `connect-src 'none'`.
  5. Update website `<aside>` in `src/Pages.tsx` (leaving `src/policy.html` untouched).

- **Phase 3. Measure & Iterate (Weeks 3–6)**
  1. Weekly dashboard check: Workers Analytics Engine funnel + `/go` returns + CWS GA4 UTM installs + total CWS velocity reconciliation.
  2. Execute Experiments 1–5 sequentially; watch Resend daily send count and Day-1 uninstall rate closely.

### 8.2 Pre-launch physical-device QA checklist (15 minutes)

Because browser emulation cannot reproduce Meta/ByteDance/X WebView quirks, run this checklist on real phones before driving paid or viral traffic:

- [ ] **Instagram iOS (`WKWebView`):**
  - Open current CWS link once to document exact live button text (confirm whether signed-out users hit `403 disallowed_useragent` or `"Add to Desktop"`).
  - Test `/get`: `Copy link`, `Send to myself`, scheduled email submission, Turnstile invisible pass, confirmation stamp. Verify `.ics` / Google Calendar is **hidden**.
  - Test `/personality`: Q1 visible above fold (check height inside IG header/footer chrome!), instant tap advance, stock switching, **`Share result card` long-press `<img>` saves cleanly to Photos**, `?from=collector` banner & pair-match render.
  - Test `/` Share Editor PNG save fallback inside IG iOS.
- [ ] **Instagram Android:** Repeat `/get`, `/personality`, `Copy link`, `navigator.share`, email form, Story card save.
- [ ] **TikTok iOS/Android IAB, YouTube mobile, X mobile:** Confirm detection, zero broken layouts, working copy & email form.
- [ ] **iOS Safari & Android Chrome:** Confirm native `navigator.share({ files })` works, calendar progressive enhancement appears, and on Android Chrome confirm CWS tertiary link works.
- [ ] **Desktop Chrome / Arc / Brave / Edge / Safari / Firefox:** Confirm Chrome-family routes straight to CWS with UTMs; `/go` redirects cleanly on Chrome and holds politely on Safari/mobile; Safari/Firefox see `Copy link for Chrome`.
- [ ] **Accessibility & Resilience:** Keyboard-only tab flow across quiz and `/get`, screen reader `aria-live` step announcements, `prefers-reduced-motion: reduce`, simulated HTTP 429 daily-cap fallback on `/api/remind`, Gmail/Outlook/Apple Mail dark-mode rendering of the pickup slip email.
- [ ] **Build hygiene:** Verify `dist/privacy.html` and `dist/support.html` remain zero-JS and `connect-src 'none'` stays active on `/`, `/privacy`, and `/support`.
