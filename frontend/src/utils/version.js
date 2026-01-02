export const APP_VERSION = '1.4.0'; // Increment this with each deployment

export const checkVersion = () => {
  const currentVersion = localStorage.getItem('app_version');
  
  if (currentVersion && currentVersion !== APP_VERSION) {
    // Version changed, clear cache and reload
    localStorage.setItem('app_version', APP_VERSION);
    window.location.reload(true);
  } else if (!currentVersion) {
    localStorage.setItem('app_version', APP_VERSION);
  }
};