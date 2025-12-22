import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Sun, Calendar, Droplets, Camera, Trash2, Edit, X, Lightbulb } from 'lucide-react';
import api from '../utils/api';
import { plantCareTips } from '../utils/plantCareTips';

const PlantDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [wateringLoading, setWateringLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customWateringDate, setCustomWateringDate] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchPlant();
  }, [id]);

  const fetchPlant = async () => {
    try {
      const response = await api.get(`/plants/${id}`);
      setPlant(response.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load plant details');
      setLoading(false);
    }
  };

  const handleCustomDateWatering = async () => {
    if (!customWateringDate) return;
    
    setWateringLoading(true);
    setError('');
    
    try {
      await api.post(`/plants/${id}/water`, {
        wateredAt: customWateringDate
      });
      
      setShowDatePicker(false);
      setCustomWateringDate('');
      await fetchPlant();
    } catch (err) {
      console.error('Water plant error:', err);
      setError(err.response?.data?.error || 'Failed to mark as watered');
    } finally {
      setWateringLoading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be less than 10MB');
      return;
    }

    setUploadingPhoto(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('image', file);

      await api.put(`/plants/${id}/photo`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      await fetchPlant();
    } catch (err) {
      console.error('Photo upload error:', err);
      setError(err.response?.data?.error || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${plant.name}?`)) {
      return;
    }

    try {
      await api.delete(`/plants/${id}`);
      navigate('/dashboard');
    } catch (err) {
      setError('Failed to delete plant');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getDaysUntilWatering = (nextWateringDate) => {
    const days = Math.ceil((new Date(nextWateringDate) - new Date()) / (1000 * 60 * 60 * 24));
    return days;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error && !plant) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const daysUntilWatering = getDaysUntilWatering(plant.nextWateringDate);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 mb-6"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Dashboard
        </button>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="card">
              {plant.imageUrl ? (
                <img
                  src={plant.imageUrl}
                  alt={plant.name}
                  className="w-full h-96 object-cover rounded-lg"
                />
              ) : (
                <div className="w-full h-96 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                  <Camera className="w-16 h-16 text-gray-400 dark:text-gray-500" />
                </div>
              )}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoUpload}
                accept="image/*"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="btn-secondary w-full mt-4 disabled:opacity-50"
              >
                <Camera className="w-5 h-5 mr-2" />
                {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
              </button>
            </div>

            <div className="card space-y-3">
              {!showDatePicker ? (
                <button
                  onClick={() => setShowDatePicker(true)}
                  className="w-full flex items-center justify-center px-4 py-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg border-2 border-gray-200 dark:border-gray-600 hover:border-primary-500 dark:hover:border-primary-500 transition-colors"
                >
                  <Droplets className="w-5 h-5 mr-2" />
                  Already Watered
                </button>
              ) : (
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      When did you water?
                    </label>
                    <button
                      onClick={() => {
                        setShowDatePicker(false);
                        setCustomWateringDate('');
                      }}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <input
                    type="date"
                    value={customWateringDate}
                    onChange={(e) => setCustomWateringDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    className="input-field w-full"
                  />
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        setShowDatePicker(false);
                        setCustomWateringDate('');
                      }}
                      className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCustomDateWatering}
                      disabled={!customWateringDate || wateringLoading}
                      className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {wateringLoading ? 'Saving...' : 'Confirm'}
                    </button>
                  </div>
                </div>
              )}

              <button className="btn-secondary w-full">
                <Camera className="w-5 h-5 mr-2" />
                Analyze Health
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="card">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                    {plant.name}
                  </h1>
                  <p className="text-gray-600 dark:text-gray-400">{plant.type}</p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => navigate(`/plants/${id}/edit`)}
                    className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    <Edit className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleDelete}
                    className="p-2 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center text-gray-700 dark:text-gray-300">
                  <MapPin className="w-5 h-5 mr-3 text-gray-400 dark:text-gray-500" />
                  <span>{plant.location}</span>
                </div>
                <div className="flex items-center text-gray-700 dark:text-gray-300">
                  <Sun className="w-5 h-5 mr-3 text-gray-400 dark:text-gray-500" />
                  <span>{plant.lightLevel}</span>
                </div>
                <div className="flex items-center text-gray-700 dark:text-gray-300">
                  <Calendar className="w-5 h-5 mr-3 text-gray-400 dark:text-gray-500" />
                  <span>Pot Size: {plant.potSize}</span>
                </div>
              </div>

              {plant.notes && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-sm text-gray-600 dark:text-gray-400">{plant.notes}</p>
                </div>
              )}
            </div>

            <div className="card">
              <div className="flex items-center mb-3">
                <Droplets className="w-5 h-5 text-primary-600 dark:text-primary-400 mr-2" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Watering Schedule
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Frequency</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Every {plant.wateringFrequency} days
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Next Watering</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {formatDate(plant.nextWateringDate)}
                  </p>
                </div>
              </div>

              <div className="mt-4 p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                <p className="text-sm text-primary-800 dark:text-primary-200">
                  {daysUntilWatering > 0
                    ? `Water in ${daysUntilWatering} day${daysUntilWatering !== 1 ? 's' : ''}`
                    : daysUntilWatering === 0
                    ? 'Water today!'
                    : `Overdue by ${Math.abs(daysUntilWatering)} day${Math.abs(daysUntilWatering) !== 1 ? 's' : ''}!`}
                </p>
              </div>
            </div>

            {/* Plant Care Tips */}
            {(() => {
              const plantType = plant.type.toLowerCase();
              const tips = plantCareTips[plantType];
              
              if (tips) {
                return (
                  <div className="card">
                    <div className="flex items-center mb-3">
                      <Lightbulb className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mr-2" />
                      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                        Care Tips for {plant.type}
                      </h2>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                        <p className="text-xs font-semibold text-blue-900 dark:text-blue-300 mb-1">💧 Watering</p>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{tips.watering}</p>
                      </div>
                      
                      <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                        <p className="text-xs font-semibold text-yellow-900 dark:text-yellow-300 mb-1">☀️ Light</p>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{tips.light}</p>
                      </div>
                      
                      {tips.commonIssues && tips.commonIssues.length > 0 && (
                        <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                          <p className="text-xs font-semibold text-orange-900 dark:text-orange-300 mb-2">⚠️ Common Issues</p>
                          <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                            {tips.commonIssues.slice(0, 3).map((issue, index) => (
                              <li key={index} className="flex items-start">
                                <span className="mr-2">•</span>
                                <span>{issue}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {tips.tips && tips.tips.length > 0 && (
                        <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                          <p className="text-xs font-semibold text-green-900 dark:text-green-300 mb-2">💡 Pro Tips</p>
                          <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                            {tips.tips.slice(0, 3).map((tip, index) => (
                              <li key={index} className="flex items-start">
                                <span className="mr-2">•</span>
                                <span>{tip}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }
              return null;
            })()}

            {plant.wateringLogs && plant.wateringLogs.length > 0 && (
              <div className="card">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  Watering History
                </h2>
                <div className="space-y-2">
                  {plant.wateringLogs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700 last:border-0"
                    >
                      <div className="flex items-center space-x-2">
                        <Droplets className="w-4 h-4 text-blue-500" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {formatDate(log.wateredAt)}
                        </span>
                      </div>
                      <button
                        onClick={async () => {
                          if (window.confirm('Delete this watering log?')) {
                            try {
                              await api.delete(`/plants/${id}/watering/${log.id}`);
                              await fetchPlant();
                            } catch (err) {
                              setError('Failed to delete watering log');
                            }
                          }
                        }}
                        className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                        title="Delete watering log"
                      >
                        <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {plant.healthChecks && plant.healthChecks.length > 0 && (
              <div className="card">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  Recent Health Checks
                </h2>
                <div className="space-y-3">
                  {plant.healthChecks.slice(0, 3).map((check, index) => (
                    <div
                      key={index}
                      className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {check.status}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {formatDate(check.analyzedAt)}
                        </span>
                      </div>
                      {check.issues && check.issues.length > 0 && (
                        <ul className="text-sm text-gray-600 dark:text-gray-400 list-disc list-inside">
                          {check.issues.map((issue, i) => (
                            <li key={i}>{issue}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlantDetail;
