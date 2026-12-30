import { growingConditions, hasLamp, isOutside, LIGHT_SOURCES, SOIL_MIXES } from '../utils/plantOptions';

export default function GrowingConditions({ form, onChange }) {
  const { lightSource, growLightHours, soilMix } = growingConditions(form);
  const hasSoil = (form.type === 'Other' ? form.customType : form.type)?.trim().toLowerCase() !== 'air plant';
  const outside = isOutside(form.location);
  const invalid = growLightHours != null && !(growLightHours >= 0 && growLightHours <= 24);
  if (!hasSoil && outside) return null;
  return (
    <fieldset className="min-w-0 space-y-3 text-sm text-stone-700 dark:text-gray-300">
      <legend className="font-semibold">Growing conditions <span className="font-normal">(optional)</span></legend>
      {!outside && (
        <>
          <label className="block font-medium" htmlFor="lightSource">Light source</label>
          <select id="lightSource" className="input-field !mt-1" value={lightSource || ''}
            onChange={e => onChange('lightSource', e.target.value)}>
            <option value="">Not set</option>
            {Object.entries(LIGHT_SOURCES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
          {hasLamp(lightSource) && (
            <div>
              <label htmlFor="growLightHours" className="font-medium">Grow light hours per day</label>
              <input id="growLightHours" className="input-field mt-1" type="number" inputMode="decimal" min="0" max="24" step="any"
                placeholder="Unknown" value={form.growLightHours ?? ''} aria-invalid={invalid}
                onChange={e => onChange('growLightHours', e.target.value)} />
              {invalid && <p role="alert" className="mt-1 text-red-700 dark:text-red-300">Enter 0 to 24 hours, or leave this blank.</p>}
            </div>
          )}
          <p className="text-xs leading-relaxed text-stone-600 dark:text-gray-400">
            {lightSource === 'grow' ? 'Cloud cover won’t change this estimate. ' :
              'Window light can change with the forecast. Shade, blinds and an overhang can limit it. '}
            {hasLamp(lightSource) ? 'Enter your timer schedule. Choose the usual brightness at the leaves with the lamp on.' :
              'Moving closer to glass doesn’t always mean direct sun.'}
          </p>
        </>
      )}
      {hasSoil && (
        <div>
          <label htmlFor="soilMix" className="font-medium">Potting mix</label>
          <select id="soilMix" className="input-field mt-1" value={soilMix || ''} onChange={e => onChange('soilMix', e.target.value)}>
            <option value="">Standard or unsure</option>
            {Object.entries(SOIL_MIXES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
          <p className="mt-1.5 text-xs text-stone-600 dark:text-gray-400">Choose how the mix dries below the surface. Water running straight through can leave dry spots.</p>
        </div>
      )}
    </fieldset>
  );
}
