import { useState, useEffect } from 'react';
import { Sun, Sunrise, Sunset, Camera, Check, X, Info, TrendingUp } from 'lucide-react';
import lightMeterService from '../utils/lightMeterService';

const LightMeter = ({ plantId, onComplete, onCancel }) => {
  const [step, setStep] = useState(1); // 1=morning, 2=midday, 3=evening
  const [measurements, setMeasurements] = useState({
    morning: null,
    midday: null,
    evening: null,
  });
  const [measuring, setMeasuring] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState(null);

  useEffect(() => {
    // Load any existing measurements for this plant
    if (plantId) {
      lightMeterService.loadMeasurements(plantId);
      setMeasurements({
        morning: null,
        midday: null,
        evening: null,
      });
    }
  }, [plantId]);

  const getCurrentStepInfo = () => {
    const steps = {
      1: {
        title: 'Morning Light',
        icon: Sunrise,
        description: 'Measure light levels in the morning (8-10 AM)',
        timeOfDay: 'morning',
        color: 'text-orange-500',
        bgColor: 'bg-orange-50 dark:bg-orange-900/20',
      },
      2: {
        title: 'Midday Light',
        icon: Sun,
        description: 'Measure when the sun is brightest (12-2 PM)',
        timeOfDay: 'midday',
        color: 'text-yellow-500',
        bgColor: 'bg-yellow-50 dark:bg-yellow-900/20',
      },
      3: {
        title: 'Evening Light',
        icon: Sunset,
        description: 'Measure light levels in the evening (5-7 PM)',
        timeOfDay: 'evening',
        color: 'text-purple-500',
        bgColor: 'bg-purple-50 dark:bg-purple-900/20',
      },
    };
    return steps[step];
  };

  const handleMeasure = async () => {
    setMeasuring(true);
    setError('');

    try {
      const stepInfo = getCurrentStepInfo();
      const measurement = await lightMeterService.measureLight(stepInfo.timeOfDay);

      setMeasurements(prev => ({
        ...prev,
        [stepInfo.timeOfDay]: measurement,
      }));

      // Move to next step or finish
      if (step < 3) {
        setStep(step + 1);
      } else {
        // All measurements complete - analyze
        analyzeResults();
      }
    } catch (err) {
      console.error('Measurement error:', err);
      setError(err.message || 'Failed to measure light. Please try again.');
    } finally {
      setMeasuring(false);
    }
  };

  const analyzeResults = () => {
    const timeAnalysis = lightMeterService.getTimeOfDayAnalysis();
    const avgAnalysis = lightMeterService.getAverageLightLevel();

    setAnalysis({
      timeOfDay: timeAnalysis,
      average: avgAnalysis,
    });

    // Save measurements for this plant
    if (plantId) {
      lightMeterService.saveMeasurements(plantId);
    }
  };

  const handleComplete = () => {
    if (onComplete && analysis) {
      onComplete({
        measurements: measurements,
        analysis: analysis,
        lightLevel: analysis.average.recommendation.level,
      });
    }
  };

  const handleSkipStep = () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      onCancel && onCancel();
    }
  };

  const stepInfo = getCurrentStepInfo();
  const StepIcon = stepInfo.icon;

  // If analysis is complete, show results
  if (analysis) {
    return (
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-gray-100">
            Light Analysis Complete
          </h3>
          <Check className="w-6 h-6 text-green-600 dark:text-green-400" />
        </div>

        {/* Average Light Level */}
        <div className="mb-6 p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg border border-primary-200 dark:border-primary-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-stone-700 dark:text-gray-300">
              Average Light Level
            </span>
            <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
              {analysis.average.averageLux} lux
            </span>
          </div>
          <p className="text-sm text-stone-600 dark:text-gray-400">
            <strong>{analysis.average.recommendation.level}</strong>
            <br />
            {analysis.average.recommendation.description}
          </p>
        </div>

        {/* Time of Day Breakdown */}
        <div className="space-y-3 mb-6">
          <h4 className="text-sm font-semibold text-stone-900 dark:text-gray-100">
            Light Throughout the Day
          </h4>

          {measurements.morning && (
            <div className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
              <div className="flex items-center space-x-3">
                <Sunrise className="w-5 h-5 text-orange-500" />
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-gray-100">Morning</p>
                  <p className="text-xs text-stone-600 dark:text-gray-400">
                    {measurements.morning.luxEstimate} lux
                  </p>
                </div>
              </div>
              <div className="h-2 flex-1 mx-4 bg-stone-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange-500"
                  style={{ width: `${(measurements.morning.lightLevel / 255) * 100}%` }}
                />
              </div>
            </div>
          )}

          {measurements.midday && (
            <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <div className="flex items-center space-x-3">
                <Sun className="w-5 h-5 text-yellow-500" />
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-gray-100">Midday</p>
                  <p className="text-xs text-stone-600 dark:text-gray-400">
                    {measurements.midday.luxEstimate} lux
                  </p>
                </div>
              </div>
              <div className="h-2 flex-1 mx-4 bg-stone-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-yellow-500"
                  style={{ width: `${(measurements.midday.lightLevel / 255) * 100}%` }}
                />
              </div>
            </div>
          )}

          {measurements.evening && (
            <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="flex items-center space-x-3">
                <Sunset className="w-5 h-5 text-purple-500" />
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-gray-100">Evening</p>
                  <p className="text-xs text-stone-600 dark:text-gray-400">
                    {measurements.evening.luxEstimate} lux
                  </p>
                </div>
              </div>
              <div className="h-2 flex-1 mx-4 bg-stone-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500"
                  style={{ width: `${(measurements.evening.lightLevel / 255) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Watering Recommendation */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 mb-4">
          <div className="flex items-start">
            <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-stone-900 dark:text-gray-100 mb-1">
                Watering Impact
              </p>
              <p className="text-sm text-stone-700 dark:text-gray-300">
                Based on these light levels, plants in this location may need{' '}
                {analysis.average.averageBrightness < 50
                  ? 'less frequent watering'
                  : analysis.average.averageBrightness < 100
                  ? 'normal watering'
                  : 'more frequent watering'}{' '}
                than the default schedule.
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex space-x-3">
          <button onClick={handleComplete} className="btn-primary flex-1">
            Use These Measurements
          </button>
          <button
            onClick={() => {
              setAnalysis(null);
              setMeasurements({ morning: null, midday: null, evening: null });
              setStep(1);
              lightMeterService.clearMeasurements();
            }}
            className="btn-secondary"
          >
            Retake
          </button>
        </div>
      </div>
    );
  }

  // Measurement steps
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-gray-100">
          Measure Light Levels
        </h3>
        <button onClick={onCancel} className="text-stone-400 hover:text-gray-600 dark:hover:text-gray-200">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Progress Indicator */}
      <div className="flex items-center justify-center space-x-2 mb-6">
        {[1, 2, 3].map(i => (
          <div
            key={i}
            className={`h-2 flex-1 rounded-full ${
              i <= step
                ? 'bg-primary-600'
                : measurements[i === 1 ? 'morning' : i === 2 ? 'midday' : 'evening']
                ? 'bg-green-500'
                : 'bg-stone-200 dark:bg-gray-700'
            }`}
          />
        ))}
      </div>

      {/* Current Step */}
      <div className={`p-6 ${stepInfo.bgColor} rounded-lg mb-6`}>
        <div className="flex items-center justify-center mb-4">
          <StepIcon className={`w-16 h-16 ${stepInfo.color}`} />
        </div>
        <h4 className="text-xl font-bold text-center text-stone-900 dark:text-gray-100 mb-2">
          {stepInfo.title}
        </h4>
        <p className="text-center text-stone-700 dark:text-gray-300 mb-4">
          {stepInfo.description}
        </p>

        {/* Instructions */}
        <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-stone-200 dark:border-gray-700">
          <div className="flex items-start">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mr-2 mt-0.5" />
            <div className="text-xs text-stone-600 dark:text-gray-400">
              <p className="font-semibold mb-1">How to measure:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Point your camera where the plant will be</li>
                <li>Press the camera button below</li>
                <li>Take a photo (don&apos;t worry, it won&apos;t be saved)</li>
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* Previous Measurements */}
      <div className="space-y-2 mb-6">
        {measurements.morning && (
          <div className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="flex items-center space-x-2">
              <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span className="text-sm text-stone-700 dark:text-gray-300">Morning measured</span>
            </div>
            <span className="text-xs text-stone-400">{measurements.morning.luxEstimate} lux</span>
          </div>
        )}
        {measurements.midday && (
          <div className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="flex items-center space-x-2">
              <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span className="text-sm text-stone-700 dark:text-gray-300">Midday measured</span>
            </div>
            <span className="text-xs text-stone-400">{measurements.midday.luxEstimate} lux</span>
          </div>
        )}
        {measurements.evening && (
          <div className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="flex items-center space-x-2">
              <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span className="text-sm text-stone-700 dark:text-gray-300">Evening measured</span>
            </div>
            <span className="text-xs text-stone-400">{measurements.evening.luxEstimate} lux</span>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex space-x-3">
        <button
          onClick={handleMeasure}
          disabled={measuring}
          className="btn-primary flex-1 disabled:opacity-50"
        >
          <Camera className="w-5 h-5 mr-2" />
          {measuring ? 'Measuring...' : 'Measure Light'}
        </button>
        <button onClick={handleSkipStep} className="btn-secondary">
          Skip
        </button>
      </div>
    </div>
  );
};

export default LightMeter;
