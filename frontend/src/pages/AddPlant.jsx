import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Upload, Leaf, Check } from 'lucide-react';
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
  'Air Plant',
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
  'Air Plant': '🌬️',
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

const STEP_LABELS = ['Basics', 'Location', 'Light', 'Photo'];

const AddPlant = () => {
  const location = useLocation();
  const prefill = location.state?.prefill;

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    type: prefill?.type || '',
    customType: '',
    potSize: prefill?.potSize || '',
    location: '',
    lightLevel: prefill?.lightLevel || '',
    notes: '',
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Add Plant | Plant Care';
  }, []);

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleNext = () => setStep(step + 1);

  const handleBack = () => {
    if (step === 1) navigate('/dashboard');
    else setStep(step - 1);
  };

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('type', formData.type === 'Other' ? formData.customType : formData.type);
      submitData.append('potSize', formData.potSize);
      submitData.append('location', formData.location);
      submitData.append('lightLevel', formData.lightLevel);
      if (formData.notes) submitData.append('notes', formData.notes);
      if (image) submitData.append('image', image);
      await api.post('/plants', submitData, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add plant');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1: return formData.name && (formData.type !== 'Other' ? formData.type : formData.customType);
      case 2: return formData.potSize && formData.location;
      case 3: return formData.lightLevel;
      case 4: return true;
      default: return false;
    }
  };

  return (
    <div id="main-content" tabIndex={-1} className="min-h-screen bg-surface-light dark:bg-gray-900 outline-none">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-stone-600 dark:text-gray-400 hover:text-stone-900 dark:hover:text-gray-100 mb-5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">{step === 1 ? 'Back to Dashboard' : 'Back'}</span>
          </button>
          <h1 className="text-3xl font-serif font-bold text-stone-900 dark:text-gray-100">Add New Plant</h1>
        </div>

        {/* Step Progress */}
        <div className="flex items-start mb-8">
          {STEP_LABELS.map((label, idx) => {
            const stepNum = idx + 1;
            const completed = step > stepNum;
            const active = step === stepNum;
            return (
              <div key={stepNum} className={`flex items-start ${idx < STEP_LABELS.length - 1 ? 'flex-1' : ''}`} {...(active ? { 'aria-current': 'step' } : {})}>
                <div className="flex flex-col items-center">
                  <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-semibold text-sm transition-all duration-300 ${
                    completed
                      ? 'bg-primary-600 border-primary-600 text-white'
                      : active
                      ? 'bg-white dark:bg-gray-900 border-primary-600 text-primary-600 dark:text-primary-400'
                      : 'bg-white dark:bg-gray-800 border-stone-200 dark:border-gray-700 text-stone-500 dark:text-gray-500'
                  }`}>
                    {completed ? <Check className="w-4 h-4" /> : stepNum}
                  </div>
                  <span className={`text-xs mt-1.5 font-medium whitespace-nowrap transition-colors duration-300 ${
                    active || completed ? 'text-primary-600 dark:text-primary-400' : 'text-stone-500 dark:text-gray-500'
                  }`}>
                    {label}
                  </span>
                </div>
                {idx < STEP_LABELS.length - 1 && (
                  <div className="flex-1 mx-2 mt-[18px] h-0.5 relative rounded-full bg-stone-200 dark:bg-gray-700">
                    <div className={`absolute inset-0 rounded-full bg-primary-600 transition-transform duration-500 origin-left ${
                      completed ? 'scale-x-100' : 'scale-x-0'
                    }`} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {error && (
          <div role="alert" className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-6 text-sm">
            {error}
          </div>
        )}

        <div className="card">
          {/* Step content — key forces remount on step change, triggering CSS animation */}
          <div key={step} className="step-animate">

            {/* Step 1: Basic Info */}
            {step === 1 && (
              <div className="space-y-6">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                  Let&apos;s start with the basics
                </h2>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">
                    Plant Nickname
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="input-field"
                    placeholder="e.g., Charlie, Big Green, Kitchen Buddy"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                    Plant Type
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {COMMON_PLANTS.map((plant) => {
                      const selected = formData.type === plant;
                      return (
                        <button
                          key={plant}
                          onClick={() => handleChange('type', plant)}
                          className={`relative flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 transition-all duration-200 ${
                            selected
                              ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                              : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800'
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
                </div>

                {formData.type === 'Other' && (
                  <div>
                    <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">
                      Specify Plant Type
                    </label>
                    <input
                      type="text"
                      value={formData.customType}
                      onChange={(e) => handleChange('customType', e.target.value)}
                      className="input-field"
                      placeholder="Enter plant type"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Location */}
            {step === 2 && (
              <div className="space-y-6">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                  Where is your plant located?
                </h2>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                    Pot Size
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {POT_SIZES.map((size) => {
                      const info = POT_SIZE_INFO[size];
                      const selected = formData.potSize === size;
                      return (
                        <button
                          key={size}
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

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                    Room
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {LOCATIONS.map((location) => {
                      const selected = formData.location === location;
                      return (
                        <button
                          key={location}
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
              </div>
            )}

            {/* Step 3: Light Level */}
            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                  How much light does it get?
                </h2>

                <div className="space-y-2.5">
                  {LIGHT_LEVELS.map((level) => {
                    const info = LIGHT_INFO[level];
                    const selected = formData.lightLevel === level;
                    return (
                      <button
                        key={level}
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

                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                  <p className="text-xs text-blue-800 dark:text-blue-300">
                    💡 Tip: You can measure exact light levels from the plant detail page after adding it!
                  </p>
                </div>
              </div>
            )}

            {/* Step 4: Photo & Notes */}
            {step === 4 && (
              <div className="space-y-5">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                  Final touches
                </h2>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                    Plant Photo <span className="font-normal text-stone-400">(Optional)</span>
                  </label>
                  <div className="border-2 border-dashed border-stone-300 dark:border-gray-600 rounded-xl p-6 text-center hover:border-primary-400 dark:hover:border-primary-500 transition-colors dark:bg-gray-800/30">
                    {imagePreview ? (
                      <div>
                        <img src={imagePreview} alt="Preview" className="max-h-56 mx-auto rounded-lg" />
                        <button
                          onClick={() => { setImage(null); setImagePreview(null); }}
                          className="mt-3 text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
                        >
                          Remove photo
                        </button>
                      </div>
                    ) : (
                      <label className="cursor-pointer block">
                        <Upload className="w-10 h-10 text-stone-400 dark:text-gray-600 mx-auto mb-2" />
                        <p className="text-sm font-medium text-stone-600 dark:text-gray-400 mb-1">
                          Click to upload a photo
                        </p>
                        <p className="text-xs text-stone-500 dark:text-gray-500">PNG, JPG up to 10MB</p>
                        <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                      </label>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">
                    Notes <span className="font-normal text-stone-400">(Optional)</span>
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => handleChange('notes', e.target.value)}
                    className="input-field"
                    rows="3"
                    placeholder="Any special care instructions or observations..."
                  />
                </div>

                {/* Summary Card */}
                <div className="rounded-xl border-l-4 border-primary-500 overflow-hidden shadow-sm">
                  <div className="bg-primary-50 dark:bg-primary-900/20 px-4 py-2.5 flex items-center gap-2 border-b border-primary-100 dark:border-primary-800/50">
                    <Leaf className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    <h3 className="text-sm font-semibold text-primary-900 dark:text-primary-100">Ready to add</h3>
                  </div>
                  <div className="bg-white dark:bg-gray-800 divide-y divide-stone-100 dark:divide-gray-700/50">
                    {[
                      { emoji: '🏷️', label: 'Name', value: formData.name },
                      { emoji: PLANT_EMOJIS[formData.type] || '🌱', label: 'Type', value: formData.type === 'Other' ? formData.customType : formData.type },
                      { emoji: POT_SIZE_INFO[formData.potSize]?.emoji || '🪴', label: 'Pot', value: formData.potSize },
                      { emoji: LOCATION_EMOJIS[formData.location] || '📍', label: 'Room', value: formData.location },
                      { emoji: LIGHT_INFO[formData.lightLevel]?.emoji || '☀️', label: 'Light', value: formData.lightLevel },
                    ].map(({ emoji, label, value }) => (
                      <div key={label} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="text-base w-5 text-center flex-shrink-0">{emoji}</span>
                        <span className="text-xs font-semibold text-stone-500 dark:text-gray-500 uppercase tracking-wide w-12 flex-shrink-0">{label}</span>
                        <span className="text-sm text-gray-800 dark:text-gray-200 font-medium">{value || '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="mt-8">
            {step < 4 ? (
              <button
                onClick={handleNext}
                disabled={!canProceed()}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading || !canProceed()}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Adding Plant...' : 'Add Plant'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddPlant;
