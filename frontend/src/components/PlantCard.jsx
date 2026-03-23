import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, MapPin, Sun, Leaf, CalendarClock, Check } from 'lucide-react';
import api from '../utils/api';

const WateringRing = ({ daysUntil, wateringFrequency = 7 }) => {
  const isOverdue = daysUntil !== null && daysUntil <= 0;
  const progress = daysUntil !== null
    ? Math.max(0, Math.min(1, daysUntil / wateringFrequency))
    : 1;
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const ringColor = isOverdue
    ? 'stroke-red-500'
    : daysUntil <= 1
      ? 'stroke-amber-500'
      : 'stroke-primary-500';

  return (
    <svg width="36" height="36" viewBox="0 0 36 36" className="flex-shrink-0">
      <circle
        cx="18" cy="18" r={radius}
        fill="none"
        className="stroke-stone-200 dark:stroke-gray-600"
        strokeWidth="3"
      />
      <circle
        cx="18" cy="18" r={radius}
        fill="none"
        className={`${ringColor} ${isOverdue ? 'animate-pulse-ring' : ''}`}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        transform="rotate(-90 18 18)"
        style={{ transition: 'stroke-dashoffset 0.5s ease-out' }}
      />
      <Droplets x="11" y="11" width="14" height="14" className={isOverdue ? 'text-red-500' : 'text-primary-500'} />
    </svg>
  );
};

const PlantCard = ({ plant, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customDate, setCustomDate] = useState('');
  const [waterSuccess, setWaterSuccess] = useState(false);
  const navigate = useNavigate();

  const getHealthDotColor = (status) => {
    switch (status) {
      case 'Healthy':
        return 'bg-emerald-500';
      case 'Needs Attention':
        return 'bg-amber-500';
      case 'Critical':
        return 'bg-red-500';
      default:
        return 'bg-stone-400';
    }
  };

  const getDaysUntilWatering = () => {
    if (!plant.nextWateringDate) return null;
    const today = new Date();
    const nextWatering = new Date(plant.nextWateringDate);
    const diffTime = nextWatering - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const handleWater = async (e) => {
    e.stopPropagation();
    setLoading(true);
    try {
      await api.post(`/plants/${plant.id}/water`);
      onUpdate?.();
      setWaterSuccess(true);
      setTimeout(() => setWaterSuccess(false), 2000);
    } catch (error) {
      console.error('Failed to water plant:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomDateWater = async (e) => {
    e.preventDefault();
    if (!customDate) return;

    setLoading(true);
    try {
      await api.post(`/plants/${plant.id}/water`, {
        wateredAt: customDate,
      });
      setShowDatePicker(false);
      setCustomDate('');
      onUpdate?.();
    } catch (error) {
      console.error('Failed to set custom watering date:', error);
    } finally {
      setLoading(false);
    }
  };

  const latestHealthCheck = plant.healthChecks?.[0];
  const daysUntilWatering = getDaysUntilWatering();
  const isOverdue = daysUntilWatering !== null && daysUntilWatering <= 0;

  return (
    <div className="card card-hover cursor-pointer group p-0 overflow-hidden">
      <div onClick={() => navigate(`/plants/${plant.id}`)}>
        {/* Plant Image - 4:5 portrait ratio */}
        <div className="aspect-[4/5] bg-gradient-to-br from-earth-100 to-earth-200 dark:from-primary-900/30 dark:to-primary-800/20 overflow-hidden relative">
          {plant.imageUrl ? (
            <img
              src={plant.imageUrl}
              alt={plant.name}
              className="w-full h-full object-cover object-[center_20%] group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2">
              <Leaf className="w-10 h-10 text-primary-300 dark:text-primary-600" />
              <p className="text-xs text-primary-400 dark:text-primary-500 font-medium">No photo yet</p>
            </div>
          )}
        </div>

        {/* Plant Info */}
        <div className="p-5">
          <div className="mb-3">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold font-serif text-stone-900 dark:text-gray-100 leading-tight">
                {plant.name}
              </h3>
              {latestHealthCheck && (
                <span
                  className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${getHealthDotColor(latestHealthCheck.status)}`}
                  title={latestHealthCheck.status}
                >
                  <span className="sr-only">{latestHealthCheck.status}</span>
                </span>
              )}
            </div>
            <p className="text-sm text-stone-600 dark:text-gray-400">{plant.type}</p>
          </div>

          <div className="flex items-center gap-4 text-xs text-stone-500 dark:text-gray-500 mb-4">
            <div className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{plant.location}</span>
            </div>
            <div className="flex items-center gap-1">
              <Sun className="w-3.5 h-3.5" />
              <span>{plant.lightLevel}</span>
            </div>
          </div>

          {/* Watering Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <WateringRing
                daysUntil={daysUntilWatering}
                wateringFrequency={plant.wateringFrequencyDays || 7}
              />
              <div>
                <p className={`text-sm font-semibold leading-tight ${
                  isOverdue
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-stone-700 dark:text-gray-300'
                }`}>
                  {isOverdue ? 'Overdue' : daysUntilWatering === null ? 'Not set' : `${daysUntilWatering}d`}
                </p>
                {plant.nextWateringDate && (
                  <p className="text-xs text-stone-400 dark:text-gray-500">
                    {new Date(plant.nextWateringDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleWater}
                disabled={loading}
                className={`w-11 h-11 flex items-center justify-center rounded-full
                           transition-colors disabled:opacity-50 ${
                             waterSuccess
                               ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-600/20 dark:text-emerald-400'
                               : 'bg-water-50 text-water-600 hover:bg-water-100 dark:bg-water-600/20 dark:text-water-400 dark:hover:bg-water-600/30'
                           }`}
                title="Mark as watered"
                aria-label="Mark as watered"
              >
                {waterSuccess ? <Check className="w-4.5 h-4.5" /> : <Droplets className="w-4.5 h-4.5" />}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDatePicker(!showDatePicker);
                }}
                className="w-11 h-11 flex items-center justify-center rounded-full
                           text-stone-400 hover:bg-stone-100 hover:text-stone-600
                           dark:text-gray-500 dark:hover:bg-gray-700 dark:hover:text-gray-300
                           transition-colors"
                title="Set custom date"
                aria-label="Set custom watering date"
              >
                <CalendarClock className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Date Picker */}
      {showDatePicker && (
        <div
          className="px-5 pb-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-water-50 dark:bg-water-600/10 border border-water-200 dark:border-water-600/30 rounded-organic-sm p-3">
            <p className="text-xs font-medium text-stone-600 dark:text-gray-300 mb-2">When did you water?</p>
            <form onSubmit={handleCustomDateWater} className="flex gap-2">
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="input-field text-sm flex-1 !py-2"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="btn-primary text-xs !px-3 !py-2"
              >
                Set
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDatePicker(false);
                  setCustomDate('');
                }}
                className="btn-secondary text-xs !px-3 !py-2"
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlantCard;
