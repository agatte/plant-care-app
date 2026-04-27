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

export const formatDate = (dateString) =>
  new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
