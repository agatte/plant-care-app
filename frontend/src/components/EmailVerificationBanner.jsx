import { useState } from 'react';
import { Mail, X, RefreshCw } from 'lucide-react';
import api from '../utils/api';

const EmailVerificationBanner = ({ user, onVerificationSent }) => {
  const [sending, setSending] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (!user || user.emailVerified || dismissed) {
    return null;
  }

  const handleResend = async () => {
    setSending(true);
    try {
      await api.post('/auth/resend-verification');
      alert('Verification email sent! Please check your inbox.');
      if (onVerificationSent) onVerificationSent();
    } catch (error) {
      console.error('Failed to resend verification:', error);
      alert('Failed to send verification email. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-200 dark:border-yellow-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Mail className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            <div>
              <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100">
                Please verify your email address
              </p>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-0.5">
                We sent a verification link to <strong>{user.email}</strong>. Check your inbox to verify your account.
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleResend}
              disabled={sending}
              className="text-sm text-yellow-800 dark:text-yellow-200 hover:text-yellow-900 dark:hover:text-yellow-100 font-medium flex items-center space-x-1 px-3 py-1 rounded hover:bg-yellow-100 dark:hover:bg-yellow-900/30 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${sending ? 'animate-spin' : ''}`} />
              <span>{sending ? 'Sending...' : 'Resend Email'}</span>
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="text-yellow-600 dark:text-yellow-400 hover:text-yellow-800 dark:hover:text-yellow-200 p-1"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationBanner;
