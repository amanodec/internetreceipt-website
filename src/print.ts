import { characters, type CharacterId } from './characters'
import { QUESTIONS, QUOTES, VERDICTS, pairMatch, personalityLabel, quizDisclosure } from './quiz'
import { total, duration, type Day } from './samples'

// Same stocks, 1080px formats and public fields as the extension's print renderer.
export const stocks = {
  Original: ['#f7f5ed', '#171717', '#ddf568'],
  Midnight: ['#171717', '#f7f5ed', '#ddf568'],
  Terminal: ['#0e1b14', '#aef6b8', '#aef6b8'],
}
export const formats = { Portrait: 1350, Story: 1920, Square: 1080 }
export type Stock = keyof typeof stocks
export type Format = keyof typeof formats
export type Selection = {
  day: Day
  names: string[]
  stock: Stock
  format: Format
  personality: boolean
}

export async function renderSample({ day, names, stock, format, personality }: Selection) {
  const character = characters[day.id]
  const art = new Image()
  art.src = '/assets/' + day.id + '-' + stock.toLowerCase() + '.png'
  await Promise.all([
    art.decode(),
    document.fonts.load('600 36px "Geist Mono"'),
    document.fonts.load('600 49px Geist'),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = formats[format]
  const ctx = canvas.getContext('2d')!
  const [paper, ink, accent] = stocks[stock]
  const top = format === 'Story' ? 250 : 72
  const bottom = format === 'Story' ? 1600 : canvas.height - 72
  const rowStart = top + 276
  const rowHeight = 48
  const text: string[] = []
  const terminal = stock === 'Terminal'

  function label(value: string, y: number, size = 36, x = 540, weight = 500, font = 'Geist Mono') {
    ctx.fillStyle = ink
    ctx.textAlign = x === 540 ? 'center' : x < 540 ? 'left' : 'right'
    ctx.font = weight + ' ' + size + 'px "' + font + '"'
    ctx.fillText(value, x, y)
    text.push(value)
  }
  function rule(y: number) {
    ctx.strokeStyle = ink
    ctx.lineWidth = 3
    ctx.setLineDash(terminal ? [18, 10] : stock === 'Midnight' ? [] : [12, 9])
    ctx.beginPath()
    ctx.moveTo(72, y)
    ctx.lineTo(1008, y)
    ctx.stroke()
    if (stock === 'Midnight') ctx.fillRect(72, y + 7, 936, 1)
  }
  function illustration(x: number, y: number, width: number, height: number) {
    const scale = Math.min(width / art.naturalWidth, height / art.naturalHeight)
    const w = art.naturalWidth * scale
    const h = art.naturalHeight * scale
    ctx.drawImage(art, x + (width - w) / 2, y + (height - h) / 2, w, h)
    text.push(character.alt)
  }

  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1080, canvas.height)
  if (!terminal) {
    ctx.fillStyle = stock === 'Original' ? '#e8e5dc' : '#292927'
    for (let x = 0; x < 1080; x += 24) {
      for (const y of [0, canvas.height]) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + 12, y === 0 ? 12 : y - 12)
        ctx.lineTo(x + 24, y)
        ctx.fill()
      }
    }
  }
  label('InternetReceipt', top + 49, 49, 540, 600, terminal ? 'Geist Mono' : 'Geist')
  if (personality) {
    rule(top + 84)
    illustration(105, top + 112, 870, bottom - top - 328)
    label(character.title, bottom - 143, 58, 540, 600)
    label(character.caption, bottom - 85, 32)
  } else {
    label(day.date, top + 92, 34)
    ctx.fillStyle = accent
    ctx.fillRect(310, top + 111, 460, 43)
    const heading = terminal ? '[ EST. BROWSING TIME ]' : 'EST. BROWSING TIME'
    ctx.fillStyle = '#171717'
    ctx.font = '500 32px "Geist Mono"'
    ctx.fillText(heading, 540, top + 143)
    text.push(heading)
    label(duration(total(day)), top + 246, 104, 540, 600)
    rule(top + 266)
    let y = rowStart + 35
    const row = (key: string, value: string) => {
      label(key, y, 36, 72, 400)
      label(value, y, 36, 1008)
      y += rowHeight
    }
    if (names.length) {
      let other = total(day)
      for (const [site, minutes] of day.sites) {
        if (!names.includes(site)) continue
        row(site, duration(minutes))
        other -= minutes
      }
      if (other) row('Other sites', duration(other))
      rule(y - 22)
      label(day.opens + ' tabs opened', y + 25, 32, 72)
      label(day.sites.length + ' sites', y + 25, 32, 1008)
      y += 50
    } else {
      row('Tabs opened', String(day.opens))
      row('Tabs closed', String(day.closes))
      row('Sites visited', String(day.sites.length))
      row('Site visits', String(day.visits))
      row('Longest stretch', duration(day.longest))
      rule(y - 22)
    }
    const available = bottom - y - 75
    if (format === 'Square') {
      illustration(100, y, 260, available)
      label(character.title, y + available / 2 - 3, 39, 396, 600)
      label(character.caption, y + available / 2 + 42, 30, 396)
    } else {
      illustration(155, y, 770, available - 96)
      label(character.title, bottom - 124, 44, 540, 600)
      label(character.caption, bottom - 81, 30)
    }
  }
  rule(bottom - 51)
  label('Fictional sample', bottom - 10, 30)
  return {
    rowStart,
    rowHeight,
    url: canvas.toDataURL('image/png'),
    alt: text.join('. ').replaceAll('.. ', '. '),
  }
}

export type QuizCardOptions = {
  id: CharacterId
  picks: number[]
  stock: Stock
  format: Format
  friendId?: CharacterId | null
  hostLabel?: string
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? current + ' ' + word : word
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = next
    }
  }
  if (current) lines.push(current)
  return lines
}

export async function renderQuizCard({
  id,
  picks,
  stock,
  format,
  friendId = null,
  hostLabel = 'internetreceipt.pages.dev',
}: QuizCardOptions) {
  const character = characters[id]
  const art = new Image()
  art.src = '/assets/' + id + '-' + stock.toLowerCase() + '.png'
  await Promise.all([
    art.decode(),
    document.fonts.load('500 32px "Geist Mono"'),
    document.fonts.load('700 54px Geist'),
    document.fonts.load('600 44px "Geist Mono"'),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = formats[format]
  const ctx = canvas.getContext('2d')!
  const [paper, ink, accent] = stocks[stock]
  const terminal = stock === 'Terminal'
  const isStory = format === 'Story'
  const isSquare = format === 'Square'

  // Respect Instagram Story top/bottom safe zones on 1080x1920.
  const top = isStory ? 210 : 62
  const bottom = isStory ? 1680 : canvas.height - 62
  const padX = 76
  const innerW = 1080 - padX * 2
  const altParts: string[] = []

  function drawRule(y: number) {
    ctx.save()
    ctx.strokeStyle = ink
    ctx.globalAlpha = terminal ? 0.5 : 0.65
    ctx.lineWidth = 3
    ctx.setLineDash(terminal ? [18, 10] : stock === 'Midnight' ? [] : [12, 9])
    ctx.beginPath()
    ctx.moveTo(padX, y)
    ctx.lineTo(1080 - padX, y)
    ctx.stroke()
    ctx.restore()
  }

  function drawText(
    value: string,
    y: number,
    size = 34,
    x = 540,
    weight = 500,
    font = 'Geist Mono',
    align: CanvasTextAlign = x === 540 ? 'center' : x < 540 ? 'left' : 'right',
    color = ink,
    alpha = 1,
  ) {
    ctx.save()
    ctx.fillStyle = color
    ctx.globalAlpha = alpha
    ctx.textAlign = align
    ctx.font = `${weight} ${size}px "${font}"`
    ctx.fillText(value, x, y)
    ctx.restore()
    altParts.push(value)
  }

  // Background paper + perforated edges.
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1080, canvas.height)
  if (!terminal) {
    ctx.fillStyle = stock === 'Original' ? '#e5e2d6' : '#262624'
    for (let x = 0; x < 1080; x += 28) {
      for (const y of [0, canvas.height]) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + 14, y === 0 ? 14 : y - 14)
        ctx.lineTo(x + 28, y)
        ctx.fill()
      }
    }
  }

  // Masthead row.
  drawText('InternetReceipt', top + 44, isSquare ? 42 : 48, padX, 700, terminal ? 'Geist Mono' : 'Geist', 'left')
  drawText(
    personalityLabel(id),
    top + 40,
    isSquare ? 24 : 26,
    1080 - padX,
    600,
    'Geist Mono',
    'right',
    ink,
    0.72,
  )
  drawRule(top + 74)

  // Character artwork.
  const artTop = top + (isSquare ? 96 : 112)
  // Reserve space for the pair match above the attribution on taller cards.
  const artBoxH = isSquare ? 280 : (isStory ? 500 : 370) - (friendId ? (isStory ? 120 : 170) : 0)
  const artBoxW = isSquare ? 420 : 680
  const scale = Math.min(artBoxW / art.naturalWidth, artBoxH / art.naturalHeight)
  const drawW = art.naturalWidth * scale
  const drawH = art.naturalHeight * scale
  ctx.drawImage(art, 540 - drawW / 2, artTop + (artBoxH - drawH) / 2, drawW, drawH)
  altParts.push(character.alt)

  // Quote line.
  const quoteY = artTop + artBoxH + (isSquare ? 36 : 52)
  drawText(`“${QUOTES[id]}”`, quoteY, isSquare ? 28 : 34, 540, 560, 'Geist', 'center', ink, 0.9)

  // Highlighted personality stamp.
  const stampY = quoteY + (isSquare ? 28 : 42)
  const titleFontSize = isSquare ? 50 : 62
  ctx.font = `700 ${titleFontSize}px "${terminal ? 'Geist Mono' : 'Geist'}"`
  const titleW = ctx.measureText(character.title).width
  const stampW = titleW + 64
  const stampH = isSquare ? 78 : 96
  ctx.save()
  ctx.translate(540, stampY + stampH / 2)
  ctx.rotate((-2 * Math.PI) / 180)
  ctx.fillStyle = accent
  ctx.fillRect(-stampW / 2, -stampH / 2, stampW, stampH)
  ctx.strokeStyle = terminal ? '#0e1b14' : '#171717'
  ctx.lineWidth = 4
  ctx.strokeRect(-stampW / 2, -stampH / 2, stampW, stampH)
  ctx.fillStyle = terminal ? '#0e1b14' : '#171717'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${titleFontSize}px "${terminal ? 'Geist Mono' : 'Geist'}"`
  ctx.fillText(character.title, 0, 2)
  ctx.restore()
  altParts.push(character.title)

  // Verdict text.
  let y = stampY + stampH + (isSquare ? 48 : 66)
  if (!isSquare) {
    ctx.font = `450 ${isStory ? 34 : 30}px "Geist"`
    const verdictLines = wrapLines(ctx, VERDICTS[id], innerW - 60)
    verdictLines.slice(0, 3).forEach((line) => {
      drawText(line, y, isStory ? 34 : 30, 540, 450, 'Geist', 'center', ink, 0.88)
      y += isStory ? 46 : 40
    })
  } else {
    drawText(character.caption, y, 28, 540, 450, 'Geist', 'center', ink, 0.85)
    y += 38
  }

  // Receipt itemized choices.
  const receiptRuleY = isSquare ? y + 12 : bottom - (friendId ? 530 : 370)
  drawRule(receiptRuleY)
  let rowY = receiptRuleY + (isSquare ? 48 : 60)
  const rowStep = isSquare ? 46 : isStory ? 58 : 50
  QUESTIONS.forEach((q, qi) => {
    const chosen = q.options[picks[qi]]?.short ?? ''
    drawText(q.tapeLabel, rowY, isSquare ? 28 : 32, padX, 450, 'Geist Mono', 'left', ink, 0.72)
    drawText(chosen, rowY, isSquare ? 28 : 32, 1080 - padX, 600, 'Geist Mono', 'right', ink, 1)
    rowY += rowStep
  })

  // Optional friend pair match.
  if (friendId && !isSquare) {
    drawRule(rowY - 12)
    rowY += 36
    drawText(
      `YOU + ${characters[friendId].title.toUpperCase()}`,
      rowY,
      24,
      padX,
      650,
      'Geist Mono',
      'left',
      ink,
      0.72,
    )
    rowY += 40
    ctx.font = '500 28px "Geist"'
    wrapLines(ctx, pairMatch(id, friendId), innerW)
      .slice(0, 2)
      .forEach((line) => {
        drawText(line, rowY, 28, padX, 500, 'Geist', 'left', ink, 0.92)
        rowY += 36
      })
  }

  // Stack the footer attribution stamp cleanly so long domains never collide.
  drawRule(bottom - 88)
  drawText(
    quizDisclosure,
    bottom - 48,
    isSquare ? 22 : 24,
    540,
    500,
    'Geist Mono',
    'center',
    ink,
    0.7,
  )
  drawText(
    `${hostLabel}/personality`,
    bottom - 14,
    isSquare ? 22 : 24,
    540,
    600,
    'Geist Mono',
    'center',
    ink,
    0.9,
  )

  return {
    url: canvas.toDataURL('image/png'),
    alt: altParts.join('. '),
  }
}
