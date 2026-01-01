import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Droplet, AlertCircle, CheckCircle, Leaf, Moon, Sun, Settings } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import PlantCard from '../components/PlantCard';
import WeatherWidget from '../components/WeatherWidget';
import EmailVerificationBanner from '../components/EmailVerificationBanner';
import NotificationSettings from '../components/NotificationSettings';
import notificationService from '../utils/notificationService';

const Dashboard = () => {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    needsWatering: 0,
    healthy: 0,
    needsAttention: 0,
  });
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isDarkMode, toggleDarkMode } = useTheme();

  useEffect(() => {
    fetchPlants();
  }, []);

  useEffect(() => {
    // Check for plants needing watering and show notifications
    if (plants.length > 0 && notificationService.isEnabled()) {
      notificationService.checkPlantsForNotifications(plants);
    }
  }, [plants]);

  const fetchPlants = async () => {
    try {
      const response = await api.get('/plants');
      const plantsData = response.data;
      setPlants(plantsData);
      
      // Calculate stats
      const today = new Date();
      const needsWatering = plantsData.filter(plant => {
        if (!plant.nextWateringDate) return false;
        return new Date(plant.nextWateringDate) <= today;
      }).length;

      const recentHealthChecks = plantsData.filter(plant => 
        plant.healthChecks && plant.healthChecks.length > 0
      );
      
      const healthy = recentHealthChecks.filter(plant => 
        plant.healthChecks[0]?.status === 'Healthy'
      ).length;
      
      const needsAttention = recentHealthChecks.filter(plant => 
        plant.healthChecks[0]?.status === 'Needs Attention' ||
        plant.healthChecks[0]?.status === 'Critical'
      ).length;

      setStats({
        total: plantsData.length,
        needsWatering,
        healthy,
        needsAttention,
      });

      setLoading(false);
    } catch (error) {
      console.error('Error fetching plants:', error);
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <Leaf className="w-12 h-12 text-primary-600 dark:text-primary-400 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600 dark:text-gray-400">Loading your plants...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <EmailVerificationBanner />
      
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Leaf className="w-8 h-8 text-primary-600 dark:text-primary-400" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  Plant Care Dashboard
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Welcome back, {user?.name || 'Plant Parent'}!
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                title="Notification Settings"
              >
                <Settings className="w-5 h-5" />
              </button>
              <button
                onClick={toggleDarkMode}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button
                onClick={handleLogout}
                className="btn-secondary"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Notification Settings (collapsible) */}
        {showSettings && (
          <div className="mb-6">
            <NotificationSettings />
          </div>
        )}

        {/* Weather Widget */}
        <div className="mb-6">
          <WeatherWidget />
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Plants</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</p>
              </div>
              <Leaf className="w-12 h-12 text-green-500" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Needs Watering</p>
                <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{stats.needsWatering}</p>
              </div>
              <Droplet className="w-12 h-12 text-blue-500" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Healthy</p>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400">{stats.healthy}</p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-500" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Needs Attention</p>
                <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">{stats.needsAttention}</p>
              </div>
              <AlertCircle className="w-12 h-12 text-orange-500" />
            </div>
          </div>
        </div>

        {/* Plants Grid */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            My Plants ({plants.length})
          </h2>
          <button
            onClick={() => navigate('/add-plant')}
            className="btn-primary flex items-center"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Plant
          </button>
        </div>

        {plants.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
            <Leaf className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
              No plants yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Get started by adding your first plant!
            </p>
            <button
              onClick={() => navigate('/add-plant')}
              className="btn-primary inline-flex items-center"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Your First Plant
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plants.map((plant) => (
              <PlantCard key={plant.id} plant={plant} onUpdate={fetchPlants} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
