import React, { useState, useEffect } from 'react';
import { X, Smartphone, Download, Share } from 'lucide-react';

// Exact FitCore Brand Barbell Icon from Sidebar
const FitCoreBarbell = ({ className = 'w-6 h-6 text-[#FF7A00]' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect x="9" y="14.5" width="14" height="3" rx="1.5" />
    <rect x="7" y="10" width="2.5" height="12" rx="1.2" />
    <rect x="22.5" y="10" width="2.5" height="12" rx="1.2" />
    <rect x="3.5" y="12" width="2.5" height="8" rx="1.2" />
    <rect x="26" y="12" width="2.5" height="8" rx="1.2" />
  </svg>
);

export const InstallPwaPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);

  useEffect(() => {
    // 1. Don't show if already running in standalone mode (installed PWA)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    if (isStandalone) return;

    // 2. Check if user dismissed recently (2 days cooldown)
    const dismissedAt = localStorage.getItem('fitcore_pwa_dismissed');
    if (dismissedAt) {
      const elapsed = Date.now() - parseInt(dismissedAt, 10);
      const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;
      if (elapsed < TWO_DAYS) {
        return;
      }
    }

    // 3. Detect iOS Safari
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent) && !window.MSStream;
    const isSafari = /safari/.test(userAgent) && !/chrome|crios|fxios/.test(userAgent);

    if (isIosDevice && isSafari) {
      setIsIOS(true);
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 2500);
      return () => clearTimeout(timer);
    }

    // 4. Capture browser beforeinstallprompt (Chrome, Android, Edge, Opera)
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Show popup after 2 seconds for smooth UX
      setTimeout(() => {
        setIsVisible(true);
      }, 2000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Also support global custom event if user clicked from sidebar
    const handleTriggerPrompt = () => {
      setIsVisible(true);
    };
    window.addEventListener('fitcore-show-install-prompt', handleTriggerPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('fitcore-show-install-prompt', handleTriggerPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSInstructions(true);
      return;
    }

    if (!deferredPrompt) {
      setIsVisible(false);
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsVisible(false);
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem('fitcore_pwa_dismissed', Date.now().toString());
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:bottom-6 z-50 sm:max-w-md animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="bg-[#171717] text-white rounded-2xl p-4 sm:p-5 shadow-2xl border border-neutral-800 backdrop-blur-xl relative overflow-hidden">
        {/* Subtle orange ambient glow */}
        <div className="absolute top-0 right-0 -mr-10 -mt-10 w-32 h-32 bg-[#FF7A00]/15 rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={handleDismiss}
          className="absolute top-3.5 right-3.5 p-1 rounded-lg text-gray-400 hover:text-white hover:bg-neutral-800 transition"
          aria-label="Dismiss install notification"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-6">
          {/* Fit Core App Logo Box */}
          <div className="w-12 h-12 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0 shadow-inner">
            <FitCoreBarbell className="w-7 h-7 text-[#FF7A00]" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="text-sm font-extrabold text-white tracking-tight">
                Install Fit <span className="text-[#FF7A00]">Core</span> App
              </h4>
              <span className="px-1.5 py-0.5 rounded-md bg-[#FF7A00]/20 text-[#FF7A00] text-[9px] font-bold uppercase tracking-wider">
                Web App
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1 leading-snug">
              Install on your device for instant launch, full-screen dashboard, and faster offline access.
            </p>
          </div>
        </div>

        {/* iOS Safari Instructions Accordion */}
        {showIOSInstructions && (
          <div className="mt-3.5 p-3 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-gray-300 space-y-1.5 animate-in fade-in">
            <p className="font-semibold text-white flex items-center gap-1.5">
              <Share className="w-3.5 h-3.5 text-[#FF7A00]" />
              How to install on iOS Safari:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-gray-400">
              <li>Tap the <strong className="text-white">Share</strong> button at the bottom of Safari.</li>
              <li>Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.</li>
              <li>Tap <strong className="text-white">Add</strong> in the top-right corner.</li>
            </ol>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-4 flex items-center gap-2.5">
          <button
            onClick={handleInstallClick}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#FF7A00] hover:bg-[#E66E00] text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-md shadow-orange-950/40 active:scale-[0.98]"
          >
            {isIOS ? (
              <>
                <Share className="w-3.5 h-3.5" />
                <span>Show Install Steps</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Install App</span>
              </>
            )}
          </button>

          <button
            onClick={handleDismiss}
            className="py-2.5 px-3.5 rounded-xl bg-neutral-800/80 hover:bg-neutral-800 text-gray-300 hover:text-white font-semibold text-xs transition"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstallPwaPrompt;
