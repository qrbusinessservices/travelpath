/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * Service-worker registration and installation prompts are browser concerns,
 * not routing concerns. Keeping them separate lets the navigator still work as
 * a normal website when installation is unavailable.
 */

export function registerServiceWorker(onUpdateAvailable = () => {}) {
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./service-worker.js');
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            onUpdateAvailable(registration);
          }
        });
      });
    } catch (error) {
      console.warn('Service worker registration failed:', error);
    }
  });
}

export function configureInstallPrompt(button) {
  let deferredPrompt = null;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    button.classList.remove('hidden');
  });

  button.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    button.classList.add('hidden');
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    button.classList.add('hidden');
  });
}
