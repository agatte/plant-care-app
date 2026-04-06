import { useState, useEffect } from 'react';
import { Bell, BellOff, Info } from 'lucide-react';
import notificationService from '../utils/notificationService';

const NotificationSettings = () => {
  const [isSupported, setIsSupported] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [permission, setPermission] = useState('default');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setIsSupported(notificationService.isNotificationSupported());
    setIsEnabled(notificationService.isEnabled());
    setPermission(notificationService.getPermission());
  }, []);

  const handleToggleNotifications = async () => {
    setLoading(true);

    try {
      if (isEnabled) {
        // Disable notifications
        notificationService.disable();
        setIsEnabled(false);
      } else {
        // Enable notifications
        const success = await notificationService.enable();
        setIsEnabled(success);
        setPermission(notificationService.getPermission());

        if (success) {
          // Show test notification
          notificationService.showNotification(
            '🎉 Notifications Enabled!',
            {
              body: "You'll now receive watering reminders for your plants.",
              requireInteraction: false,
            }
          );
        }
      }
    } catch (error) {
      console.error('Error toggling notifications:', error);
      alert('Failed to update notification settings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isSupported) {
    return (
      <div className="card">
        <div className="flex items-center mb-3">
          <BellOff className="w-5 h-5 text-stone-400 mr-2" />
          <h3 className="text-lg font-semibold text-stone-900 dark:text-gray-100">
            Notifications
          </h3>
        </div>
        <div className="p-4 bg-stone-50 dark:bg-gray-800 rounded-lg border border-stone-200 dark:border-gray-700">
          <p className="text-sm text-stone-600 dark:text-gray-400">
            Notifications are not supported in this browser. Try using Chrome, Firefox, or Safari.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center">
          <Bell className="w-5 h-5 text-primary-600 dark:text-primary-400 mr-2" />
          <h3 className="text-lg font-semibold text-stone-900 dark:text-gray-100">
            Watering Reminders
          </h3>
        </div>

        {/* Toggle Switch */}
        <button
          onClick={handleToggleNotifications}
          disabled={loading}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 ${
            isEnabled ? 'bg-primary-600' : 'bg-stone-200 dark:bg-gray-700'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              isEnabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <p className="text-sm text-stone-600 dark:text-gray-400 mb-4">
        {isEnabled
          ? "You'll receive notifications when your plants need watering."
          : 'Enable notifications to get watering reminders.'}
      </p>

      {/* Permission Status */}
      {permission === 'denied' && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800 mb-4">
          <div className="flex items-start">
            <Info className="w-4 h-4 text-red-600 dark:text-red-400 mr-2 mt-0.5" />
            <div className="text-sm text-red-700 dark:text-red-300">
              <p className="font-semibold mb-1">Notifications Blocked</p>
              <p>
                You&apos;ve blocked notifications for this site. To enable them, click the lock icon
                in your browser&apos;s address bar and allow notifications.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Info Box */}
      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <div className="flex items-start">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mr-2 mt-0.5" />
          <div className="text-sm text-stone-700 dark:text-gray-300">
            <p className="font-semibold mb-1">How it works</p>
            <ul className="space-y-1 text-xs">
              <li>• Get notified when plants need watering</li>
              <li>• Reminders appear even when the app is closed</li>
              <li>• You can disable anytime from this page</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationSettings;
