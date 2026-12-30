import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import api from '../utils/api';
import { apiMessage, gardenDay, gardenTimeZone } from '../utils/plantHelpers';

const kinds = ['Observation', 'Care', 'Repotting', 'Light', 'Plan', 'History'];
const field = 'w-full min-w-0 rounded-lg border border-stone-300 bg-white dark:bg-gray-800 dark:border-gray-600 p-2';
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: gardenTimeZone });
const join = items => items.filter(Boolean).join(' · ');
const unit = (value, suffix) => value != null && String(value) + suffix;
const key = row => JSON.stringify([row.day, row.kind, row.text.trim().normalize().replace(/\s+/g, ' ')]);

function timeline(plant) {
  const rows = [...(plant.journalEntries || [])];
  function add(at, kind, text) {
    if (at) rows.push({ day: gardenDay(at), at, kind, text });
  }
  for (const w of plant.wateringLogs || []) add(w.wateredAt, 'Watered', w.notes);
  for (const r of plant.moistureReadings || []) add(r.observedAt, 'Soil check', join([
    r.method, r.condition, unit(r.value, r.unit === '%' ? '%' : ' (1–10)'), unit(r.depthInches, ' in deep'),
    unit(r.temperatureF, '°F'), unit(r.humidityPercent, '% humidity'), r.note,
  ]));
  for (const h of plant.healthChecks || []) add(h.analyzedAt, 'AI report', join([h.status, ...(h.issues || [])]));
  for (const p of plant.growthPhotos || []) add(p.takenAt, 'Growth photo', p.note);
  return rows.sort((a, b) => b.day.localeCompare(a.day) || (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
}

export default function CareJournal({ plant, onUpdate }) {
  const [draft, setDraft] = useState(null);
  const [review, setReview] = useState(null);
  const [summary, setSummary] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const rows = timeline(plant);
  const selected = review?.entries.filter(e => e.checked).map(e => e.note);
  const when = r => join([r.day, r.at && clock.format(new Date(r.at)) + ' ET', r.kind]);

  async function preview(file) {
    if (!file) return;
    setStatus('');
    setBusy(true);
    setReview(null);
    try {
      if (file.size > 500000) throw Error();
      const data = JSON.parse(await file.text());
      if (data.version !== 1 || typeof data.plant !== 'string' || !data.plant.trim() ||
        !Array.isArray(data.entries) || !data.entries.length || data.entries.length > 50) throw Error();
      const seen = new Set((plant.journalEntries || []).map(key));
      const entries = data.entries.map(({ day, kind, text }) => {
        if (typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day) || day > gardenDay() ||
          new Date(day).toISOString().slice(0, 10) !== day || !kinds.includes(kind) ||
          typeof text !== 'string' || !text.trim() || text.length > 2000) throw Error();
        const note = { day, kind, text };
        const duplicate = seen.has(key(note));
        seen.add(key(note));
        const matches = rows.filter(r => r.day === day);
        return { note, duplicate, matches, checked: !duplicate && !matches.length };
      });
      setReview({ source: data.plant, entries });
    } catch {
      setStatus('Choose a valid Plant Care journal JSON file with 1–50 dated notes.');
    } finally {
      setBusy(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const path = '/plants/' + plant.id + '/journal';
      if (draft?.id) {
        const { day, kind, text } = draft;
        await api.put(path + '/' + draft.id, { day, kind, text });
        setStatus('Note updated.');
      } else {
        const { data } = await api.post(path, { entries: draft ? [draft] : selected });
        setStatus(data.added + ' saved · ' + data.skipped + ' duplicates skipped');
      }
      setDraft(null);
      setReview(null);
      await onUpdate();
    } catch (err) {
      setStatus(apiMessage(err, 'Could not save. Check the dates and try again.'));
    } finally {
      setBusy(false);
    }
  }

  function describe() {
    setStatus('');
    setSummary([
      join([plant.name, plant.type, plant.location, plant.potSize, plant.soilMix]),
      join([plant.lightLevel, plant.lightSource, unit(plant.growLightHours, ' scheduled light hours')]),
      plant.notes, 'Recent history (up to 30 events, Eastern dates). Plans are unconfirmed.',
      ...rows.slice(0, 30).map(r => join([when(r), r.text])),
    ].filter(Boolean).join('\n'));
  }

  const idle = !draft && !review && summary == null;
  return (
    <details className="card !p-4 sm:!p-6 text-sm min-w-0 [overflow-wrap:anywhere]">
      <summary className="cursor-pointer text-lg font-semibold">
        <BookOpen className="inline mr-2 text-emerald-600" size={20} />Care journal
        <span className="ml-2 font-normal text-sm">{rows.length} events</span>
      </summary>
      <p className="my-3">Notes stay in this plant’s journal. Use the watering and soil controls to change check dates.</p>
      {idle && !busy && <div className="flex flex-wrap gap-2">
        <button className="btn-primary" onClick={() => { setStatus(''); setDraft({ day: gardenDay(), kind: kinds[0], text: '' }); }}>Add note</button>
        <label className="btn-secondary cursor-pointer focus-within:ring">
          Import notes<input className="sr-only" type="file" accept=".json" onChange={e => { preview(e.target.files[0]); e.target.value = ''; }} />
        </label>
        <button className="btn-secondary" onClick={describe}>Review summary</button>
      </div>}
      {summary != null && <div className="space-y-2">
        <p>Edit before copying to ChatGPT. Nothing is sent automatically.</p>
        <textarea aria-label="Plant summary" className={field} rows={8} value={summary} onChange={e => setSummary(e.target.value)} />
        <button className="btn-primary mr-2" onClick={async () => {
          try { await navigator.clipboard.writeText(summary); setStatus('Copied.'); }
          catch { setStatus('Select and copy the text above.'); }
        }}>Copy summary</button>
        <button className="btn-secondary" onClick={() => { setSummary(null); setStatus(''); }}>Close summary</button>
      </div>}
      {(draft || review) && <form onSubmit={save}>
        <fieldset disabled={busy} className="space-y-3 min-w-0">
          {draft && <>
            <div className="grid gap-2 sm:grid-cols-2">
              <label>Entry date<input className={field} required type="date" max={gardenDay()} value={draft.day} onChange={e => setDraft({ ...draft, day: e.target.value })} /></label>
              <label>Category<select className={field} value={draft.kind} onChange={e => setDraft({ ...draft, kind: e.target.value })}>
                {kinds.map(k => <option key={k}>{k}</option>)}
              </select></label>
            </div>
            <textarea aria-label="Journal note" className={field} required rows={4} maxLength={2000} value={draft.text} onChange={e => setDraft({ ...draft, text: e.target.value })} />
          </>}
          {review && <>
            <p>Review notes from <strong>{review.source}</strong>. Days with existing events start unchecked.</p>
            {review.entries.map(({ note, duplicate, matches, checked }, i) =>
              <label key={i} className="block border-l-2 border-emerald-500 pl-3">
                <input type="checkbox" disabled={duplicate} checked={checked} onChange={() =>
                  setReview({ ...review, entries: review.entries.map((e, j) => j === i ? { ...e, checked: !checked } : e) })} />
                {' '}{when(note)} {duplicate && '· Duplicate'}
                <span className="block">{note.text}</span>
                {!duplicate && matches.map((r, j) => <small className="block" key={j}>Existing · {r.kind} {r.text}</small>)}
              </label>)}
            <label className="block"><input type="checkbox" required /> These notes belong to {plant.name} ({plant.type})</label>
          </>}
          <button className="btn-primary mr-2" disabled={draft ? !draft.text.trim() : !selected.length}>{draft ? 'Save note' : 'Import ' + selected.length}</button>
          <button type="button" className="btn-secondary" onClick={() => { setReview(null); setDraft(null); setStatus(''); }}>Cancel</button>
        </fieldset>
      </form>}
      <p aria-live="polite" className="mt-2">{status}</p>
      <ol className="divide-y dark:divide-gray-700">
        {rows.slice(0, all ? undefined : 5).map((r, i) => <li className="py-3" key={i}>
          <strong>{when(r)}</strong>
          {r.id && idle && !busy && <button className="ml-3 underline" onClick={() => { setStatus(''); setDraft(r); }}>Edit note</button>}
          <p className="whitespace-pre-wrap">{r.text}</p>
        </li>)}
      </ol>
      {rows.length > 5 && <button className="underline" onClick={() => setAll(!all)}>{all ? 'Show recent' : 'Show full history'}</button>}
    </details>
  );
}
