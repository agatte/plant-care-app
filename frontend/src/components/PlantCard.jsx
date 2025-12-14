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

    console.log('Sending custom date:', customDate);
    setLoading(true);
    try {
      const response = await api.post(`/plants/${plant.id}/water`, {
        customDate: customDate,
      });
      console.log('Response:', response.data);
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
    <div className="card hover:shadow-md transition-shadow cursor-pointer group relative">
      <div onClick={() => navigate(`/plant/${plant.id}`)}>
        {/* Plant Image */}
        <div className="aspect-video bg-gradient-to-br from-primary-100 to-primary-200 rounded-lg mb-4 overflow-hidden">
          {plant.imageUrl ? (
            <img
              src={plant.imageUrl}
              alt={plant.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Camera className="w-12 h-12 text-primary-300" />
            </div>
          )}
        </div>

        {/* Plant Info */}
        <div className="mb-4">
          <div className="flex justify-between items-start mb-2">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{plant.name}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{plant.type}</p>
            </div>
            {latestHealthCheck && (
              <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(latestHealthCheck.status)}`}>
                {latestHealthCheck.status}
              </span>
            )}
          </div>

          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4" />
              <span>{plant.location}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Sun className="w-4 h-4" />
              <span>{plant.lightLevel}</span>
            </div>
          </div>
        </div>

        {/* Watering Info */}
        <div className={`p-3 rounded-lg mb-4 ${wateringDue ? 'bg-blue-50 border border-blue-200 dark:bg-blue-900/30 dark:border-blue-800' : 'bg-gray-50 dark:bg-gray-700/50'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Droplet className={`w-4 h-4 ${wateringDue ? 'text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400'}`} />
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {wateringDue ? 'Water now!' : `Water in ${daysUntilWatering} days`}
              </span>
            </div>
            <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          </div>
          {plant.nextWateringDate && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Next: {new Date(plant.nextWateringDate).toLocaleDateString()}
            </p>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2">
        <div className="flex space-x-2">
          <button
            onClick={handleWater}
            disabled={loading || !wateringDue}
            className={`flex-1 text-sm ${
              wateringDue 
                ? 'btn-primary disabled:opacity-50' 
                : 'bg-gray-300 text-gray-500 px-4 py-2 rounded-lg cursor-not-allowed dark:bg-gray-700 dark:text-gray-400'
            }`}
          >
            {loading ? 'Watering...' : wateringDue ? 'Mark as Watered' : 'Already Watered'}
          </button>
          <button
            onClick={handleDelete}
            className="btn-secondary p-2"
            title="Delete plant"
          >
            <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
          </button>
        </div>
        
        {/* Last Watered Date with Calendar Icon */}
        {latestWatering && (
          <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
            <span>Last watered: {new Date(latestWatering.wateredAt).toLocaleDateString()}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowDatePicker(!showDatePicker);
              }}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
              title="Set custom watering date"
            >
              <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </button>
          </div>
        )}

        {/* Custom Date Picker */}
        {showDatePicker && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3" onClick={(e) => e.stopPropagation()}>
            <p className="text-xs font-medium text-gray-700 mb-2">When did you water this plant?</p>
            <form onSubmit={handleCustomDateWater} className="space-y-2">
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="input-field text-sm"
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
