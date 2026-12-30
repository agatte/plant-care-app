import { useEffect, useState } from 'react';
import { Camera, Sun } from 'lucide-react';
import lightMeterService from '../utils/lightMeterService';
import { hasLamp } from '../utils/plantOptions';
import { gardenTimeZone } from '../utils/plantHelpers';

const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: gardenTimeZone });

export default function LightMeter({ saved, daylight, lightSource, customInterval, onComplete, onCancel }) {
  const [estimate, setEstimate] = useState(null);
  const [night, setNight] = useState(false);
  const [lampOn, setLampOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => lightMeterService.stopCamera(), []);

  const measure = async () => {
    setBusy(true);
    setError('');
    setEstimate(null);
    setLampOn(false);
    try {
      const sample = await lightMeterService.measureLight(daylight);
      const atNight = sample.timeOfDay === 'night';
      if (atNight && !hasLamp(lightSource)) {
        setError('It’s nighttime in the garden. Try during daylight, or set a grow light in Edit plant to measure under the lamp.');
        return;
      }
      setNight(atNight);
      setEstimate(lightMeterService.summarize(sample, saved, daylight));
    } catch {
      setError('The camera could not read the light. Try again or choose the light level in Edit plant.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await onComplete(estimate);
    } catch {
      setError('Could not confirm the light setting. Retry or reload to check it.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 text-sm text-stone-700 dark:text-gray-200">
      <h3 className="flex items-center gap-2 font-semibold text-base"><Sun className="h-5 w-5 text-accent-500" /> Estimate light</h3>
      <p>Point the camera at the plant’s spot under its usual daylight or grow light. The photo stays on this device.</p>
      {estimate && (
        <>
          <div className="bg-earth-50 dark:bg-gray-800 rounded-organic-sm p-3 space-y-2">
            <p className="font-semibold">{estimate.lightLevel}</p>
            {Object.entries(estimate.measurements).map(([period, sample]) => (
              <div key={period} className="flex flex-wrap gap-1 justify-between text-xs">
                <span className="capitalize">{period} · {time.format(new Date(sample.timestamp))} ET</span>
                <span>≈ {sample.luxEstimate} lux</span>
              </div>
            ))}
          </div>
          <p>Camera exposure affects brightness. A photo can’t tell whether the leaves get direct sun. Save only if the category matches their usual light.</p>
          {night && <label className="flex gap-2 items-start">
            <input className="mt-1" type="checkbox" checked={lampOn} onChange={e => setLampOn(e.target.checked)} />
            The grow light is on at its usual brightness.
          </label>}
          <p>Each time of day counts once. Saving replaces the previous estimate with the readings shown.
            {customInterval ? ' Your custom interval stays in place.' : ' The category affects automatic check dates.'}
          </p>
          <button type="button" className="btn-primary w-full !px-2" disabled={busy || (night && !lampOn)} onClick={save}>
            {busy ? 'Saving…' : 'Save estimate'}
          </button>
        </>
      )}
      {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary !px-3 flex items-center justify-center gap-1" disabled={busy} onClick={measure}>
          <Camera className="h-4 w-4" />{estimate ? 'Retake' : busy ? 'Measuring…' : 'Measure now'}
        </button>
        <button type="button" className="btn-secondary !px-3" disabled={busy && !!estimate} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
