// Local only. Each launch uses a new, empty database in RAM and a sample login.
import assert from 'node:assert/strict'
import { checkCare } from './check-care.mjs'
import { sampleWeather } from './daylight.mjs'
import { samplePhotos } from './photos.mjs'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { build } from '../../frontend/node_modules/vite/dist/node/index.js'
import vite from '../../frontend/vite.config.js'

const backend = createRequire(new URL('../../backend/package.json', import.meta.url))
const express = backend('express')
const preview = express()
const host = '127.0.0.1'
const demo = { email: 'garden@example.invalid', password: randomUUID() }
const checking = process.argv.includes('--check')
const db = await PGlite.create('memory://')
const socket = new PGLiteSocketServer({ db, host, port: 0 })
let http, prisma

async function start() {
  // Run the SQL directly on this empty in-memory instance. Never take a database URL from the PC.
  const dir = new URL('../../backend/prisma/migrations/', import.meta.url)
  const migrations = readdirSync(dir).filter(name => /^\d{14}_/.test(name)).sort()
  for (const name of migrations) {
    const sql = readFileSync(new URL(name + '/migration.sql', dir), 'utf8')
    if (checking && name === '20261229013500_care_checks') {
      const pending = migrations.slice(migrations.indexOf(name)).map(folder =>
        readFileSync(new URL(folder + '/migration.sql', dir), 'utf8'))
      await checkUpgrade(pending.join('\n'))
    }
    await db.exec(sql)
  }
  await socket.start()
  const address = socket.getServerConn()
  assert.match(address, /^127\.0\.0\.1:\d+$/)
  http = preview.listen(0, host)
  await once(http, 'listening')
  const origin = 'http://' + host + ':' + http.address().port

  // Use the app's test entry so no server, mail, or scheduled work starts on import.
  // Disable dotenv for this process and mask any inherited provider configuration.
  backend('dotenv').config = () => ({ parsed: {} })
  for (const name of ['OPENAI_API_KEY', 'OPENAI_MODEL', 'BREVO_API_KEY', 'RESEND_API_KEY', 'OPENWEATHER_API_KEY',
    'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'SENTRY_DSN', 'CLOUDINARY_URL', 'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET', 'CLOUDINARY_CLOUD_NAME', 'CRON_SECRET', 'STAGING_FRONTEND_URL']) process.env[name] = ''
  Object.assign(process.env, {
    NODE_ENV: 'test', LOG_LEVEL: 'error', DISABLE_API_DOCS: 'true', TSX_DISABLE_CACHE: '1',
    FRONTEND_URL: origin, VITE_API_URL: '', JWT_SECRET: randomUUID(),
    DATABASE_URL: 'postgresql://postgres@' + address + '/postgres?sslmode=disable&connection_limit=1',
  })
  process.chdir(fileURLToPath(new URL('../../frontend/', import.meta.url)))
  backend('tsx/esm/api').register()
  const { app } = await import('../../backend/src/server.js')
  const { default: cloud } = await import('../../backend/src/config/cloudinary.js')
  const noUploads = () => { throw new Error('Photo hosting is disabled for sample data') }
  cloud.uploader.upload_stream = cloud.uploader.upload = cloud.uploader.destroy = noUploads
  prisma = (await import('../../backend/src/config/database.ts')).default
  const user = await prisma.user.create({ data: {
    location: checking ? null : 'Overcast',
    name: 'Sample garden', email: demo.email, password: await backend('bcryptjs').hash(demo.password, 8),
    emailVerified: true, emailNotifications: false,
  } })
  const days = n => new Date(Date.now() + n * 86400000)
  for (const [type, lightLevel, interval, remaining, setup] of [
    ['Monstera', 'Bright indirect light', 10, 2, { lightSource: 'window' }],
    ['Pothos', 'Medium light', 8, -1, { lightSource: 'mixed', growLightHours: 9.5 }],
    ['Snake Plant', 'Low light', 21, 8, { lightSource: 'window', soilMix: 'retentive' }],
    ['ZZ Plant', 'Medium light', 14, 4, {}],
  ]) {
    await prisma.plant.create({ data: {
      userId: user.id, name: type, type, location: 'Living room', lightLevel,
      ...(!checking && setup),
      potSize: 'Medium (6-8 inches)', wateringFrequency: interval, baseWateringFrequency: interval,
      createdAt: days(-60), nextWateringDate: days(remaining),
      wateringLogs: { create: { wateredAt: days(remaining - interval) } },
      notes: 'Sample only. Changes last for this preview session.',
    } })
  }

  const { output } = await build({
    ...vite, mode: 'preview', configFile: false, envFile: false, logLevel: 'error',
    define: { ...vite.define, 'import.meta.env.VITE_API_URL': '""' },
    // No service worker or notification permissions in the sample garden.
    plugins: [...vite.plugins, {
      name: 'sample-garden',
      transform(code, id) {
        if (id.endsWith('/utils/notificationService.js')) {
          return code.replace("if ('serviceWorker' in navigator) {", 'if (false) {')
            .replace("this.isSupported = typeof Notification !== 'undefined'", 'this.isSupported = false')
        }
      },
    }],
    build: { write: false, emptyOutDir: false },
  })
  if (checking) {
    const css = output.filter(item => item.fileName.endsWith('.css')).map(item => item.source).join('')
    const dateRule = css.match(/input\.garden-date\s*\{([^}]+)\}/)?.[1]?.replace(/\s/g, '')
    for (const rule of ['box-sizing:border-box', 'min-width:0', 'width:100%', 'max-width:100%', 'display:block']) {
      assert.ok(dateRule?.split(';').includes(rule), 'Missing mobile date style ' + rule)
    }
  }
  const pages = new Map(output.map(o => ['/' + o.fileName, o.code ?? o.source]))
  const banner = '<div style="text-align:center;background:#173e32;color:#ecf7ef;font:14px system-ui;padding:9px">Local preview · Samples only · Try Clear or Overcast as the city<br><a style="text-decoration:underline" href="/">Open sample garden</a> · <a style="text-decoration:underline" target="_top" href="/phone">Phone view</a></div>'
  const html = pages.get('/index.html').replace('<body>', '<body>' + banner)
  preview.use((req, res, next) => {
    if (req.get('host') !== origin.slice(7) || (req.get('origin') && req.get('origin') !== origin)) return res.sendStatus(403)
    res.set('Cache-Control', 'no-store')
    next()
  })
  const enablePhotos = samplePhotos(preview, app, cloud)
  const enableSamples = () => {
    enablePhotos()
    process.env.OPENWEATHER_API_KEY = 'synthetic'
    globalThis.fetch = async url => sampleWeather(url)
  }
  if (!checking) enableSamples()
  // The normal login endpoint creates a temporary sample session. No real credentials needed.
  preview.get('/', (_req, res) => res.type('html').send(`<!doctype html><title>Local sample garden</title>
    <body>Opening the local sample garden…<script type="module">
    const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(${JSON.stringify(demo)}) })
    if (response.ok) {
      const { token, user } = await response.json()
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      location.replace('/dashboard')
    } else document.body.textContent = 'Could not open the sample garden. Restart the local preview.'
    </script></body>`))
  preview.use((req, res, next) => {
    if (req.path === '/health' || /^\/api\/(auth\/(login|logout|refresh|profile)|weather|recommendations\/recommend|plants(?:\/[^/]+(?:\/(journal(?:\/[^/]+)?|water|apply-watering-suggestion|watering\/[^/]+|moisture|photo|growth-photos|analyze))?)?)\/?$/.test(req.path)) {
      return app(req, res, next)
    }
    if (req.path.startsWith('/api/')) return res.status(503).json({ error: 'This integration is off in the local preview.' })
    next()
  })
  preview.get('/phone', (_req, res) => res.set('Content-Security-Policy', "default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'")
    .type('html').send(readFileSync(new URL('phone.html', import.meta.url), 'utf8')))
  preview.get('/plant-icon.svg', (_req, res) => res.type('svg').send(readFileSync('public/plant-icon.svg')))
  preview.get('/service-worker.js', (_req, res) => res.sendStatus(404))
  preview.get('*', (req, res) => {
    if (pages.has(req.path) && req.path !== '/index.html') return res.type(req.path.split('.').pop()).send(pages.get(req.path))
    if (req.path.startsWith('/assets/')) return res.sendStatus(404)
    res.set('Content-Security-Policy', "connect-src 'self'; worker-src 'none'; frame-ancestors 'self'").type('html').send(html)
  })
  if (checking) {
    await check(origin, enableSamples)
    console.log('OK: ' + migrations.length + ' migrations, legacy upgrade, web build, mobile CSS, auth, watering, journal, soil, daylight, weather, session renewal, photo form, analysis, quiz and sample restore.')
  } else {
    console.log('Plant Care local sample garden: ' + origin + '/')
    console.log('Use sample data only. Ctrl+C stops the preview. External integrations are off.')
    await Promise.race(['SIGINT', 'SIGTERM'].map(signal => once(process, signal)))
  }
}

// Rehearse an upgrade from the ten earlier migrations with three different legacy records.
// The same in-memory instance is then returned to its pre-upgrade state for the clean build.
async function checkUpgrade(sql) {
  await db.exec('BEGIN')
  try {
    await db.exec(`
      INSERT INTO users (id, email, password, "updatedAt")
      VALUES ('old', 'old@example.invalid', 'sample', now());
      INSERT INTO plants (id, "userId", name, type, "potSize", location, "lightLevel",
        "wateringFrequency", "baseWateringFrequency", "nextWateringDate", "updatedAt")
      SELECT id, 'old', 'Example', 'Pothos', 'Medium (6-8 inches)', 'Office', 'Medium light',
        11, 13, '2027-01-10 12:00', now()
      FROM (VALUES ('a'), ('b'), ('c')) AS plants(id);
      INSERT INTO health_checks (id, "plantId", status, issues, recommendations, "suggestedWateringFrequencyDays")
      VALUES ('check-a', 'a', 'Healthy', '{}', '{}', 13), ('check-b', 'b', 'Healthy', '{}', '{}', 9);
      INSERT INTO watering_logs (id, "plantId", "wateredAt") VALUES ('water-a', 'a', '2026-12-28 12:00');
    `)
    await db.exec(sql)
    const { rows } = await db.query(`SELECT id, "wateringOverrideDays" AS days FROM plants ORDER BY id`)
    assert.deepEqual(rows, [{ id: 'a', days: 13 }, { id: 'b', days: null }, { id: 'c', days: null }])
    const totals = (await db.query(`SELECT
      (SELECT count(*)::int FROM moisture_readings) AS readings,
      (SELECT count(*)::int FROM plants WHERE "nextWateringDate" = '2027-01-10 12:00' AND "wateringFrequency" = 11
        AND "lightSource" IS NULL AND "growLightHours" IS NULL AND "soilMix" IS NULL) AS preserved,
      (SELECT count(*)::int FROM watering_logs WHERE "wateredAt" = '2026-12-28 12:00') AS waterings`)).rows[0]
    assert.deepEqual(totals, { readings: 0, preserved: 3, waterings: 1 })
  } finally {
    await db.exec('ROLLBACK')
  }
}

async function check(origin, enableSamples) {
  const request = async (path, method = 'GET', body, token) => {
    const headers = { Origin: origin, 'Content-Type': 'application/json' }
    if (token) headers.Authorization = 'Bearer ' + token
    const response = await fetch(origin + path, { method, headers, body: JSON.stringify(body) })
    assert.ok(response.ok, method + ' ' + path + ' returned ' + response.status)
    return response.json()
  }
  assert.equal((await request('/health')).database, 'connected')
  const html = await (await fetch(origin + '/dashboard')).text()
  assert.ok(html.includes('Local preview'))
  const phone = await (await fetch(origin + '/phone')).text()
  assert.ok(phone.includes('320px') && phone.includes('375px') && phone.includes('<iframe'))
  const main = html.match(/src="(\/assets\/[^"]+\.js)"/)[1]
  const script = await (await fetch(origin + main)).text()
  assert.ok(script.length > 10000 && !script.includes('up.railway.app'))
  assert.equal((await fetch(origin + '/api/cron/send-watering-reminders', { method: 'POST' })).status, 503)
  const { token } = await request('/api/auth/login', 'POST', demo)
  const plants = await request('/api/plants', 'GET', undefined, token)
  assert.equal(plants.length, 4)
  const { plant } = await request('/api/plants', 'POST', {
    type: 'Pothos', name: 'Sample cutting', potSize: 'Small (4-6 inches)',
    location: 'Living room', lightLevel: 'Medium light',
  }, token)
  const path = '/api/plants/' + plant.id
  await request(path, 'PUT', { notes: 'Verified', lightSource: 'grow', growLightHours: 8.5, soilMix: 'retentive' }, token)
  await request(path + '/water', 'POST', {}, token)
  const updated = await request(path, 'GET', undefined, token)
  assert.equal(updated.notes, 'Verified')
  assert.equal(updated.wateringLogs.length, 1)
  const quiz = await request('/api/recommendations/recommend', 'POST', {
    experience: 'beginner', petsKids: 'none', maintenance: 'low', light: 'medium', space: 'desk', goals: ['stress_relief'],
  })
  assert.equal(quiz.recommendations.length, 5)
  assert.ok(quiz.recommendations.every(item => item.aiBlurb === null && item.catalogTip))
  await checkRecovery(updated)
  const cloud = (await import('../../backend/src/config/cloudinary.js')).default
  await checkCare({ request, token, origin, prisma, cloud })
  enableSamples()
  await promisify(execFile)(process.execPath, [
    'node_modules/vitest/vitest.mjs', 'run', '--no-cache', '--maxWorkers=1', '--configLoader', 'runner',
    '--config', '../tools/local-preview/vitest.config.mjs',
  ], {
    env: { ...process.env, SAMPLE_ORIGIN: origin, SAMPLE_PASSWORD: demo.password },
    timeout: 60000, windowsHide: true,
  })
}

async function checkRecovery(plant) {
  // Exercise histories without calling image hosting or analysis services.
  await prisma.moistureReading.create({ data: {
    plantId: plant.id, method: 'meter', unit: '1-10', value: 4.5, depthInches: 2, observedAt: new Date(),
  } })
  await prisma.healthCheck.create({ data: {
    plantId: plant.id, status: 'Healthy', issues: [], recommendations: [],
  } })
  await prisma.growthPhoto.create({ data: {
    plantId: plant.id, imageUrl: 'https://example.invalid/sample.jpg',
  } })
  const sql = readFileSync(new URL('recovery-check.sql', import.meta.url), 'utf8')
  const soilSql = readFileSync(new URL('soil-recovery-check.sql', import.meta.url), 'utf8')
  const [soilCounts] = (await db.query(soilSql)).rows
  assert.deepEqual(soilCounts, { readings: 1, unlinked_readings: 0 })
  const [counts] = (await db.query(sql)).rows
  assert.deepEqual(counts, {
    users: 1, plants: 5, waterings: 5, checks: 1, photos: 1, subscriptions: 0, sessions: 1,
    unowned_plants: 0, unlinked_history: 0,
  })
  await prisma.journalEntry.create({ data: {
    plantId: plant.id, day: '2025-10-10', kind: 'Observation', text: 'Sample note', digest: 'sample',
  } })
  const snapshot = await db.dumpDataDir('none')
  const restored = await PGlite.create('memory://', { loadDataDir: snapshot })
  try {
    assert.deepEqual((await restored.query(sql)).rows, [counts])
    assert.deepEqual((await restored.query(soilSql)).rows, [soilCounts])
    const journalSql = readFileSync(new URL('journal-recovery-check.sql', import.meta.url), 'utf8')
    assert.deepEqual((await restored.query(journalSql)).rows, [{ journal: 1, unlinked_journal: 0 }])
    const notes = await restored.query('SELECT day, kind, text FROM journal_entries WHERE "plantId" = $1', [plant.id])
    assert.deepEqual(notes.rows, [{ day: '2025-10-10', kind: 'Observation', text: 'Sample note' }])
    const reading = await restored.query('SELECT method, unit, value, "depthInches" FROM moisture_readings WHERE "plantId" = $1', [plant.id])
    assert.deepEqual(reading.rows, [{ method: 'meter', unit: '1-10', value: 4.5, depthInches: 2 }])
    // Prisma stores UTC in timestamp columns without a time zone.
    const { rows } = await restored.query(`
      SELECT p.notes, p."lightSource", p."growLightHours", p."soilMix", p."nextWateringDate" AT TIME ZONE 'UTC' AS "nextWateringDate",
        w."wateredAt" AT TIME ZONE 'UTC' AS "wateredAt", h.status, g."imageUrl"
      FROM plants p JOIN watering_logs w ON w."plantId" = p.id
      JOIN health_checks h ON h."plantId" = p.id JOIN growth_photos g ON g."plantId" = p.id
      WHERE p.id = $1`, [plant.id])
    assert.deepEqual(rows, [{
      lightSource: 'grow', growLightHours: 8.5, soilMix: 'retentive',
      notes: plant.notes, nextWateringDate: new Date(plant.nextWateringDate),
      wateredAt: new Date(plant.wateringLogs[0].wateredAt), status: 'Healthy',
      imageUrl: 'https://example.invalid/sample.jpg',
    }])
  } finally {
    await restored.close()
  }
}

try { await start() }
finally {
  http?.close()
  await prisma?.$disconnect()
  await socket.stop()
  await db.close()
}
