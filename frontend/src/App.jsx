import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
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

function App() {
  useEffect(() => {
    checkVersion();
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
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
            <Route
              path="/find-plant"
              element={
                <PrivateRoute>
                  <FindPlant />
                </PrivateRoute>
              }
            />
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
