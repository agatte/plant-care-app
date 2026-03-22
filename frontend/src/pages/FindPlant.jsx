import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Search, Loader2, RotateCcw, Camera, RefreshCw } from 'lucide-react';
import api from '../utils/api';
import lightMeterService from '../utils/lightMeterService';
import PlantRecommendationCard from '../components/PlantRecommendationCard';

const STEP_LABELS = ['Experience', 'Safety', 'Care', 'Light', 'Space', 'Goals'];

const EXPERIENCE_OPTIONS = [
  { value: 'beginner', emoji: '🌱', label: 'Beginner', desc: "I'm just starting out" },
  { value: 'some', emoji: '🌿', label: 'Some Experience', desc: "I've kept a few plants alive" },
  { value: 'expert', emoji: '🌳', label: 'Plant Parent', desc: "I'm comfortable with challenging plants" },
];

const PETS_KIDS_OPTIONS = [
  { value: 'pets_dogs', emoji: '🐕', label: 'Dogs', desc: 'I have dogs at home' },
  { value: 'pets_cats', emoji: '🐈', label: 'Cats', desc: 'I have cats at home' },
  { value: 'pets_both', emoji: '🐾', label: 'Dogs & Cats', desc: 'I have both dogs and cats' },
  { value: 'children', emoji: '👶', label: 'Small Children', desc: 'I have young kids at home' },
  { value: 'none', emoji: '✅', label: 'None', desc: 'No pets or small children' },
];

const MAINTENANCE_OPTIONS = [
  { value: 'low', emoji: '😌', label: 'Minimal', desc: 'Water it and forget for a while' },
  { value: 'moderate', emoji: '📅', label: 'Moderate', desc: 'Weekly check-ins are fine' },
  { value: 'high', emoji: '💚', label: 'High', desc: 'I enjoy daily plant rituals' },
];

const LIGHT_LEVELS = [
  'Direct sunlight',
  'Bright indirect light',
  'Medium light',
  'Low light',
];

const LIGHT_INFO = {
  'Direct sunlight': { emoji: '☀️', desc: 'South-facing window, full sun for hours' },
  'Bright indirect light': { emoji: '🌤️', desc: 'Near a window but no direct rays' },
  'Medium light': { emoji: '⛅', desc: 'A few feet from a window' },
  'Low light': { emoji: '🌙', desc: 'Away from windows, darker area' },
};

const SPACE_OPTIONS = [
  { value: 'desk', emoji: '🖥️', label: 'Desk / Shelf', desc: 'Small tabletop area' },
  { value: 'floor_small', emoji: '🪴', label: 'Floor (Small)', desc: 'A corner spot' },
  { value: 'floor_large', emoji: '🌳', label: 'Floor (Large)', desc: 'Statement piece, lots of room' },
  { value: 'hanging', emoji: '🌿', label: 'Hanging', desc: 'Ceiling hook or high shelf' },
];

const GOAL_OPTIONS = [
  { value: 'air_purification', emoji: '🌬️', label: 'Air purification' },
  { value: 'dramatic', emoji: '🤩', label: 'Looks dramatic' },
  { value: 'stress_relief', emoji: '😌', label: 'Stress relief' },
  { value: 'better_sleep', emoji: '😴', label: 'Better sleep' },
  { value: 'boosts_focus', emoji: '🧠', label: 'Boosts focus' },
  { value: 'natural_fragrance', emoji: '🌿', label: 'Natural fragrance' },
];

const FindPlant = () => {
  const [step, setStep] = useState(1);
  const [quizData, setQuizData] = useState({
    experience: '',
    petsKids: '',
    maintenance: '',
    light: '',
    space: '',
    goals: [],
  });
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [measuredLight, setMeasuredLight] = useState(null);
  const [measuring, setMeasuring] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const navigate = useNavigate();

  const hasCamera = lightMeterService.isCameraSupported();

  // Stop camera on unmount or step change away from step 4
  useEffect(() => {
    return () => lightMeterService.stopCamera();
  }, []);

  useEffect(() => {
    if (step !== 4) {
      lightMeterService.stopCamera();
    }
  }, [step]);

  /**
   * Map the 5-level lightMeterService output to our 4-level quiz options.
   */
  const mapMeasuredLevel = (recommendation) => {
    const level = recommendation?.level;
    if (level === 'Bright light with some direct sun') return 'Direct sunlight';
    if (LIGHT_LEVELS.includes(level)) return level;
    return 'Medium light';
  };

  const handleMeasureLight = async () => {
    setMeasuring(true);
    setCameraError('');
    setMeasuredLight(null);
    try {
      const measurement = await lightMeterService.measureLight('midday');
      const mappedLevel = mapMeasuredLevel(measurement.recommendation);
      setMeasuredLight({
        level: mappedLevel,
        lux: measurement.luxEstimate,
        emoji: LIGHT_INFO[mappedLevel]?.emoji || '☀️',
      });
      lightMeterService.stopCamera();
    } catch (err) {
      setCameraError('Could not access camera. Please select your light level manually.');
      lightMeterService.stopCamera();
    } finally {
      setMeasuring(false);
    }
  };

  const handleUseMeasurement = () => {
    if (measuredLight) {
      handleChange('light', measuredLight.level);
    }
  };

  const handleRetryMeasurement = () => {
    setMeasuredLight(null);
    setCameraError('');
  };

  const handleChange = (field, value) => {
    setQuizData({ ...quizData, [field]: value });
  };

  const toggleGoal = (goalValue) => {
    const current = quizData.goals;
    if (current.includes(goalValue)) {
      handleChange('goals', current.filter((g) => g !== goalValue));
    } else if (current.length < 2) {
      handleChange('goals', [...current, goalValue]);
    }
  };

  const handleNext = () => setStep(step + 1);

  const handleBack = () => {
    if (recommendations) {
      setRecommendations(null);
      setStep(6);
    } else if (step === 1) {
      navigate('/dashboard');
    } else {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      const response = await api.post('/recommendations/recommend', quizData);
      setRecommendations(response.data.recommendations);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to get recommendations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRetakeQuiz = () => {
    setQuizData({
      experience: '',
      petsKids: '',
      maintenance: '',
      light: '',
      space: '',
      goals: [],
    });
    setRecommendations(null);
    setError('');
    setStep(1);
  };

  const handleAddPlant = (recommendation) => {
    navigate('/add-plant', {
      state: {
        prefill: {
          type: recommendation.addPlantType,
          lightLevel: recommendation.suggestedLightLevel,
          potSize: recommendation.suggestedPotSize,
          fromRecommendation: true,
        },
      },
    });
  };

  const canProceed = () => {
    switch (step) {
      case 1: return !!quizData.experience;
      case 2: return !!quizData.petsKids;
      case 3: return !!quizData.maintenance;
      case 4: return !!quizData.light;
      case 5: return !!quizData.space;
      case 6: return quizData.goals.length >= 1;
      default: return false;
    }
  };

  // Results view
  if (recommendations) {
    return (
      <div className="min-h-screen bg-surface-light dark:bg-gray-900">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="mb-8">
            <button
              onClick={handleBack}
              className="flex items-center gap-2 text-stone-500 dark:text-gray-400 hover:text-stone-900 dark:hover:text-gray-100 mb-5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Back to quiz</span>
            </button>
            <h1 className="text-3xl font-bold text-stone-900 dark:text-gray-100">
              Your Top Plant Matches
            </h1>
            <p className="text-stone-500 dark:text-gray-400 mt-2 text-sm">
              Based on your answers, here are the plants we think you'll love.
            </p>
          </div>

          <div className="space-y-4">
            {recommendations.map((rec, idx) => (
              <PlantRecommendationCard
                key={rec.name}
                recommendation={rec}
                rank={idx + 1}
                onAddPlant={() => handleAddPlant(rec)}
              />
            ))}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleRetakeQuiz}
              className="btn-secondary flex items-center justify-center gap-2 flex-1"
            >
              <RotateCcw className="w-4 h-4" />
              Retake Quiz
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-primary flex items-center justify-center flex-1"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Loading view
  if (loading) {
    return (
      <div className="min-h-screen bg-surface-light dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center px-4">
          <Loader2 className="w-12 h-12 text-primary-600 dark:text-primary-400 animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-stone-900 dark:text-gray-100 mb-2">
            Finding your perfect plants...
          </h2>
          <p className="text-stone-500 dark:text-gray-400 text-sm">
            Our plant expert is reviewing your answers
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-light dark:bg-gray-900">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-stone-500 dark:text-gray-400 hover:text-stone-900 dark:hover:text-gray-100 mb-5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">{step === 1 ? 'Back to Dashboard' : 'Back'}</span>
          </button>
          <h1 className="text-3xl font-bold text-stone-900 dark:text-gray-100">Find Your Plant</h1>
          <p className="text-stone-500 dark:text-gray-400 mt-1 text-sm">
            Answer a few questions and we'll recommend the perfect plants for you.
          </p>
        </div>

        {/* Step Progress */}
        <div className="flex items-start mb-8">
          {STEP_LABELS.map((label, idx) => {
            const stepNum = idx + 1;
            const completed = step > stepNum;
            const active = step === stepNum;
            return (
              <div key={stepNum} className={`flex items-start ${idx < STEP_LABELS.length - 1 ? 'flex-1' : ''}`}>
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
                  <span className={`text-xs mt-1.5 font-medium whitespace-nowrap transition-colors duration-300 hidden sm:block ${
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
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-6 text-sm">
            {error}
          </div>
        )}

        <div className="card">
          <div key={step} className="step-animate">

            {/* Step 1: Experience */}
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-stone-900 dark:text-gray-100">
                  How experienced are you with plants?
                </h2>
                <div className="space-y-2.5">
                  {EXPERIENCE_OPTIONS.map((opt) => {
                    const selected = quizData.experience === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleChange('experience', opt.value)}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                          selected
                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                            : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50'
                        }`}
                      >
                        <span className="text-2xl flex-shrink-0">{opt.emoji}</span>
                        <div className="flex-1">
                          <p className={`font-semibold text-sm ${
                            selected ? 'text-primary-700 dark:text-primary-300' : 'text-gray-800 dark:text-gray-200'
                          }`}>{opt.label}</p>
                          <p className="text-xs text-stone-500 dark:text-gray-400 mt-0.5">{opt.desc}</p>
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
            )}

            {/* Step 2: Pets/Kids Safety */}
            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-stone-900 dark:text-gray-100">
                  Do you have pets or small children?
                </h2>
                <p className="text-sm text-stone-500 dark:text-gray-400">
                  We'll only recommend plants that are safe for your household.
                </p>
                <div className="space-y-2.5">
                  {PETS_KIDS_OPTIONS.map((opt) => {
                    const selected = quizData.petsKids === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleChange('petsKids', opt.value)}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                          selected
                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                            : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50'
                        }`}
                      >
                        <span className="text-2xl flex-shrink-0">{opt.emoji}</span>
                        <div className="flex-1">
                          <p className={`font-semibold text-sm ${
                            selected ? 'text-primary-700 dark:text-primary-300' : 'text-gray-800 dark:text-gray-200'
                          }`}>{opt.label}</p>
                          <p className="text-xs text-stone-500 dark:text-gray-400 mt-0.5">{opt.desc}</p>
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
            )}

            {/* Step 3: Maintenance */}
            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-stone-900 dark:text-gray-100">
                  How much time can you dedicate to plant care?
                </h2>
                <div className="space-y-2.5">
                  {MAINTENANCE_OPTIONS.map((opt) => {
                    const selected = quizData.maintenance === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleChange('maintenance', opt.value)}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                          selected
                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                            : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50'
                        }`}
                      >
                        <span className="text-2xl flex-shrink-0">{opt.emoji}</span>
                        <div className="flex-1">
                          <p className={`font-semibold text-sm ${
                            selected ? 'text-primary-700 dark:text-primary-300' : 'text-gray-800 dark:text-gray-200'
                          }`}>{opt.label}</p>
                          <p className="text-xs text-stone-500 dark:text-gray-400 mt-0.5">{opt.desc}</p>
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
            )}

            {/* Step 4: Light Level */}
            {step === 4 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-stone-900 dark:text-gray-100">
                  What's the light like where you'd put your plant?
                </h2>
                <div className="space-y-2.5">
                  {LIGHT_LEVELS.map((level) => {
                    const info = LIGHT_INFO[level];
                    const selected = quizData.light === level;
                    return (
                      <button
                        key={level}
                        onClick={() => handleChange('light', level)}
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
                          }`}>{level}</p>
                          <p className="text-xs text-stone-500 dark:text-gray-400 mt-0.5">{info.desc}</p>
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

                {/* Camera-based light measurement */}
                {hasCamera && (
                  <>
                    <div className="flex items-center gap-3 pt-2">
                      <div className="flex-1 h-px bg-stone-200 dark:bg-gray-700" />
                      <span className="text-xs font-medium text-stone-400 dark:text-gray-500 uppercase tracking-wide">or</span>
                      <div className="flex-1 h-px bg-stone-200 dark:bg-gray-700" />
                    </div>

                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                      <div className="flex items-center gap-2 mb-2">
                        <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                          Measure Your Light
                        </h3>
                      </div>
                      <p className="text-xs text-blue-700 dark:text-blue-300 mb-3 leading-relaxed">
                        Stand where you'd put your plant and point your camera toward the nearest window or light source for a more accurate reading.
                      </p>

                      {/* Camera error */}
                      {cameraError && (
                        <div className="text-xs text-red-600 dark:text-red-400 mb-3 p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                          {cameraError}
                        </div>
                      )}

                      {/* Measurement result */}
                      {measuredLight && (
                        <div className="mb-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-blue-200 dark:border-blue-700">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xl">{measuredLight.emoji}</span>
                            <span className="text-sm font-semibold text-stone-900 dark:text-gray-100">
                              {measuredLight.level}
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 dark:text-gray-400 mb-3">
                            ~{measuredLight.lux.toLocaleString()} lux measured
                          </p>
                          <div className="flex gap-2">
                            <button
                              onClick={handleUseMeasurement}
                              className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5"
                            >
                              <Check className="w-3 h-3" />
                              Use this
                            </button>
                            <button
                              onClick={handleRetryMeasurement}
                              className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Try again
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Take measurement button */}
                      {!measuredLight && (
                        <button
                          onClick={handleMeasureLight}
                          disabled={measuring}
                          className="btn-secondary w-full flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {measuring ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Measuring...
                            </>
                          ) : (
                            <>
                              <Camera className="w-4 h-4" />
                              Take a Measurement
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Step 5: Space */}
            {step === 5 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-stone-900 dark:text-gray-100">
                  How much space do you have?
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {SPACE_OPTIONS.map((opt) => {
                    const selected = quizData.space === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleChange('space', opt.value)}
                        className={`relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 ${
                          selected
                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                            : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50'
                        }`}
                      >
                        {selected && (
                          <div className="absolute top-2 right-2 w-4 h-4 bg-primary-600 rounded-full flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-white" />
                          </div>
                        )}
                        <span className="text-2xl">{opt.emoji}</span>
                        <div className="text-center">
                          <p className={`text-sm font-medium ${
                            selected ? 'text-primary-700 dark:text-primary-300' : 'text-gray-800 dark:text-gray-200'
                          }`}>{opt.label}</p>
                          <p className="text-xs text-stone-500 dark:text-gray-400 mt-0.5">{opt.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 6: Goals (multi-select, pick 1-2) */}
            {step === 6 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-stone-900 dark:text-gray-100">
                  What matters most to you?
                </h2>
                <p className="text-sm text-stone-500 dark:text-gray-400">
                  Pick 1 or 2 that are most important.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {GOAL_OPTIONS.map((opt) => {
                    const selected = quizData.goals.includes(opt.value);
                    const disabled = !selected && quizData.goals.length >= 2;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => toggleGoal(opt.value)}
                        disabled={disabled}
                        className={`relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 ${
                          selected
                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm'
                            : disabled
                            ? 'border-stone-200 dark:border-gray-700 opacity-40 cursor-not-allowed dark:bg-gray-800/50'
                            : 'border-stone-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 dark:bg-gray-800/50'
                        }`}
                      >
                        {selected && (
                          <div className="absolute top-2 right-2 w-4 h-4 bg-primary-600 rounded-full flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-white" />
                          </div>
                        )}
                        <span className="text-2xl">{opt.emoji}</span>
                        <span className={`text-xs font-medium text-center leading-tight ${
                          selected ? 'text-primary-700 dark:text-primary-300' : 'text-stone-600 dark:text-gray-400'
                        }`}>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="mt-8">
            {step < 6 ? (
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
                disabled={!canProceed()}
                className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Search className="w-4 h-4" />
                Find My Plants
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FindPlant;
