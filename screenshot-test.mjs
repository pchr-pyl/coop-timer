import { chromium } from 'playwright'
import { mkdirSync } from 'fs'

mkdirSync('screenshots', { recursive: true })

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } })
const page = await ctx.newPage()

// ── Display screen ──
await page.goto('http://localhost:3000', { waitUntil: 'networkidle' })
await page.waitForTimeout(2000)
await page.screenshot({ path: 'screenshots/01-display.png', fullPage: false })
console.log('✓ Display screen')

// ── Admin login ──
const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const admin = await ctx2.newPage()
await admin.goto('http://localhost:3000/admin/login', { waitUntil: 'networkidle' })
await admin.waitForTimeout(500)
await admin.screenshot({ path: 'screenshots/02-login.png' })
console.log('✓ Login page')

// ── Admin dashboard ──
await admin.fill('input[type="password"]', 'coop')
await admin.press('input[type="password"]', 'Enter')
await admin.waitForURL('**/admin', { timeout: 5000 })
await admin.waitForTimeout(1500)
await admin.screenshot({ path: 'screenshots/03-admin-timer.png' })
console.log('✓ Admin dashboard — Timer tab')

// ── Admin: Event tab ──
await admin.click('button:has-text("ข้อมูลงาน")')
await admin.waitForTimeout(500)
await admin.screenshot({ path: 'screenshots/04-admin-event.png' })
console.log('✓ Admin dashboard — Event tab')

// ── Admin: Schedule tab ──
await admin.click('button:has-text("ตารางกิจกรรม")')
await admin.waitForTimeout(500)
await admin.screenshot({ path: 'screenshots/05-admin-schedule.png' })
console.log('✓ Admin dashboard — Schedule tab')

// ── Admin: QR tab ──
await admin.click('button:has-text("QR Code")')
await admin.waitForTimeout(800)
await admin.screenshot({ path: 'screenshots/06-admin-qr.png' })
console.log('✓ Admin dashboard — QR Code tab')

// ── Viewer (mobile) ──
const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } })
const viewer = await ctx3.newPage()
await viewer.goto('http://localhost:3000/viewer', { waitUntil: 'networkidle' })
await viewer.waitForTimeout(1500)
await viewer.screenshot({ path: 'screenshots/07-viewer.png' })
console.log('✓ Viewer (mobile)')

// ── Console errors ──
const errors = []
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
if (errors.length) console.warn('Console errors:', errors)
else console.log('✓ No console errors')

await browser.close()
console.log('\nAll screenshots saved to ./screenshots/')
