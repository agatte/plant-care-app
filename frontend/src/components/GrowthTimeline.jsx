import { useState, useRef } from 'react';
import { Sprout, Plus, Trash2, X, ImagePlus, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../utils/api';

const GrowthTimeline = ({ plantId, growthPhotos = [], onUpdate }) => {
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [note, setNote] = useState('');
  const [takenAt, setTakenAt] = useState('');
  const [preview, setPreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [expandedPhoto, setExpandedPhoto] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const INITIAL_DISPLAY = 6;
  const displayedPhotos = showAll ? growthPhotos : growthPhotos.slice(0, INITIAL_DISPLAY);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be less than 10MB');
      return;
    }

    setSelectedFile(file);
    setError('');
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      if (note.trim()) formData.append('note', note.trim());
      if (takenAt) formData.append('takenAt', takenAt);

      await api.post(`/plants/${plantId}/growth-photos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Reset form
      setShowUploadForm(false);
      setSelectedFile(null);
      setPreview(null);
      setNote('');
      setTakenAt('');
      if (fileInputRef.current) fileInputRef.current.value = '';

      onUpdate();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload photo');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (photoId) => {
    if (!window.confirm('Delete this growth photo?')) return;

    try {
      await api.delete(`/plants/${plantId}/growth-photos/${photoId}`);
      if (expandedPhoto?.id === photoId) setExpandedPhoto(null);
      onUpdate();
    } catch (err) {
      setError('Failed to delete photo');
    }
  };

  const cancelUpload = () => {
    setShowUploadForm(false);
    setSelectedFile(null);
    setPreview(null);
    setNote('');
    setTakenAt('');
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="card">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-1 h-5 bg-primary-500 rounded-full flex-shrink-0" />
          <Sprout className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          <h2 className="text-base font-semibold text-stone-900 dark:text-gray-100">Growth Timeline</h2>
          {growthPhotos.length > 0 && (
            <span className="text-xs text-stone-500 dark:text-gray-500">({growthPhotos.length})</span>
          )}
        </div>
        {!showUploadForm && (
          <button
            onClick={() => setShowUploadForm(true)}
            className="flex items-center gap-1.5 text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Photo
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-3 py-2 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      {/* Upload Form */}
      {showUploadForm && (
        <div className="mb-6 p-4 bg-stone-50 dark:bg-gray-700/50 rounded-xl border border-stone-200 dark:border-gray-700">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {!preview ? (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-32 border-2 border-dashed border-stone-300 dark:border-gray-600 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-primary-400 dark:hover:border-primary-500 hover:bg-stone-100 dark:hover:bg-gray-700 transition-colors"
            >
              <ImagePlus className="w-8 h-8 text-stone-400 dark:text-gray-500" />
              <span className="text-sm text-stone-500 dark:text-gray-400">Click to select a photo</span>
            </button>
          ) : (
            <div className="relative mb-3">
              <img src={preview} alt="Preview" className="w-full h-40 object-contain rounded-xl bg-stone-100 dark:bg-gray-700/50" />
              <button
                onClick={() => { setPreview(null); setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                className="absolute top-2 right-2 p-1 bg-black/50 rounded-full text-white hover:bg-black/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="mt-3 space-y-3">
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-gray-400 mb-1">
                Note (optional)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder="How's your plant doing?"
                className="input-field text-sm resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-gray-400 mb-1">
                Date taken (optional)
              </label>
              <input
                type="date"
                value={takenAt}
                onChange={(e) => setTakenAt(e.target.value)}
                max={today}
                className="input-field text-sm"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="btn-primary text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
              <button
                onClick={cancelUpload}
                disabled={uploading}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      {growthPhotos.length === 0 ? (
        <div className="text-center py-8">
          <Sprout className="w-10 h-10 text-stone-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-sm text-stone-500 dark:text-gray-400">No growth photos yet.</p>
          <p className="text-xs text-stone-400 dark:text-gray-500 mt-1">Start tracking your plant's progress!</p>
        </div>
      ) : (
        <div className="space-y-0">
          {displayedPhotos.map((photo, index) => (
            <div key={photo.id} className="flex gap-3">
              {/* Timeline line */}
              <div className="flex flex-col items-center">
                <div className="w-2.5 h-2.5 rounded-full bg-primary-500 dark:bg-primary-400 flex-shrink-0 mt-1" />
                {index < displayedPhotos.length - 1 && (
                  <div className="w-px flex-1 bg-stone-200 dark:bg-gray-700 my-1" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 pb-4">
                <p className="text-xs font-medium text-stone-500 dark:text-gray-400 mb-2">
                  {formatDate(photo.takenAt)}
                </p>
                <div className="group relative">
                  <img
                    src={photo.imageUrl}
                    alt={`Growth photo from ${formatDate(photo.takenAt)}`}
                    className="w-full h-40 sm:h-48 object-contain rounded-xl cursor-pointer hover:opacity-95 transition-opacity border border-stone-200 dark:border-gray-700 bg-stone-100 dark:bg-gray-700/50"
                    onClick={() => setExpandedPhoto(photo)}
                  />
                  <button
                    onClick={() => handleDelete(photo.id)}
                    className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-lg text-white opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-all"
                    title="Delete photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {photo.note && (
                  <p className="mt-2 text-sm text-stone-600 dark:text-gray-400">{photo.note}</p>
                )}
              </div>
            </div>
          ))}

          {growthPhotos.length > INITIAL_DISPLAY && (
            <button
              onClick={() => setShowAll(!showAll)}
              className="flex items-center gap-1.5 text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors ml-5"
            >
              {showAll ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  Show all {growthPhotos.length} photos
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Lightbox Modal */}
      {expandedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setExpandedPhoto(null)}
        >
          <div
            className="relative max-w-2xl w-full max-h-[90vh] flex flex-col bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setExpandedPhoto(null)}
              className="absolute top-3 right-3 z-10 p-1.5 bg-black/50 rounded-full text-white hover:bg-black/70 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <img
              src={expandedPhoto.imageUrl}
              alt={`Growth photo from ${formatDate(expandedPhoto.takenAt)}`}
              className="w-full max-h-[70vh] object-contain bg-black"
            />

            <div className="p-4">
              <p className="text-sm font-medium text-stone-700 dark:text-gray-300">
                {formatDate(expandedPhoto.takenAt)}
              </p>
              {expandedPhoto.note && (
                <p className="mt-1 text-sm text-stone-500 dark:text-gray-400">{expandedPhoto.note}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GrowthTimeline;
