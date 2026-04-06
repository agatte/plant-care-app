import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Check } from 'lucide-react';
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
  'Other',
];

const PLANT_EMOJIS = {
  'Pothos': '🌿',
  'Snake Plant': '🐍',
  'ZZ Plant': '⚡',
  'Spider Plant': '🕷️',
  'Peace Lily': '🕊️',
  'Monstera': '🍃',
  'Philodendron': '💚',
  'Rubber Plant': '🌱',
  'Fiddle Leaf Fig': '🎋',
  'Aloe Vera': '🌵',
  'Jade Plant': '💎',
  'String of Pearls': '✨',
  'Bird of Paradise': '🦜',
  'Calathea': '🎨',
  'Prayer Plant': '🙏',
  'Boston Fern': '🌿',
  'Dracaena': '🌴',
  'Chinese Evergreen': '🍀',
  'Anthurium': '🌺',
  'Bromeliad': '🍍',
  'Succulent': '🪴',
  'Cactus': '🌵',
  'Fern': '🌿',
  'Other': '➕',
};

const POT_SIZES = [
  'Small (4-6 inches)',
  'Medium (6-8 inches)',
  'Large (8-10 inches)',
  'Extra Large (10+ inches)',
];

const POT_SIZE_INFO = {
  'Small (4-6 inches)': { emoji: '🌱', desc: 'Seedlings & small plants' },
  'Medium (6-8 inches)': { emoji: '🪴', desc: 'Most common size' },
  'Large (8-10 inches)': { emoji: '🏺', desc: 'Established plants' },
  'Extra Large (10+ inches)': { emoji: '🌳', desc: 'Statement plants' },
};

const LOCATIONS = [
  'Living room',
  'Bedroom',
  'Kitchen',
  'Bathroom',
  'Office',
  'Dining room',
  'Hallway',
  'Balcony',
  'Patio',
];

const LOCATION_EMOJIS = {
  'Living room': '🛋️',
  'Bedroom': '🛏️',
  'Kitchen': '🍳',
  'Bathroom': '🚿',
  'Office': '💼',
  'Dining room': '🍽️',
  'Hallway': '🚪',
  'Balcony': '🌇',
  'Patio': '☀️',
};

const LIGHT_LEVELS = [
  'Direct sunlight',
  'Bright indirect light',
  'Medium light',
  'Low light',
];

const LIGHT_INFO = {
  'Direct sunlight': { emoji: '☀️', desc: 'Gets direct sun for several hours per day' },
  'Bright indirect light': { emoji: '🌤️', desc: 'Near a window but no direct sun' },
  'Medium light': { emoji: '⛅', desc: 'Some natural light but not near windows' },
  'Low light': { emoji: '🌙', desc: 'Away from windows, minimal natural light' },
};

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

  useEffect(() => {
    document.title = 'Edit Plant | Plant Care';
  }, []);

  useEffect(() => {
    fetchPlant();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchPlant = async () => {
    try {
      const response = await api.get(`/plants/${id}`);
      const plant = response.data;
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
      setLoading(false);
    } catch (err) {
      console.error('Failed to load plant:', err);
      setError('Failed to load plant details');
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    if (!formData.name.trim()) { setError('Please enter a plant name'); setSaving(false); return; }
    if (!formData.type) { setError('Please select a plant type'); setSaving(false); return; }
    if (formData.type === 'Other' && !formData.customType.trim()) { setError('Please specify the plant type'); setSaving(false); return; }
    if (!formData.potSize) { setError('Please select a pot size'); setSaving(false); return; }
    if (!formData.location) { setError('Please select a location'); setSaving(false); return; }
    if (!formData.lightLevel) { setError('Please select a light level'); setSaving(false); return; }

    try {
      await api.put(`/plants/${id}`, {
        name: formData.name,
        type: formData.type === 'Other' ? formData.customType : formData.type,
        potSize: formData.potSize,
        location: formData.location,
        lightLevel: formData.lightLevel,
        notes: formData.notes,
      });
      navigate(`/plants/${id}`);
    } catch (err) {
      console.error('Update plant error:', err);
      setError(err.response?.data?.error || 'Failed to update plant');
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-light dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-stone-600 dark:text-gray-400">Loading plant details...</p>
        </div>
      </div>
    );
  }

  if (error && !formData.name) {
    return (
      <div className="min-h-screen bg-surface-light dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button onClick={() => navigate(`/plants/${id}`)} className="btn-primary">Back to Plant</button>
        </div>
      </div>
    );
  }

  return (
    <div id="main-content" tabIndex={-1} className="min-h-screen bg-surface-light dark:bg-gray-900 py-8 px-4 outline-none">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate(`/plants/${id}`)}
          className="flex items-center gap-2 text-stone-600 dark:text-gray-400 hover:text-stone-900 dark:hover:text-gray-100 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-medium">Back to Plant</span>
        </button>

        <div className="card">
          <h1 className="text-2xl font-bold text-stone-900 dark:text-gray-100 mb-6">Edit Plant</h1>

          {error && (
            <div role="alert" className="mb-5 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-7">

            {/* Plant Name */}
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">
                Plant Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="input-field"
                placeholder="e.g., My Monstera"
                required
                aria-required="true"
              />
            </div>

            {/* Plant Type */}
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                Plant Type <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {COMMON_PLANTS.map((plant) => {
                  const selected = formData.type === plant;
                  return (
                    <button
                      key={plant}
                      type="button"
                      onClick={() => handleChange('type', plant)}
                      className={`relative flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 transition-all duration-200 ${
                        selected
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                          : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50 hover:bg-stone-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {selected && (
                        <div className="absolute top-1 right-1 w-4 h-4 bg-primary-600 rounded-full flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 text-white" />
                        </div>
                      )}
                      <span className="text-xl leading-none">{PLANT_EMOJIS[plant] || '🌱'}</span>
                      <span className={`text-[10px] font-medium text-center leading-tight ${
                        selected ? 'text-primary-700 dark:text-primary-300' : 'text-stone-600 dark:text-gray-400'
                      }`}>
                        {plant}
                      </span>
                    </button>
                  );
                })}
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
              <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                Pot Size <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {POT_SIZES.map((size) => {
                  const info = POT_SIZE_INFO[size];
                  const selected = formData.potSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => handleChange('potSize', size)}
                      className={`relative flex items-center gap-3 p-3.5 rounded-xl border-2 text-left transition-all duration-200 ${
                        selected
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                          : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50'
                      }`}
                    >
                      {selected && (
                        <div className="absolute top-2 right-2 w-4 h-4 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                          <Check className="w-2.5 h-2.5 text-white" />
                        </div>
                      )}
                      <span className="text-2xl flex-shrink-0">{info.emoji}</span>
                      <div>
                        <p className={`text-sm font-medium leading-tight ${
                          selected ? 'text-primary-700 dark:text-primary-300' : 'text-gray-800 dark:text-gray-200'
                        }`}>
                          {size}
                        </p>
                        <p className="text-xs text-stone-600 dark:text-gray-400 mt-0.5">{info.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                Room <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {LOCATIONS.map((location) => {
                  const selected = formData.location === location;
                  return (
                    <button
                      key={location}
                      type="button"
                      onClick={() => handleChange('location', location)}
                      className={`relative flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all duration-200 ${
                        selected
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                          : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50'
                      }`}
                    >
                      {selected && (
                        <div className="absolute top-1.5 right-1.5 w-4 h-4 bg-primary-600 rounded-full flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 text-white" />
                        </div>
                      )}
                      <span className="text-xl">{LOCATION_EMOJIS[location]}</span>
                      <span className={`text-xs font-medium text-center leading-tight ${
                        selected ? 'text-primary-700 dark:text-primary-300' : 'text-stone-600 dark:text-gray-400'
                      }`}>
                        {location}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Light Level */}
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                Light Level <span className="text-red-500">*</span>
              </label>
              <div className="space-y-2.5">
                {LIGHT_LEVELS.map((level) => {
                  const info = LIGHT_INFO[level];
                  const selected = formData.lightLevel === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => handleChange('lightLevel', level)}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                        selected
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                          : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50'
                      }`}
                    >
                      <span className="text-2xl flex-shrink-0">{info.emoji}</span>
                      <div className="flex-1">
                        <p className={`font-semibold text-sm ${
                          selected ? 'text-primary-700 dark:text-primary-300' : 'text-gray-800 dark:text-gray-200'
                        }`}>
                          {level}
                        </p>
                        <p className="text-xs text-stone-600 dark:text-gray-400 mt-0.5">{info.desc}</p>
                      </div>
                      {selected && (
                        <div className="w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">
                Notes <span className="font-normal text-stone-400">(Optional)</span>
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
            <div className="flex space-x-3 pt-2">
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
                className="flex-1 btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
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
