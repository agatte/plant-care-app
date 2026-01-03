import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Sun, Calendar, Droplets, Camera, Trash2, Edit, X, Lightbulb } from 'lucide-react';
import api from '../utils/api';
import { plantCareTips } from '../utils/plantCareTips';
import PlantStatistics from '../components/PlantStatistics';
import LightMeter from '../components/LightMeter';
import lightMeterService from '../utils/lightMeterService';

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
  const [analyzingHealth, setAnalyzingHealth] = useState(false);
  const [showHealthAnalysis, setShowHealthAnalysis] = useState(false);
  const [healthAnalysisResult, setHealthAnalysisResult] = useState(null);
  const [showLightMeter, setShowLightMeter] = useState(false);
  const [lightMeasurements, setLightMeasurements] = useState(null);
  const hasCameraSupport = lightMeterService.isCameraSupported();
  const fileInputRef = useRef(null);
  const healthImageInputRef = useRef(null);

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

  const handleHealthAnalysis = async (e) => {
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

    setAnalyzingHealth(true);
    setError('');
    setHealthAnalysisResult(null);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await api.post(`/plants/${id}/analyze`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setHealthAnalysisResult(response.data.healthCheck);
      setShowHealthAnalysis(true);
      await fetchPlant(); // Refresh to show new health check
    } catch (err) {
      console.error('Health analysis error:', err);
      setError(err.response?.data?.error || 'Failed to analyze plant health');
    } finally {
      setAnalyzingHealth(false);
      // Reset the file input
      if (healthImageInputRef.current) {
        healthImageInputRef.current.value = '';
      }
    }
  };

  const handleLightMeasurementComplete = async (lightData) => {
    setLightMeasurements(lightData);
    setShowLightMeter(false);
    
    // Save measurements to this plant
    lightMeterService.saveMeasurements(id);
    
    // Optionally update plant with light level
    try {
      await api.put(`/plants/${id}`, {
        lightLevel: lightData.lightLevel,
        measuredLightData: JSON.stringify(lightData),
      });
      await fetchPlant();
    } catch (err) {
      console.error('Failed to update light data:', err);
      // Non-critical error, don't show to user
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

        {/* Health Analysis Results Modal */}
        {showHealthAnalysis && healthAnalysisResult && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    🏥 Health Analysis Results
                  </h2>
                  <button
                    onClick={() => setShowHealthAnalysis(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                {/* Analysis Image */}
                {healthAnalysisResult.imageUrl && (
                  <img
                    src={healthAnalysisResult.imageUrl}
                    alt="Plant health analysis"
                    className="w-full h-64 object-cover rounded-lg mb-4"
                  />
                )}

                {/* Status Badge */}
                <div className="mb-4">
                  <span
                    className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
                      healthAnalysisResult.status === 'Healthy'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                        : healthAnalysisResult.status === 'Needs Attention'
                        ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                    }`}
                  >
                    {healthAnalysisResult.status}
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Analyzed on {new Date(healthAnalysisResult.analyzedAt).toLocaleDateString()}
                  </p>
                </div>

                {/* Issues Found */}
                {healthAnalysisResult.issues && healthAnalysisResult.issues.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2 flex items-center">
                      <span className="text-orange-600 dark:text-orange-400 mr-2">âš ï¸</span>
                      Issues Detected
                    </h3>
                    <ul className="space-y-2">
                      {healthAnalysisResult.issues.map((issue, index) => (
                        <li
                          key={index}
                          className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800"
                        >
                          <p className="text-sm text-gray-700 dark:text-gray-300">{issue}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Recommendations */}
                {healthAnalysisResult.recommendations && healthAnalysisResult.recommendations.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2 flex items-center">
                      <span className="text-green-600 dark:text-green-400 mr-2">💡</span>
                      Recommendations
                    </h3>
                    <ul className="space-y-2">
                      {healthAnalysisResult.recommendations.map((rec, index) => (
                        <li
                          key={index}
                          className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800"
                        >
                          <p className="text-sm text-gray-700 dark:text-gray-300">{rec}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  onClick={() => setShowHealthAnalysis(false)}
                  className="btn-primary w-full"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="max-w-5xl mx-auto space-y-6">
          {/* Header Section */}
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div className="flex items-center text-gray-700 dark:text-gray-300">
                <MapPin className="w-4 h-4 mr-2 text-gray-400 dark:text-gray-500" />
                <span>{plant.location}</span>
              </div>
              <div className="flex items-center text-gray-700 dark:text-gray-300">
                <Sun className="w-4 h-4 mr-2 text-gray-400 dark:text-gray-500" />
                <span>{plant.lightLevel}</span>
              </div>
              <div className="flex items-center text-gray-700 dark:text-gray-300">
                <Calendar className="w-4 h-4 mr-2 text-gray-400 dark:text-gray-500" />
                <span>Pot Size: {plant.potSize}</span>
              </div>
            </div>

            {plant.notes && (
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-400">{plant.notes}</p>
              </div>
            )}
          </div>

          {/* Image and Actions Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Plant Image */}
            <div className="card">
              {plant.imageUrl ? (
                <img
                  src={plant.imageUrl}
                  alt={plant.name}
                  className="w-full h-80 object-cover rounded-lg"
                />
              ) : (
                <div className="w-full h-80 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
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
                className="btn-secondary w-full mt-4 disabled:opacity-50 flex items-center justify-center"
              >
                <Camera className="w-5 h-5 mr-2" />
                {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
              </button>
            </div>

            {/* Action Buttons */}
            <div className="space-y-4">
              {/* Watering Schedule Card */}
              <div className="card">
                <div className="flex items-center mb-3">
                  <Droplets className="w-5 h-5 text-primary-600 dark:text-primary-400 mr-2" />
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Watering
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400 mb-1">Frequency</p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      Every {plant.wateringFrequency} days
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-400 mb-1">Next Watering</p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      {formatDate(plant.nextWateringDate)}
                    </p>
                  </div>
                </div>

                <div className="p-2 bg-primary-50 dark:bg-primary-900/20 rounded-lg mb-3">
                  <p className="text-sm text-primary-800 dark:text-primary-200 text-center">
                    {daysUntilWatering > 0
                      ? `Water in ${daysUntilWatering} day${daysUntilWatering !== 1 ? 's' : ''}`
                      : daysUntilWatering === 0
                      ? 'Water today!'
                      : `Overdue by ${Math.abs(daysUntilWatering)} day${Math.abs(daysUntilWatering) !== 1 ? 's' : ''}!`}
                  </p>
                </div>

              {!showDatePicker ? (
                <button
                  onClick={() => setShowDatePicker(true)}
                  className="w-full flex items-center justify-center px-4 py-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg border-2 border-gray-200 dark:border-gray-600 hover:border-primary-500 dark:hover:border-primary-500 transition-colors"
                >
                  <Droplets className="w-5 h-5 mr-2" />
                  Already Watered
                </button>
              ) : (
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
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
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <input
                    type="date"
                    value={customWateringDate}
                    onChange={(e) => setCustomWateringDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    className="input-field w-full text-sm"
                  />
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        setShowDatePicker(false);
                        setCustomWateringDate('');
                      }}
                      className="flex-1 px-3 py-1.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCustomDateWatering}
                      disabled={!customWateringDate || wateringLoading}
                      className="flex-1 btn-primary py-1.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {wateringLoading ? 'Saving...' : 'Confirm'}
                    </button>
                  </div>
                </div>
              )}
              </div>

              {/* Health Analysis Button */}
              <div className="card">
                <input
                  type="file"
                  ref={healthImageInputRef}
                  onChange={handleHealthAnalysis}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  onClick={() => healthImageInputRef.current?.click()}
                  disabled={analyzingHealth}
                  className="w-full btn-secondary disabled:opacity-50 flex items-center justify-center"
                >
                  <Camera className="w-5 h-5 mr-2" />
                  {analyzingHealth ? 'Analyzing...' : 'Analyze Health'}
                </button>
              </div>

              {/* Light Meter Card */}
              {hasCameraSupport && (
                <div className="card">
                  {!showLightMeter ? (
                    <>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center">
                          <Sun className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mr-2" />
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                            Light Levels
                          </h3>
                        </div>
                      </div>

                      {lightMeasurements ? (
                        <div className="space-y-3">
                          <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg border border-primary-200 dark:border-primary-800">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Measured Light
                              </span>
                              <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
                                {lightMeasurements.analysis.average.averageLux} lux
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              {lightMeasurements.analysis.average.recommendation.level}
                            </p>
                          </div>
                          
                          <button
                            onClick={() => setShowLightMeter(true)}
                            className="w-full btn-secondary text-sm flex items-center justify-center"
                          >
                            Remeasure Light
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                            Use your camera to measure actual light levels throughout the day for optimal care.
                          </p>
                          <button
                            onClick={() => setShowLightMeter(true)}
                            className="w-full btn-primary flex items-center justify-center"
                          >
                            <Sun className="w-5 h-5 mr-2" />
                            Measure Light
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <LightMeter
                      plantId={id}
                      onComplete={handleLightMeasurementComplete}
                      onCancel={() => setShowLightMeter(false)}
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Care Tips and History Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                        <p className="text-xs font-semibold text-blue-900 dark:text-blue-300 mb-2">💧 Watering</p>
                        <div className="flex items-start">
                          <span className="mr-2 text-sm text-gray-700 dark:text-gray-300">•</span>
                          <p className="text-sm text-gray-700 dark:text-gray-300">{tips.watering}</p>
                        </div>
                      </div>

                      <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                        <p className="text-xs font-semibold text-yellow-900 dark:text-yellow-300 mb-2">☀️ Light</p>
                        <div className="flex items-start">
                          <span className="mr-2 text-sm text-gray-700 dark:text-gray-300">•</span>
                          <p className="text-sm text-gray-700 dark:text-gray-300">{tips.light}</p>
                        </div>
                      </div>
                      
                      {tips.commonIssues && tips.commonIssues.length > 0 && (
                        <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                          <p className="text-xs font-semibold text-orange-900 dark:text-orange-300 mb-2">⚠️ Common Issues</p>
                          <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                            {tips.commonIssues.slice(0, 2).map((issue, index) => (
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
                            {tips.tips.slice(0, 2).map((tip, index) => (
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

            {/* Watering History */}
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
          </div>

          {/* Plant Statistics */}
          <PlantStatistics plant={plant} />

          {/* Recent Health Checks */}
          {plant.healthChecks && plant.healthChecks.length > 0 && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Recent Health Checks
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {plant.healthChecks.slice(0, 3).map((check, index) => (
                  <div
                    key={index}
                    className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          check.status === 'Healthy'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : check.status === 'Needs Attention'
                            ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}
                      >
                        {check.status}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(check.analyzedAt)}
                      </span>
                    </div>
                    {check.issues && check.issues.length > 0 && (
                      <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                        {check.issues.slice(0, 2).map((issue, i) => (
                          <li key={i} className="flex items-start">
                            <span className="mr-1">•</span>
                            <span>{issue}</span>
                          </li>
                        ))}
                        {check.issues.length > 2 && (
                          <li className="text-gray-500 dark:text-gray-500">
                            +{check.issues.length - 2} more
                          </li>
                        )}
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
  );
};

export default PlantDetail;
