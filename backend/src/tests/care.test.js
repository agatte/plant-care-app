import { describe, it, expect, vi, afterEach } from 'vitest';
import { careSchedule, gardenDay, shiftDay } from '../services/careSchedule.js';
import { getCurrentWeather, weatherQuery } from '../services/weatherService.js';
import { analyzePlantHealth } from '../services/aiService.js';
import { createPlantSchema } from '../schemas/plant.js';
import catalog from '../data/recommendationPlants.js';
import { generateWateringReminderEmail } from '../utils/emailTemplates.js';

vi.unmock('../services/weatherService.js');
vi.unmock('../services/aiService.js');

const now = new Date('2026-12-28T22:00:00Z');
const specimen = {
  name: 'Sample', type: 'Monstera', location: 'Living room',
  potSize: 'Medium (6-8 inches)', lightLevel: 'Bright indirect light',
  wateringLogs: [{ wateredAt: new Date('2026-12-28T12:00:00Z') }],
};
const hot = { temperature: 92, humidity: 15 };
const cold = { temperature: 0, humidity: 90 };
const observation = (hours, condition, more = {}) => ({
  observedAt: new Date(+now - hours * 3600000), condition, ...more,
});
const schedule = (fields = {}, weather = null, clock = now) => careSchedule({ ...specimen, ...fields }, weather, clock);
const next = plan => gardenDay(plan.nextWateringDate);
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('Check estimates', () => {
  it('keeps the accepted base through history, weather and the next season', () => {
    const fields = { wateringOverrideDays: 13, baseWateringFrequency: 10, wateringFrequency: 8 };
    expect(next(schedule(fields, hot))).toBe('2027-01-10');
    expect(next(schedule(fields, null, new Date('2027-06-01T12:00:00Z')))).toBe('2027-01-10');
    const outdoors = { ...fields, location: 'Balcony' };
    const once = schedule(outdoors, hot);
    expect(once.wateringFrequency).toBe(11);
    expect(schedule({ ...outdoors, ...once }, hot).wateringFrequency).toBe(11);
    expect(schedule(outdoors, cold).wateringFrequency).toBe(15);
    expect(schedule(outdoors).wateringFrequency).toBe(13);
  });

  it('handles every light setting, separate pot sizes and custom names', () => {
    const levels = ['Direct sunlight', 'Bright light with some direct sun', 'Bright indirect light', 'Medium light', 'Low light'];
    expect(levels.map(lightLevel => schedule({ lightLevel }).wateringFrequency)).toEqual([8, 9, 10, 12, 14]);
    expect(schedule({ potSize: 'Small (4-6 inches)' }).wateringFrequency).toBe(8);
    expect(schedule({ potSize: 'Extra Large (10+ inches)' }).wateringFrequency).toBe(13);
    for (const type of ['Monstera deliciosa', 'ZZ Plant', 'Snake Plant', 'Pachira aquatica', 'Money Tree']) {
      expect(schedule({ type }).carePlan.generic).toBe(false);
    }
    expect(schedule({ type: 'A mystery plant' }).carePlan.generic).toBe(true);
    expect(schedule({ type: 'Monstera deliciosa' }).carePlan.guideKey).toBe('monstera');
    expect(schedule({ type: 'Pachira aquatica' }).carePlan.guideKey).toBe('money tree');
  });

  it('treats zero as a measurement and keeps outdoor temperatures outside', () => {
    expect(schedule({}, cold).wateringFrequency).toBe(10);
    expect(schedule({ location: 'Patio' }, { temperature: 0 }).wateringFrequency).toBe(12);
    expect(schedule({ location: 'Patio' }, { humidity: 0 }).wateringFrequency).toBe(9);
    expect(schedule({ moistureReadings: [observation(3, null, { temperatureF: 90, humidityPercent: 0 })] }, cold).wateringFrequency).toBe(8);
    expect(schedule({ moistureReadings: [observation(25, null, { temperatureF: 90 })] }).wateringFrequency).toBe(10);
  });

  it('keeps separate recent room measurements and expires each after 24 hours', () => {
    const moistureReadings = [
      observation(1, null, { temperatureF: 72 }),
      observation(6, 'damp', { humidityPercent: 0 }),
      observation(7, 'dry', { temperatureF: 90, humidityPercent: 80 }),
    ];
    const first = schedule({ moistureReadings, lightSource: 'window' }, { ...cold, daylightCloudPercent: 92 });
    expect(first.carePlan).toMatchObject({ temperature: 72, humidity: 0, skyDays: 1, climateDays: -1, signal: 'damp' });
    expect(first.wateringFrequency).toBe(10);
    expect(schedule({ moistureReadings }, cold, new Date(+now + 18 * 3600000)).carePlan)
      .toMatchObject({ temperature: 72, humidity: null });
  });

  it('uses sustained daylight for a window, never outdoor air or a single current cloud reading', () => {
    const overcast = { ...cold, daylightCloudPercent: 92, cloudPercent: 2 };
    const sunny = { ...hot, daylightCloudPercent: 0, cloudPercent: 100 };
    const window = { lightSource: 'window' };
    expect(schedule({}, overcast).wateringFrequency).toBe(10);
    expect(schedule(window, { ...cold, cloudPercent: 100 }).wateringFrequency).toBe(10);
    expect(schedule(window, overcast).wateringFrequency).toBe(11);
    expect(schedule(window, sunny).wateringFrequency).toBe(9);
    expect(schedule(window, overcast).carePlan.temperature).toBeNull();
    expect(schedule(window, overcast).carePlan.skyDays).toBe(1);
    expect(schedule({ ...window, wateringOverrideDays: 13 }, overcast).baseWateringFrequency).toBe(13);
    expect(schedule({ ...window, wateringOverrideDays: 13 }, overcast).wateringFrequency).toBe(14);
  });

  it('keeps lamp coverage separate from window light, mix and a saved interval', () => {
    const sky = { ...cold, daylightCloudPercent: 90 };
    const lamp = { lightSource: 'grow', growLightHours: 10 };
    const both = { ...lamp, lightSource: 'mixed' };
    expect(schedule(lamp, sky).wateringFrequency).toBe(9);
    expect(schedule(lamp, hot).wateringFrequency).toBe(9);
    expect(schedule(both, sky).wateringFrequency).toBe(9);
    expect(schedule({ ...both, growLightHours: null }, sky).carePlan.lampDays).toBe(0);
    expect(schedule({ ...both, lightLevel: 'Low light' }, sky).carePlan.lampDays).toBe(0);
    expect(schedule({ ...both, soilMix: 'retentive' }, sky).wateringFrequency).toBe(10);
    expect(schedule({ ...both, soilMix: 'fast', wateringOverrideDays: 13 }, sky).wateringFrequency).toBe(13);
    expect(schedule({ soilMix: 'fast' }).wateringFrequency).toBe(9);
    expect(schedule({ ...both, soilMix: 'fast' }, null, new Date('2027-04-01T14:00:00Z')).wateringFrequency).toBe(6);
    expect(schedule({ ...both, location: 'Patio' }, sky).carePlan.lampDays).toBe(0);
    expect(schedule({ location: 'Patio' }, sky).wateringFrequency).toBe(12);
    expect(schedule({ type: 'Air Plant', soilMix: 'retentive' }).carePlan.mixDays).toBe(0);
    expect(schedule({ ...lamp, wateringOverrideDays: 1, moistureReadings: [observation(2, 'wet')] }, hot).carePlan.signal).toBe('wet');
  });

  it('uses calendar dates across travel, daylight saving and a season boundary', () => {
    expect(gardenDay('2026-12-29T04:59:59Z')).toBe('2026-12-28');
    expect(gardenDay('2026-12-29T05:00:00Z')).toBe('2026-12-29');
    expect(shiftDay('2026-03-07', 2)).toBe('2026-03-09');
    expect(shiftDay('2026-10-31', 2)).toBe('2026-11-02');
    expect(schedule({}, null, new Date('2027-03-01T04:59:00Z')).wateringFrequency).toBe(10);
    expect(schedule({}, null, new Date('2027-03-01T05:00:00Z')).wateringFrequency).toBe(7);
  });

  it('asks for an inspection when watering history is unknown', () => {
    expect(next(schedule({ wateringLogs: [] }))).toBe('2026-12-28');
    expect(next(schedule({ wateringLogs: [], moistureReadings: [observation(1, 'damp')] }))).toBe('2026-12-30');
  });

  it('anchors a damp hold to the observation and ignores stale and pre-watering readings', () => {
    const past = { wateringLogs: [{ wateredAt: '2026-12-03T19:00:00Z' }] };
    const wet = { ...past, moistureReadings: [observation(1, 'wet')] };
    expect(next(schedule(wet))).toBe('2026-12-30');
    expect(next(schedule(wet, null, new Date(+now + 86400000)))).toBe('2026-12-30');
    expect(schedule({ ...past, moistureReadings: [observation(50, 'wet')] }).carePlan.signal).toBeNull();
    expect(schedule({ moistureReadings: [observation(18, 'dry')] }).carePlan.readingState).toBe('beforeWater');
    expect(next(schedule({ moistureReadings: [observation(1, 'dry')] }))).toBe('2026-12-28');
  });

  it('preserves a recent explicit observation and its depth when a newer meter value has no interpretation', () => {
    const plan = schedule({ wateringLogs: [], moistureReadings: [
      observation(1, null, { value: 5, unit: '1-10', depthInches: 1 }),
      observation(2, 'damp', { depthInches: 2, temperatureF: 80 }),
    ] });
    expect(plan.carePlan.signal).toBe('damp');
    expect(plan.carePlan.signalDepth).toBe(2);
    expect(next(plan)).toBe('2026-12-30');
    expect(plan.carePlan.temperature).toBe(80);
  });

  it('respects a deeper damp spot until a comparable recheck, watering or expiry', () => {
    const check = (...moistureReadings) => schedule({ wateringLogs: [], moistureReadings });
    const surface = observation(1, 'dry', { depthInches: 0 });
    const deep = observation(2, 'damp', { depthInches: 3 });
    const recheck = observation(1.5, 'dry', { depthInches: 3 });
    expect(check(surface, deep).carePlan).toMatchObject({ signal: 'damp', signalDepth: 3, dryAbove: true });
    expect(next(check(surface, deep))).toBe('2026-12-30');
    expect(check(surface, recheck, deep).carePlan.signal).toBe('dry');
    expect(check(surface, observation(49, 'wet', { depthInches: 3 })).carePlan.signal).toBe('dry');
    expect(schedule({ moistureReadings: [surface, observation(12, 'wet', { depthInches: 4 })] }).carePlan.signal).toBe('dry');
    expect(check(observation(1, 'dry'), deep).carePlan.signal).toBe('damp');
    expect(check(recheck, deep).carePlan.signal).toBe('dry');
    expect(check(surface, observation(1.3, 'wet', { depthInches: 0 })).carePlan.signal).toBe('dry');
  });

  it('all quiz defaults pass API validation', () => {
    expect(catalog.length).toBeGreaterThan(30);
    for (const rec of catalog) {
      const result = createPlantSchema.safeParse({ ...specimen, type: rec.name,
        potSize: rec.suggestedPotSize, lightLevel: rec.suggestedLightLevel });
      expect(result.success, rec.name).toBe(true);
    }
  });

  it('reminder copy asks for a check and does not prescribe a watering', () => {
    const email = generateWateringReminderEmail({}, [{ ...specimen, ...schedule() }]);
    expect(email.subject).toContain('check');
    expect(email.html).not.toContain('needs watering today');
  });
});

describe('Provider behavior with synthetic responses', () => {
  it('keeps the US state and country and coalesces simultaneous requests', async () => {
    expect(weatherQuery('Portland, Oregon')).toBe('Portland,OR,US');
    expect(weatherQuery('Portland, ME, US')).toBe('Portland,ME,US');
    expect(weatherQuery('Paris, FR')).toBe('Paris,FR');
    vi.stubEnv('OPENWEATHER_API_KEY', 'synthetic');
    const stub = vi.fn(async () => Response.json({ name: 'Portland', dt: Math.floor(Date.now() / 1000), main: { temp: 0, humidity: 0 } }));
    vi.stubGlobal('fetch', stub);
    const [a, b] = await Promise.all([getCurrentWeather('Portland, ME'), getCurrentWeather('Portland, Maine')]);
    expect(stub).toHaveBeenCalledTimes(1);
    expect(stub.mock.calls[0][0].searchParams.get('q')).toBe('Portland,ME,US');
    expect(a).toMatchObject({ temperature: 0, humidity: 0 });
    expect(a).toEqual(b);
  });

  it('separates clouds now, day length and the next two days of daylight, including zero cloud', async () => {
    vi.stubEnv('OPENWEATHER_API_KEY', 'synthetic');
    const dt = Math.floor(Date.now() / 1000);
    const coord = { lat: 0, lon: 10 };
    const stub = vi.fn(async url => {
      if (url.pathname.endsWith('/weather')) return Response.json({
        dt, coord, main: { temp: 45 }, clouds: { all: 100 }, sys: { sunrise: dt - 35000, sunset: dt - 800 },
      });
      const list = Array.from({ length: 16 }, (_, i) => ({
        dt: dt + (i + 1) * 10800, sys: { pod: i % 8 < 3 ? 'd' : 'n' },
        clouds: { all: i % 8 < 3 ? 0 : 100 },
      }));
      list.push({ dt: dt - 10800, sys: { pod: 'd' }, clouds: { all: 100 } });
      list.push({ dt: dt + 49 * 3600, sys: { pod: 'd' }, clouds: { all: 100 } });
      return Response.json({ list });
    });
    vi.stubGlobal('fetch', stub);
    const [a, b] = await Promise.all([getCurrentWeather('Sample City'), getCurrentWeather('Sample Alias')]);
    expect(a).toMatchObject({ cloudPercent: 100, daylightMinutes: 570, daylightCloudPercent: 0, temperature: 45 });
    expect(b.daylightCloudPercent).toBe(0);
    const requests = stub.mock.calls.filter(([url]) => url.pathname.endsWith('/forecast'));
    expect(requests).toHaveLength(1);
    expect(requests[0][0].searchParams.get('lat')).toBe('0');
    expect(requests[0][0].searchParams.get('cnt')).toBe('16');
  });

  it('keeps usable weather with no daylight signal on an unavailable or incomplete forecast', async () => {
    vi.stubEnv('OPENWEATHER_API_KEY', 'synthetic');
    const dt = Math.floor(Date.now() / 1000);
    const slot = (h, value) => ({ dt: dt + h * 3600, sys: { pod: 'd' }, clouds: { all: value } });
    const cases = [
      new Response('', { status: 401 }),
      Response.json({ list: [slot(3, 98), slot(6, 97), slot(9, 99), slot(12, 90)] }),
      Response.json({ list: [slot(3, 50), slot(6, 99), slot(6, 99), slot(24, 150), slot(27, -1), slot(30, null), slot(33, 99)] }),
      Response.json({ list: [null, {}, 0] }),
      new Error('timeout'),
    ];
    for (const [n, value] of cases.entries()) {
      vi.stubGlobal('fetch', vi.fn(async url => {
        if (url.pathname.endsWith('/weather')) return Response.json({
          dt, coord: { lat: n + 5, lon: 0 }, main: { temp: 58, humidity: 87 }, clouds: { all: -2 },
          sys: { sunrise: dt, sunset: dt - 500 },
        });
        if (value instanceof Error) throw value;
        return value;
      }));
      expect(await getCurrentWeather('Partial ' + n)).toMatchObject({
        temperature: 58, humidity: 87, cloudPercent: null, daylightMinutes: null, daylightCloudPercent: null,
      });
    }
  });

  it('does not synthesize missing, failed, malformed or stale weather', async () => {
    const stub = vi.fn();
    vi.stubGlobal('fetch', stub);
    vi.stubEnv('OPENWEATHER_API_KEY', '');
    expect(await getCurrentWeather('Example')).toBeNull();
    expect(stub).not.toHaveBeenCalled();
    vi.stubEnv('OPENWEATHER_API_KEY', 'synthetic');
    stub.mockResolvedValueOnce(Response.json({ main: { temp: 75 }, dt: 1 }))
      .mockResolvedValueOnce(Response.json({ main: {} }))
      .mockResolvedValueOnce(new Response('', { status: 401 }))
      .mockRejectedValueOnce(new Error('timeout'));
    for (let i = 0; i < 4; i++) expect(await getCurrentWeather('Example')).toBeNull();
    expect(stub).toHaveBeenCalledTimes(4);
  });

  it('makes no external request without an OpenAI key', async () => {
    vi.stubEnv('OPENAI_API_KEY', '  ');
    const stub = vi.fn();
    vi.stubGlobal('fetch', stub);
    await expect(analyzePlantHealth('sample')).rejects.toThrow('unavailable');
    expect(stub).not.toHaveBeenCalled();
  });

  it('discards contradictory interval suggestions and rejects truncated or malformed analyses', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'synthetic');
    vi.stubEnv('OPENAI_MODEL', 'test-model');
    const result = { status: 'Needs Attention', issues: ['Wilt'], recommendations: ['Check drainage'], suggestedWateringFrequencyDays: 5 };
    const answer = () => ({
      type: 'message', role: 'assistant', status: 'completed',
      content: [{ type: 'output_text', text: JSON.stringify(result) }],
    });
    const stub = vi.fn(async () => Response.json({ status: 'completed', output: [{ type: 'reasoning' }, answer()] }));
    vi.stubGlobal('fetch', stub);
    const ctx = { baseCheckDays: 10 };
    expect((await analyzePlantHealth('sample', ctx)).suggestedWateringFrequencyDays).toBeNull();
    const [url, options] = stub.mock.calls[0];
    expect(url).toBe('https://api.openai.com/v1/responses');
    expect(options.headers.Authorization).toBe('Bearer synthetic');
    expect(JSON.parse(options.body)).toMatchObject({
      model: 'test-model', store: false,
      text: { format: { name: 'plant_health', type: 'json_schema', strict: true, schema: { additionalProperties: false } } },
      input: [{ role: 'user', content: [{ type: 'input_image', image_url: 'data:image/jpeg;base64,sample' }, { type: 'input_text' }] }],
    });
    expect((await analyzePlantHealth('sample', { ...ctx, soil: 'wet' })).suggestedWateringFrequencyDays).toBeNull();
    expect((await analyzePlantHealth('sample', { ...ctx, soil: 'dry' })).suggestedWateringFrequencyDays).toBeNull();
    expect((await analyzePlantHealth('sample', { ...ctx, soil: 'dry', depthInches: 2 })).suggestedWateringFrequencyDays).toBe(5);
    expect((await analyzePlantHealth('sample', { ...ctx, soil: 'dry', depthInches: 0 })).suggestedWateringFrequencyDays).toBeNull();
    for (const response of [
      { output: [answer()] },
      { status: 'incomplete', output: [answer()] },
      { status: 'completed', output: [{ ...answer(), status: 'incomplete' }] },
      { status: 'completed', output: [{ ...answer(), content: [{ type: 'refusal', refusal: 'No' }] }] },
      { status: 'completed', output: [answer(), answer()] },
    ]) {
      stub.mockResolvedValueOnce(Response.json(response));
      await expect(analyzePlantHealth('sample', ctx)).rejects.toThrow();
    }
    result.issues = 'bad shape';
    await expect(analyzePlantHealth('sample', ctx)).rejects.toThrow();
  });
});
