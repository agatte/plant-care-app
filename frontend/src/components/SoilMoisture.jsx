import { useState } from 'react';
import { ChevronDown, Droplets, Plus } from 'lucide-react';
import api from '../utils/api';
import { apiMessage, formatDate, gardenTimeZone, shortDate } from '../utils/plantHelpers';

const methods = { touch: 'By feel', meter: '1–10 meter', sensor: '% sensor' };
const conditions = { dry: 'Dry', damp: 'Damp', wet: 'Wet' };
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: gardenTimeZone });

function localMinute() {
  const now = new Date();
  return new Date(+now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function readingLabel(row) {
  const raw = row.method === 'touch' ? null : row.unit === '%' ? `${row.value}%` : `${row.value}/10`;
  return [raw, conditions[row.condition], row.depthInches != null && (row.depthInches === 0 ? 'surface' : `${row.depthInches} in deep`)]
    .filter(Boolean).join(' · ');
}

function readingAge(row) {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(row.observedAt)) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  const days = Math.floor(minutes / 1440);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function Reading({ row, latest }) {
  const when = new Date(row.observedAt);
  return (
    <div className="space-y-1 min-w-0 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 justify-between">
        <p className={`font-semibold text-stone-900 dark:text-stone-100 ${latest ? 'text-lg' : 'text-sm'}`}>{readingLabel(row)}</p>
        {latest && <span className="text-xs font-medium text-stone-600 dark:text-gray-300">{readingAge(row)}</span>}
      </div>
      <p className="text-xs text-stone-600 dark:text-gray-400">
        {methods[row.method]} · <time dateTime={row.observedAt}>{formatDate(when)} at {clock.format(when)} ET</time>
        {row.temperatureF != null && ` · ${row.temperatureF}°F`}
        {row.humidityPercent != null && ` · ${row.humidityPercent}% RH`}
      </p>
      {row.note && <p className="text-sm text-stone-700 dark:text-gray-200 whitespace-pre-wrap">{row.note}</p>}
    </div>
  );
}

function SoilForm({ plant, cancel, saved }) {
  const [method, setMethod] = useState('touch');
  const [condition, setCondition] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const meter = method === 'meter';
  const touch = method === 'touch';

  const submit = async event => {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const payload = { method };
    if (condition) payload.condition = condition;
    if (fields.get('note')?.trim()) payload.note = fields.get('note').trim();
    for (const name of ['value', 'depthInches', 'temperatureF', 'humidityPercent']) {
      const value = fields.get(name);
      if (value != null && value !== '') payload[name] = Number(value);
    }
    const when = fields.get('observedAt');
    if (when) {
      if (new Date(when) > new Date()) { setError('Choose a time that has already passed.'); return; }
      payload.observedAt = new Date(when).toISOString();
    }
    setError('');
    setSaving(true);
    try {
      await api.post(`/plants/${plant.id}/moisture`, payload);
    } catch (err) {
      setError(apiMessage(err, 'The reading was not saved. Try again.'));
      setSaving(false);
      return;
    }
    saved();
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-4 min-w-0 text-sm text-stone-700 dark:text-gray-200">
      <fieldset className="min-w-0">
        <legend className="mb-2 font-medium">How did you check?</legend>
        <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 dark:bg-gray-800 rounded-xl">
          {Object.entries(methods).map(([id, name]) => (
            <label key={id} className="min-w-0">
              <input type="radio" className="peer sr-only" name="method" value={id} checked={method === id}
                onChange={() => { setMethod(id); setCondition(''); }} />
              <span className="cursor-pointer flex items-center justify-center h-full min-h-11 px-1 text-center text-xs sm:text-sm font-medium rounded-lg peer-checked:bg-white dark:peer-checked:bg-gray-600 peer-checked:shadow-sm peer-checked:text-primary-800 dark:peer-checked:text-primary-200 peer-focus-visible:ring-2 ring-primary-500">{name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {!touch && (
        <div>
          <label className="block font-medium">
            {meter ? 'Meter reading (1–10)' : 'Sensor reading (%)'}
            <input className="input-field mt-1 min-w-0 text-base" key={method} name="value" required type="number"
              inputMode="decimal" min={meter ? 1 : 0} max={meter ? 10 : 100} step="any" />
          </label>
          <p className="text-xs text-stone-500 dark:text-gray-400 mt-1.5">Each meter has its own scale. A number alone won’t change the date.</p>
        </div>
      )}
      <fieldset className="min-w-0">
        <legend className="mb-2 font-medium">Soil condition{!touch && ' (optional)'}</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(conditions).map(([id, label]) => (
            <button type="button" key={id} aria-pressed={condition === id}
              onClick={() => setCondition(condition === id ? '' : id)}
              className={`min-h-11 rounded-xl border text-sm font-medium transition-colors ${condition === id
                ? 'bg-primary-600 border-primary-600 text-white'
                : 'border-border-light dark:border-border-dark hover:border-primary-400'}`}>{label}</button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block min-w-0">Depth in inches (optional)
          <input name="depthInches" className="input-field min-w-0 mt-1 text-base" type="number" inputMode="decimal" min="0" max="60" step="any" placeholder="0 for surface" />
        </label>
        <label className="block min-w-0">Checked at (device time)
          <input name="observedAt" type="datetime-local" max={localMinute()} className="input-field garden-date mt-1" />
          <span className="block mt-1 text-xs text-stone-500 dark:text-gray-400">Leave blank for now.</span>
        </label>
      </div>
      {!plant.carePlan?.outdoor && (
        <details>
          <summary className="cursor-pointer text-primary-700 dark:text-primary-300 font-medium">Add room conditions (optional)</summary>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <label className="min-w-0">Room °F
              <input name="temperatureF" className="input-field mt-1 min-w-0 text-base" type="number" step="any" min="-50" max="150" inputMode="decimal" />
            </label>
            <label className="min-w-0">Humidity %
              <input name="humidityPercent" className="input-field mt-1 min-w-0 text-base" type="number" step="any" min="0" max="100" inputMode="decimal" />
            </label>
          </div>
        </details>
      )}
      <label className="block">Note (optional)
        <textarea name="note" maxLength={500} rows={2} className="input-field mt-1 text-base" placeholder="Where you checked, pot weight or drainage…" />
      </label>
      <p className="text-xs text-stone-600 dark:text-gray-400">This records one spot in the pot. It never logs a watering.</p>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <button type="button" disabled={saving} className="btn-secondary !px-3" onClick={cancel}>Cancel</button>
        <button type="submit" disabled={saving || (touch && !condition)} className="btn-primary !px-3">
          {saving ? 'Saving…' : 'Save reading'}
        </button>
      </div>
    </form>
  );
}

export default function SoilMoisture({ plant, onUpdate }) {
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [latest, ...history] = plant.moistureReadings ?? [];
  const previous = history.find(r => r.method === latest.method && r.unit === latest.unit && r.depthInches === latest.depthInches);
  const outdated = plant.carePlan?.readingState === 'old';
  const beforeWater = plant.carePlan?.readingState === 'beforeWater';
  const close = () => setOpen(false);

  return (
    <section className="card min-w-0 !p-4 sm:!p-6" aria-labelledby="soil-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="soil-title" className="flex items-center gap-2 text-lg font-serif font-semibold text-stone-900 dark:text-gray-100">
          <Droplets className="w-5 h-5 text-primary-600 dark:text-primary-400" /> Soil moisture
        </h2>
        {!open && <button type="button" onClick={() => { setOpen(true); setConfirmed(false); }}
          className="btn-secondary !px-3 !py-2 text-sm flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Log reading
        </button>}
      </div>
      {confirmed && <p className="mt-3 text-sm text-primary-700 dark:text-primary-300" role="status">Reading saved. Watering history unchanged.</p>}
      {open && <SoilForm plant={plant} cancel={close} saved={async () => {
        close();
        setConfirmed(true);
        await onUpdate();
      }} />}
      {latest ? (
        <>
          <div className="mt-4 rounded-organic-sm bg-earth-50 dark:bg-gray-800 p-4 space-y-2">
            <Reading row={latest} latest />
            {(outdated || beforeWater) && (
              <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                {beforeWater ? 'Taken before the latest watering.' : 'More than two days old.'} Check again for current conditions.
              </p>
            )}
            {previous && <p className="text-xs text-stone-600 dark:text-gray-300">Previous on this scale{latest.depthInches != null ? ' at this depth' : ' · depth unknown'} · {shortDate(previous.observedAt)} · {readingLabel(previous)}</p>}
          </div>
          {history.length > 0 && <details className="mt-3 group">
            <summary className="flex items-center gap-1 cursor-pointer text-sm font-medium text-primary-700 dark:text-primary-300">
              <ChevronDown className="h-4 w-4 group-open:rotate-180" /> Earlier readings ({history.length})
            </summary>
            <ol className="mt-1 max-h-72 overflow-y-auto divide-y divide-stone-200 dark:divide-gray-700">
              {history.map(row => <li key={row.id} className="py-3"><Reading row={row} /></li>)}
            </ol>
          </details>}
        </>
      ) : !open && (
        <p className="text-sm mt-3 text-stone-600 dark:text-gray-300">No readings yet. Check by feel or enter a meter reading. Use a similar spot and depth each time.</p>
      )}
    </section>
  );
}
