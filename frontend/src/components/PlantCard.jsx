import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, MapPin, Sun, Leaf, CalendarClock, Check } from 'lucide-react';
import api from '../utils/api';
import { apiMessage, daysUntil, shortDate } from '../utils/plantHelpers';
import WateringDateForm from './WateringDateForm';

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
  const [waterError, setWaterError] = useState('');
  const [waterConfirmation, setWaterConfirmation] = useState('');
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

  const handleWater = async (e) => {
    e.stopPropagation();
    setLoading(true);
    setWaterError('');
    setWaterConfirmation('');
    try {
      const response = await api.post(`/plants/${plant.id}/water`);
      if (response.data?.alreadyLogged) setWaterConfirmation('Watering already recorded today.');
      onUpdate?.();
      setWaterSuccess(true);
      setTimeout(() => setWaterSuccess(false), 2000);
    } catch (error) {
      setWaterError(apiMessage(error, 'Watering was not saved. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const latestHealthCheck = plant.healthChecks?.[0];
  const daysUntilWatering = daysUntil(plant.nextWateringDate);
  const isOverdue = daysUntilWatering !== null && daysUntilWatering < 0;

  return (
    <div className="card card-hover min-w-0 cursor-pointer group p-0 overflow-hidden [overflow-wrap:anywhere]">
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
          <div className="flex flex-wrap items-center justify-between gap-y-2">
            <div className="flex items-center gap-3">
              <WateringRing
                daysUntil={daysUntilWatering}
                wateringFrequency={plant.wateringFrequency || 7}
              />
              <div>
                <p className={`text-sm font-semibold leading-tight ${
                  isOverdue
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-stone-700 dark:text-gray-300'
                }`}>
                  {isOverdue ? 'Check overdue' : daysUntilWatering === null ? 'Not set' :
                    daysUntilWatering === 0 ? 'Check today' : `Check in ${daysUntilWatering}d`}
                </p>
                {plant.nextWateringDate && (
                  <p className="text-xs text-stone-400 dark:text-gray-500">
                    {shortDate(plant.nextWateringDate)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleWater}
                disabled={loading || showDatePicker}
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
                  setWaterError('');
                  setWaterConfirmation('');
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

      {waterConfirmation && <p role="status" className="px-5 pb-4 text-primary-700 dark:text-primary-300 text-sm">{waterConfirmation}</p>}
      {waterError && <p className="px-5 pb-4 text-red-700 dark:text-red-300 text-sm" role="alert">{waterError}</p>}
      {showDatePicker && (
        <div className="px-4 pb-4 min-w-0 cursor-auto">
          <WateringDateForm plantId={plant.id} onCancel={() => setShowDatePicker(false)}
            onSaved={message => { setWaterConfirmation(message); setShowDatePicker(false); onUpdate?.(); }} />
        </div>
      )}
    </div>
  );
};

export default PlantCard;
