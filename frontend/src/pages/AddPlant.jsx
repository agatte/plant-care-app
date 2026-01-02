import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Leaf, Sun } from 'lucide-react';
import api from '../utils/api';
import LightMeter from '../components/LightMeter';
import lightMeterService from '../utils/lightMeterService';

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

const AddPlant = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    customType: '',
    potSize: '',
    location: '',
    lightLevel: '',
    notes: '',
    measuredLight: null, // NEW: Store measured light data
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showLightMeter, setShowLightMeter] = useState(false);
  const hasCameraSupport = lightMeterService.isCameraSupported();
  const navigate = useNavigate();

  const handleChange = (field, value) => {
    setFormData({
      ...formData,
      [field]: value,
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLightMeasurementComplete = (lightData) => {
    setFormData({
      ...formData,
      lightLevel: lightData.lightLevel,
      measuredLight: lightData,
    });
    setShowLightMeter(false);
  };

  const handleNext = () => {
    setStep(step + 1);
  };

  const handleBack = () => {
    if (step === 1) {
      navigate('/dashboard');
    } else {
      setStep(step - 1);
    }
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
      if (formData.measuredLight) {
        submitData.append('measuredLightData', JSON.stringify(formData.measuredLight));
      }
      if (image) submitData.append('image', image);

      await api.post('/plants', submitData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add plant');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.name && (formData.type !== 'Other' ? formData.type : formData.customType);
      case 2:
        return formData.potSize && formData.location;
      case 3:
        return formData.lightLevel;
      case 4:
        return true;
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={handleBack}
            className="flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            {step === 1 ? 'Back to Dashboard' : 'Back'}
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Add New Plant</h1>
          <p className="text-gray-600 dark:text-gray-400">Step {step} of 4</p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex space-x-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`flex-1 h-2 rounded-full ${
                  i <= step ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <div className="card">
          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Let's start with the basics
                </h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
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
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Plant Type
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {COMMON_PLANTS.map((plant) => (
                        <button
                          key={plant}
                          onClick={() => handleChange('type', plant)}
                          className={`p-3 text-left rounded-lg border-2 transition-colors ${
                            formData.type === plant
                              ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100'
                              : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 dark:bg-gray-800 dark:text-gray-200'
                          }`}
                        >
                          {plant}
                        </button>
                      ))}
                    </div>
                  </div>

                  {formData.type === 'Other' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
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
              </div>
            </div>
          )}

          {/* Step 2: Location */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Where is your plant located?
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Pot Size
                    </label>
                    <div className="grid grid-cols-1 gap-3">
                      {POT_SIZES.map((size) => (
                        <button
                          key={size}
                          onClick={() => handleChange('potSize', size)}
                          className={`p-3 text-left rounded-lg border-2 transition-colors ${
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

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Location in House
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {LOCATIONS.map((location) => (
                        <button
                          key={location}
                          onClick={() => handleChange('location', location)}
                          className={`p-3 text-left rounded-lg border-2 transition-colors ${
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
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Light Level */}
          {step === 3 && (
            <div className="space-y-6">
              {!showLightMeter ? (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                    How much light does it get?
                  </h2>

                  {/* Measure Light Button (Camera-enabled devices) */}
                  {hasCameraSupport && (
                    <div className="mb-6 p-4 bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 rounded-lg border-2 border-primary-200 dark:border-primary-800">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center">
                            <Sun className="w-5 h-5 text-primary-600 dark:text-primary-400 mr-2" />
                            Measure Light Scientifically
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            Use your camera to measure actual light levels throughout the day
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setShowLightMeter(true)}
                        className="btn-primary w-full"
                      >
                        <Sun className="w-5 h-5 mr-2" />
                        Measure Light
                      </button>
                    </div>
                  )}

                  {/* Show selected measurement if available */}
                  {formData.measuredLight && (
                    <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-green-900 dark:text-green-300">
                          ✓ Light Measured
                        </span>
                        <button
                          onClick={() => setShowLightMeter(true)}
                          className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                        >
                          Remeasure
                        </button>
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        <strong>{formData.measuredLight.lightLevel}</strong>
                        <br />
                        Average: {formData.measuredLight.analysis.average.averageLux} lux
                      </p>
                    </div>
                  )}

                  <div className="space-y-3">
                    {LIGHT_LEVELS.map((level) => (
                      <button
                        key={level}
                        onClick={() => handleChange('lightLevel', level)}
                        className={`w-full p-4 text-left rounded-lg border-2 transition-colors ${
                          formData.lightLevel === level
                            ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100'
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 dark:bg-gray-800'
                        }`}
                      >
                        <div className="font-medium dark:text-gray-100">{level}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {level === 'Direct sunlight' && 'Gets direct sun for several hours per day'}
                          {level === 'Bright indirect light' && 'Near a window but no direct sun'}
                          {level === 'Medium light' && 'Some natural light but not near windows'}
                          {level === 'Low light' && 'Away from windows, minimal natural light'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <LightMeter
                  plantId={null}
                  onComplete={handleLightMeasurementComplete}
                  onCancel={() => setShowLightMeter(false)}
                />
              )}
            </div>
          )}

          {/* Step 4: Photo & Notes */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Final touches
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Plant Photo (Optional)
                    </label>
                    <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-primary-400 dark:hover:border-primary-500 transition-colors dark:bg-gray-800/50">
                      {imagePreview ? (
                        <div className="relative">
                          <img
                            src={imagePreview}
                            alt="Preview"
                            className="max-h-64 mx-auto rounded-lg"
                          />
                          <button
                            onClick={() => {
                              setImage(null);
                              setImagePreview(null);
                            }}
                            className="mt-3 text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
                          >
                            Remove photo
                          </button>
                        </div>
                      ) : (
                        <label className="cursor-pointer">
                          <Upload className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                            Click to upload a photo of your plant
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            PNG, JPG up to 10MB
                          </p>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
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
                </div>
              </div>

              {/* Summary */}
              <div className="bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2 flex items-center">
                  <Leaf className="w-5 h-5 text-primary-600 dark:text-primary-400 mr-2" />
                  Summary
                </h3>
                <div className="text-sm space-y-1 text-gray-700 dark:text-gray-300">
                  <p><strong>Name:</strong> {formData.name}</p>
                  <p><strong>Type:</strong> {formData.type === 'Other' ? formData.customType : formData.type}</p>
                  <p><strong>Pot Size:</strong> {formData.potSize}</p>
                  <p><strong>Location:</strong> {formData.location}</p>
                  <p><strong>Light:</strong> {formData.lightLevel}</p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex space-x-3 mt-8">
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
