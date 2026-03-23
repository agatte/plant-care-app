import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import Dashboard from './pages/Dashboard';
import AddPlant from './pages/AddPlant';
import FindPlant from './pages/FindPlant';
import PlantDetail from './pages/PlantDetail';
import EditPlant from './pages/EditPlant';
import { checkVersion } from './utils/version';

const OfflineBanner = () => {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div role="alert" className="fixed top-0 left-0 right-0 z-[100] bg-amber-500 text-white text-center py-2 text-sm font-medium">
      You are offline. Some features may be unavailable.
    </div>
  );
};

const FocusOnNavigate = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const main = document.getElementById('main-content');
    if (main) main.focus({ preventScroll: true });
  }, [pathname]);
  return null;
};

function App() {
  useEffect(() => {
    checkVersion();
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <FocusOnNavigate />
          <OfflineBanner />
          <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary-600 focus:text-white focus:rounded-lg">
            Skip to main content
          </a>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/add-plant"
              element={
                <PrivateRoute>
                  <AddPlant />
                </PrivateRoute>
              }
            />
            <Route path="/find-plant" element={<FindPlant />} />
            <Route
              path="/plants/:id/edit"
              element={
                <PrivateRoute>
                  <EditPlant />
                </PrivateRoute>
              }
            />
            <Route
              path="/plants/:id"
              element={
                <PrivateRoute>
                  <PlantDetail />
                </PrivateRoute>
              }
            />
            <Route path="/" element={<Navigate to="/dashboard" />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
