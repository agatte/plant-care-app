import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Leaf } from 'lucide-react';
import api from '../utils/api';

const COMMON_PLANTS = [
  'Pothos', 'Snake Plant', 'Spider Plant', 'Peace Lily', 'Monstera',
  'Succulent', 'Cactus', 'Fern', 'Rubber Plant', 'Philodendron', 'Other'
];

const POT_SIZES = [
  'Small (4-6 inches)',
  'Medium (6-8 inches)',
  'Large (8-10 inches)',
  'Extra Large (10+ inches)'
];

const LOCATIONS = [
  'Bright window',
  'Medium light area',
  'Low light corner',
  'Bathroom',
  'Kitchen',
  'Bedroom',
  'Living room',
  'Office'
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
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={handleBack}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            {step === 1 ? 'Back to Dashboard' : 'Back'}
          </button>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Add New Plant</h1>
          <p className="text-gray-600">Step {step} of 4</p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex space-x-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`flex-1 h-2 rounded-full ${
                  i <= step ? 'bg-primary-600' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <div className="card">
          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Let's start with the basics
                </h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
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
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Plant Type
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {COMMON_PLANTS.map((plant) => (
                        <button
                          key={plant}
                          onClick={() => handleChange('type', plant)}
                          className={`p-3 text-left rounded-lg border-2 transition-colors ${
                            formData.type === plant
                              ? 'border-primary-600 bg-primary-50 text-primary-900'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          {plant}
                        </button>
                      ))}
                    </div>
                  </div>

                  {formData.type === 'Other' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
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
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Where is your plant located?
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Pot Size
                    </label>
                    <div className="grid grid-cols-1 gap-3">
                      {POT_SIZES.map((size) => (
                        <button
                          key={size}
                          onClick={() => handleChange('potSize', size)}
                          className={`p-3 text-left rounded-lg border-2 transition-colors ${
                            formData.potSize === size
                              ? 'border-primary-600 bg-primary-50 text-primary-900'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Location in House
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {LOCATIONS.map((location) => (
                        <button
                          key={location}
                          onClick={() => handleChange('location', location)}
                          className={`p-3 text-left rounded-lg border-2 transition-colors ${
                            formData.location === location
                              ? 'border-primary-600 bg-primary-50 text-primary-900'
                              : 'border-gray-200 hover:border-gray-300'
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
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  How much light does it get?
                </h2>

                <div className="space-y-3">
                  {LIGHT_LEVELS.map((level) => (
                    <button
                      key={level}
                      onClick={() => handleChange('lightLevel', level)}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-colors ${
                        formData.lightLevel === level
                          ? 'border-primary-600 bg-primary-50 text-primary-900'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="font-medium">{level}</div>
                      <div className="text-sm text-gray-600 mt-1">
                        {level === 'Direct sunlight' && 'Gets direct sun for several hours per day'}
                        {level === 'Bright indirect light' && 'Near a window but no direct sun'}
                        {level === 'Medium light' && 'Some natural light but not near windows'}
                        {level === 'Low light' && 'Away from windows, minimal natural light'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Photo & Notes */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Final touches
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Plant Photo (Optional)
                    </label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-400 transition-colors">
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
                            className="mt-3 text-sm text-red-600 hover:text-red-700"
                          >
                            Remove photo
                          </button>
                        </div>
                      ) : (
                        <label className="cursor-pointer">
                          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                          <p className="text-sm text-gray-600 mb-1">
                            Click to upload a photo of your plant
                          </p>
                          <p className="text-xs text-gray-500">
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
                    <label className="block text-sm font-medium text-gray-700 mb-1">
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
              <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 mb-2 flex items-center">
                  <Leaf className="w-5 h-5 text-primary-600 mr-2" />
                  Summary
                </h3>
                <div className="text-sm space-y-1 text-gray-700">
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
