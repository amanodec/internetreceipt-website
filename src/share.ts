export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to legacy selection copy for restricted WebViews.
    }
  }
  if (typeof document === 'undefined') return false
  try {
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.top = '-9999px'
    field.style.opacity = '0'
    document.body.appendChild(field)
    field.focus()
    field.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(field)
    return ok
  } catch {
    return false
  }
}

export async function shareNative({
  title,
  text,
  url,
}: {
  title: string
  text: string
  url: string
}): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported'
  }
  try {
    await navigator.share({ title, text, url })
    return 'shared'
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
    return 'unsupported'
  }
}

function dataUrlToFile(dataUrl: string, filename: string): File {
  const [header, base64] = dataUrl.split(',')
  const mime = header.match(/data:([^;]+)/)?.[1] || 'image/png'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new File([bytes], filename, { type: mime })
}

export async function sharePngFile({
  dataUrl,
  filename,
  title,
  text,
  isIAB,
}: {
  dataUrl: string
  filename: string
  title: string
  text: string
  isIAB: boolean
}): Promise<'shared' | 'cancelled' | 'fallback'> {
  if (
    isIAB ||
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function'
  ) {
    return 'fallback'
  }
  try {
    const file = dataUrlToFile(dataUrl, filename)
    if (!navigator.canShare({ files: [file] })) return 'fallback'
    await navigator.share({ files: [file], title, text })
    return 'shared'
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
    return 'fallback'
  }
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function icsUtcStamp(date: Date) {
  return (
    date.getUTCFullYear() +
    pad2(date.getUTCMonth() + 1) +
    pad2(date.getUTCDate()) +
    'T' +
    pad2(date.getUTCHours()) +
    pad2(date.getUTCMinutes()) +
    '00Z'
  )
}

function escapeIcs(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

/**
 * Compute the next comfortable laptop window: tonight at 8 pm local time,
 * or tomorrow at 9 am local time if it is already 7 pm or later.
 */
export function nextReminderSlot(now = new Date()) {
  const start = new Date(now)
  if (now.getHours() < 19) {
    start.setHours(20, 0, 0, 0)
    return { start, label: 'tonight at 8:00 pm' }
  }
  start.setDate(start.getDate() + 1)
  start.setHours(9, 0, 0, 0)
  return { start, label: 'tomorrow at 9:00 am' }
}

// RFC 5545 folds long content lines at 75 octets, including the continuation space.
function foldCalendarLine(line: string) {
  const encoder = new TextEncoder()
  let output = ''
  let length = 0
  for (const char of line) {
    const bytes = encoder.encode(char).length
    if (length + bytes > 75) {
      output += '\r\n '
      length = 1
    }
    output += char
    length += bytes
  }
  return output
}

export function downloadIcsReminder({
  title,
  description,
  url,
}: {
  title: string
  description: string
  url: string
}): string {
  const { start, label } = nextReminderSlot()
  const end = new Date(start.getTime() + 15 * 60 * 1000)
  const uid = `internetreceipt-${start.getTime()}@internetreceipt`
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//InternetReceipt//Pickup Slip//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${icsUtcStamp(new Date())}`,
    `DTSTART:${icsUtcStamp(start)}`,
    `DTEND:${icsUtcStamp(end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `DESCRIPTION:${escapeIcs(description + '\n\n' + url)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT10M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(foldCalendarLine).join('\r\n')

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const href = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = href
  link.download = 'InternetReceipt-reminder.ics'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(href), 1500)
  return label
}
