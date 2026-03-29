import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Leaf, CheckCircle, XCircle, Droplets, Sparkles, Sun } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    location: '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Register | Plant Care';
  }, []);

  const passwordRequirements = {
    minLength: formData.password.length >= 8,
    hasUpperCase: /[A-Z]/.test(formData.password),
    hasLowerCase: /[a-z]/.test(formData.password),
    hasNumber: /[0-9]/.test(formData.password),
    hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(formData.password),
  };

  const allPasswordRequirementsMet = Object.values(passwordRequirements).every(Boolean);
  const metCount = Object.values(passwordRequirements).filter(Boolean).length;
  const strengthPercent = (metCount / 5) * 100;
  const strengthColor = metCount <= 2 ? 'bg-red-500' : metCount <= 4 ? 'bg-amber-500' : 'bg-emerald-500';

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validateName = (name) => name.trim().length >= 2;
  const validateLocation = (location) => location.trim().length >= 2;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (fieldErrors[name]) setFieldErrors({ ...fieldErrors, [name]: '' });
    setError('');
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Name is required';
    else if (!validateName(formData.name)) errors.name = 'Name must be at least 2 characters';
    if (!formData.email.trim()) errors.email = 'Email is required';
    else if (!validateEmail(formData.email)) errors.email = 'Please enter a valid email address';
    if (!formData.password) errors.password = 'Password is required';
    else if (!allPasswordRequirementsMet) errors.password = 'Password does not meet all requirements';
    if (!formData.confirmPassword) errors.confirmPassword = 'Please confirm your password';
    else if (formData.password !== formData.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    if (formData.location && !validateLocation(formData.location)) errors.location = 'Please enter a valid city or city, state';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateForm()) { setError('Please fix the errors below'); return; }
    setLoading(true);
    try {
      const { emailSent } = await register(formData.name, formData.email, formData.password, formData.location);
      navigate('/dashboard', { state: { justRegistered: true, emailSent } });
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="main-content" tabIndex={-1} className="min-h-screen flex outline-none">
      {/* Left panel — botanical branding (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-700 via-primary-600 to-emerald-600 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-white/5 rounded-full" />
        <div className="absolute -bottom-32 -right-32 w-[500px] h-[500px] bg-white/5 rounded-full" />
        <div className="absolute top-1/4 right-1/4 w-64 h-64 bg-white/5 rounded-full" />

        <div className="relative z-10 flex flex-col justify-center px-16">
          <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-8">
            <Leaf className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-4xl font-serif font-bold text-white leading-tight mb-4">
            Start your<br />plant journey
          </h2>
          <p className="text-white/70 text-lg mb-10 max-w-md leading-relaxed">
            Join thousands of plant parents who trust us to keep their green friends thriving.
          </p>

          <div className="space-y-4">
            {[
              { icon: Droplets, text: 'Smart watering reminders' },
              { icon: Sparkles, text: 'AI-powered health analysis' },
              { icon: Sun, text: 'Personalized light tracking' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5 text-white/80" />
                </div>
                <span className="text-white/80 font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — register form */}
      <div className="flex-1 flex items-center justify-center bg-surface-light dark:bg-surface-darkBg px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl mb-4 shadow-natural lg:hidden">
              <Leaf className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-3xl font-serif font-bold text-stone-900 dark:text-gray-100">Create Account</h1>
            <p className="text-stone-600 dark:text-gray-400 mt-2">Start caring for your plants</p>
          </div>

          {error && (
            <div role="alert" className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-organic-sm mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">Name</label>
              <input id="name" name="name" type="text" value={formData.name} onChange={handleChange}
                className={`input-field ${fieldErrors.name ? 'border-red-500' : ''}`} placeholder="Enter your full name" required aria-required="true" />
              {fieldErrors.name && <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">Email</label>
              <input id="email" name="email" type="email" value={formData.email} onChange={handleChange}
                className={`input-field ${fieldErrors.email ? 'border-red-500' : ''}`} placeholder="you@example.com" required aria-required="true" />
              {fieldErrors.email && <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="location" className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">Location (Optional)</label>
              <input id="location" name="location" type="text" value={formData.location} onChange={handleChange}
                className={`input-field ${fieldErrors.location ? 'border-red-500' : ''}`} placeholder="San Diego, California" />
              <p className="mt-1 text-xs text-stone-500 dark:text-gray-500">Helps determine seasonal watering schedules</p>
              {fieldErrors.location && <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.location}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">Password</label>
              <input id="password" name="password" type="password" value={formData.password} onChange={handleChange}
                onFocus={() => setPasswordFocused(true)}
                className={`input-field ${fieldErrors.password ? 'border-red-500' : ''}`} placeholder="Create a strong password" required aria-required="true" />
              {fieldErrors.password && <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.password}</p>}

              {(passwordFocused || formData.password) && (
                <div className="mt-3 space-y-2">
                  {/* Strength bar */}
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((seg) => (
                      <div key={seg} className={`h-1.5 flex-1 rounded-full transition-colors ${
                        metCount >= seg ? strengthColor : 'bg-stone-200 dark:bg-gray-700'
                      }`} />
                    ))}
                  </div>

                  <div className="space-y-1">
                    {[
                      { met: passwordRequirements.minLength, label: 'At least 8 characters' },
                      { met: passwordRequirements.hasUpperCase, label: 'One uppercase letter (A-Z)' },
                      { met: passwordRequirements.hasLowerCase, label: 'One lowercase letter (a-z)' },
                      { met: passwordRequirements.hasNumber, label: 'One number (0-9)' },
                      { met: passwordRequirements.hasSpecialChar, label: 'One special character (!@#$%)' },
                    ].map(({ met, label }) => (
                      <div key={label} className="flex items-center text-xs gap-2">
                        {met ? (
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-stone-300 dark:text-gray-600 flex-shrink-0" />
                        )}
                        <span className={met ? 'text-emerald-600 dark:text-emerald-400' : 'text-stone-500 dark:text-gray-500'}>
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-1.5">Confirm Password</label>
              <input id="confirmPassword" name="confirmPassword" type="password" value={formData.confirmPassword} onChange={handleChange}
                className={`input-field ${fieldErrors.confirmPassword ? 'border-red-500' : ''}`} placeholder="Re-enter your password" required aria-required="true" />
              {fieldErrors.confirmPassword && <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.confirmPassword}</p>}
              {formData.confirmPassword && formData.password === formData.confirmPassword && (
                <div className="mt-1 flex items-center text-xs text-emerald-600 dark:text-emerald-400 gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Passwords match
                </div>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-stone-600 dark:text-gray-400 mt-8">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 hover:text-primary-700 dark:text-primary-400 font-semibold">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
