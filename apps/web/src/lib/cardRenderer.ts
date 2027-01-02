// Canvas card renderer shared by Phone voter reward card (/vote) and Monster card (/card/:token).
// Owner: บอย. Uses Design System tokens from styles/tokens.ts.
import logoImg from '@/assets/ui/logo.png'
import { COLORS, FONTS } from '@/styles/tokens'

export interface VoterRewardCardData {
  voterName: string
  itemName: string
  itemImageUrl: string
}

export interface MonsterCardData {
  monsterName: string
  monsterImageUrl: string
  cosmeticUrls?: string[]
  result: 'win' | 'lose' | 'special'
  need: number
  money: number
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
) {
  const scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight)
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  const x = boxX + (boxW - w) / 2
  const y = boxY + (boxH - h) / 2
  ctx.drawImage(img, x, y, w, h)
}

/**
 * Renders the voter reward card (Figma 1411:14486) onto an 800x1120 canvas and returns a PNG data URL.
 */
export async function renderVoterRewardCard(data: VoterRewardCardData): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready
  }

  const W = 800
  const H = 1120
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const [itemImg, logo] = await Promise.all([loadImage(data.itemImageUrl), loadImage(logoImg)])

  // Outer card background (cyan decorative frame)
  ctx.save()
  drawRoundedRect(ctx, 12, 12, W - 24, H - 24, 42)
  ctx.fillStyle = COLORS.primary
  ctx.fill()
  ctx.clip()

  // Decorative cloud swirls in corners
  ctx.fillStyle = '#FFFDF6'
  ctx.strokeStyle = COLORS.ink
  ctx.lineWidth = 6
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 30)
  ctx.fill()
  ctx.stroke()

  // Soft warm radial glow in center of inner card
  const grad = ctx.createRadialGradient(W / 2, 470, 40, W / 2, 470, 340)
  grad.addColorStop(0, 'rgba(255, 201, 75, 0.35)')
  grad.addColorStop(1, 'rgba(255, 253, 246, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(36, 36, W - 72, H - 72)

  // Decorative cyan corner accents
  ctx.fillStyle = COLORS.primary
  ctx.strokeStyle = COLORS.ink
  ctx.lineWidth = 5
  const clouds = [
    [52, 120, 44],
    [92, 175, 28],
    [745, 760, 48],
    [70, 960, 56],
    [135, 1020, 36],
  ] as const
  for (const [cx, cy, cr] of clouds) {
    ctx.beginPath()
    ctx.arc(cx, cy, cr, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  // Top yellow item name banner
  const bannerW = 480
  const bannerH = 92
  const bannerX = (W - bannerW) / 2
  const bannerY = 36
  drawRoundedRect(ctx, bannerX, bannerY, bannerW, bannerH, 22)
  ctx.fillStyle = COLORS.yellow
  ctx.fill()
  ctx.lineWidth = 6
  ctx.strokeStyle = COLORS.ink
  ctx.stroke()

  ctx.fillStyle = COLORS.ink
  ctx.font = `600 40px ${FONTS.body}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(data.itemName, W / 2, bannerY + bannerH / 2 + 2, bannerW - 48)

  // Center reward item illustration
  if (itemImg) {
    drawImageContain(ctx, itemImg, 130, 175, 540, 480)
  }

  // Bottom white info box
  const infoW = 540
  const infoH = 240
  const infoX = (W - infoW) / 2
  const infoY = 740
  drawRoundedRect(ctx, infoX, infoY, infoW, infoH, 32)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.lineWidth = 6
  ctx.strokeStyle = COLORS.ink
  ctx.stroke()

  // Official logo overlapping top of info box
  if (logo) {
    drawImageContain(ctx, logo, (W - 220) / 2, infoY - 56, 220, 96)
  }

  // Subtitle + voter name
  ctx.fillStyle = '#8B8B8B'
  ctx.font = `500 30px ${FONTS.body}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ไอเทมแห่งโชคชะตาของ', W / 2, infoY + 96)

  ctx.fillStyle = COLORS.ink
  ctx.font = `700 48px ${FONTS.body}`
  ctx.fillText(`“${data.voterName}”`, W / 2, infoY + 168, infoW - 48)

  ctx.restore()

  // Outer card border
  drawRoundedRect(ctx, 12, 12, W - 24, H - 24, 42)
  ctx.lineWidth = 8
  ctx.strokeStyle = COLORS.ink
  ctx.stroke()

  return canvas.toDataURL('image/png')
}

/**
 * Renders the main player's monster card (/card/:token) onto an 800x1120 canvas.
 */
export async function renderMonsterCard(data: MonsterCardData): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready
  }

  const W = 800
  const H = 1120
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const [monsterImg, logo, ...cosmetics] = await Promise.all([
    loadImage(data.monsterImageUrl),
    loadImage(logoImg),
    ...(data.cosmeticUrls ?? []).map(loadImage),
  ])

  drawRoundedRect(ctx, 12, 12, W - 24, H - 24, 42)
  ctx.fillStyle = COLORS.surface
  ctx.fill()
  ctx.lineWidth = 8
  ctx.strokeStyle = COLORS.ink
  ctx.stroke()

  if (logo) {
    drawImageContain(ctx, logo, (W - 260) / 2, 44, 260, 110)
  }

  if (monsterImg) {
    drawImageContain(ctx, monsterImg, 140, 190, 520, 460)
  }
  for (const c of cosmetics) {
    if (c) drawImageContain(ctx, c, 140, 190, 520, 460)
  }

  ctx.fillStyle = COLORS.ink
  ctx.font = `700 46px ${FONTS.body}`
  ctx.textAlign = 'center'
  ctx.fillText(data.monsterName, W / 2, 740)

  const badgeLabel =
    data.result === 'special'
      ? 'APPROVED! รอดแบบไร้ความอยาก'
      : data.result === 'win'
        ? 'รอดพ้นมิจฉาชีพ!'
        : 'โดนหลอกเต็มๆ!'
  ctx.font = `600 30px ${FONTS.body}`
  ctx.fillStyle = data.result === 'lose' ? COLORS.orange : COLORS.green
  ctx.fillText(badgeLabel, W / 2, 810)

  ctx.fillStyle = COLORS.ink
  ctx.font = `500 28px ${FONTS.body}`
  ctx.fillText(
    `ความต้องการ ${data.need}% · เงินคงเหลือ ${data.money.toLocaleString('th-TH')} บาท`,
    W / 2,
    890,
  )

  return canvas.toDataURL('image/png')
}

export function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  return /iP(hone|ad|od)/.test(ua) && /WebKit/.test(ua) && !/CriOS|FxiOS/.test(ua)
}

/** Triggers PNG download where supported; returns false on iOS Safari so caller can show long-press modal. */
export function downloadCardPng(dataUrl: string, filename: string): boolean {
  if (!dataUrl || isIosSafari()) return false
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  return true
}
