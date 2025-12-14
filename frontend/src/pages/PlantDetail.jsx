import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Camera, Droplet, Calendar, MapPin, Sun, 
  Package, AlertCircle, CheckCircle, Upload, Loader, Edit2, X, Save, Lightbulb
} from 'lucide-react';
import api from '../utils/api';
import { getPlantCareTips } from '../utils/plantCareTips';

const PlantDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [wateringPlant, setWateringPlant] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    type: '',
    potSize: '',
    location: '',
    lightLevel: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPlant();
  }, [id]);

  const fetchPlant = async () => {
    try {
      const response = await api.get(`/plants/${id}`);
      const plantData = response.data;
      setPlant(plantData);
      // Initialize edit form with current plant data
      setEditForm({
        name: plantData.name,
        type: plantData.type,
        potSize: plantData.potSize,
        location: plantData.location,
        lightLevel: plantData.lightLevel,
        notes: plantData.notes || '',
      });
    } catch (error) {
      console.error('Failed to fetch plant:', error);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleWater = async () => {
    setWateringPlant(true);
    try {
      await api.post(`/plants/${id}/water`);
      fetchPlant();
    } catch (error) {
      console.error('Failed to water plant:', error);
    } finally {
      setWateringPlant(false);
    }
  };

  const handleAnalyze = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setAnalyzing(true);
    setShowAnalysis(false);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await api.post(`/plants/${id}/analyze`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Refresh plant data to get new health check
      await fetchPlant();
      setShowAnalysis(true);
    } catch (error) {
      console.error('Failed to analyze plant:', error);
      alert('Failed to analyze plant health. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUpdateImage = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('name', plant.name);
      formData.append('type', plant.type);
      formData.append('potSize', plant.potSize);
      formData.append('location', plant.location);
      formData.append('lightLevel', plant.lightLevel);

      await api.put(`/plants/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Refresh plant data to show new image
      await fetchPlant();
      alert('Plant image updated successfully!');
    } catch (error) {
      console.error('Failed to update plant image:', error);
      alert('Failed to update plant image. Please try again.');
    }
  };

  const handleEditClick = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    // Reset form to current plant data
    setEditForm({
      name: plant.name,
      type: plant.type,
      potSize: plant.potSize,
      location: plant.location,
      lightLevel: plant.lightLevel,
      notes: plant.notes || '',
    });
    setIsEditing(false);
  };

  const handleFormChange = (field, value) => {
    setEditForm({
      ...editForm,
      [field]: value,
    });
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      await api.put(`/plants/${id}`, editForm);
      await fetchPlant();
      setIsEditing(false);
      alert('Plant updated successfully!');
    } catch (error) {
      console.error('Failed to update plant:', error);
      alert('Failed to update plant. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Healthy':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'Needs Attention':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'Critical':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Healthy':
        return <CheckCircle className="w-6 h-6" />;
      case 'Needs Attention':
      case 'Critical':
        return <AlertCircle className="w-6 h-6" />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (!plant) return null;

  const latestHealthCheck = plant.healthChecks?.[0];
  const isWateringDue = plant.nextWateringDate && new Date(plant.nextWateringDate) <= new Date();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Dashboard
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column - Image & Quick Actions */}
          <div className="space-y-6">
            {/* Plant Image */}
            <div className="card">
              <div className="aspect-square bg-gradient-to-br from-primary-100 to-primary-200 rounded-lg overflow-hidden mb-4">
                {plant.imageUrl ? (
                  <img
                    src={plant.imageUrl}
                    alt={plant.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Camera className="w-16 h-16 text-primary-300" />
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div className="space-y-3">
                <label className="btn-secondary w-full cursor-pointer flex items-center justify-center">
                  <Upload className="w-5 h-5 mr-2" />
                  {plant.imageUrl ? 'Change Photo' : 'Add Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUpdateImage}
                    className="hidden"
                  />
                </label>

                <button
                  onClick={handleWater}
                  disabled={wateringPlant || !isWateringDue}
                  className={`w-full ${
                    isWateringDue 
                      ? 'btn-primary animate-pulse' 
                      : 'bg-gray-300 text-gray-500 px-4 py-2 rounded-lg cursor-not-allowed'
                  }`}
                >
                  <Droplet className="w-5 h-5 inline mr-2" />
                  {wateringPlant ? 'Watering...' : isWateringDue ? 'Water Now!' : 'Already Watered'}
                </button>

                {plant.wateringLogs && plant.wateringLogs.length > 0 && (
                  <div className="text-xs text-gray-600 text-center">
                    Last watered: {new Date(plant.wateringLogs[0].wateredAt).toLocaleDateString()}
                  </div>
                )}

                <label className="btn-secondary w-full cursor-pointer flex items-center justify-center">
                  <Camera className="w-5 h-5 mr-2" />
                  {analyzing ? 'Analyzing...' : 'Analyze Health'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAnalyze}
                    className="hidden"
                    disabled={analyzing}
                  />
                </label>
              </div>
            </div>

            {/* Latest Health Check */}
            {latestHealthCheck && (
              <div className={`card border-2 ${getStatusColor(latestHealthCheck.status)}`}>
                <div className="flex items-center space-x-3 mb-4">
                  {getStatusIcon(latestHealthCheck.status)}
                  <div>
                    <h3 className="font-semibold text-lg">Health Status</h3>
                    <p className="text-sm opacity-75">
                      {new Date(latestHealthCheck.analyzedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {latestHealthCheck.issues.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-medium mb-2">Issues Detected:</h4>
                    <ul className="space-y-1 text-sm">
                      {latestHealthCheck.issues.map((issue, idx) => (
                        <li key={idx} className="flex items-start">
                          <span className="mr-2">•</span>
                          <span>{issue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {latestHealthCheck.recommendations.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Recommendations:</h4>
                    <ul className="space-y-1 text-sm">
                      {latestHealthCheck.recommendations.map((rec, idx) => (
                        <li key={idx} className="flex items-start">
                          <span className="mr-2">•</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column - Details */}
          <div className="space-y-6">
            {/* Plant Info */}
            <div className="card">
              <div className="flex justify-between items-start mb-4">
                <div>
                  {!isEditing ? (
                    <>
                      <h1 className="text-3xl font-bold text-gray-900 mb-2">{plant.name}</h1>
                      <p className="text-xl text-gray-600">{plant.type}</p>
                    </>
                  ) : (
                    <div className="space-y-3 w-full">
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => handleFormChange('name', e.target.value)}
                        className="input-field text-2xl font-bold"
                        placeholder="Plant Name"
                      />
                      <input
                        type="text"
                        value={editForm.type}
                        onChange={(e) => handleFormChange('type', e.target.value)}
                        className="input-field text-lg"
                        placeholder="Plant Type"
                      />
                    </div>
                  )}
                </div>
                {!isEditing ? (
                  <button
                    onClick={handleEditClick}
                    className="btn-secondary flex items-center space-x-2 p-2"
                    title="Edit plant details"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="flex space-x-2">
                    <button
                      onClick={handleSaveEdit}
                      disabled={saving}
                      className="btn-primary flex items-center space-x-1 text-sm px-3 py-2"
                    >
                      <Save className="w-4 h-4" />
                      <span>{saving ? 'Saving...' : 'Save'}</span>
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="btn-secondary p-2"
                      title="Cancel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <Package className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">Pot Size</p>
                    {!isEditing ? (
                      <p className="font-medium text-gray-900">{plant.potSize}</p>
                    ) : (
                      <select
                        value={editForm.potSize}
                        onChange={(e) => handleFormChange('potSize', e.target.value)}
                        className="input-field text-sm mt-1"
                      >
                        <option value="Small (4-6 inches)">Small (4-6 inches)</option>
                        <option value="Medium (6-8 inches)">Medium (6-8 inches)</option>
                        <option value="Large (8-10 inches)">Large (8-10 inches)</option>
                        <option value="Extra Large (10+ inches)">Extra Large (10+ inches)</option>
                      </select>
                    )}
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">Location</p>
                    {!isEditing ? (
                      <p className="font-medium text-gray-900">{plant.location}</p>
                    ) : (
                      <select
                        value={editForm.location}
                        onChange={(e) => handleFormChange('location', e.target.value)}
                        className="input-field text-sm mt-1"
                      >
                        <option value="Living room">Living room</option>
                        <option value="Bedroom">Bedroom</option>
                        <option value="Kitchen">Kitchen</option>
                        <option value="Bathroom">Bathroom</option>
                        <option value="Office">Office</option>
                        <option value="Dining room">Dining room</option>
                        <option value="Hallway">Hallway</option>
                        <option value="Balcony">Balcony</option>
                        <option value="Patio">Patio</option>
                      </select>
                    )}
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Sun className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">Light Level</p>
                    {!isEditing ? (
                      <p className="font-medium text-gray-900">{plant.lightLevel}</p>
                    ) : (
                      <select
                        value={editForm.lightLevel}
                        onChange={(e) => handleFormChange('lightLevel', e.target.value)}
                        className="input-field text-sm mt-1"
                      >
                        <option value="Direct sunlight">Direct sunlight</option>
                        <option value="Bright indirect light">Bright indirect light</option>
                        <option value="Medium light">Medium light</option>
                        <option value="Low light">Low light</option>
                      </select>
                    )}
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Added</p>
                    <p className="font-medium text-gray-900">
                      {new Date(plant.acquisitionDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              {(plant.notes || isEditing) && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="font-medium text-gray-900 mb-2">Notes</h3>
                  {!isEditing ? (
                    <p className="text-gray-600 text-sm">{plant.notes}</p>
                  ) : (
                    <textarea
                      value={editForm.notes}
                      onChange={(e) => handleFormChange('notes', e.target.value)}
                      className="input-field text-sm"
                      rows="3"
                      placeholder="Add notes about your plant..."
                    />
                  )}
                </div>
              )}
            </div>

            {/* Watering Schedule */}
            <div className="card">
              <h3 className="font-semibold text-lg mb-4 flex items-center">
                <Droplet className="w-5 h-5 mr-2 text-blue-600" />
                Watering Schedule
              </h3>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Frequency</span>
                  <span className="font-medium">
                    Every {plant.wateringFrequency} days
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Next Watering</span>
                  <span className={`font-medium ${isWateringDue ? 'text-blue-600' : 'text-gray-900'}`}>
                    {plant.nextWateringDate 
                      ? new Date(plant.nextWateringDate).toLocaleDateString()
                      : 'Not scheduled'}
                  </span>
                </div>

                {plant.wateringLogs && plant.wateringLogs.length > 0 && (
                  <div className="pt-3 border-t border-gray-200">
                    <p className="text-sm text-gray-600 mb-2">Recent Watering History</p>
                    <div className="space-y-2">
                      {plant.wateringLogs.slice(0, 5).map((log) => (
                        <div key={log.id} className="text-sm text-gray-700 flex items-center space-x-2">
                          <Droplet className="w-3 h-3 text-blue-400" />
                          <span>{new Date(log.wateredAt).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Health History */}
            {plant.healthChecks && plant.healthChecks.length > 1 && (
              <div className="card">
                <h3 className="font-semibold text-lg mb-4">Health History</h3>
                <div className="space-y-3">
                  {plant.healthChecks.slice(1).map((check) => (
                    <div key={check.id} className="pb-3 border-b border-gray-200 last:border-0">
                      <div className="flex justify-between items-center mb-2">
                        <span className={`text-sm font-medium px-2 py-1 rounded ${getStatusColor(check.status)}`}>
                          {check.status}
                        </span>
                        <span className="text-sm text-gray-600">
                          {new Date(check.analyzedAt).toLocaleDateString()}
                        </span>
                      </div>
                      {check.issues.length > 0 && (
                        <p className="text-sm text-gray-600">
                          {check.issues.join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Plant Care Tips */}
            <div className="card bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
              <h3 className="font-semibold text-lg mb-4 flex items-center text-green-900">
                <Lightbulb className="w-5 h-5 mr-2 text-green-600" />
                Care Tips for {plant.type}
              </h3>
              
              {(() => {
                const careTips = getPlantCareTips(plant.type);
                return (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-green-900 text-sm mb-1">💧 Watering</h4>
                      <p className="text-sm text-gray-700">{careTips.watering}</p>
                    </div>

                    <div>
                      <h4 className="font-medium text-green-900 text-sm mb-1">☀️ Light</h4>
                      <p className="text-sm text-gray-700">{careTips.light}</p>
                    </div>

                    <div>
                      <h4 className="font-medium text-green-900 text-sm mb-1">💨 Humidity & Temperature</h4>
                      <p className="text-sm text-gray-700">{careTips.humidity} {careTips.temperature}</p>
                    </div>

                    <div>
                      <h4 className="font-medium text-green-900 text-sm mb-1">🌱 Soil & Fertilizer</h4>
                      <p className="text-sm text-gray-700">{careTips.soil} {careTips.fertilizer}</p>
                    </div>

                    {careTips.commonIssues && careTips.commonIssues.length > 0 && (
                      <div>
                        <h4 className="font-medium text-green-900 text-sm mb-2">⚠️ Common Issues</h4>
                        <ul className="space-y-1">
                          {careTips.commonIssues.map((issue, idx) => (
                            <li key={idx} className="text-xs text-gray-700 flex items-start">
                              <span className="mr-2">•</span>
                              <span>{issue}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {careTips.tips && careTips.tips.length > 0 && (
                      <div>
                        <h4 className="font-medium text-green-900 text-sm mb-2">💡 Pro Tips</h4>
                        <ul className="space-y-1">
                          {careTips.tips.map((tip, idx) => (
                            <li key={idx} className="text-xs text-gray-700 flex items-start">
                              <span className="mr-2">•</span>
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {careTips.toxicity && (
                      <div className="pt-3 border-t border-green-200">
                        <p className="text-xs text-gray-600">
                          <span className="font-medium">⚠️ Toxicity:</span> {careTips.toxicity}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlantDetail;
