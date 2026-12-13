import React, { useState } from 'react';
import { ShoppingCart, ShieldCheck, History, WifiOff, Sparkles } from 'lucide-react';
import { isFirebaseConfigured, signInWithGoogle } from '../services/firebase';

interface AuthScreenProps {
  onEnterDemo: () => void;
  pendingInviteCode: string | null;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onEnterDemo,
  pendingInviteCode,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Could not sign in with Google. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-logo">
          <ShoppingCart size={32} strokeWidth={2.2} />
        </div>
        <h1 className="auth-title">Family Cart</h1>
        <p className="auth-subtitle">
          Shared family grocery list with instant sync and a 7-day activity log.
        </p>

        {pendingInviteCode && (
          <div className="invite-banner">
            Sign in to join shared list <strong>{pendingInviteCode}</strong>
          </div>
        )}

        <ul className="auth-features">
          <li>
            <ShieldCheck size={18} />
            <span>Private to family members with your invite link</span>
          </li>
          <li>
            <History size={18} />
            <span>7-day audit log of who added &amp; checked off every item</span>
          </li>
          <li>
            <WifiOff size={18} />
            <span>Works offline inside the grocery store and syncs automatically</span>
          </li>
        </ul>

        {error && <div className="error-box">{error}</div>}

        {isFirebaseConfigured ? (
          <button
            type="button"
            className="btn btn-primary btn-lg btn-full"
            onClick={handleGoogleSignIn}
            disabled={loading}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#ffffff"
                d="M21.35 11.1H12v2.92h5.35c-.23 1.48-1.69 4.34-5.35 4.34-3.22 0-5.85-2.67-5.85-5.96s2.63-5.96 5.85-5.96c1.84 0 3.07.78 3.77 1.46l2.57-2.48C16.7 3.88 14.56 3 12 3 6.99 3 2.95 7.03 2.95 12.04S6.99 21.08 12 21.08c5.21 0 8.67-3.66 8.67-8.82 0-.59-.07-1.04-.17-1.16Z"
              />
            </svg>
            {loading ? 'Signing in...' : 'Continue with Google'}
          </button>
        ) : (
          <div className="setup-notice">
            <strong>Firebase not connected yet.</strong> Add your Firebase config to{' '}
            <code>.env.local</code> (see <code>README.md</code>) to enable Google Sign-In &amp;
            cloud sync, or try the interactive demo right now:
          </div>
        )}

        <button
          type="button"
          className={`btn btn-full ${isFirebaseConfigured ? 'btn-ghost' : 'btn-primary btn-lg'}`}
          onClick={onEnterDemo}
        >
          <Sparkles size={16} />
          {isFirebaseConfigured ? 'Try Local Demo Mode' : 'Open Interactive Demo'}
        </button>
      </div>
    </div>
  );
};
