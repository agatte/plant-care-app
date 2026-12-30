import { logger } from '../utils/logger.js';

const cache = new Map();
const TTL = 10 * 60 * 1000;
const states = 'Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|District of Columbia'.toLowerCase().split('|');
const codes = 'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split(' ');

export function weatherQuery(location) {
  const parts = location.split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length === 2 || (parts.length === 3 && parts[2].toUpperCase() === 'US')) {
    const state = codes[states.indexOf(parts[1].toLowerCase())] ?? parts[1].toUpperCase();
    if (codes.includes(state)) return [parts[0], state, 'US'].join(',');
  }
  return parts.join(',');
}

const forecasts = new Map();
const percent = value => Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;

function dayLength(sys) {
  const { sunrise, sunset } = sys ?? {};
  const duration = sunset - sunrise;
  if (!Number.isFinite(sunrise) || !Number.isFinite(sunset) || sunrise <= 0 || sunset > 8640000000000 || duration <= 0 || duration > 86400) return null;
  return Math.round(duration / 60);
}

// The 3-hour forecast includes night slots. Only use daylight, across more than one day.
// A failed or partial forecast should leave the current observation available.
async function loadDaylight(lat, lon, key) {
  try {
    const url = new URL('https://api.openweathermap.org/data/2.5/forecast');
    url.search = new URLSearchParams({ lat, lon, appid: key, cnt: 16 });
    const response = await fetch(url, { signal: AbortSignal.timeout(2200) });
    if (!response.ok) return null;
    const { list } = await response.json();
    if (!Array.isArray(list)) return null;
    const start = Date.now() / 1000;
    const hours = new Map();
    for (const slot of list) {
      const time = slot?.dt;
      const clouds = percent(slot?.clouds?.all);
      if (Number.isFinite(time) && time > start && time <= start + 48 * 3600 &&
          slot.sys?.pod === 'd' && clouds !== null) hours.set(time, clouds);
    }
    if (hours.size < 4 || Math.max(...hours.keys()) - Math.min(...hours.keys()) < 18 * 3600) return null;
    return Math.round([...hours.values()].reduce((sum, value) => sum + value, 0) / hours.size);
  } catch {
    return null;
  }
}

async function daylightFor(coord, key) {
  const { lat, lon } = coord ?? {};
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const id = [lat, lon].join(',');
  const current = forecasts.get(id);
  if (current && current.expires > Date.now()) return current.result;
  if (forecasts.size >= 100) forecasts.delete(forecasts.keys().next().value);
  const entry = { expires: Date.now() + 3 * 3600000, result: loadDaylight(lat, lon, key) };
  forecasts.set(id, entry);
  const value = await entry.result;
  if (value === null) entry.expires = Date.now() + TTL;
  return value;
}

async function load(query, key) {
  try {
    const url = new URL('https://api.openweathermap.org/data/2.5/weather');
    url.search = new URLSearchParams({ q: query, appid: key, units: 'imperial' });
    const response = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!response.ok) {
      logger.warn('Weather lookup unavailable', { status: response.status });
      return null;
    }
    const data = await response.json();
    const { temp, feels_like: feelsLike, humidity } = data.main ?? {};
    const age = Date.now() - data.dt * 1000;
    if (!Number.isFinite(temp) || !Number.isFinite(data.dt) || age > 2 * 3600000 || age < -300000) return null;
    const conditions = data.weather?.[0];
    const daylightMinutes = dayLength(data.sys);
    return {
      temperature: Math.round(temp),
      feelsLike: Number.isFinite(feelsLike) ? Math.round(feelsLike) : null,
      humidity: percent(humidity),
      cloudPercent: percent(data.clouds?.all),
      daylightMinutes,
      sunriseAt: daylightMinutes ? new Date(data.sys.sunrise * 1000).toISOString() : null,
      sunsetAt: daylightMinutes ? new Date(data.sys.sunset * 1000).toISOString() : null,
      daylightCloudPercent: await daylightFor(data.coord, key),
      description: typeof conditions?.description === 'string' ? conditions.description : null,
      icon: /^\d\d[dn]$/.test(conditions?.icon) ? conditions.icon : null,
      city: data.name || query, country: data.sys?.country, observedAt: new Date(data.dt * 1000).toISOString(),
    };
  } catch {
    // Provider failures must not block logging real care or leak credentials in URLs.
    logger.warn('Weather lookup failed');
    return null;
  }
}

export async function getCurrentWeather(location) {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!location?.trim() || !key) return null;
  const query = weatherQuery(location);
  if (!query) return null;
  const current = cache.get(query);
  if (current && current.expires > Date.now()) return current.result;
  // The dashboard, list and detail can open together. Share one request for this city.
  if (cache.size >= 100) cache.delete(cache.keys().next().value);
  const entry = { expires: Date.now() + TTL, result: load(query, key) };
  cache.set(query, entry);
  const weather = await entry.result;
  if (!weather && cache.get(query) === entry) cache.delete(query);
  if (weather) entry.expires = Math.min(entry.expires, Date.parse(weather.observedAt) + 2 * 3600000);
  return weather;
}
