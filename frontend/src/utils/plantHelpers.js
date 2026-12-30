export const healthBadgeClass = (status) => {
  switch (status) {
    case 'Healthy':
      return 'bg-emerald-100/90 text-emerald-800 border-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-300 dark:border-emerald-700';
    case 'Needs Attention':
      return 'bg-amber-100/90 text-amber-800 border-amber-300 dark:bg-amber-900/60 dark:text-amber-300 dark:border-amber-700';
    case 'Critical':
      return 'bg-red-100/90 text-red-800 border-red-300 dark:bg-red-900/60 dark:text-red-300 dark:border-red-700';
    default:
      return 'bg-gray-100/90 text-gray-800 border-gray-300 dark:bg-gray-700/60 dark:text-gray-300 dark:border-gray-600';
  }
};

// Match the garden calendar on the API, regardless of server or phone time zone.
export const gardenTimeZone = 'America/New_York';
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: gardenTimeZone });
export const gardenDay = (date = new Date()) => calendar.format(new Date(date));

export const daysUntil = (date, now = new Date()) =>
  date ? (Date.parse(gardenDay(date)) - Date.parse(gardenDay(now))) / 86400000 : null;

export const formatDate = (date, options = { month: 'short', day: 'numeric', year: 'numeric' }) =>
  new Date(date).toLocaleDateString('en-US', { ...options, timeZone: gardenTimeZone });

export const shortDate = date => formatDate(date, { month: 'short', day: 'numeric' });

export const apiMessage = (error, fallback) =>
  error.response?.data?.details?.[0]?.message || error.response?.data?.error || fallback;
