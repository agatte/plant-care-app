import { useEffect } from 'react';
import { X, AlertTriangle, Lightbulb, Droplets } from 'lucide-react';
import { healthBadgeClass, formatDate } from '../utils/plantHelpers';
import ApplyWateringSuggestion from './ApplyWateringSuggestion';

const HealthCheckDetailModal = ({ healthCheck, plant, isLatest, onClose, onApplied }) => {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  if (!healthCheck) return null;

  const showApplyCta = isLatest && Number.isInteger(healthCheck.suggestedWateringFrequencyDays);
  const showSuggestionInfo = !isLatest && Number.isInteger(healthCheck.suggestedWateringFrequencyDays);

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="health-check-detail-title"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-surface-darkCard rounded-organic max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-natural-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 id="health-check-detail-title" className="text-xl font-serif font-bold text-stone-900 dark:text-gray-100">
              Health Check Details
            </h2>
            <button
              onClick={onClose}
              aria-label="Close health check details"
              className="p-1.5 text-stone-400 hover:text-stone-600 dark:hover:text-gray-200 rounded-xl hover:bg-stone-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {healthCheck.imageUrl && (
            <img
              src={healthCheck.imageUrl}
              alt="Plant health analysis"
              className="w-full h-56 object-cover rounded-organic-sm mb-4"
            />
          )}

          <div className="mb-4">
            <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-semibold border ${healthBadgeClass(healthCheck.status)}`}>
              {healthCheck.status}
            </span>
            <p className="text-xs text-stone-600 dark:text-gray-400 mt-2">
              Analyzed on {formatDate(healthCheck.analyzedAt)}
            </p>
          </div>

          {showApplyCta && (
            <ApplyWateringSuggestion healthCheck={healthCheck} plant={plant} onApplied={onApplied} />
          )}

          {showSuggestionInfo && (
            <div className="mb-4 p-3 bg-stone-50 dark:bg-gray-700/50 border border-border-light dark:border-border-dark rounded-organic-sm">
              <div className="flex items-start gap-2">
                <Droplets className="w-4 h-4 text-water-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-stone-600 dark:text-gray-400">
                  AI suggested watering every {healthCheck.suggestedWateringFrequencyDays} days at the time of this check. Apply available only on the most recent analysis.
                </p>
              </div>
            </div>
          )}

          {healthCheck.issues?.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-serif font-semibold text-stone-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" /> Issues Detected
              </h3>
              <ul className="space-y-2">
                {healthCheck.issues.map((issue, i) => (
                  <li
                    key={i}
                    className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-organic-sm border border-amber-200 dark:border-amber-800 text-sm text-stone-700 dark:text-gray-300"
                  >
                    {issue}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {healthCheck.recommendations?.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-serif font-semibold text-stone-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-primary-500" /> Recommendations
              </h3>
              <ul className="space-y-2">
                {healthCheck.recommendations.map((rec, i) => (
                  <li
                    key={i}
                    className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-organic-sm border border-primary-200 dark:border-primary-800 text-sm text-stone-700 dark:text-gray-300"
                  >
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button onClick={onClose} className="btn-primary w-full">Close</button>
        </div>
      </div>
    </div>
  );
};

export default HealthCheckDetailModal;
