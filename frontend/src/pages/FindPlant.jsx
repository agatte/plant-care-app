import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Check, Loader2, RotateCcw, Camera, RefreshCw,
  Sprout, TreePine, Trees,
  PawPrint, Baby, ShieldCheck,
  Clock, CalendarDays, Heart,
  CloudSun, Sun, SunDim, Moon,
  Monitor, Flower, ArrowDownFromLine,
  Wind, Sparkles, Brain, Flower2, Leaf,
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import lightMeterService from '../utils/lightMeterService';
import PlantRecommendationCard from '../components/PlantRecommendationCard';

const STEP_LABELS = ['Experience', 'Safety', 'Care', 'Light', 'Space', 'Goals'];

const EXPERIENCE_OPTIONS = [
  { value: 'beginner', icon: Sprout, label: 'Beginner', desc: "I'm just starting out" },
  { value: 'some', icon: TreePine, label: 'Some Experience', desc: "I've kept a few plants alive" },
  { value: 'expert', icon: Trees, label: 'Plant Parent', desc: "I'm comfortable with challenging plants" },
];

const PETS_KIDS_OPTIONS = [
  { value: 'pets', icon: PawPrint, label: 'Pets', desc: 'I have cats or dogs at home' },
  { value: 'children', icon: Baby, label: 'Small Children', desc: 'I have young kids at home' },
  { value: 'pets_and_children', icon: ShieldCheck, label: 'Pets & Children', desc: 'I have both pets and young kids' },
  { value: 'none', icon: ShieldCheck, label: 'None', desc: 'No pets or small children' },
];

const MAINTENANCE_OPTIONS = [
  { value: 'low', icon: Clock, label: 'Minimal', desc: 'Water it and forget for a while' },
  { value: 'moderate', icon: CalendarDays, label: 'Moderate', desc: 'Weekly check-ins are fine' },
  { value: 'high', icon: Heart, label: 'High', desc: 'I enjoy daily plant rituals' },
];

const LIGHT_OPTIONS = [
  { value: 'direct', icon: Sun, label: 'Direct sunlight', desc: 'South-facing window, full sun for hours' },
  { value: 'bright_indirect', icon: CloudSun, label: 'Bright indirect light', desc: 'Near a window but no direct rays' },
  { value: 'medium', icon: SunDim, label: 'Medium light', desc: 'A few feet from a window' },
  { value: 'low', icon: Moon, label: 'Low light', desc: 'Away from windows, darker area' },
];

const SPACE_OPTIONS = [
  { value: 'desk', icon: Monitor, label: 'Desk / Shelf', desc: 'Small tabletop area' },
  { value: 'floor_small', icon: Flower, label: 'Floor (Small)', desc: 'A corner spot' },
  { value: 'floor_large', icon: TreePine, label: 'Floor (Large)', desc: 'Statement piece, lots of room' },
  { value: 'hanging', icon: ArrowDownFromLine, label: 'Hanging', desc: 'Ceiling hook or high shelf' },
];

const GOAL_OPTIONS = [
  { value: 'air_purification', icon: Wind, label: 'Air purification' },
  { value: 'dramatic_look', icon: Sparkles, label: 'Looks dramatic' },
  { value: 'stress_relief', icon: Heart, label: 'Stress relief' },
  { value: 'better_sleep', icon: Moon, label: 'Better sleep' },
  { value: 'focus_productivity', icon: Brain, label: 'Boosts focus' },
  { value: 'fragrance', icon: Flower2, label: 'Natural fragrance' },
];

/**
 * Reusable selection tile for quiz options.
 */
const SelectionTile = ({ selected, onClick, icon: Icon, label, desc, disabled = false, layout = 'horizontal' }) => {
  const isHorizontal = layout === 'horizontal';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`relative w-full flex ${isHorizontal ? 'items-center gap-4 p-4' : 'flex-col items-center gap-2 p-4'}
                  rounded-organic border-2 text-left transition-all duration-200 group
                  ${selected
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 shadow-sm scale-[1.01]'
                    : disabled
                    ? 'border-border-light dark:border-border-dark opacity-40 cursor-not-allowed'
                    : 'border-border-light dark:border-border-dark hover:border-primary-300 dark:hover:border-primary-700 bg-white dark:bg-surface-darkCard hover:shadow-sm'
                  }`}
    >
      {selected && (
        <div className={`absolute ${isHorizontal ? 'right-4' : 'top-2.5 right-2.5'} w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center`}>
          <Check className="w-3 h-3 text-white" />
        </div>
      )}
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors
                       ${selected
                         ? 'bg-primary-100 dark:bg-primary-800/40 text-primary-600 dark:text-primary-400'
                         : 'bg-stone-100 dark:bg-gray-700/50 text-stone-600 dark:text-gray-400 group-hover:text-primary-500'
                       }`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className={isHorizontal ? 'flex-1 pr-6' : 'text-center'}>
        <p className={`font-medium text-sm ${
          selected ? 'text-primary-700 dark:text-primary-300' : 'text-stone-800 dark:text-gray-200'
        }`}>{label}</p>
        {desc && <p className="text-xs text-stone-600 dark:text-gray-400 mt-0.5">{desc}</p>}
      </div>
    </button>
  );
};

const FindPlant = () => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState('forward');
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

  useEffect(() => {
    document.title = 'Find Your Plant | Plant Care';
  }, []);

  useEffect(() => {
    return () => lightMeterService.stopCamera();
  }, []);

  useEffect(() => {
    if (step !== 4) lightMeterService.stopCamera();
  }, [step]);

  const mapMeasuredLevel = (recommendation) => {
    const level = recommendation?.level;
    if (level === 'Bright light with some direct sun' || level === 'Direct sunlight') return 'direct';
    if (level === 'Bright indirect light') return 'bright_indirect';
    if (level === 'Low light') return 'low';
    return 'medium';
  };

  const handleMeasureLight = async () => {
    setMeasuring(true);
    setCameraError('');
    setMeasuredLight(null);
    try {
      const measurement = await lightMeterService.measureLight();
      const mappedLevel = mapMeasuredLevel(measurement.recommendation);
      setMeasuredLight({
        level: mappedLevel,
        lux: measurement.luxEstimate,
      });
    } catch (err) {
      setCameraError('Could not access camera. Please select your light level manually.');
    } finally {
      setMeasuring(false);
    }
  };

  const handleUseMeasurement = () => {
    if (measuredLight) handleChange('light', measuredLight.level);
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

  const handleNext = () => {
    setDirection('forward');
    setStep(step + 1);
  };

  const handleBack = () => {
    if (recommendations) {
      setRecommendations(null);
      setStep(6);
    } else if (step === 1) {
      navigate('/dashboard');
    } else {
      setDirection('back');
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
    setQuizData({ experience: '', petsKids: '', maintenance: '', light: '', space: '', goals: [] });
    setRecommendations(null);
    setMeasuredLight(null);
    setCameraError('');
    setError('');
    setStep(1);
  };

  const handleAddPlant = (recommendation) => {
    navigate('/add-plant', {
      state: {
        prefill: {
          type: recommendation.addPlantType,
          customType: recommendation.addPlantType === 'Other' ? recommendation.name : '',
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

  const progressPercent = ((step - 1) / (STEP_LABELS.length - 1)) * 100;
  const animClass = direction === 'forward' ? 'animate-fade-slide-left' : 'animate-fade-slide-right';

  // Results view
  if (recommendations) {
    return (
      <div className="min-h-screen">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-stone-600 dark:text-gray-400 hover:text-stone-900 dark:hover:text-gray-100 mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">Back to quiz</span>
          </button>

          <div className="text-center mb-10 animate-fade-slide-up">
            <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Leaf className="w-8 h-8 text-primary-600 dark:text-primary-400" />
            </div>
            <h1 className="text-3xl font-serif font-bold text-stone-900 dark:text-gray-100">
              Your Perfect Matches
            </h1>
            <p className="text-stone-600 dark:text-gray-400 mt-2 text-sm">
              Based on your answers, here are the plants we think you&apos;ll love.
            </p>
          </div>

          <div className="space-y-5 stagger-enter">
            {recommendations.map((rec, idx) => (
              <PlantRecommendationCard
                key={rec.name}
                recommendation={rec}
                rank={idx + 1}
                onAddPlant={() => handleAddPlant(rec)}
              />
            ))}
          </div>

          <div className="mt-10 flex flex-col sm:flex-row gap-3">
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
      <div className="min-h-screen flex items-center justify-center" aria-live="polite">
        <div className="text-center px-4 animate-fade-slide-up">
          <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Loader2 className="w-8 h-8 text-primary-600 dark:text-primary-400 animate-spin" />
          </div>
          <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100 mb-2">
            Finding your perfect plants...
          </h2>
          <p className="text-stone-600 dark:text-gray-400 text-sm">
            Our plant expert is reviewing your answers
          </p>
          <span className="sr-only">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div id="main-content" tabIndex={-1} className="min-h-screen outline-none">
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
          <h1 className="text-3xl font-serif font-bold text-stone-900 dark:text-gray-100">Find Your Plant</h1>
          <p className="text-stone-600 dark:text-gray-400 mt-1 text-sm">
            Step {step} of {STEP_LABELS.length} — {STEP_LABELS[step - 1]}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="h-1.5 bg-stone-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="hidden sm:flex justify-between mt-2">
            {STEP_LABELS.map((label, idx) => (
              <span key={label} className={`text-xs font-medium transition-colors ${
                idx + 1 <= step ? 'text-primary-600 dark:text-primary-400' : 'text-stone-400 dark:text-gray-500'
              }`} {...(idx + 1 === step ? { 'aria-current': 'step' } : {})}>
                {label}
              </span>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-organic-sm mb-6 text-sm">
            {error}
          </div>
        )}

        <div className="card">
          <div key={step} className={animClass}>

            {/* Step 1: Experience */}
            {step === 1 && (
              <div className="space-y-5">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                  How experienced are you with plants?
                </h2>
                <div className="space-y-3">
                  {EXPERIENCE_OPTIONS.map((opt) => (
                    <SelectionTile
                      key={opt.value}
                      selected={quizData.experience === opt.value}
                      onClick={() => handleChange('experience', opt.value)}
                      icon={opt.icon}
                      label={opt.label}
                      desc={opt.desc}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: Pets/Kids Safety */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                    Do you have pets or small children?
                  </h2>
                  <p className="text-sm text-stone-600 dark:text-gray-400 mt-1">
                    We&apos;ll only recommend plants that are safe for your household.
                  </p>
                </div>
                <div className="space-y-3">
                  {PETS_KIDS_OPTIONS.map((opt) => (
                    <SelectionTile
                      key={opt.value}
                      selected={quizData.petsKids === opt.value}
                      onClick={() => handleChange('petsKids', opt.value)}
                      icon={opt.icon}
                      label={opt.label}
                      desc={opt.desc}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Maintenance */}
            {step === 3 && (
              <div className="space-y-5">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                  How much time can you dedicate to plant care?
                </h2>
                <div className="space-y-3">
                  {MAINTENANCE_OPTIONS.map((opt) => (
                    <SelectionTile
                      key={opt.value}
                      selected={quizData.maintenance === opt.value}
                      onClick={() => handleChange('maintenance', opt.value)}
                      icon={opt.icon}
                      label={opt.label}
                      desc={opt.desc}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Step 4: Light Level */}
            {step === 4 && (
              <div className="space-y-5">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                  What&apos;s the light like where you&apos;d put your plant?
                </h2>
                <div className="space-y-3">
                  {LIGHT_OPTIONS.map((option) => (
                    <SelectionTile
                      key={option.value}
                      selected={quizData.light === option.value}
                      onClick={() => handleChange('light', option.value)}
                      icon={option.icon}
                      label={option.label}
                      desc={option.desc}
                    />
                  ))}
                </div>

                {/* Camera-based light measurement */}
                {hasCamera && (
                  <>
                    <div className="flex items-center gap-3 pt-1">
                      <div className="flex-1 h-px bg-border-light dark:bg-border-dark" />
                      <span className="text-xs font-medium text-stone-400 dark:text-gray-500 uppercase tracking-wide">or</span>
                      <div className="flex-1 h-px bg-border-light dark:bg-border-dark" />
                    </div>

                    <div className="p-4 bg-water-50 dark:bg-water-600/10 rounded-organic-sm border border-water-200 dark:border-water-600/30">
                      <div className="flex items-center gap-2 mb-2">
                        <Camera className="w-4 h-4 text-water-600 dark:text-water-400" />
                        <h3 className="text-sm font-semibold text-water-700 dark:text-water-300">
                          Measure Your Light
                        </h3>
                      </div>
                      <p className="text-xs text-water-600 dark:text-water-400 mb-3 leading-relaxed">
                        Aim at the plant’s spot under typical daytime light. Camera exposure affects this estimate.
                      </p>

                      {cameraError && (
                        <div className="text-xs text-red-600 dark:text-red-400 mb-3 p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                          {cameraError}
                        </div>
                      )}

                      {measuredLight && (
                        <div className="mb-3 p-3 bg-white dark:bg-surface-darkCard rounded-organic-sm border border-water-200 dark:border-water-600/30">
                          <div className="flex items-center gap-2 mb-1">
                            {(() => { const match = LIGHT_OPTIONS.find(o => o.value === measuredLight.level); const MIcon = match?.icon || Sun; return <MIcon className="w-5 h-5 text-accent-500" />; })()}
                            <span className="text-sm font-semibold text-stone-900 dark:text-gray-100">
                              {LIGHT_OPTIONS.find(o => o.value === measuredLight.level)?.label || measuredLight.level}
                            </span>
                          </div>
                          <p className="text-xs text-stone-600 dark:text-gray-400 mb-3">
                            ~{measuredLight.lux.toLocaleString()} lux estimated
                          </p>
                          <div className="flex gap-2">
                            <button onClick={handleUseMeasurement} className="btn-primary text-xs !px-3 !py-1.5 flex items-center gap-1.5">
                              <Check className="w-3 h-3" />
                              Use this
                            </button>
                            <button onClick={handleRetryMeasurement} className="btn-secondary text-xs !px-3 !py-1.5 flex items-center gap-1.5">
                              <RefreshCw className="w-3 h-3" />
                              Try again
                            </button>
                          </div>
                        </div>
                      )}

                      {!measuredLight && (
                        <button
                          onClick={handleMeasureLight}
                          disabled={measuring}
                          className="btn-secondary w-full flex items-center justify-center gap-2 text-sm disabled:opacity-50"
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
              <div className="space-y-5">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                  How much space do you have?
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {SPACE_OPTIONS.map((opt) => (
                    <SelectionTile
                      key={opt.value}
                      selected={quizData.space === opt.value}
                      onClick={() => handleChange('space', opt.value)}
                      icon={opt.icon}
                      label={opt.label}
                      desc={opt.desc}
                      layout="vertical"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Step 6: Goals (multi-select, pick 1-2) */}
            {step === 6 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-gray-100">
                    What matters most to you?
                  </h2>
                  <p className="text-sm text-stone-600 dark:text-gray-400 mt-1">
                    Pick 1 or 2 that are most important.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {GOAL_OPTIONS.map((opt) => {
                    const selected = quizData.goals.includes(opt.value);
                    const disabled = !selected && quizData.goals.length >= 2;
                    return (
                      <SelectionTile
                        key={opt.value}
                        selected={selected}
                        onClick={() => toggleGoal(opt.value)}
                        icon={opt.icon}
                        label={opt.label}
                        disabled={disabled}
                        layout="vertical"
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="mt-8">
            {step === 6 && user && (
              <p className="mb-3 text-sm text-stone-600 dark:text-gray-300">
                Plant Care ranks your matches. It may send your answers and top matches to OpenAI to explain why they fit.
              </p>
            )}
            {step < 6 ? (
              <button
                onClick={handleNext}
                disabled={!canProceed()}
                className="btn-primary w-full"
              >
                Continue
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!canProceed()}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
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
