import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Sun, Calendar, Droplets, Camera, Trash2, Edit, X, Lightbulb, BarChart, Leaf, AlertTriangle, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import CareJournal from '../components/CareJournal';
import { isAirPlant } from '../utils/plantOptions';
import api from '../utils/api';
import useGardenReturn from '../utils/useGardenReturn';
import { plantCareTips } from '../utils/plantCareTips';
import { resizeImage, preparePhoto } from '../utils/resizeImage';
import { healthBadgeClass, formatDate, daysUntil, apiMessage } from '../utils/plantHelpers';
import SoilMoisture from '../components/SoilMoisture';
import WateringDateForm from '../components/WateringDateForm';
import CareAdvice from '../components/CareAdvice';
import PlantStatistics from '../components/PlantStatistics';
import GrowthTimeline from '../components/GrowthTimeline';
import LightMeter from '../components/LightMeter';
import HealthCheckDetailModal from '../components/HealthCheckDetailModal';
import ApplyWateringSuggestion from '../components/ApplyWateringSuggestion';
import lightMeterService from '../utils/lightMeterService';

// ─── Circular watering progress ring ─────────────────────────────────────────
const WateringRing = ({ daysUntil, frequency }) => {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const daysElapsed = Math.max(0, frequency - daysUntil);
  const progress = Math.min(Math.max(daysElapsed / frequency, 0), 1);
  const strokeDashoffset = circumference * (1 - progress);

  const isOverdue = daysUntil < 0;
  const isDueSoon = daysUntil >= 0 && daysUntil <= 2;

  const ringClass = isOverdue
    ? 'stroke-red-500 dark:stroke-red-400'
    : isDueSoon
    ? 'stroke-amber-500 dark:stroke-amber-400'
    : 'stroke-primary-500 dark:stroke-primary-400';

  const trackClass = isOverdue
    ? 'stroke-red-100 dark:stroke-red-900/40'
    : isDueSoon
    ? 'stroke-amber-100 dark:stroke-amber-900/40'
    : 'stroke-primary-100 dark:stroke-primary-900/40';

  const numberColor = isOverdue
    ? 'text-red-500 dark:text-red-400'
    : isDueSoon
    ? 'text-amber-500 dark:text-amber-400'
    : 'text-primary-600 dark:text-primary-400';

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative w-24 h-24 sm:w-28 sm:h-28">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="7" className={trackClass} />
          <circle
            cx="60" cy="60" r={radius} fill="none" strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={`${ringClass} ${isOverdue ? 'animate-pulse-ring' : ''}`}
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-2xl font-serif font-bold leading-none ${numberColor}`}>
            {Math.abs(daysUntil)}
          </span>
          <span className="text-xs text-stone-400 dark:text-gray-500 mt-1 font-medium">
            {Math.abs(daysUntil) === 1 ? 'day' : 'days'}
          </span>
        </div>
      </div>
      <p className={`text-xs font-semibold mt-1 ${numberColor}`}>
        {isOverdue ? 'Check overdue' : daysUntil === 0 ? 'Check today' : 'Until next check'}
      </p>
    </div>
  );
};

// ─── Section heading with left accent bar ─────────────────────────────────────
const SectionHeading = ({ icon: Icon, title, iconColor, action }) => (
  <div className="flex items-center justify-between mb-4">
    <div className="flex items-center gap-2.5">
      <div className="w-1 h-5 bg-primary-500 rounded-full flex-shrink-0" />
      {Icon && <Icon className={`w-4 h-4 ${iconColor || 'text-primary-600 dark:text-primary-400'}`} />}
      <h2 className="text-base font-serif font-semibold text-stone-900 dark:text-gray-100">{title}</h2>
    </div>
    {action}
  </div>
);

// ─── Metadata pill ────────────────────────────────────────────────────────────
const MetaPill = ({ icon: Icon, children }) => (
  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-surface-darkCard border border-border-light dark:border-border-dark rounded-full text-sm text-stone-600 dark:text-gray-400">
    <Icon className="w-3.5 h-3.5 flex-shrink-0" />
    <span>{children}</span>
  </div>
);

// ─── Collapsible care tip section ─────────────────────────────────────────────
const CareTipSection = ({ icon: Icon, iconColor, bgColor, borderColor, title, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`${bgColor} ${borderColor} border rounded-organic-sm overflow-hidden`}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-3 text-left"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${iconColor}`} />
          <span className="text-sm font-semibold text-stone-800 dark:text-gray-200">{title}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
      </button>
      {open && <div className="px-3 pb-3 text-sm text-stone-700 dark:text-gray-300 leading-relaxed">{children}</div>}
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
const PlantDetail = () => {
  const { id } = useParams();
  return <PlantView key={id} id={id} />;
};

const PlantView = ({ id }) => {
  const navigate = useNavigate();
  const [shareFor, setShareFor] = useState(null);
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAllDates, setShowAllDates] = useState(false);
  const [waterConfirmation, setWaterConfirmation] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [analyzingHealth, setAnalyzingHealth] = useState(false);
  const [showHealthAnalysis, setShowHealthAnalysis] = useState(false);
  const [healthAnalysisResult, setHealthAnalysisResult] = useState(null);
  const [showLightMeter, setShowLightMeter] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [detailCheck, setDetailCheck] = useState(null);
  const hasCameraSupport = lightMeterService.isCameraSupported();
  const latestLoad = useRef(0);
  const fileInputRef = useRef(null);
  const healthImageInputRef = useRef(null);

  useEffect(() => { fetchPlant(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (plant) {
      document.title = `${plant.name} | Plant Care`;
    }
  }, [plant]);

  const fetchPlant = async () => {
    const request = ++latestLoad.current;
    try {
      const response = await api.get(`/plants/${id}`);
      if (request !== latestLoad.current) return;
      setPlant(response.data);
      setError('');
      setLoading(false);
    } catch (err) {
      if (request !== latestLoad.current) return;
      setError('Could not refresh this plant. Reload to check the latest saved data.');
      setLoading(false);
    }
  };

  useGardenReturn(fetchPlant);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('image', await preparePhoto(file));
      await api.put(`/plants/${id}/photo`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      await fetchPlant();
    } catch (err) {
      setError(apiMessage(err, err.response ? 'Failed to upload photo' : err.message));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleHealthAnalysis = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    if (!file.type.startsWith('image/')) { setError('Please select an image file'); return; }
    setAnalyzingHealth(true);
    setError('');
    setHealthAnalysisResult(null);
    try {
      let upload;
      try {
        upload = await resizeImage(file);
      } catch {
        setError('Could not process image. Try a different photo.');
        return;
      }
      const formData = new FormData();
      formData.append('image', upload, 'plant.jpg');
      if (shareFor === id) formData.append('includeJournal', 'true');
      setShareFor(null);
      const response = await api.post(`/plants/${id}/analyze`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setHealthAnalysisResult(response.data.healthCheck);
      setShowHealthAnalysis(true);
      await fetchPlant();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to analyze plant health');
    } finally {
      setAnalyzingHealth(false);
      if (healthImageInputRef.current) healthImageInputRef.current.value = '';
    }
  };

  const handleLightMeasurementComplete = async lightData => {
    await api.put(`/plants/${id}`, { lightLevel: lightData.lightLevel, measuredLightData: lightData });
    setShowLightMeter(false);
    await fetchPlant();
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/plants/${id}`);
      navigate('/dashboard');
    } catch (err) {
      setError('Failed to delete plant');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" aria-live="polite">
        <div className="w-12 h-12 rounded-full border-2 border-primary-200 border-t-primary-600 animate-spin" />
        <span className="sr-only">Loading...</span>
      </div>
    );
  }

  if (error && !plant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary">Back to Dashboard</button>
        </div>
      </div>
    );
  }

  const daysUntilWatering = daysUntil(plant.nextWateringDate);
  const latestHealthCheck = plant.healthChecks?.[0];
  const tipKey = isAirPlant(plant.type) ? 'air plant' : plant.carePlan?.guideKey ?? plant.type.trim().toLowerCase();
  const plantTips = Object.hasOwn(plantCareTips, tipKey) ? plantCareTips[tipKey] : null;

  return (
    <div id="main-content" tabIndex={-1} className="min-h-screen outline-none">

      {/* ── Health Analysis Modal ── */}
      {showHealthAnalysis && healthAnalysisResult && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="health-analysis-title"
          onKeyDown={(e) => { if (e.key === 'Escape') setShowHealthAnalysis(false); }}
        >
          <div className="bg-white dark:bg-surface-darkCard rounded-organic max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-natural-lg">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 id="health-analysis-title" className="text-xl font-serif font-bold text-stone-900 dark:text-gray-100">Health Analysis</h2>
                <button onClick={() => setShowHealthAnalysis(false)} aria-label="Close health analysis" className="p-1.5 text-stone-400 hover:text-stone-600 dark:hover:text-gray-200 rounded-xl hover:bg-stone-100 dark:hover:bg-gray-700 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {healthAnalysisResult.imageUrl && (
                <img src={healthAnalysisResult.imageUrl} alt="Plant health analysis" className="w-full h-56 object-cover rounded-organic-sm mb-4" />
              )}
              <div className="mb-4">
                <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-semibold border ${healthBadgeClass(healthAnalysisResult.status)}`}>
                  {healthAnalysisResult.status}
                </span>
                <p className="text-xs text-stone-600 dark:text-gray-400 mt-2">
                  Analyzed on {formatDate(healthAnalysisResult.analyzedAt)}
                </p>
              </div>
              {healthAnalysisResult.issues?.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-sm font-serif font-semibold text-stone-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" /> Issues Detected
                  </h3>
                  <ul className="space-y-2">
                    {healthAnalysisResult.issues.map((issue, i) => (
                      <li key={i} className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-organic-sm border border-amber-200 dark:border-amber-800 text-sm text-stone-700 dark:text-gray-300">{issue}</li>
                    ))}
                  </ul>
                </div>
              )}
              {healthAnalysisResult.recommendations?.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-sm font-serif font-semibold text-stone-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-primary-500" /> Recommendations
                  </h3>
                  <ul className="space-y-2">
                    {healthAnalysisResult.recommendations.map((rec, i) => (
                      <li key={i} className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-organic-sm border border-primary-200 dark:border-primary-800 text-sm text-stone-700 dark:text-gray-300">{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
              <ApplyWateringSuggestion healthCheck={healthAnalysisResult} plant={plant} onApplied={fetchPlant} />
              <button onClick={() => setShowHealthAnalysis(false)} className="btn-primary w-full">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Dialog ── */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          aria-describedby="delete-confirm-desc"
          onKeyDown={(e) => { if (e.key === 'Escape') setShowDeleteConfirm(false); }}
        >
          <div className="bg-white dark:bg-surface-darkCard rounded-organic max-w-sm w-full shadow-natural-lg p-6">
            <h2 id="delete-confirm-title" className="text-lg font-serif font-bold text-stone-900 dark:text-gray-100 mb-2">Delete Plant</h2>
            <p id="delete-confirm-desc" className="text-sm text-stone-600 dark:text-gray-400 mb-6">
              Are you sure you want to delete this plant? This action cannot be undone and all journal entries, watering history, soil readings, health checks and growth photos will be permanently removed.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setShowDeleteConfirm(false);
                  await handleDelete();
                }}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-organic transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 [overflow-wrap:anywhere]">

        {/* ── Error banner ── */}
        {error && (
          <div role="alert" className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-organic-sm text-sm">
            {error}
          </div>
        )}

        {/* ── Hero ── */}
        <div className="relative rounded-organic overflow-hidden shadow-natural-lg animate-fade-slide-up">
          {plant.imageUrl ? (
            <div className="relative w-full max-h-[520px] overflow-hidden">
              {/* Blurred background fill */}
              <img
                src={plant.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-60"
              />
              {/* Main sharp image */}
              <img
                src={plant.imageUrl}
                alt={plant.name}
                className="relative w-full max-h-[520px] object-contain"
              />
            </div>
          ) : (
            <div className="w-full h-64 bg-gradient-to-br from-earth-100 to-earth-200 dark:from-primary-900/40 dark:to-primary-800/40 flex items-center justify-center">
              <Leaf className="w-20 h-20 text-primary-300 dark:text-primary-600" />
            </div>
          )}
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

          {/* Top controls */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/20 backdrop-blur-md text-white rounded-xl hover:bg-white/30 transition-colors text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(`/plants/${id}/edit`)}
                className="p-2.5 bg-white/20 backdrop-blur-md text-white rounded-xl hover:bg-white/30 transition-colors"
                title="Edit plant"
                aria-label="Edit plant"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="p-2.5 bg-white/20 backdrop-blur-md text-white rounded-xl hover:bg-red-500/60 transition-colors"
                title="Delete plant"
                aria-label="Delete plant"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom overlay — name + health badge */}
          <div className="absolute bottom-0 left-0 right-0 px-6 py-5 flex items-end justify-between">
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="text-white/70 text-sm mb-0.5">{plant.type}</p>
              <h1 className="text-3xl font-serif font-bold text-white leading-tight">{plant.name}</h1>
            </div>
            {latestHealthCheck && (
              <span className={`px-3 py-1.5 rounded-full text-xs font-semibold border backdrop-blur-sm ${healthBadgeClass(latestHealthCheck.status)}`}>
                {latestHealthCheck.status}
              </span>
            )}
          </div>
        </div>

        {/* ── Metadata pills + change photo ── */}
        <div className="flex flex-wrap items-center gap-2">
          <MetaPill icon={MapPin}>{plant.location}</MetaPill>
          <MetaPill icon={Sun}>{plant.lightLevel}</MetaPill>
          <MetaPill icon={Calendar}>Pot: {plant.potSize}</MetaPill>
          <input aria-label="Plant photo" type="file" ref={fileInputRef} onChange={handlePhotoUpload} accept="image/*" className="hidden" />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingPhoto}
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 text-sm text-stone-600 dark:text-gray-400 border border-border-light dark:border-border-dark rounded-full hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors disabled:opacity-50"
          >
            <Camera className="w-3.5 h-3.5" />
            {uploadingPhoto ? 'Uploading…' : plant.imageUrl ? 'Change Photo' : 'Add Photo'}
          </button>
        </div>

        {plant.notes && (
          <div className="px-4 py-3 bg-accent-50 dark:bg-accent-500/10 border border-accent-200 dark:border-accent-600/30 rounded-organic-sm">
            <p className="text-sm text-stone-600 dark:text-gray-400 italic">{plant.notes}</p>
          </div>
        )}

        <CareJournal key={plant.id} plant={plant} onUpdate={fetchPlant} />

        <div className="grid grid-cols-1 md:grid-cols-5 gap-5 items-start">
          <div className="md:col-span-3 min-w-0 space-y-5">
            <section className="card min-w-0 !p-4 sm:!p-6" aria-label="Watering">
              <SectionHeading icon={Droplets} title="Watering" iconColor="text-water-500 dark:text-water-400" />
              <div className="flex flex-wrap items-center gap-4 mb-4">
                <WateringRing daysUntil={daysUntilWatering} frequency={plant.wateringFrequency} />
                <div className="flex-1 min-w-[7rem] text-sm text-stone-600 dark:text-gray-300">
                  <p>Check date</p>
                  <p className="font-semibold text-stone-900 dark:text-gray-100">{formatDate(plant.nextWateringDate)}</p>
                  <p className="mt-2">Estimate</p>
                  <p className="font-semibold text-stone-900 dark:text-gray-100">{plant.wateringFrequency} days</p>
                </div>
              </div>
              <CareAdvice plant={plant} />
              <div className="mt-4 min-w-0">
                {showDatePicker ? (
                  <WateringDateForm plantId={id} onCancel={() => setShowDatePicker(false)} onSaved={message => {
                    setWaterConfirmation(message);
                    setShowDatePicker(false);
                    fetchPlant();
                  }} />
                ) : (
                  <button onClick={() => { setWaterConfirmation(''); setShowDatePicker(true); }}
                    className="btn-secondary w-full flex items-center justify-center gap-2 !px-2">
                    <Droplets className="w-4 h-4" /> Log a watering
                  </button>
                )}
                {waterConfirmation && <p role="status" className="mt-2 text-sm text-primary-700 dark:text-primary-300">{waterConfirmation}</p>}
              </div>
            </section>
            {(!isAirPlant(plant.type) && plant.carePlan?.soilApplicable !== false) &&
              <SoilMoisture key={id} plant={plant} onUpdate={fetchPlant} />}
          </div>

          {/* Health + Light — spans 2 cols */}
          <div className="md:col-span-2 min-w-0 space-y-5">
            {/* Health Analysis */}
            <div className="card">
              <SectionHeading icon={CheckCircle} title="Health Check" iconColor="text-emerald-600 dark:text-emerald-400" />
              {!plant.healthAnalysisAvailable ? (
                <p className="text-sm text-stone-600 dark:text-gray-300">Photo analysis is unavailable. It needs OpenAI and photo storage. {isAirPlant(plant.type) ? 'You can still add journal notes.' : 'You can still log soil readings.'}</p>
              ) : (
                <>
                <p className="text-sm text-stone-600 dark:text-gray-300 mb-3">OpenAI analyzes your photo using the plant type, pot, lighting, soil mix, recent care and past health results. Plant Care saves the photo with the report.</p>
                {(plant.notes || plant.journalEntries?.length > 0) && (
                  <label className="flex gap-2 text-sm mb-3 items-start">
                    <input type="checkbox" checked={shareFor === id} onChange={e => setShareFor(e.target.checked ? id : null)} />
                    Include plant notes and excerpts from up to 8 recent journal entries with this OpenAI check
                  </label>
                )}
              <input aria-label="Health check photo" type="file" ref={healthImageInputRef} onChange={handleHealthAnalysis} accept="image/*" className="hidden" />
              <button
                onClick={() => healthImageInputRef.current?.click()}
                disabled={analyzingHealth}
                className="w-full btn-secondary disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                {analyzingHealth ? 'Analyzing...' : 'Analyze Health'}
              </button>
                </>
              )}
            </div>

            {/* Light Meter */}
            {(hasCameraSupport || plant.measuredLightData) && (
              <div className="card">
                {!showLightMeter ? (
                  <>
                    <SectionHeading icon={Sun} title="Light Levels" iconColor="text-accent-500 dark:text-accent-400" />
                    {(() => {
                      const data = plant.measuredLightData;
                      if (!data) {
                        return (
                          <>
                            <p className="text-sm text-stone-600 dark:text-gray-400 mb-3">Estimate light from your camera. Exposure affects the result.</p>
                            <button onClick={() => setShowLightMeter(true)} className="w-full btn-primary flex items-center justify-center gap-2">
                              <Sun className="w-4 h-4" />
                              Measure Light
                            </button>
                          </>
                        );
                      }
                      const avg = data.analysis?.average;
                      const tod = data.analysis?.timeOfDay;
                      const maxLux = Math.max(
                        tod?.morning?.lux || 0,
                        tod?.midday?.lux || 0,
                        tod?.evening?.lux || 0,
                        tod?.night?.lux || 0,
                        1
                      );
                      const todRows = [
                        { label: 'Morning', lux: tod?.morning?.lux },
                        { label: 'Midday',  lux: tod?.midday?.lux },
                        { label: 'Evening', lux: tod?.evening?.lux },
                        { label: 'Night', lux: tod?.night?.lux },
                      ].filter(r => r.lux != null);
                      return (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-accent-50 dark:bg-accent-500/10 rounded-organic-sm border border-accent-200 dark:border-accent-600/30">
                            <div>
                              <p className="text-xs font-semibold text-stone-600 dark:text-gray-400 uppercase tracking-wide">Estimated light</p>
                              <p className="text-xs text-stone-400 dark:text-gray-500 mt-0.5">{avg?.recommendation?.level || plant.lightLevel}</p>
                            </div>
                            <span className="text-2xl font-serif font-bold text-accent-500 dark:text-accent-400">{avg?.averageLux ?? '—'} <span className="text-sm font-normal font-sans">lux</span></span>
                          </div>
                          {todRows.length > 0 && (
                            <div className="space-y-2">
                              {todRows.map(({ label, lux }) => (
                                <div key={label} className="flex items-center gap-2">
                                  <span className="text-xs text-stone-600 dark:text-gray-400 w-14">{label}</span>
                                  <div className="flex-1 h-2 bg-stone-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-accent-400 dark:bg-accent-500 rounded-full transition-all"
                                      style={{ width: `${Math.round((lux / maxLux) * 100)}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-medium text-stone-600 dark:text-gray-300 w-16 text-right">{lux} lux</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {data.lightLevel && data.lightLevel !== plant.lightLevel && (
                            <p className="text-xs text-stone-600 dark:text-gray-300">Your current setting is {plant.lightLevel}.</p>
                          )}
                          {hasCameraSupport && (
                            <button onClick={() => setShowLightMeter(true)} className="w-full btn-secondary text-sm flex items-center justify-center gap-2">
                              Remeasure Light
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <LightMeter saved={plant.measuredLightData} daylight={plant.carePlan} lightSource={plant.lightSource} customInterval={plant.wateringOverrideDays != null}
                    onComplete={handleLightMeasurementComplete} onCancel={() => setShowLightMeter(false)} />
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Care Tips & Watering History ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {plantTips && (
            <div className="card">
              <SectionHeading icon={Lightbulb} title={`Care Tips — ${plant.type}`} iconColor="text-accent-500 dark:text-accent-400" />
              <div className="space-y-2">
                <CareTipSection
                  icon={Droplets}
                  iconColor="text-water-500"
                  bgColor="bg-water-50 dark:bg-water-600/10"
                  borderColor="border-water-200 dark:border-water-600/30"
                  title="Watering"
                >
                  {plantTips.watering}
                </CareTipSection>
                <CareTipSection
                  icon={Sun}
                  iconColor="text-accent-500"
                  bgColor="bg-accent-50 dark:bg-accent-500/10"
                  borderColor="border-accent-200 dark:border-accent-600/30"
                  title="Light"
                >
                  {plantTips.light}
                </CareTipSection>
                {plantTips.commonIssues?.length > 0 && (
                  <CareTipSection
                    icon={AlertTriangle}
                    iconColor="text-amber-500"
                    bgColor="bg-amber-50 dark:bg-amber-900/20"
                    borderColor="border-amber-200 dark:border-amber-800"
                    title="Common Issues"
                  >
                    <ul className="space-y-1">
                      {plantTips.commonIssues.slice(0, 3).map((issue, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="mt-1.5 w-1 h-1 rounded-full bg-amber-400 flex-shrink-0" />{issue}
                        </li>
                      ))}
                    </ul>
                  </CareTipSection>
                )}
                {plantTips.tips?.length > 0 && (
                  <CareTipSection
                    icon={Lightbulb}
                    iconColor="text-primary-500"
                    bgColor="bg-primary-50 dark:bg-primary-900/20"
                    borderColor="border-primary-200 dark:border-primary-800"
                    title="Pro Tips"
                  >
                    <ul className="space-y-1">
                      {plantTips.tips.slice(0, 3).map((tip, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="mt-1.5 w-1 h-1 rounded-full bg-primary-400 flex-shrink-0" />{tip}
                        </li>
                      ))}
                    </ul>
                  </CareTipSection>
                )}
              </div>
            </div>
          )}

          {plant.wateringLogs?.length > 0 && (
            <div className="card">
              <SectionHeading icon={Droplets} title="Watering History" iconColor="text-water-500 dark:text-water-400" />
              <div className="space-y-1">
                {(showAllDates ? plant.wateringLogs : plant.wateringLogs.slice(0, 5)).map((log) => (
                  <div key={log.id} className="flex items-center justify-between py-2.5 border-b border-border-light dark:border-border-dark last:border-0">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 bg-water-50 dark:bg-water-600/20 rounded-lg flex items-center justify-center">
                        <Droplets className="w-3.5 h-3.5 text-water-500" />
                      </div>
                      <span className="text-sm text-stone-700 dark:text-gray-300">
                        <time dateTime={log.wateredAt}>{formatDate(log.wateredAt)}</time>
                        {log.temperature != null && <span className="text-xs text-stone-400 dark:text-gray-500 ml-1.5">{log.temperature}°F</span>}
                        {log.notes && <span className="block text-xs [overflow-wrap:anywhere]">{log.notes}</span>}
                      </span>
                    </div>
                    <button
                      onClick={async () => {
                        if (window.confirm('Delete this watering log?')) {
                          try { await api.delete(`/plants/${id}/watering/${log.id}`); setWaterConfirmation(''); await fetchPlant(); }
                          catch (err) { setError('Failed to delete watering log'); }
                        }
                      }}
                      className="p-1.5 text-stone-400 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      title="Delete watering log"
                      aria-label={`Delete watering log from ${formatDate(log.wateredAt)}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {plant.wateringLogs.length > 5 && (
                  <button type="button" aria-expanded={showAllDates} onClick={() => setShowAllDates(!showAllDates)}
                    className="py-2 text-sm font-medium text-primary-700 dark:text-primary-300">
                    {showAllDates ? 'Show recent waterings' : `Show all ${plant.wateringLogs.length} waterings`}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Growth Timeline ── */}
        <GrowthTimeline plantId={id} growthPhotos={plant.growthPhotos || []} onUpdate={fetchPlant} />

        {/* ── Statistics ── */}
        <PlantStatistics plant={plant} />

        {/* ── Recent Health Checks ── */}
        {plant.healthChecks?.length > 0 && (
          <div className="card">
            <SectionHeading icon={BarChart} title="Recent Health Checks" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plant.healthChecks.slice(0, 3).map((check) => (
                <button
                  key={check.id}
                  type="button"
                  onClick={() => setDetailCheck(check)}
                  className="text-left p-4 bg-stone-50 dark:bg-gray-700/50 rounded-organic-sm border border-border-light dark:border-border-dark hover:border-primary-400 hover:shadow-natural-md focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                  aria-label={`View full details of ${check.status} check from ${formatDate(check.analyzedAt)}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${healthBadgeClass(check.status)}`}>
                      {check.status}
                    </span>
                    <span className="text-xs text-stone-400 dark:text-gray-500">{formatDate(check.analyzedAt)}</span>
                  </div>
                  {check.issues?.length > 0 && (
                    <ul className="text-xs text-stone-600 dark:text-gray-400 space-y-1">
                      {check.issues.slice(0, 2).map((issue, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="mt-1.5 w-1 h-1 rounded-full bg-stone-400 flex-shrink-0" />
                          {issue}
                        </li>
                      ))}
                      {check.issues.length > 2 && (
                        <li className="text-primary-600 dark:text-primary-400 pl-2.5 font-medium">
                          +{check.issues.length - 2} more — view all
                        </li>
                      )}
                    </ul>
                  )}
                  {(!check.issues || check.issues.length === 0) && check.recommendations?.length > 0 && (
                    <p className="text-xs text-primary-600 dark:text-primary-400 font-medium">
                      View recommendations
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {detailCheck && (
          <HealthCheckDetailModal
            healthCheck={detailCheck}
            plant={plant}
            isLatest={detailCheck.id === plant.healthChecks[0]?.id}
            onClose={() => setDetailCheck(null)}
            onApplied={fetchPlant}
          />
        )}

      </div>
    </div>
  );
};

export default PlantDetail;
