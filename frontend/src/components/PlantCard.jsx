import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplet, Calendar, MapPin, Sun, Trash2, Camera, CalendarClock } from 'lucide-react';
import api from '../utils/api';

const PlantCard = ({ plant, onWater, onRefresh }) => {
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customDate, setCustomDate] = useState('');
  const navigate = useNavigate();

  const getStatusColor = (status) => {
    switch (status) {
      case 'Healthy':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Needs Attention':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Critical':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const isWateringDue = () => {
    if (!plant.nextWateringDate) return false;
    return new Date(plant.nextWateringDate) <= new Date();
  };

  const getDaysUntilWatering = () => {
    if (!plant.nextWateringDate) return null;
    const today = new Date();
    const nextWatering = new Date(plant.nextWateringDate);
    const diffTime = nextWatering - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const handleWater = async () => {
    setLoading(true);
    await onWater(plant.id);
    setLoading(false);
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
      onRefresh();
    } catch (error) {
      console.error('Failed to set custom watering date:', error);
      alert('Failed to set watering date');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${plant.name}?`)) {
      try {
        await api.delete(`/plants/${plant.id}`);
        onRefresh();
      } catch (error) {
        console.error('Failed to delete plant:', error);
      }
    }
  };

  const latestHealthCheck = plant.healthChecks?.[0];
  const daysUntilWatering = getDaysUntilWatering();
  const latestWatering = plant.wateringLogs?.[0];
  const wateringDue = isWateringDue();

  return (
    <div className="card hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group relative">
      <div onClick={() => navigate(`/plants/${plant.id}`)}>
        {/* Plant Image */}
        <div className="h-64 bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary-900/30 dark:to-primary-800/30 rounded-xl mb-4 overflow-hidden relative">
          {plant.imageUrl ? (
            <img
              src={plant.imageUrl}
              alt={plant.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1">
              <Camera className="w-10 h-10 text-primary-400 dark:text-primary-600" />
              <p className="text-xs text-primary-500 dark:text-primary-500">No photo</p>
            </div>
          )}
          {/* Health badge overlaid on image */}
          {latestHealthCheck && (
            <div className={`absolute top-3 right-3 px-2.5 py-1 text-xs font-semibold rounded-full border backdrop-blur-sm ${getStatusColor(latestHealthCheck.status)}`}>
              {latestHealthCheck.status}
            </div>
          )}
        </div>

        {/* Plant Info */}
        <div className="mb-4">
          <div className="mb-2">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-gray-100 leading-tight">{plant.name}</h3>
            <p className="text-sm text-stone-500 dark:text-gray-400">{plant.type}</p>
          </div>

          <div className="flex items-center gap-4 text-sm text-stone-500 dark:text-gray-400">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>{plant.location}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5" />
              <span>{plant.lightLevel}</span>
            </div>
          </div>
        </div>

        {/* Watering Info */}
        <div className={`flex items-center justify-between px-3 py-2.5 rounded-xl mb-4 ${
          wateringDue
            ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800'
            : 'bg-stone-50 dark:bg-gray-700/50 border border-stone-200 dark:border-gray-700'
        }`}>
          <div className="flex items-center gap-2">
            <Droplet className={`w-4 h-4 flex-shrink-0 ${wateringDue ? 'text-blue-500 dark:text-blue-400' : 'text-stone-500 dark:text-gray-500'}`} />
            <div>
              <p className={`text-sm font-semibold leading-tight ${wateringDue ? 'text-blue-700 dark:text-blue-300' : 'text-stone-700 dark:text-gray-300'}`}>
                {wateringDue ? '💧 Water now!' : `${daysUntilWatering}d until watering`}
              </p>
              {plant.nextWateringDate && (
                <p className="text-xs text-stone-500 dark:text-gray-500">
                  {new Date(plant.nextWateringDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              )}
            </div>
          </div>
          <Calendar className="w-4 h-4 text-stone-400 dark:text-gray-600 flex-shrink-0" />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2">
        <div className="flex space-x-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowDatePicker(!showDatePicker);
            }}
            disabled={loading}
            className="flex-1 text-sm btn-secondary disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Already Watered'}
          </button>
          <button
            onClick={handleDelete}
            className="btn-secondary p-2"
            title="Delete plant"
          >
            <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
          </button>
        </div>
        
        {/* Custom Date Picker */}
        {showDatePicker && (
          <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3" onClick={(e) => e.stopPropagation()}>
            <p className="text-xs font-medium text-stone-700 dark:text-gray-300 mb-2">When did you water this plant?</p>
            <form onSubmit={handleCustomDateWater} className="space-y-2">
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="input-field text-sm w-full"
                required
              />
              <div className="flex space-x-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary text-xs flex-1 py-1"
                >
                  Set Date
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDatePicker(false);
                    setCustomDate('');
                  }}
                  className="btn-secondary text-xs py-1"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlantCard;
