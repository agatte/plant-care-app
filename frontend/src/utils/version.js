// Build-time injected version — auto-updates on every `vite build`
// eslint-disable-next-line no-undef
export const APP_VERSION = __APP_VERSION__;

export const checkVersion = () => {
  const currentVersion = localStorage.getItem('app_version');

  if (currentVersion && currentVersion !== APP_VERSION) {
    // Version changed, clear caches and reload
    localStorage.setItem('app_version', APP_VERSION);

    // Clear service worker caches
    if ('caches' in window) {
      caches.keys().then((names) => {
        names.forEach((name) => caches.delete(name));
      });
    }

    window.location.reload();
  } else if (!currentVersion) {
    localStorage.setItem('app_version', APP_VERSION);
  }
};
