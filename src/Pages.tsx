import policy from './policy.html?raw'
import { chromeStoreUrl } from './links'

const contactEmail = 'amansharmaofficial27@gmail.com'

export function Privacy() {
  return (
    <main id="main" className="document">
      <h1>Privacy policy</h1>
      <p>
        Effective <time dateTime="2026-12-21">21 December 2026</time>
        <br />
        Published by Aman Sharma
      </p>
      <div dangerouslySetInnerHTML={{ __html: policy }} />
      <p>
        Review <strong>Settings → Data &amp; privacy</strong> at any time to manage retention,
        export diagnostics, or erase all data.
      </p>
      <aside>
        These details describe the InternetReceipt extension. This website is hosted on Cloudflare
        Pages. Interactive samples and the personality quiz run locally in your browser with no
        access to your browsing activity and no cookies or personal identifiers. Optional
        cookie-free aggregate counts help us measure which links work.
      </aside>
      <section>
        <h2>Privacy questions</h2>
        <p>
          Contact Aman Sharma at{' '}
          <a className="break-words" href={'mailto:' + contactEmail}>{contactEmail}</a>.
        </p>
      </section>
    </main>
  )
}

const topics = [
  [
    'Getting started',
    [
      [
        'Where can I install InternetReceipt?',
        <>InternetReceipt is available for desktop Chrome on the <a href={chromeStoreUrl}>Chrome Web Store</a>. The samples on this site work without an installation.</>,
      ],
      [
        'What happens after installation?',
        'Select Start tracking to begin. Choose Maybe later to leave tracking off. Pin InternetReceipt from the Extensions menu for quick access to your day and the current site’s estimated time. You can turn the time badge off in Settings.',
      ],
      [
        'Why does Chrome say “Read your browsing history”?',
        'The tabs permission gives broad access to tab information. InternetReceipt uses it after you opt in to group the current address by site in your focused regular window. It doesn’t look up earlier visits or track incognito windows. Opening and closing tabs is counted separately, including blank and background tabs.',
      ],
    ],
  ],
  [
    'Reading your receipt',
    [
      [
        'How is browsing time estimated?',
        'Time counts for one eligible active tab in a focused regular window. It stops when you lock your device or leave the window. After three minutes without input, time normally stops too. Sustained unmuted sound from the active tab can keep time counting. You can change both settings. The extension uses a sound indicator and never records audio.',
      ],
      [
        'Why does a number look off?',
        'Quiet reading or muted video can be missed, and unattended playback can count. Pauses, excluded sites and gaps in tracking can leave partial days. Check coverage and exact durations in Overview. The numbers estimate browsing time, not attention.',
      ],
      [
        'When will I see a personality?',
        'You need at least 30 minutes, three websites and five visits. Weekly personalities also need three active days. Once you qualify, a pattern still needs to stand out. For example, frequent tab openings can earn The Tab Collector.',
      ],
      [
        'What can I share?',
        'Open a receipt and choose Make a shareable receipt. Numbers only hides all website names by default. Add names or a joke deliberately and check the preview. You can also share just your personality. Save a PNG or use the share chooser where supported. Once you export a file, your chosen destination controls it.',
      ],
    ],
  ],
  [
    'Taking control',
    [
      [
        'Can I set limits or take a break?',
        'Use Website controls in Settings to set budgets for selected sites. Gentle alerts request notification permission only when you enable them. In Focus, choose a duration and which sites to set aside. You can end a session early.',
      ],
      [
        'How do I pause or exclude a site?',
        'Select Pause in the toolbar popup to stop future tracking. In Settings you can exclude a site to stop future time and visit recording and remove its private notes and rules. To remove an earlier day, delete that date separately.',
      ],
      [
        'How do I delete my data?',
        'Go to Settings, then Data & privacy. You can delete a single date, change the 90-day default history limit or choose Erase everything and stop. Exported files must be deleted separately.',
      ],
    ],
  ],
] as const

export function Support() {
  return (
    <main id="main" className="document">
      <div className="flex items-center justify-between gap-4">
        <h1>
          How can
          <br />
          we help?
        </h1>
        <img className="w-1/3 max-w-44" src="/assets/regular-original.png" width="366" height="323" alt="" />
      </div>
      {topics.map(([group, items]) => (
        <section key={group}>
          <h2>{group}</h2>
          {items.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      ))}
      <section>
        <h2>Get in touch</h2>
        <p>
          Email Aman Sharma at{' '}
          <a className="break-words" href={'mailto:' + contactEmail}>{contactEmail}</a>
          {' '}for help with InternetReceipt.
        </p>
      </section>
      <aside>
        For the full details on storage, permissions and sharing, read our{' '}
        <a href="/privacy">privacy policy</a>.
      </aside>
    </main>
  )
}
