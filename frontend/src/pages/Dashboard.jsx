import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Droplet, AlertCircle, CheckCircle, Leaf, Moon, Sun, Settings, Search, X, Filter, SlidersHorizontal, TrendingUp } from 'lucide-react';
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
  const [showFilters, setShowFilters] = useState(false);
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    location: 'all',
    lightLevel: 'all',
    status: 'all',
    type: 'all',
  });
  const [sortBy, setSortBy] = useState('nextWatering');
  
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
    if (plants.length > 0 && notificationService.isEnabled()) {
      notificationService.checkPlantsForNotifications(plants);
    }
  }, [plants]);

  const fetchPlants = async () => {
    try {
      const response = await api.get('/plants');
      const plantsData = response.data;
      
      if (!Array.isArray(plantsData)) {
        console.error('Invalid plants data:', plantsData);
        setPlants([]);
        setLoading(false);
        return;
      }
      
      setPlants(plantsData);
      
      const today = new Date();
      const needsWatering = plantsData.filter(plant => {
        if (!plant.nextWateringDate) return false;
        return new Date(plant.nextWateringDate) <= today;
      }).length;

      setStats({
        total: plantsData.length,
        needsWatering,
        healthy: plantsData.length - needsWatering,
        needsAttention: 0,
      });

      setLoading(false);
    } catch (error) {
      console.error('Error fetching plants:', error);
      setPlants([]);
      setLoading(false);
    }
  };

  const uniqueLocations = useMemo(() => {
    if (!Array.isArray(plants)) return [];
    const locations = [...new Set(plants.map(p => p.location))];
    return locations.sort();
  }, [plants]);

  const uniqueLightLevels = useMemo(() => {
    if (!Array.isArray(plants)) return [];
    const levels = [...new Set(plants.map(p => p.lightLevel))];
    return levels.sort();
  }, [plants]);

  const uniqueTypes = useMemo(() => {
    if (!Array.isArray(plants)) return [];
    const types = [...new Set(plants.map(p => p.type))];
    return types.sort();
  }, [plants]);

  const filteredAndSortedPlants = useMemo(() => {
    if (!Array.isArray(plants)) return [];
    
    let result = [...plants];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(plant =>
        plant.name.toLowerCase().includes(query) ||
        plant.type.toLowerCase().includes(query) ||
        plant.location.toLowerCase().includes(query)
      );
    }

    if (filters.location !== 'all') {
      result = result.filter(plant => plant.location === filters.location);
    }

    if (filters.lightLevel !== 'all') {
      result = result.filter(plant => plant.lightLevel === filters.lightLevel);
    }

    if (filters.type !== 'all') {
      result = result.filter(plant => plant.type === filters.type);
    }

    if (filters.status !== 'all') {
      result = result.filter(plant => {
        const nextWatering = new Date(plant.nextWateringDate);
        nextWatering.setHours(0, 0, 0, 0);
        const daysUntil = Math.ceil((nextWatering - today) / (1000 * 60 * 60 * 24));

        if (filters.status === 'overdue') return daysUntil < 0;
        if (filters.status === 'today') return daysUntil === 0;
        if (filters.status === 'upcoming') return daysUntil > 0;
        return true;
      });
    }

    result.sort((a, b) => {
      switch (sortBy) {
        case 'nextWatering':
          return new Date(a.nextWateringDate) - new Date(b.nextWateringDate);
        case 'name':
          return a.name.localeCompare(b.name);
        case 'dateAdded':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'overdue':
          const aDays = Math.ceil((new Date(a.nextWateringDate) - today) / (1000 * 60 * 60 * 24));
          const bDays = Math.ceil((new Date(b.nextWateringDate) - today) / (1000 * 60 * 60 * 24));
          return aDays - bDays;
        default:
          return 0;
      }
    });

    return result;
  }, [plants, searchQuery, filters, sortBy]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.location !== 'all') count++;
    if (filters.lightLevel !== 'all') count++;
    if (filters.status !== 'all') count++;
    if (filters.type !== 'all') count++;
    return count;
  }, [filters]);

  const clearFilters = () => {
    setFilters({
      location: 'all',
      lightLevel: 'all',
      status: 'all',
      type: 'all',
    });
    setSearchQuery('');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-light dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-light dark:bg-gray-900">
      {user && user.emailVerified === false && <EmailVerificationBanner user={user} />}
      
      <header className="bg-white dark:bg-gray-800 border-b border-stone-200 dark:border-gray-700 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                <Leaf className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-stone-900 dark:text-gray-100 leading-none tracking-tight">
                  Plant Care
                </h1>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 leading-none">
                  {user?.name ? `Hey, ${user.name.split(' ')[0]}!` : 'Welcome back!'}
                </p>
              </div>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-1">
              <button
                onClick={toggleDarkMode}
                className="p-2 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-gray-100 rounded-lg hover:bg-stone-100 dark:hover:bg-gray-700 transition-colors"
                title={isDarkMode ? 'Light mode' : 'Dark mode'}
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              <button
                onClick={() => setShowSettings(!showSettings)}
                className={`p-2 rounded-lg transition-colors ${
                  showSettings
                    ? 'text-primary-600 bg-primary-50 dark:bg-primary-900/30 dark:text-primary-400'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-gray-100 hover:bg-stone-100 dark:hover:bg-gray-700'
                }`}
                title="Notification Settings"
              >
                <Settings className="w-5 h-5" />
              </button>

              <div className="w-px h-5 bg-stone-200 dark:bg-gray-700 mx-1" />

              <button
                onClick={logout}
                className="flex items-center gap-2 pl-1 pr-3 py-1.5 rounded-lg text-stone-600 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                title="Sign out"
              >
                <div className="w-7 h-7 bg-earth-100 dark:bg-primary-900/40 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-primary-700 dark:text-primary-300">
                    {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?'}
                  </span>
                </div>
                <span className="text-sm font-medium hidden sm:block">Sign out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showSettings && (
          <div className="mb-6">
            <NotificationSettings />
          </div>
        )}

        <div className="mb-6">
          <WeatherWidget />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {/* Total Plants — green */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-stone-200 dark:border-gray-700 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-400 to-emerald-500 rounded-t-xl" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-gray-500 mb-2">Total Plants</p>
                <p className="text-4xl font-bold text-stone-900 dark:text-gray-100">{stats.total}</p>
              </div>
              <div className="w-14 h-14 bg-primary-50 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Leaf className="w-7 h-7 text-primary-600 dark:text-primary-400" />
              </div>
            </div>
          </div>

          {/* Needs Watering — blue */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-stone-200 dark:border-gray-700 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-t-xl" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-gray-500 mb-2">Needs Watering</p>
                <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">{stats.needsWatering}</p>
              </div>
              <div className="w-14 h-14 bg-blue-50 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Droplet className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          {/* Healthy — emerald */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-stone-200 dark:border-gray-700 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-t-xl" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-gray-500 mb-2">Healthy</p>
                <p className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">{stats.healthy}</p>
              </div>
              <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </div>

          {/* Showing — violet */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-stone-200 dark:border-gray-700 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-400 to-purple-500 rounded-t-xl" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-gray-500 mb-2">Showing</p>
                <p className="text-4xl font-bold text-violet-600 dark:text-violet-400">{filteredAndSortedPlants.length}</p>
              </div>
              <div className="w-14 h-14 bg-violet-50 dark:bg-violet-900/30 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Filter className="w-7 h-7 text-violet-600 dark:text-violet-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-stone-400" />
              <input
                type="text"
                placeholder="Search plants..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2 bg-white dark:bg-gray-800 border border-stone-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:text-gray-100"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-4 py-2 rounded-lg border-2 transition-colors flex items-center justify-center ${
                showFilters || activeFilterCount > 0
                  ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100'
                  : 'border-stone-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-stone-700 dark:text-gray-300'
              }`}
            >
              <SlidersHorizontal className="w-5 h-5 mr-2" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-primary-600 text-white text-xs rounded-full">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              onClick={() => navigate('/find-plant')}
              className="btn-secondary flex items-center justify-center"
            >
              <Search className="w-5 h-5 mr-2" />
              Find a Plant
            </button>
            <button
              onClick={() => navigate('/add-plant')}
              className="btn-primary flex items-center justify-center"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Plant
            </button>
          </div>

          {showFilters && (
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-stone-200 dark:border-gray-700 space-y-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-stone-900 dark:text-gray-100">Filter Plants</h3>
                {activeFilterCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-stone-300 dark:border-gray-600 rounded-lg dark:text-gray-100"
                  >
                    <option value="all">All Plants</option>
                    <option value="overdue">🔴 Overdue</option>
                    <option value="today">💧 Needs Water Today</option>
                    <option value="upcoming">✅ All Good</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">Location</label>
                  <select
                    value={filters.location}
                    onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-stone-300 dark:border-gray-600 rounded-lg dark:text-gray-100"
                  >
                    <option value="all">All Locations</option>
                    {uniqueLocations.map(location => (
                      <option key={location} value={location}>{location}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">Light Level</label>
                  <select
                    value={filters.lightLevel}
                    onChange={(e) => setFilters({ ...filters, lightLevel: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-stone-300 dark:border-gray-600 rounded-lg dark:text-gray-100"
                  >
                    <option value="all">All Light Levels</option>
                    {uniqueLightLevels.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">Plant Type</label>
                  <select
                    value={filters.type}
                    onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-stone-300 dark:border-gray-600 rounded-lg dark:text-gray-100"
                  >
                    <option value="all">All Types</option>
                    {uniqueTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-gray-700">
                <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">Sort By</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: 'nextWatering', label: 'Next Watering' },
                    { value: 'overdue', label: 'Most Overdue' },
                    { value: 'name', label: 'Name (A-Z)' },
                    { value: 'dateAdded', label: 'Recently Added' },
                  ].map(option => (
                    <button
                      key={option.value}
                      onClick={() => setSortBy(option.value)}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                        sortBy === option.value
                          ? 'bg-primary-600 text-white'
                          : 'bg-stone-100 dark:bg-gray-700 text-stone-700 dark:text-gray-300'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {(searchQuery || activeFilterCount > 0) && (
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-900 dark:text-blue-300">
              Showing {filteredAndSortedPlants.length} of {plants.length} plants
            </p>
          </div>
        )}

        {plants.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-stone-200 dark:border-gray-700 px-8 py-16 text-center">
            {/* Decorative plant cluster */}
            <div className="flex items-end justify-center gap-3 mb-8">
              <span className="text-4xl opacity-50 -rotate-12 translate-y-1">🌿</span>
              <span className="text-7xl">🌱</span>
              <span className="text-4xl opacity-50 rotate-12 translate-y-1">🌵</span>
            </div>

            <h3 className="text-2xl font-bold text-stone-900 dark:text-gray-100 mb-3">Your garden awaits</h3>
            <p className="text-stone-500 dark:text-stone-400 mb-8 max-w-sm mx-auto leading-relaxed">
              Track every plant, never miss a watering, and get AI-powered health checks — all in one place.
            </p>

            {/* Feature pills */}
            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {[
                '💧 Watering reminders',
                '🤖 AI health checks',
                '☀️ Light tracking',
                '📍 Room organization',
              ].map((hint) => (
                <span
                  key={hint}
                  className="px-3 py-1.5 bg-earth-100 dark:bg-primary-900/20 text-primary-800 dark:text-primary-300 text-xs font-medium rounded-full border border-earth-200 dark:border-primary-800"
                >
                  {hint}
                </span>
              ))}
            </div>

            <button onClick={() => navigate('/add-plant')} className="btn-primary inline-flex items-center gap-2 px-6 py-3">
              <Plus className="w-5 h-5" />
              Add Your First Plant
            </button>
            <button onClick={() => navigate('/find-plant')} className="btn-secondary inline-flex items-center gap-2 px-6 py-3 mt-3">
              <Search className="w-5 h-5" />
              Not sure what to get? Take our quiz!
            </button>
          </div>
        ) : filteredAndSortedPlants.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-stone-200 dark:border-gray-700 p-16 text-center">
            <div className="w-24 h-24 bg-stone-50 dark:bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-12 h-12 text-stone-300 dark:text-gray-600" />
            </div>
            <h3 className="text-2xl font-bold text-stone-900 dark:text-gray-100 mb-2">No plants found</h3>
            <p className="text-stone-500 dark:text-stone-400 mb-8">
              No plants match your current search or filters.
            </p>
            <button onClick={clearFilters} className="btn-secondary inline-flex items-center gap-2">
              <X className="w-4 h-4" />
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAndSortedPlants.map((plant) => (
              <PlantCard key={plant.id} plant={plant} onUpdate={fetchPlants} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
