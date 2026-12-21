const icons = {
  sound: (
    <>
      <path d="M3 9h4l5-4v14l-5-4H3z" />
      <path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
    </>
  ),
  muted: (
    <>
      <path d="M3 9h4l5-4v14l-5-4H3z" />
      <path d="m16 10 5 5m0-5-5 5" />
    </>
  ),
  print: (
    <>
      <path d="M6 8V3h12v5M6 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 14h12v7H6zM18 11h.1" />
    </>
  ),
  chrome: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4.3" />
      <path d="M12 7.7h9M8.3 14.15 3.8 6.4M15.7 14.15 11.2 22" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  back: <path d="M20 12H4m7-7-7 7 7 7" />,
  next: <path d="M4 12h16m-7-7 7 7-7 7" />,
  diagonal: <path d="M5 19 19 5M6 5h13v13" />,
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M7 10V7a5 5 0 1 1 10 0v3M12 14v3" />
    </>
  ),
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />,
  replay: <path d="M3 5v6h6M3 11A9 9 0 1 1 6 19" />,
  zoom: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6M7 10h6M10 7v6" />
    </>
  ),
}

export function Icon({ name, size = 20 }: { name: keyof typeof icons; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  )
}
