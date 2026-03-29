import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const verificationAttempted = useRef(false);

  useEffect(() => {
    document.title = 'Verify Email | Plant Care';
  }, []);

  useEffect(() => {
    if (verificationAttempted.current) return;
    verificationAttempted.current = true;

    const verifyEmail = async () => {
      const token = searchParams.get('token');

      if (!token) {
        setStatus('error');
        setMessage('Invalid verification link');
        return;
      }

      try {
        const response = await api.get(`/auth/verify-email?token=${token}`);
        setStatus('success');
        setMessage(response.data.message || 'Email verified successfully!');

        // Refresh user data to update emailVerified status
        if (refreshUser) {
          await refreshUser();
        }
      } catch (error) {
        setStatus('error');
        setMessage(error.response?.data?.error || 'Failed to verify email');
      }
    };

    verifyEmail();
  }, [searchParams, refreshUser]);

  const handleResendVerification = async () => {
    setResending(true);
    setResendMessage('');
    try {
      const response = await api.post('/auth/resend-verification');
      setResendMessage(response.data.message || 'Verification email sent!');
    } catch (error) {
      setResendMessage(error.response?.data?.error || 'Failed to resend verification email');
    } finally {
      setResending(false);
    }
  };

  return (
    <div id="main-content" tabIndex={-1} className="min-h-screen flex items-center justify-center bg-gradient-to-br from-earth-50 to-earth-100 dark:from-gray-900 dark:to-gray-800 py-12 px-4 outline-none">
      <div className="max-w-md w-full">
        <div className="card text-center">
          {status === 'verifying' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full mb-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
              <h1 className="text-2xl font-bold text-stone-900 dark:text-gray-100 mb-2">Verifying Email...</h1>
              <p className="text-stone-600 dark:text-gray-400">Please wait</p>
            </div>
          )}

          {status === 'success' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full mb-4">
                <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h1 className="text-2xl font-bold text-stone-900 dark:text-gray-100 mb-2">Email Verified!</h1>
              <p className="text-stone-600 dark:text-gray-400 mb-4">{message}</p>
              <button onClick={() => navigate('/dashboard')} className="btn-primary w-full">Continue to Dashboard</button>
            </div>
          )}

          {status === 'error' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full mb-4">
                <XCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
              </div>
              <h1 className="text-2xl font-bold text-stone-900 dark:text-gray-100 mb-2">Verification Failed</h1>
              <p className="text-stone-600 dark:text-gray-400 mb-4">{message}</p>
              <div className="space-y-3">
                <button onClick={() => navigate('/dashboard')} className="btn-primary w-full">Go to Dashboard</button>
                <button
                  onClick={handleResendVerification}
                  disabled={resending}
                  className="btn-secondary w-full disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend Verification Email'}
                </button>
                {resendMessage && (
                  <p className="text-sm text-stone-600 dark:text-gray-400">{resendMessage}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
