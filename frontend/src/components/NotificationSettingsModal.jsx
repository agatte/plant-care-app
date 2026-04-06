import { useState, useEffect } from 'react';
import { Bell, Mail, X, Check } from 'lucide-react';
import api from '../utils/api';

const NotificationSettingsModal = ({ isOpen, onClose, user }) => {
  const [settings, setSettings] = useState({
    emailNotifications: true,
    notificationTime: 9,
    notificationFrequency: 'daily',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) {
      setSettings({
        emailNotifications: user.emailNotifications ?? true,
        notificationTime: user.notificationTime ?? 9,
        notificationFrequency: user.notificationFrequency ?? 'daily',
      });
    }
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');

    try {
      await api.put('/auth/notification-settings', settings);
      setMessage('Settings saved successfully!');
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setMessage('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-stone-900 dark:text-gray-100 flex items-center">
              <Bell className="w-6 h-6 mr-2 text-primary-600 dark:text-primary-400" />
              Notification Settings
            </h2>
            <button
              onClick={onClose}
              className="text-stone-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {message && (
            <div className={`mb-4 p-3 rounded-lg ${
              message.includes('success') 
                ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
            }`}>
              {message}
            </div>
          )}

          <div className="space-y-6">
            {/* Email Notifications Toggle */}
            <div className="p-4 bg-stone-50 dark:bg-gray-700/50 rounded-lg">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start">
                  <Mail className="w-5 h-5 text-primary-600 dark:text-primary-400 mr-3 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-stone-900 dark:text-gray-100">
                      Email Notifications
                    </h3>
                    <p className="text-sm text-stone-600 dark:text-gray-400 mt-1">
                      Receive email reminders when your plants need watering
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.emailNotifications}
                    onChange={(e) => setSettings({ ...settings, emailNotifications: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                </label>
              </div>
            </div>

            {/* Notification Frequency */}
            {settings.emailNotifications && (
              <div className="p-4 bg-stone-50 dark:bg-gray-700/50 rounded-lg">
                <h3 className="font-semibold text-stone-900 dark:text-gray-100 mb-3">
                  Email Frequency
                </h3>
                <div className="space-y-2">
                  {[
                    { value: 'daily', label: 'Daily', description: 'Get notified every day about plants that need watering' },
                    { value: 'weekly', label: 'Weekly Summary', description: 'Receive a weekly overview of your plant care schedule' },
                    { value: 'off', label: 'Off', description: 'No email notifications (browser notifications only)' },
                  ].map(option => (
                    <label
                      key={option.value}
                      className={`flex items-start p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                        settings.notificationFrequency === option.value
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30'
                          : 'border-stone-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <input
                        type="radio"
                        name="frequency"
                        value={option.value}
                        checked={settings.notificationFrequency === option.value}
                        onChange={(e) => setSettings({ ...settings, notificationFrequency: e.target.value })}
                        className="mt-1 mr-3"
                      />
                      <div>
                        <div className="font-medium text-stone-900 dark:text-gray-100">
                          {option.label}
                        </div>
                        <div className="text-sm text-stone-600 dark:text-gray-400">
                          {option.description}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Notification Time */}
            {settings.emailNotifications && settings.notificationFrequency === 'daily' && (
              <div className="p-4 bg-stone-50 dark:bg-gray-700/50 rounded-lg">
                <h3 className="font-semibold text-stone-900 dark:text-gray-100 mb-3">
                  Preferred Time
                </h3>
                <p className="text-sm text-stone-600 dark:text-gray-400 mb-3">
                  What time would you like to receive your daily reminders?
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { hour: 6, label: '6:00 AM' },
                    { hour: 7, label: '7:00 AM' },
                    { hour: 8, label: '8:00 AM' },
                    { hour: 9, label: '9:00 AM' },
                    { hour: 10, label: '10:00 AM' },
                    { hour: 17, label: '5:00 PM' },
                    { hour: 18, label: '6:00 PM' },
                    { hour: 19, label: '7:00 PM' },
                    { hour: 20, label: '8:00 PM' },
                  ].map(time => (
                    <button
                      key={time.hour}
                      onClick={() => setSettings({ ...settings, notificationTime: time.hour })}
                      className={`p-2 rounded-lg border-2 transition-colors text-sm ${
                        settings.notificationTime === time.hour
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100'
                          : 'border-stone-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 dark:text-gray-200'
                      }`}
                    >
                      {time.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Info Box */}
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-900 dark:text-blue-300">
                <strong>💡 Tip:</strong> Email notifications work even when you&apos;re not using the app.
                Browser notifications require the app to be open or recently visited.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 mt-6">
            <button
              onClick={onClose}
              className="flex-1 btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 btn-primary disabled:opacity-50 flex items-center justify-center"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Check className="w-5 h-5 mr-2" />
                  Save Settings
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationSettingsModal;
