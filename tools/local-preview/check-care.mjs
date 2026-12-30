// These requests use the preview's in-memory PostgreSQL database and test session only.
import assert from 'node:assert/strict'
import { sampleWeather } from './daylight.mjs'

const openAIReply = value => Response.json({
  status: 'completed',
  output: [{
    type: 'message', role: 'assistant', status: 'completed',
    content: [{ type: 'output_text', text: JSON.stringify(value) }],
  }],
})

export async function checkCare({ request, token, origin, prisma, cloud }) {
  const call = (path, method, data) => request(path, method, data, token)
  const fields = {
    type: 'Monstera', name: 'Example', location: 'Living room',
    potSize: 'Medium (6-8 inches)', lightLevel: 'Bright indirect light',
  }
  const { plant } = await call('/api/plants', 'POST', fields)
  const path = '/api/plants/' + plant.id
  const detail = () => call(path)
  const date = d => new Date(d).toISOString().slice(0, 10)
  const { gardenDay, shiftDay, dayStamp } = await import('../../backend/src/services/careSchedule.js')
  const recent = dayStamp(shiftDay(gardenDay(), -4))
  const older = new Date(recent.getTime() - 6 * 86400000)
  const expected = date(recent.getTime() + 13 * 86400000)
  const consistent = async (day, count, interval = 13) => {
    const saved = await prisma.plant.findUnique({ where: { id: plant.id } })
    const single = await detail()
    const listed = (await call('/api/plants')).find(p => p.id === plant.id)
    for (const p of [saved, single, listed]) {
      assert.equal(p.baseWateringFrequency, 13)
      assert.equal(p.wateringFrequency, interval)
      assert.equal(date(p.nextWateringDate), day)
    }
    assert.equal(single.wateringLogs.length, count)
    assert.equal(listed.wateringLogs.length, Math.min(count, 1))
    for (const field of ['moistureReadings', 'lightSource', 'growLightHours', 'soilMix']) assert.ok(!(field in listed))
    assert.equal(listed.wateringLogs[0]?.wateredAt, single.wateringLogs[0]?.wateredAt)
  }
  await call(path + '/apply-watering-suggestion', 'POST', { suggestedFrequency: 13 })
  await call(path + '/water', 'POST', { wateredAt: date(recent) })
  await consistent(expected, 1)
  await call(path, 'PUT', { ...fields, notes: 'Leave my interval alone' })
  await consistent(expected, 1)
  await call(path + '/water', 'POST', { customDate: date(older) })
  await consistent(expected, 2)
  const { adjustWateringSchedules } = await import('../../backend/src/jobs/scheduleAdjuster.js')
  assert.equal((await adjustWateringSchedules()).errorCount, 0)
  await consistent(expected, 2)
  const last = (await detail()).wateringLogs[0]
  await call(path + '/watering/' + last.id, 'DELETE')
  await consistent(date(older.getTime() + 13 * 86400000), 1)
  const send = async (suffix, body, status, method = 'POST', root = path) => {
    const upload = body instanceof FormData
    const headers = { Origin: origin, Authorization: 'Bearer ' + token }
    if (!upload) headers['Content-Type'] = 'application/json'
    const res = await fetch(origin + root + suffix, { method, headers, body: upload ? body : JSON.stringify(body) })
    assert.equal(res.status, status, method + ' ' + suffix + ' returned ' + res.status)
    return res.json()
  }
  for (const input of ['2026-02-30', '2025-03-17 junk', '2099-01-01']) {
    await send('/water', { wateredAt: input }, 400)
  }
  const duplicate = await call(path + '/water', 'POST', { wateredAt: date(older) })
  assert.equal(duplicate.alreadyLogged, true)
  await consistent(date(older.getTime() + 13 * 86400000), 1)
  await send('/water', { wateredAt: '2025-11-02T23:30:00-05:00' }, 200)
  assert.equal((await send('/water', { wateredAt: '2025-11-02T01:30:00-04:00' }, 200)).alreadyLogged, true)
  await consistent(date(older.getTime() + 13 * 86400000), 2)
  assert.equal((await detail()).wateringLogs[1].wateredAt, '2025-11-03T04:30:00.000Z')

  // A write that fails after the observation must leave neither a stray event nor a new date.
  const { saveCare } = await import('../../backend/src/services/plantCare.js')
  await assert.rejects(saveCare(plant.id, plant.userId, null, async tx => {
    await tx.moistureReading.create({ data: { plantId: plant.id, method: 'touch', condition: 'wet', observedAt: new Date() } })
    throw new Error('interrupted observation')
  }), /interrupted observation/)
  assert.equal((await detail()).moistureReadings.length, 0)
  await consistent(date(older.getTime() + 13 * 86400000), 2)

  const other = await prisma.user.create({ data: { email: 'second@example.invalid', password: 'unusable' } })
  const foreign = await prisma.plant.create({ data: {
    ...fields, userId: other.id, wateringFrequency: 8, nextWateringDate: new Date(),
  } })
  const otherPath = '/api/plants/' + foreign.id
  const damp = { method: 'touch', condition: 'damp', depthInches: 2, note: 'sample private note' }
  const note = { day: date(older), kind: 'Plan', text: 'Consider a support' }
  const batch = { entries: [note, note] }
  await send('/journal', batch, 404, 'POST', otherPath)
  await send('/journal', { entries: [note, { ...note, day: '2025-02-30' }] }, 400)
  assert.deepEqual(await send('/journal', batch, 201), { added: 1, skipped: 1 })
  assert.deepEqual(await send('/journal', batch, 201), { added: 0, skipped: 2 })
  const noteId = (await detail()).journalEntries[0].id
  await send('/journal/' + noteId, note, 404, 'PUT', otherPath)
  await send('/journal/' + noteId, { ...note, text: 'Consider a stake' }, 200, 'PUT')
  assert.equal((await detail()).journalEntries[0].text, 'Consider a stake')
  assert.ok(!(await call('/api/plants')).some(p => 'journalEntries' in p))
  await consistent(date(older.getTime() + 13 * 86400000), 2)
  const air = (await call('/api/plants', 'POST', { ...fields, type: 'Tillandsia ionantha' })).plant
  const airPath = '/api/plants/' + air.id
  assert.equal((await call(airPath)).carePlan.soilApplicable, false)
  await send('/moisture', damp, 400, 'POST', airPath)
  await send('/moisture', damp, 404, 'POST', otherPath)
  assert.equal(await prisma.moistureReading.count({ where: { plantId: foreign.id } }), 0)
  for (const invalid of [
    { method: 'meter', value: 0 }, { method: 'sensor', value: 101 }, { method: 'touch' },
    { ...damp, plantId: foreign.id }, { ...damp, observedAt: '2099-03-05T05:00:00Z' },
    { ...damp, observedAt: 'invalid' }, { ...damp, depthInches: -1 }, { ...damp, value: 5 },
  ]) await send('/moisture', invalid, 400)
  await send('/moisture', { method: 'meter', value: 4.5, depthInches: 2 }, 201)
  await send('/moisture', { method: 'sensor', value: 0, observedAt: older.toISOString() }, 201)
  await consistent(date(older.getTime() + 13 * 86400000), 2)
  const now = Date.now()
  await send('/moisture', { ...damp, condition: 'dry' }, 201)
  await consistent(gardenDay(now), 2)
  await send('/moisture', damp, 201)
  await send('/moisture', { ...damp, condition: 'dry', observedAt: recent.toISOString() }, 201)
  const reloaded = await detail()
  assert.equal(reloaded.carePlan.signal, 'damp')
  assert.equal(reloaded.moistureReadings[0].depthInches, 2)
  assert.equal(reloaded.moistureReadings[0].note, damp.note)
  assert.equal(reloaded.moistureReadings.find(r => r.value === 4.5).unit, '1-10')
  assert.equal(reloaded.moistureReadings.find(r => r.value === 0).unit, '%')
  assert.equal(await prisma.moistureReading.count({ where: { plantId: plant.id } }), 5)
  assert.equal(await prisma.moistureReading.count({ where: { plantId: foreign.id } }), 0)
  assert.equal(JSON.stringify(await call('/api/plants')).includes(damp.note), false)
  await call(path, 'PUT', { wateringOverrideDays: 2 })
  assert.equal(date((await detail()).nextWateringDate), shiftDay(gardenDay(now), 2))
  assert.equal((await adjustWateringSchedules()).errorCount, 0)
  assert.equal(date((await detail()).nextWateringDate), shiftDay(gardenDay(now), 2))
  await call(path + '/water', 'POST', {})
  const repeats = await Promise.all([call(path + '/water', 'POST', {}), call(path + '/water', 'POST', {})])
  assert.ok(repeats.every(item => item.alreadyLogged))
  const after = await detail()
  assert.equal(after.wateringLogs.length, 3)
  assert.equal(after.carePlan.readingState, 'beforeWater')
  assert.equal(after.carePlan.signal, null)
  await call(path, 'PUT', { wateringOverrideDays: null, lightLevel: 'Bright light with some direct sun' })
  assert.equal((await detail()).wateringOverrideDays, null)
  const light = { lightLevel: 'Bright light with some direct sun', analysis: {
    average: { averageLux: 2000 }, timeOfDay: { morning: { lux: 2000 } },
  } }
  await call(path, 'PUT', { measuredLightData: light, lightLevel: light.lightLevel })
  const measured = await detail()
  assert.deepEqual(measured.measuredLightData, light)
  assert.equal(measured.lightLevel, light.lightLevel)
  assert.equal(measured.carePlan.lightFactor, 0.9)
  assert.equal((await prisma.moistureReading.count({ where: { plantId: { not: plant.id }, note: damp.note } })), 0)

  // Only injected doubles receive synthetic photos and model requests, never live services.
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR7sAAAAASUVORK5CYII=', 'base64')
  const image = () => {
    const data = new FormData()
    data.append('image', new Blob([png], { type: 'image/png' }), 'test.png')
    return data
  }
  const originalFetch = globalThis.fetch
  const config = cloud.config
  const stream = cloud.uploader.upload_stream
  let uploaded, providerBody, reply
  let uploads = 0
  const primary = 'https://example.invalid/first.png'
  let hostFails = false
  try {
    await send('/photo', image(), 404, 'PUT', otherPath)
    await send('/photo', image(), 503, 'PUT')
    await send('/analyze', image(), 503)
    cloud.config = () => ({ cloud_name: 'fake', api_key: 'fake', api_secret: 'fake' })
    cloud.uploader.upload_stream = (options, callback) => ({
      on() {},
      end(bytes) {
        uploaded = bytes
        uploads++
        callback(hostFails ? new Error('synthetic failure') : null,
          { secure_url: uploads === 1 ? primary : 'https://example.invalid/' + uploads + '.png' })
      },
    })
    await send('/photo', image(), 200, 'PUT')
    assert.deepEqual(uploaded, png)
    assert.equal((await detail()).imageUrl, primary)
    assert.equal((await call('/api/plants')).find(p => p.id === plant.id).imageUrl, primary)
    hostFails = true
    await send('/photo', image(), 502, 'PUT')
    await send('', image(), 502, 'PUT')
    assert.equal((await detail()).imageUrl, primary)
    hostFails = false
    const originalUpdate = prisma.plant.update
    const { logger } = await import('../../backend/src/utils/logger.ts')
    const originalLog = logger.error
    const expectedErrors = []
    try {
      logger.error = message => expectedErrors.push(message)
      prisma.plant.update = async () => { throw new Error('simulated write failure') }
      await send('/photo', image(), 500, 'PUT')
    } finally {
      logger.error = originalLog
      prisma.plant.update = originalUpdate
    }
    assert.deepEqual(expectedErrors, ['Failed to update photo'])
    assert.equal((await detail()).imageUrl, primary)
    const replacement = await send('/photo', image(), 200, 'PUT')
    assert.notEqual(replacement.plant.imageUrl, primary)
    assert.equal((await detail()).imageUrl, replacement.plant.imageUrl)
    await send('/growth-photos', image(), 201)
    assert.equal((await detail()).growthPhotos.length, 1)

    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith(origin + '/')) return originalFetch(url, options)
      assert.equal(url, 'https://api.openai.com/v1/responses')
      providerBody = JSON.parse(options.body)
      return reply === null ? new Response('', { status: 401 }) : openAIReply(reply)
    }
    const answers = {
      experience: 'beginner', petsKids: 'none', maintenance: 'low', light: 'medium', space: 'desk', goals: ['stress_relief'],
    }
    const quizRoute = '/api/recommendations/recommend'
    const catalog = (await request(quizRoute, 'POST', answers)).recommendations
    assert.deepEqual((await call(quizRoute, 'POST', answers)).recommendations, catalog)
    assert.equal((await detail()).healthAnalysisAvailable, false)
    await send('/analyze', image(), 503)
    process.env.OPENAI_API_KEY = 'synthetic'
    assert.equal((await detail()).healthAnalysisAvailable, true)
    assert.deepEqual((await request(quizRoute, 'POST', answers)).recommendations, catalog)
    assert.equal(providerBody, undefined)
    assert.ok(catalog.length > 0 && catalog.every(item => !item.aiBlurb && item.catalogTip))
    const matched = catalog[0].name
    reply = { matches: [{ name: matched, blurb: 'Sample match' }, { name: catalog[1].name, blurb: 7 }, { name: 'Unexpected', blurb: 'No' }] }
    const withModel = (await call(quizRoute, 'POST', answers)).recommendations
    assert.equal(providerBody.text.format.name, 'plant_matches')
    assert.equal(providerBody.store, false)
    assert.equal(providerBody.model, 'gpt-6.1-terra')
    assert.deepEqual(JSON.parse(providerBody.input[0].content[0].text), {
      preferences: answers, plants: catalog.map(({ name, scientificName, description }) => ({ name, scientificName, description })),
    })
    assert.deepEqual(withModel.map(item => item.name), catalog.map(item => item.name))
    assert.equal(withModel[0].aiBlurb, 'Sample match')
    assert.ok(withModel.slice(1).every(item => !item.aiBlurb))
    reply = null
    assert.deepEqual((await call(quizRoute, 'POST', answers)).recommendations, catalog)
    const before = uploads
    for (const invalid of [null, { status: 'Healthy' }, { status: 'Unknown', issues: [], recommendations: ['No'] }]) {
      reply = invalid
      await send('/analyze', image(), 502)
    }
    assert.equal(uploads, before)
    assert.equal((await detail()).healthChecks.length, 0)
    reply = { status: 'Needs Attention', issues: ['Yellow leaf'], recommendations: ['Check soil'], suggestedWateringFrequencyDays: 1 }
    await send('/analyze', image(), 200)
    const checked = await detail()
    assert.equal(checked.healthChecks[0].suggestedWateringFrequencyDays, null)
    assert.equal(checked.wateringLogs.length, 3)
    assert.equal(providerBody.text.format.name, 'plant_health')
    assert.match(providerBody.input[0].content[0].image_url, /^data:image\/png;base64,/)
    assert.ok(!JSON.stringify(providerBody).includes('Consider a stake'))
    assert.ok(!JSON.stringify(providerBody).includes(damp.note))
    assert.ok(!JSON.stringify(providerBody).includes('Leave my interval alone'))
    assert.equal((await call('/api/plants')).find(p => p.id === plant.id).healthChecks[0].status, 'Needs Attention')

    // Exercise the same profile, weather, detail, Home Hub list and scheduled paths as the app.
    const setCity = location => call('/api/auth/profile', 'PUT', { location })
    await setCity('Portland, Oregon')
    await send('', undefined, 503, 'GET', '/api/weather')
    const places = []
    let forecastRequests = 0
    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith(origin + '/')) return originalFetch(url, options)
      const provider = new URL(url)
      assert.equal(provider.hostname, 'api.openweathermap.org')
      const place = provider.searchParams.get('q')
      if (provider.pathname.endsWith('/forecast')) {
        forecastRequests++
        return sampleWeather(url)
      }
      if (['Overcast', 'Clear'].includes(place)) return sampleWeather(url)
      places.push(place)
      if (place === 'Albany,NY,US') return new Response('', { status: 503 })
      return Response.json({
        name: place.split(',')[0], dt: Math.floor(Date.now() / 1000),
        main: place === 'Portland,OR,US' ? { temp: 92, humidity: 15 } : { temp: 0, humidity: 70 },
      })
    }
    process.env.OPENWEATHER_API_KEY = 'synthetic'
    const today = gardenDay(after.wateringLogs[0].wateredAt)
    const indoor = await call(path, 'PUT', { wateringOverrideDays: 13 })
    assert.equal(indoor.plant.wateringFrequency, 13)
    await consistent(shiftDay(today, 13), 3)
    assert.equal(places.length, 0)
    assert.equal((await call('/api/weather')).temperature, 92)
    await call(path, 'PUT', { location: 'Balcony' })
    await consistent(shiftDay(today, 11), 3, 11)
    assert.equal((await detail()).carePlan.climate, 'outdoor')
    for (let i = 0; i < 2; i++) {
      assert.equal((await adjustWateringSchedules()).errorCount, 0)
      await consistent(shiftDay(today, 11), 3, 11)
    }
    assert.deepEqual(places, ['Portland,OR,US'])
    await setCity('Seattle, WA')
    assert.equal((await call('/api/weather')).temperature, 0)
    assert.equal((await detail()).wateringFrequency, 15)
    assert.equal((await adjustWateringSchedules()).errorCount, 0)
    await consistent(shiftDay(today, 15), 3, 15)
    await setCity('Albany, NY')
    await send('', undefined, 503, 'GET', '/api/weather')
    assert.equal((await adjustWateringSchedules()).errorCount, 0)
    await consistent(shiftDay(today, 13), 3)
    // Window light responds to sustained daylight. Freezing outdoor air stays outdoors.
    await setCity('Overcast')
    await send('', { lightSource: 'mixed', growLightHours: 8 }, 400, 'PUT')
    await call(path, 'PUT', { location: 'Living room', lightSource: 'window' })
    const windowPlan = (await detail()).carePlan
    assert.equal(windowPlan.daylightCloudPercent, 92)
    assert.equal(windowPlan.temperature, null)
    assert.equal(windowPlan.skyDays, 1)
    assert.equal((await call('/api/weather')).daylightMinutes, 570)
    await consistent(shiftDay(today, 14), 3, 14)
    for (const [city, interval] of [['Clear', 12], ['Overcast', 14]]) {
      await setCity(city)
      for (let run = 0; run < 2; run++) {
        assert.equal((await adjustWateringSchedules()).errorCount, 0)
        await consistent(shiftDay(today, interval), 3, interval)
      }
    }
    assert.equal(forecastRequests, 2)
    await send('', { growLightHours: 10 }, 400, 'PUT')
    await send('', { lightSource: 'grow', growLightHours: 25 }, 400, 'PUT')
    await send('', { lightSource: 'grow', growLightHours: '' }, 400, 'PUT')
    await send('', { soilMix: 'unknown' }, 400, 'PUT')
    const lamp = { lightSource: 'mixed', growLightHours: 10, soilMix: 'fast' }
    await call(path, 'PUT', lamp)
    assert.equal((await detail()).carePlan.lampSupported, true)
    await consistent(shiftDay(today, 13), 3)
    await call(path, 'PUT', { lightSource: 'window' })
    assert.equal((await detail()).growLightHours, null)
    await consistent(shiftDay(today, 14), 3, 14)
    await call(path, 'PUT', lamp)
    await call(path, 'PUT', { location: 'Patio' })
    const outside = await detail()
    assert.equal(outside.lightSource, null)
    assert.equal(outside.growLightHours, null)
    assert.equal(outside.soilMix, 'fast')
    await call(path, 'PUT', { location: 'Living room', ...lamp })

    const added = new FormData()
    for (const [key, value] of Object.entries({ ...fields, ...lamp, growLightHours: 9.5 })) added.append(key, value)
    const { plant: fromForm } = await send('', added, 201, 'POST', '/api/plants')
    assert.equal(fromForm.growLightHours, 9.5)
    assert.equal(fromForm.soilMix, 'fast')
    assert.equal(fromForm.lightSource, 'mixed')
    const addedPlan = (await call('/api/plants/' + fromForm.id)).carePlan
    assert.equal(addedPlan.mixDays, -1)
    assert.equal(addedPlan.lampSupported, true)
    assert.equal(addedPlan.skyDays, 0)
    assert.equal(fromForm.wateringFrequency, addedPlan.automaticDays)
    await send('/moisture', { method: 'sensor', value: 29, temperatureF: 91, humidityPercent: 28 }, 201)
    assert.equal((await detail()).carePlan.climate, 'room')
    await consistent(shiftDay(today, 11), 3, 11)
    await send('/moisture', { ...damp, condition: 'dry' }, 201)
    await send('/moisture', { method: 'meter', value: 7.1 }, 201)
    assert.equal((await adjustWateringSchedules()).errorCount, 0)
    await consistent(today, 3, 11)
    assert.equal((await detail()).carePlan.signalDepth, 2)
    await send('/moisture', { ...damp, depthInches: 3 }, 201)
    await send('/moisture', { ...damp, condition: 'dry', depthInches: 0 }, 201)
    const mixed = await detail()
    assert.equal(mixed.carePlan.signal, 'damp')
    assert.equal(mixed.carePlan.dryAbove, true)
    assert.equal(mixed.carePlan.signalDepth, 3)
    await consistent(shiftDay(today, 11), 3, 11)

    // Soil context may guide a health check, but only the grower can adopt an interval.
    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith(origin + '/')) return originalFetch(url, options)
      assert.equal(url, 'https://api.openai.com/v1/responses')
      providerBody = JSON.parse(options.body)
      const analysis = { status: 'Needs Attention', issues: ['Yellow leaf'], recommendations: ['Check drainage'], suggestedWateringFrequencyDays: 16 }
      return openAIReply(analysis)
    }
    const withNotes = image()
    withNotes.append('includeJournal', 'true')
    await send('/analyze', withNotes, 200)
    const context = providerBody.input[0].content[1].text
    assert.deepEqual(JSON.parse(context).journal, [{ ...note, text: 'Consider a stake' }])
    assert.equal(JSON.parse(context).loggedWaterings.length, 3)
    assert.ok(JSON.parse(context).readings.some(row => row.depthInches === 3))
    assert.ok(context.includes('"scheduledLightHours":10') && context.includes('"soilMix":"fast"'))
    assert.ok(context.includes('"soil":"damp"') && context.includes('"depthInches":3'))
    assert.ok(!context.includes(damp.note) && !context.includes(plant.id) && !context.includes(fields.name))
    const reviewed = await detail()
    assert.equal(reviewed.healthChecks[0].suggestedWateringFrequencyDays, 16)
    assert.equal(reviewed.wateringOverrideDays, 13)
    await consistent(shiftDay(today, 11), 3, 11)
  } finally {
    globalThis.fetch = originalFetch
    process.env.OPENAI_API_KEY = ''
    process.env.OPENWEATHER_API_KEY = ''
    cloud.config = config
    cloud.uploader.upload_stream = stream
  }
}
