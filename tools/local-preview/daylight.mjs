// No network. Exercise the same OpenWeather parsing and cache as the normal app.
export function sampleWeather(url) {
  const provider = new URL(url)
  if (provider.hostname !== 'api.openweathermap.org') throw new Error('External requests disabled')
  const dt = Math.floor(Date.now() / 1000)
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' }).format(new Date(dt * 1000))
  const sunrise = Date.parse(day + 'T13:00:00Z') / 1000
  const duration = 34200
  if (provider.pathname.endsWith('/forecast')) {
    const clear = provider.searchParams.get('lat') === '42'
    const list = Array.from({ length: 16 }, (_, i) => {
      const time = (Math.floor(dt / 10800) + i + 1) * 10800
      const daytime = (time - sunrise + 86400) % 86400 < duration
      return {
        dt: time, sys: { pod: daytime ? 'd' : 'n' },
        clouds: { all: daytime ? (clear ? 8 : 92) : (clear ? 100 : 0) },
      }
    })
    return Response.json({ list })
  }
  const city = provider.searchParams.get('q')?.split(',')[0].toLowerCase()
  if (city !== 'overcast' && city !== 'clear') return new Response('', { status: 404 })
  const clear = city === 'clear'
  return Response.json({
    dt, name: clear ? 'Clear' : 'Overcast', coord: { lat: clear ? 42 : 40, lon: -80 },
    main: { temp: 34, humidity: 75 }, clouds: { all: clear ? 12 : 88 },
    weather: [{ description: clear ? 'Clear sky' : 'Overcast' }],
    sys: { sunrise, sunset: sunrise + duration },
  })
}
