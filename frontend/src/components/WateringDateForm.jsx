import { useId, useState } from 'react';
import { Loader2 } from 'lucide-react';
import api from '../utils/api';
import { apiMessage, formatDate, gardenDay } from '../utils/plantHelpers';

export default function WateringDateForm({ plantId, onSaved, onCancel }) {
  const inputId = useId();
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async event => {
    event.preventDefault();
    if (!value || saving) return;
    setSaving(true);
    setError('');
    let alreadyLogged;
    try {
      const response = await api.post(`/plants/${plantId}/water`, { wateredAt: value });
      alreadyLogged = response.data?.alreadyLogged;
    } catch (err) {
      setError(apiMessage(err, 'Could not save this watering. Please try again.'));
      setSaving(false);
      return;
    }
    const day = formatDate(value + 'T12:00:00Z');
    onSaved(alreadyLogged ? `Watering already logged for ${day}.` : `Watering saved for ${day}.`);
  };

  return (
    <form onSubmit={save} className="w-full min-w-0 space-y-3 rounded-organic-sm bg-water-50 dark:bg-water-600/10 p-3 border border-water-200 dark:border-water-600/30">
      <label htmlFor={inputId} className="block text-sm font-medium text-stone-700 dark:text-gray-200">When did you water?</label>
      <input id={inputId} type="date" value={value} onChange={e => setValue(e.target.value)}
        required max={gardenDay()} className="input-field garden-date" />
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="btn-secondary min-w-0 !px-2 text-sm">Cancel</button>
        <button type="submit" disabled={!value || saving} className="btn-primary min-w-0 !px-2 text-sm">
          {saving ? <Loader2 aria-label="Saving" className="animate-spin mx-auto w-5 h-5" /> : 'Save'}
        </button>
      </div>
    </form>
  );
}
