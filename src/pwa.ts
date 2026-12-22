import { registerSW } from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __deferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export interface PwaInstallOptions {
  installBtn: HTMLButtonElement | null;
  iosModal: HTMLElement | null;
  iosModalTitle?: HTMLElement | null;
  iosModalSteps?: HTMLElement | null;
  iosModalCloseBtn: HTMLButtonElement | null;
  offlineToast?: HTMLElement | null;
  onInteract?: () => void;
}

export interface PwaInstallController {
  isModalOpen(): boolean;
  closeModal(): void;
}

function detectStandalone(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true
  );
}

function detectIOS(): boolean {
  const ua = window.navigator.userAgent.toLowerCase();
  const isLegacyIOS = /iphone|ipad|ipod/.test(ua);
  const isIPadOS =
    window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return isLegacyIOS || isIPadOS;
}

function detectInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function initPwaInstall(options: PwaInstallOptions): PwaInstallController {
  const {
    installBtn,
    iosModal,
    iosModalTitle,
    iosModalSteps,
    iosModalCloseBtn,
    offlineToast,
    onInteract,
  } = options;

  // Register auto-updating service worker safely so SW restrictions never block app startup
  if ('serviceWorker' in navigator) {
    try {
      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          void registration?.update().catch(() => {});
        },
        onRegisterError() {
          // Non-fatal in sandboxed or restricted environments.
        },
      });
    } catch {
      // Ignore synchronous SW registration errors.
    }
  }

  let deferredPrompt: BeforeInstallPromptEvent | null =
    window.__deferredInstallPrompt ?? null;
  window.__deferredInstallPrompt = null;

  let isInstalled = detectStandalone();
  const isIOS = detectIOS();
  let modalOpen = false;

  const updateButtonVisibility = (): void => {
    if (!installBtn) return;
    // Hide automatically once running in installed standalone mode
    installBtn.classList.toggle('hidden', isInstalled);
    if (!isInstalled) {
      installBtn.textContent = isIOS && !deferredPrompt ? 'Install on iOS' : 'Install App';
    }
  };

  const renderInstallInstructions = (): void => {
    if (!iosModalTitle || !iosModalSteps) return;

    if (isIOS) {
      iosModalTitle.textContent = 'Install on iPhone / iPad';
      iosModalSteps.innerHTML = [
        '<li>1. Tap the <strong>Share</strong> button in Safari\'s toolbar.</li>',
        '<li>2. Scroll down and tap <strong>Add to Home Screen</strong>.</li>',
        '<li>3. Tap <strong>Add</strong> to play 2010\'s Something offline anytime.</li>',
      ].join('');
      return;
    }

    if (detectInIframe()) {
      iosModalTitle.textContent = 'Install 2010\'s Something';
      iosModalSteps.innerHTML = [
        '<li>1. Open this app in its own browser tab (outside the embedded preview).</li>',
        '<li>2. Click <strong>Install App</strong> in the top bar or the install icon in the address bar.</li>',
        '<li>3. Launch it anytime from your home screen or desktop dock—even offline.</li>',
      ].join('');
      return;
    }

    iosModalTitle.textContent = 'Install 2010\'s Something';
    iosModalSteps.innerHTML = [
      '<li>1. Open your browser menu or look for the <strong>Install</strong> icon in the address bar.</li>',
      '<li>2. Choose <strong>Install App</strong> or <strong>Add to Dock / Home Screen</strong>.</li>',
      '<li>3. Once installed, 2010\'s Something runs fullscreen and works offline.</li>',
    ].join('');
  };

  const openModal = (): void => {
    if (!iosModal) return;
    renderInstallInstructions();
    modalOpen = true;
    iosModal.classList.remove('hidden');
    iosModalCloseBtn?.focus();
  };

  const closeModal = (): void => {
    if (!iosModal) return;
    modalOpen = false;
    iosModal.classList.add('hidden');
  };

  const handleBeforeInstallPrompt = (e: Event): void => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    updateButtonVisibility();
  };

  const handleAppInstalled = (): void => {
    isInstalled = true;
    deferredPrompt = null;
    closeModal();
    updateButtonVisibility();
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);

  const standaloneMedia = window.matchMedia?.('(display-mode: standalone)');
  standaloneMedia?.addEventListener?.('change', (ev) => {
    if (ev.matches) {
      handleAppInstalled();
    }
  });

  installBtn?.addEventListener('click', () => {
    onInteract?.();
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      void promptEvent.prompt().then(async () => {
        const { outcome } = await promptEvent.userChoice;
        if (outcome === 'accepted') {
          isInstalled = true;
          updateButtonVisibility();
        }
      });
      return;
    }

    if (!isInstalled) {
      openModal();
    }
  });

  iosModalCloseBtn?.addEventListener('click', () => {
    onInteract?.();
    closeModal();
  });

  iosModal?.addEventListener('click', (e) => {
    if (e.target === iosModal) {
      onInteract?.();
      closeModal();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (modalOpen && e.key === 'Escape') {
      e.preventDefault();
      onInteract?.();
      closeModal();
    }
  });

  // Connectivity indicator for offline play
  const syncOnlineStatus = (): void => {
    if (!offlineToast) return;
    offlineToast.classList.toggle('hidden', navigator.onLine);
  };
  window.addEventListener('online', syncOnlineStatus);
  window.addEventListener('offline', syncOnlineStatus);
  syncOnlineStatus();

  updateButtonVisibility();

  return {
    isModalOpen: () => modalOpen,
    closeModal,
  };
}
