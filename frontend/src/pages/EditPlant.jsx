import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import api from '../utils/api';

const COMMON_PLANTS = [
  'Pothos', 
  'Snake Plant', 
  'ZZ Plant',
  'Spider Plant', 
  'Peace Lily', 
  'Monstera',
  'Philodendron',
  'Rubber Plant',
  'Fiddle Leaf Fig',
  'Aloe Vera',
  'Jade Plant',
  'String of Pearls',
  'Bird of Paradise',
  'Calathea',
  'Prayer Plant',
  'Boston Fern',
  'Dracaena',
  'Chinese Evergreen',
  'Anthurium',
  'Bromeliad',
  'Succulent', 
  'Cactus', 
  'Fern',
  'Other'
];

const POT_SIZES = [
  'Small (4-6 inches)',
  'Medium (6-8 inches)',
  'Large (8-10 inches)',
  'Extra Large (10+ inches)'
];

const LOCATIONS = [
  'Living room',
  'Bedroom',
  'Kitchen',
  'Bathroom',
  'Office',
  'Dining room',
  'Hallway',
  'Balcony',
  'Patio'
];

const LIGHT_LEVELS = [
  'Direct sunlight',
  'Bright indirect light',
  'Medium light',
  'Low light'
];

const EditPlant = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    customType: '',
    potSize: '',
    location: '',
    lightLevel: '',
    notes: '',
  });

  console.log('EditPlant mounted, plant ID:', id);

  useEffect(() => {
    fetchPlant();
  }, [id]);

  const fetchPlant = async () => {
    console.log('Fetching plant data for ID:', id);
    try {
      const response = await api.get(`/plants/${id}`);
      console.log('Plant data received:', response.data);
      const plant = response.data;
      
      // Pre-fill form with existing data
      const isOtherType = !COMMON_PLANTS.includes(plant.type);
      
      setFormData({
        name: plant.name || '',
        type: isOtherType ? 'Other' : plant.type,
        customType: isOtherType ? plant.type : '',
        potSize: plant.potSize || '',
        location: plant.location || '',
        lightLevel: plant.lightLevel || '',
        notes: plant.notes || '',
      });
      
      console.log('Form data set successfully');
      setLoading(false);
    } catch (err) {
      console.error('Fetch plant error:', err);
      console.error('Error details:', err.response?.data);
      setError('Failed to load plant details');
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData({
      ...formData,
      [field]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    // Validation
    if (!formData.name.trim()) {
      setError('Please enter a plant name');
      setSaving(false);
      return;
    }

    if (!formData.type) {
      setError('Please select a plant type');
      setSaving(false);
      return;
    }

    if (formData.type === 'Other' && !formData.customType.trim()) {
      setError('Please specify the plant type');
      setSaving(false);
      return;
    }

    if (!formData.potSize) {
      setError('Please select a pot size');
      setSaving(false);
      return;
    }

    if (!formData.location) {
      setError('Please select a location');
      setSaving(false);
      return;
    }

    if (!formData.lightLevel) {
      setError('Please select a light level');
      setSaving(false);
      return;
    }

    try {
      const updateData = {
        name: formData.name,
        type: formData.type === 'Other' ? formData.customType : formData.type,
        potSize: formData.potSize,
        location: formData.location,
        lightLevel: formData.lightLevel,
        notes: formData.notes,
      };

      await api.put(`/plants/${id}`, updateData);
      navigate(`/plants/${id}`);
    } catch (err) {
      console.error('Update plant error:', err);
      setError(err.response?.data?.error || 'Failed to update plant');
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading plant details...</p>
        </div>
      </div>
    );
  }

  if (error && !formData.name) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button onClick={() => navigate(`/plants/${id}`)} className="btn-primary">
            Back to Plant
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate(`/plants/${id}`)}
          className="flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 mb-6"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Plant
        </button>

        <div className="card">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">
            Edit Plant
          </h1>

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Plant Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Plant Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="input-field"
                placeholder="e.g., My Monstera"
                required
              />
            </div>

            {/* Plant Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Plant Type *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {COMMON_PLANTS.map((plant) => (
                  <button
                    key={plant}
                    type="button"
                    onClick={() => handleChange('type', plant)}
                    className={`p-3 text-sm rounded-lg border-2 transition-colors ${
                      formData.type === plant
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 dark:bg-gray-800 dark:text-gray-200'
                    }`}
                  >
                    {plant}
                  </button>
                ))}
              </div>

              {formData.type === 'Other' && (
                <input
                  type="text"
                  value={formData.customType}
                  onChange={(e) => handleChange('customType', e.target.value)}
                  className="input-field mt-3"
                  placeholder="Enter plant type"
                  required
                />
              )}
            </div>

            {/* Pot Size */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Pot Size *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {POT_SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handleChange('potSize', size)}
                    className={`p-3 text-sm text-left rounded-lg border-2 transition-colors ${
                      formData.potSize === size
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 dark:bg-gray-800 dark:text-gray-200'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Location *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {LOCATIONS.map((location) => (
                  <button
                    key={location}
                    type="button"
                    onClick={() => handleChange('location', location)}
                    className={`p-3 text-sm rounded-lg border-2 transition-colors ${
                      formData.location === location
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 dark:bg-gray-800 dark:text-gray-200'
                    }`}
                  >
                    {location}
                  </button>
                ))}
              </div>
            </div>

            {/* Light Level */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Light Level *
              </label>
              <div className="space-y-2">
                {LIGHT_LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => handleChange('lightLevel', level)}
                    className={`w-full p-3 text-left rounded-lg border-2 transition-colors ${
                      formData.lightLevel === level
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 dark:bg-gray-800'
                    }`}
                  >
                    <div className="font-medium dark:text-gray-100">{level}</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {level === 'Direct sunlight' && 'Gets direct sun for several hours per day'}
                      {level === 'Bright indirect light' && 'Near a window but no direct sun'}
                      {level === 'Medium light' && 'Some natural light but not near windows'}
                      {level === 'Low light' && 'Away from windows, minimal natural light'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Notes (Optional)
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => handleChange('notes', e.target.value)}
                className="input-field"
                rows="4"
                placeholder="Any special care instructions or observations..."
              />
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={() => navigate(`/plants/${id}`)}
                className="flex-1 btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 btn-primary disabled:opacity-50 flex items-center justify-center"
              >
                <Save className="w-5 h-5 mr-2" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditPlant;
