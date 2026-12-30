import { useState, useEffect } from 'react';
import { Cloud, Droplets, RefreshCw } from 'lucide-react';
import api from '../utils/api';
import useGardenReturn from '../utils/useGardenReturn';
import { apiMessage, gardenTimeZone } from '../utils/plantHelpers';
import { useAuth } from '../context/AuthContext';

export default function WeatherWidget({ onRefresh }) {
  const { user, updateUser } = useAuth();
  const location = user?.location ?? '';
  const [city, setCity] = useState(location);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [weather, setWeather] = useState(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setWeather(null);
    setError('');
    if (!location) return;
    setBusy(true);
    api.get('/weather', { timeout: 8000 })
      .then(res => {
        if (!current) return;
        if (!Number.isFinite(res.data?.temperature)) throw new Error('Missing observation');
        setWeather(res.data);
      })
      .catch(err => { if (current) setError(apiMessage(err, 'No current weather. Outdoor checks use the base interval.')); })
      .finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, [location, attempt]);

  useGardenReturn(() => setAttempt(n => n + 1));

  const save = async event => {
    event.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const { data } = await api.put('/auth/profile', { location: city.trim() });
      updateUser({ ...user, ...data.user });
      setEditing(false);
      setAttempt(n => n + 1);
      onRefresh();
    } catch (err) {
      setSaveError(apiMessage(err, 'City was not saved. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card min-w-0 bg-gradient-to-br from-water-50 to-earth-50 border-water-200/50 dark:from-water-600/10 dark:to-primary-900/20">
      <div className="flex items-center justify-between gap-2 mb-2">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-water-700 dark:text-water-400">
          <Cloud className="w-4 h-4 shrink-0" /> Outdoor weather
        </h2>
        {location && !editing && <button type="button" disabled={busy} onClick={() => { setAttempt(n => n + 1); onRefresh(); }}
          aria-label="Refresh weather and check dates" className="p-2 text-water-700 dark:text-water-400 rounded-full hover:bg-water-100 dark:hover:bg-gray-700">
          <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
        </button>}
      </div>
      {editing ? (
        <form onSubmit={save} className="space-y-2">
          <label className="block text-sm text-stone-700 dark:text-gray-200">
            Garden city
            <input required minLength={2} maxLength={120} value={city} onChange={e => setCity(e.target.value)}
              placeholder="City, state, US" className="input-field mt-1 min-w-0" />
          </label>
          <p className="text-xs text-stone-600 dark:text-gray-400">Used with OpenWeather. Enter the city where your plants live.</p>
          {saveError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{saveError}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-secondary !px-2 text-sm" disabled={saving} onClick={() => setEditing(false)}>Cancel</button>
            <button className="btn-primary !px-2 text-sm" disabled={saving || city.trim().length < 2}>Save</button>
          </div>
        </form>
      ) : (
        <>
          {weather ? (
            <>
              <p className="text-sm text-stone-600 dark:text-gray-300 [overflow-wrap:anywhere]">
                {weather.city} · {new Date(weather.observedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: gardenTimeZone })} ET
              </p>
              <div className="flex flex-wrap items-center gap-x-4 my-2">
                <span className="text-3xl font-serif font-bold text-stone-900 dark:text-gray-100">{weather.temperature}°F</span>
                {weather.humidity != null && <span className="flex items-center gap-1 text-sm text-stone-700 dark:text-gray-200">
                  <Droplets className="w-4 h-4 text-water-500" />{weather.humidity}% humidity
                </span>}
              </div>
              <p className="text-sm text-stone-600 dark:text-gray-300">
                {[weather.description, weather.cloudPercent != null && `${weather.cloudPercent}% clouds now`].filter(Boolean).join(' · ')}
              </p>
              <div className="mt-3 border-t border-water-200/70 dark:border-gray-600 pt-2 text-sm text-stone-700 dark:text-gray-200">
                {weather.daylightMinutes != null && <p>{Math.floor(weather.daylightMinutes / 60)}h {weather.daylightMinutes % 60}m of daylight today</p>}
                <p>{weather.daylightCloudPercent == null ? 'Daylight forecast unavailable.' :
                  `${weather.daylightCloudPercent}% average cloud cover during daylight · next 48 hours`}</p>
              </div>
            </>
          ) : <p className="text-sm text-stone-600 dark:text-gray-300" role="status">
            {busy ? 'Checking conditions…' : error || 'Set a garden city for window light and outdoor estimates.'}
          </p>}
          <p className="text-xs text-stone-600 dark:text-gray-400 mt-2">
            Forecast clouds can affect window and outdoor plants. Indoor temperature and humidity come from your room readings.
          </p>
          <button type="button" onClick={() => { setCity(location); setSaveError(''); setEditing(true); }}
            className="mt-2 text-sm text-primary-700 dark:text-primary-300 font-medium underline underline-offset-2">
            {location ? 'Change garden city' : 'Set garden city'}
          </button>
        </>
      )}
    </section>
  );
}
