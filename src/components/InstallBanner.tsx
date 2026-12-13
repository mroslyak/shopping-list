import React, { useEffect, useState } from 'react';
import { Smartphone, X } from 'lucide-react';

const DISMISS_KEY = 'family-cart-install-banner-dismissed';

export const InstallBanner: React.FC = () => {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (localStorage.getItem(DISMISS_KEY) === '1') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isStandalone) return;

    const ua = navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isAndroid = /android/.test(ua);

    if (isIos) {
      setMessage('Add to iPhone Home Screen: tap Share (↑) then "Add to Home Screen".');
    } else if (isAndroid) {
      setMessage('Install on Android: open browser menu (⋮) and tap "Install app".');
    }
  }, []);

  if (!message) return null;

  return (
    <div className="install-banner">
      <Smartphone size={16} className="install-banner-icon" />
      <span>{message}</span>
      <button
        type="button"
        className="install-banner-close"
        aria-label="Dismiss install hint"
        onClick={() => {
          localStorage.setItem(DISMISS_KEY, '1');
          setMessage(null);
        }}
      >
        <X size={15} />
      </button>
    </div>
  );
};
