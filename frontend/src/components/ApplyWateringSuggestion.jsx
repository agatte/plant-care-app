import { useState } from 'react';
import { Droplets } from 'lucide-react';
import api from '../utils/api';

const MIN_DIFFERENCE_DAYS = 2;

const ApplyWateringSuggestion = ({ healthCheck, plant, onApplied }) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const suggested = healthCheck?.suggestedWateringFrequencyDays;
  const currentBase = plant.baseWateringFrequency ?? plant.wateringFrequency;

  if (!Number.isInteger(suggested)) return null;
  if (Math.abs(suggested - currentBase) < MIN_DIFFERENCE_DAYS) return null;

  const direction = suggested < currentBase ? 'more frequently' : 'less frequently';

  const handleApply = async () => {
    const ok = window.confirm(
      `Update this plant's base watering schedule to every ${suggested} days? Weather and light will still adjust this.`
    );
    if (!ok) return;

    setSubmitting(true);
    setError('');
    try {
      const response = await api.post(`/plants/${plant.id}/apply-watering-suggestion`, {
        suggestedFrequency: suggested,
      });
      if (response.data?.unchanged) {
        setSuccessMessage('Already on this schedule');
      } else {
        setSuccessMessage(`Updated to every ${suggested} days`);
      }
      if (onApplied) await onApplied();
    } catch (err) {
      console.error('Apply watering suggestion error:', err);
      setError(err.response?.data?.error || 'Failed to update watering schedule');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mb-4 p-4 bg-water-50 dark:bg-water-600/10 border border-water-200 dark:border-water-600/30 rounded-organic-sm">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 bg-water-100 dark:bg-water-600/20 rounded-lg flex items-center justify-center flex-shrink-0">
          <Droplets className="w-5 h-5 text-water-600 dark:text-water-400" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-stone-900 dark:text-gray-100 mb-0.5">
            Suggested watering: every {suggested} days
          </p>
          <p className="text-xs text-stone-600 dark:text-gray-400 mb-3">
            Currently every {currentBase} days. Based on the photo, watering {direction} may help. Weather and light will still adjust on top.
          </p>
          {successMessage ? (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{successMessage}</p>
          ) : (
            <button
              onClick={handleApply}
              disabled={submitting}
              className="btn-primary !py-1.5 !px-3 text-sm disabled:opacity-50"
            >
              {submitting ? 'Applying...' : 'Apply this schedule'}
            </button>
          )}
          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-2">{error}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApplyWateringSuggestion;
