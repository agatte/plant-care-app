import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Droplet, AlertCircle, CheckCircle, Leaf } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import PlantCard from '../components/PlantCard';
import WeatherWidget from '../components/WeatherWidget';

const Dashboard = () => {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    needsWatering: 0,
    healthy: 0,
    needsAttention: 0,
  });
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    fetchPlants();
  }, []);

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

      const latestHealthChecks = plantsData.map(p => p.healthChecks?.[0]).filter(Boolean);
      const healthy = latestHealthChecks.filter(hc => hc.status === 'Healthy').length;
      const needsAttention = latestHealthChecks.filter(hc => 
        hc.status === 'Needs Attention' || hc.status === 'Critical'
      ).length;

      setStats({
        total: plantsData.length,
        needsWatering,
        healthy,
        needsAttention,
      });
    } catch (error) {
      console.error('Failed to fetch plants:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWaterPlant = async (plantId) => {
    try {
      await api.post(`/plants/${plantId}/water`);
      fetchPlants(); // Refresh the list
    } catch (error) {
      console.error('Failed to water plant:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Leaf className="w-12 h-12 text-primary-600 animate-pulse mx-auto mb-4" />
          <p className="text-gray-600">Loading your plants...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                <Leaf className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Plant Care Dashboard</h1>
                <p className="text-sm text-gray-600">Welcome back, {user?.name}!</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate('/add-plant')}
                className="btn-primary flex items-center space-x-2"
              >
                <Plus className="w-5 h-5" />
                <span>Add Plant</span>
              </button>
              <button onClick={logout} className="btn-secondary">
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Plants</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{stats.total}</p>
              </div>
              <Leaf className="w-10 h-10 text-primary-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Needs Watering</p>
                <p className="text-3xl font-bold text-blue-600 mt-1">{stats.needsWatering}</p>
              </div>
              <Droplet className="w-10 h-10 text-blue-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Healthy</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{stats.healthy}</p>
              </div>
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Needs Attention</p>
                <p className="text-3xl font-bold text-orange-600 mt-1">{stats.needsAttention}</p>
              </div>
              <AlertCircle className="w-10 h-10 text-orange-600" />
            </div>
          </div>
        </div>

        {/* Weather Widget */}
        <div className="mb-8">
          <WeatherWidget />
        </div>

        {/* Plants Grid */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Plants</h2>
          {plants.length === 0 ? (
            <div className="card text-center py-12">
              <Leaf className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No plants yet</h3>
              <p className="text-gray-600 mb-6">Start by adding your first plant!</p>
              <button
                onClick={() => navigate('/add-plant')}
                className="btn-primary inline-flex items-center space-x-2"
              >
                <Plus className="w-5 h-5" />
                <span>Add Your First Plant</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plants.map((plant) => (
                <PlantCard 
                  key={plant.id} 
                  plant={plant} 
                  onWater={handleWaterPlant}
                  onRefresh={fetchPlants}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
