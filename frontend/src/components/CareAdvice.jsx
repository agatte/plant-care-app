import { Info, Sun } from 'lucide-react';
import { hasLamp, lightSetup, SOIL_MIXES } from '../utils/plantOptions';
import { daysUntil, formatDate, shortDate } from '../utils/plantHelpers';

function dayChange(change) {
  if (!change) return 'no change';
  return `${Math.abs(change)} day${Math.abs(change) === 1 ? '' : 's'} ${change < 0 ? 'earlier' : 'later'}`;
}

function daylightReason(plant, plan) {
  if (plant.lightSource === 'grow' && !plan.outdoor) return 'The lamp is the only light source. Cloud cover has no effect.';
  if (!plant.lightSource && !plan.outdoor) return 'Select a light source in Edit plant to include window light or a grow light.';
  if (plan.daylightCloudPercent == null) return 'Daylight forecast unavailable. Cloud cover has no effect on this estimate.';
  const reason = plan.lampSupported ? 'The lamp schedule buffers changes in window light.' :
    `Cloud cover shifts the check by up to a day (${dayChange(plan.skyDays)}).`;
  return `${plan.daylightCloudPercent}% average cloud cover forecast during daylight over the next 48 hours. ${reason}`;
}

// Two spot checks can support a drainage check. They cannot prove continuous wetness.
function repeatedMoisture(readings, plan, last) {
  if (!(plan.signalDepth > 0) || !plan.signalAt || !readings) return false;
  const at = Date.parse(plan.signalAt);
  for (const row of readings) {
    const time = Date.parse(row.observedAt);
    if (time >= at || !row.condition || row.depthInches !== plan.signalDepth) continue;
    if ((last && time <= Date.parse(last.wateredAt)) || row.condition === 'dry') return false;
    if (at - time >= 3 * 86400000) return true;
  }
  return false;
}

export default function CareAdvice({ plant }) {
  const { carePlan: plan, wateringFrequency: interval, baseWateringFrequency: base } = plant;
  if (!plan) return null;
  const last = plant.wateringLogs?.[0];
  const latest = plant.moistureReadings?.[0];
  const days = daysUntil(plant.nextWateringDate);
  const damp = ['wet', 'damp'].includes(plan.signal);
  const dry = plan.signal === 'dry';
  const due = days <= 0;
  const firstCheck = !last && !plan.signal;
  const title = damp ? 'Hold off on watering' : dry || due || firstCheck ? (plan.soilApplicable ? 'Check the soil now' : 'Inspect the plant') :
    `Next check on ${shortDate(plant.nextWateringDate)}`;
  const conditions = [
    plan.temperature != null && `${plan.temperature}°F`,
    plan.humidity != null && `${plan.humidity}% humidity`,
  ].filter(Boolean).join(' · ');
  const setup = [lightSetup(plant), plan.soilApplicable && SOIL_MIXES[plant.soilMix] && `${SOIL_MIXES[plant.soilMix]} mix`].filter(Boolean).join(' · ');
  const saved = plant.wateringOverrideDays != null;
  const lastDays = last && -daysUntil(last.wateredAt);
  return (
    <div className="space-y-3">
      <div className="p-4 rounded-organic-sm bg-primary-50 dark:bg-primary-900/30 text-sm leading-relaxed text-primary-900 dark:text-primary-100">
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1">
          {damp && `You recorded ${plan.signal} soil${plan.signalDepth > 0 ? ` at ${plan.signalDepth} inches` : ''} on ${shortDate(plan.signalAt)}. Check again ${due ? 'today' : `on ${shortDate(plant.nextWateringDate)}`}. `}
          {damp && plan.dryAbove && 'The shallower dry spot doesn’t tell us the deeper mix has dried. Recheck at the same depth. '}
          {dry && 'You found a dry spot. Confirm that the rest of the pot is ready before watering. '}
          {firstCheck && (plan.soilApplicable ? 'No watering is logged yet. Check the pot or enter a date you know. ' : 'No watering is logged yet. ')}
          {plan.tip}
        </p>
        {damp && repeatedMoisture(plant.moistureReadings, plan, last) && (
          <p className="mt-2">You found moisture at this depth on checks several days apart. Look for standing water and check drainage. If the base is soft, the mix smells sour or new damage is spreading, inspect the plant sooner.</p>
        )}
      </div>
      <p className="text-sm text-stone-700 dark:text-gray-300">
        <span className="font-semibold">Last watered</span>
        {last ? ` · ${formatDate(last.wateredAt)} (${lastDays === 0 ? 'today' : lastDays === 1 ? 'yesterday' : `${lastDays} days ago`})` : ' · Unknown'}
      </p>
      {setup && <p className="flex items-start gap-2 text-sm text-stone-700 dark:text-gray-300">
        <Sun className="w-4 h-4 mt-0.5 shrink-0 text-accent-500" />{setup}
      </p>}
      <details className="text-sm">
        <summary className="text-primary-700 dark:text-primary-300 cursor-pointer font-medium flex items-center gap-2">
          <Info className="w-4 h-4" /> Why this date?
        </summary>
        <div className="mt-2 text-stone-600 dark:text-gray-300 space-y-2 leading-relaxed">
          {saved ? (
            <p>Your saved {base}-day interval replaces the automatic {plan.automaticDays}-day estimate. Clear it in Edit plant to use automatic timing.</p>
          ) : (
            <p>The {plan.season} starting point is {plan.seasonalDays} days{plan.generic ? ' (general estimate)' : ''}.
              {' '}Pot size (×{plan.potFactor}) and usual light (×{plan.lightFactor}) set the pace.
              {!!plan.lampDays && ` The lamp shortens the winter estimate by one day.`}
              {!!plan.mixDays && ` The mix suggests checking ${dayChange(plan.mixDays)}.`}
              {' '}That gives a {base}-day base.
            </p>
          )}
          {hasLamp(plant.lightSource) && <p>
            {plant.growLightHours == null ? 'Lamp hours are unknown. ' : ''}
            {plan.lampSupported
              ? 'The estimate assumes the timer runs as entered. Actual light at the leaves depends on distance and shade.'
              : 'The lamp adjustment needs a schedule of at least 8 hours and medium light or brighter at the leaves.'}
          </p>}
          <p>{daylightReason(plant, plan)}</p>
          <p>{plan.climate
            ? `${plan.outdoor ? 'Outdoor weather' : 'Room reading'} · ${conditions} · ${dayChange(plan.climateDays)}.`
            : plan.outdoor ? 'No recent outdoor temperature or humidity.'
              : 'Add room temperature or humidity with a soil check to account for indoor conditions for 24 hours. Check near the pot, especially by a cold window or heat vent.'}</p>
          {last && <p>The {interval}-day estimate from your latest watering lands on {formatDate(plan.baselineDay + 'T12:00:00Z')}.</p>}
          {plan.signal && <p>{damp ? 'Damp or wet soil allows at least two calendar days before rechecking.' : 'A dry reading calls for an inspection now.'}</p>}
          {latest && !plan.signal && <p>{plan.readingState === 'beforeWater'
            ? 'A later watering superseded this reading.' : plan.readingState === 'old'
              ? 'This reading is too old to change the estimate.' : 'A number alone doesn’t tell us how wet the soil is.'}</p>}
          <p>Dates use Eastern time. These are estimates for checking the pot. Water only when the plant needs it.</p>
        </div>
      </details>
    </div>
  );
}
