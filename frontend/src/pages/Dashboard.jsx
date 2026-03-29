import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, Droplet, CheckCircle, Leaf, Moon, Sun, Settings, Search, X, SlidersHorizontal, Sprout, ChevronDown } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import PlantCard from '../components/PlantCard';
import WeatherWidget from '../components/WeatherWidget';
import EmailVerificationBanner from '../components/EmailVerificationBanner';
import NotificationSettings from '../components/NotificationSettings';
import notificationService from '../utils/notificationService';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const Dashboard = () => {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const location = useLocation();
  const justRegistered = location.state?.justRegistered;
  const emailSent = location.state?.emailSent;

  useEffect(() => {
    document.title = 'Dashboard | Plant Care';
  }, []);

  // Clear navigation state after displaying welcome banner
  useEffect(() => {
    if (justRegistered) {
      window.history.replaceState({}, document.title);
    }
  }, [justRegistered]);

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

  // Close user menu on outside click
  useEffect(() => {
    const handleClick = () => setShowUserMenu(false);
    if (showUserMenu) {
      document.addEventListener('click', handleClick);
      return () => document.removeEventListener('click', handleClick);
    }
  }, [showUserMenu]);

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
    return [...new Set(plants.map(p => p.location))].sort();
  }, [plants]);

  const uniqueLightLevels = useMemo(() => {
    if (!Array.isArray(plants)) return [];
    return [...new Set(plants.map(p => p.lightLevel))].sort();
  }, [plants]);

  const uniqueTypes = useMemo(() => {
    if (!Array.isArray(plants)) return [];
    return [...new Set(plants.map(p => p.type))].sort();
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
        case 'overdue': {
          const aDays = Math.ceil((new Date(a.nextWateringDate) - today) / (1000 * 60 * 60 * 24));
          const bDays = Math.ceil((new Date(b.nextWateringDate) - today) / (1000 * 60 * 60 * 24));
          return aDays - bDays;
        }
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
    setFilters({ location: 'all', lightLevel: 'all', status: 'all', type: 'all' });
    setSearchQuery('');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" aria-live="polite">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-2 border-primary-200 border-t-primary-600 animate-spin" />
          <p className="text-sm text-stone-600 dark:text-gray-400 font-medium">Loading your garden...</p>
          <span className="sr-only">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div id="main-content" tabIndex={-1} className="min-h-screen outline-none">
      {justRegistered && (
        <div className="bg-primary-50 dark:bg-primary-900/20 border-b border-primary-200 dark:border-primary-800 px-4 py-4">
          <div className="max-w-7xl mx-auto">
            <h3 className="text-lg font-semibold text-primary-900 dark:text-primary-100">
              Welcome to Plant Care!
            </h3>
            {emailSent ? (
              <p className="text-sm text-primary-700 dark:text-primary-300 mt-1">
                We sent a verification email to your inbox. Please check your email and click the link to verify your account.
              </p>
            ) : (
              <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                We couldn&apos;t send a verification email right now. You can use the app, but please click &quot;Resend Email&quot; below to verify your account.
              </p>
            )}
          </div>
        </div>
      )}
      {user && user.emailVerified === false && !justRegistered && <EmailVerificationBanner user={user} />}

      {/* Header */}
      <header className="bg-white/80 dark:bg-surface-darkCard/80 backdrop-blur-md border-b border-border-light dark:border-border-dark sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo + Greeting */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                <Leaf className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-serif font-bold text-stone-900 dark:text-gray-100 leading-none">
                  Plant Care
                </h1>
                <p className="text-xs text-stone-500 dark:text-gray-500 mt-0.5 leading-none">
                  {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
                </p>
              </div>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-1">
              <button
                onClick={toggleDarkMode}
                className="p-2 text-stone-400 dark:text-gray-500 hover:text-stone-700 dark:hover:text-gray-300 rounded-xl hover:bg-stone-100 dark:hover:bg-gray-700/50 transition-colors"
                title={isDarkMode ? 'Light mode' : 'Dark mode'}
                aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              <button
                onClick={() => setShowSettings(!showSettings)}
                className={`p-2 rounded-xl transition-colors ${
                  showSettings
                    ? 'text-primary-600 bg-primary-50 dark:bg-primary-900/30 dark:text-primary-400'
                    : 'text-stone-400 dark:text-gray-500 hover:text-stone-700 dark:hover:text-gray-300 hover:bg-stone-100 dark:hover:bg-gray-700/50'
                }`}
                title="Notification Settings"
                aria-label="Notification settings"
              >
                <Settings className="w-5 h-5" />
              </button>

              {/* User menu */}
              <div className="relative ml-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowUserMenu(!showUserMenu);
                  }}
                  className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-gray-700/50 transition-colors"
                  aria-label="User menu"
                >
                  <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/40 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-primary-700 dark:text-primary-300">
                      {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?'}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-400 hidden sm:block" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-surface-darkCard rounded-organic-sm shadow-natural-lg border border-border-light dark:border-border-dark py-1 z-20">
                    <div className="px-4 py-2 border-b border-border-light dark:border-border-dark">
                      <p className="text-sm font-medium text-stone-900 dark:text-gray-100 truncate">{user?.name}</p>
                      <p className="text-xs text-stone-400 dark:text-gray-500 truncate">{user?.email}</p>
                    </div>
                    <button
                      onClick={logout}
                      className="w-full text-left px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showSettings && (
          <div className="mb-6 animate-fade-slide-up">
            <NotificationSettings />
          </div>
        )}

        {/* Garden Overview — merged stats + weather */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 card bg-gradient-to-br from-earth-50 to-white dark:from-primary-900/20 dark:to-surface-darkCard">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-600 dark:text-gray-400 mb-4">
              Garden Overview
            </h2>
            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-3xl font-serif font-bold text-stone-900 dark:text-gray-100">{stats.total}</p>
                <p className="text-sm text-stone-600 dark:text-gray-400 flex items-center gap-1.5 mt-1">
                  <Leaf className="w-3.5 h-3.5 text-primary-500" />
                  Total Plants
                </p>
              </div>
              <div>
                <p className="text-3xl font-serif font-bold text-water-600 dark:text-water-400">{stats.needsWatering}</p>
                <p className="text-sm text-stone-600 dark:text-gray-400 flex items-center gap-1.5 mt-1">
                  <Droplet className="w-3.5 h-3.5 text-water-500" />
                  Needs Water
                </p>
              </div>
              <div>
                <p className="text-3xl font-serif font-bold text-emerald-600 dark:text-emerald-400">{stats.healthy}</p>
                <p className="text-sm text-stone-600 dark:text-gray-400 flex items-center gap-1.5 mt-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                  Healthy
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <WeatherWidget />
          </div>
        </div>

        {/* Search + Actions */}
        <div className="mb-6 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                type="text"
                placeholder="Search plants..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pl-11 pr-10"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`px-4 py-3 rounded-organic-sm border transition-all flex items-center gap-2 ${
                  showFilters || activeFilterCount > 0
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                    : 'border-border-light dark:border-border-dark bg-white dark:bg-surface-darkCard text-stone-600 dark:text-gray-300 hover:border-primary-300'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline">Filters</span>
                {activeFilterCount > 0 && (
                  <span className="w-5 h-5 bg-primary-600 text-white text-xs rounded-full flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => navigate('/find-plant')}
                className="btn-secondary flex items-center gap-2"
              >
                <Sprout className="w-4 h-4" />
                <span className="hidden sm:inline">Find a Plant</span>
              </button>
              <button
                onClick={() => navigate('/add-plant')}
                className="btn-primary flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add Plant</span>
              </button>
            </div>
          </div>

          {/* Active filter pills */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {filters.status !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-medium rounded-full border border-primary-200 dark:border-primary-700">
                  Status: {filters.status}
                  <button onClick={() => setFilters({ ...filters, status: 'all' })} className="hover:text-primary-900" aria-label="Remove status filter">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {filters.location !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-medium rounded-full border border-primary-200 dark:border-primary-700">
                  {filters.location}
                  <button onClick={() => setFilters({ ...filters, location: 'all' })} className="hover:text-primary-900" aria-label="Remove location filter">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {filters.lightLevel !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-medium rounded-full border border-primary-200 dark:border-primary-700">
                  {filters.lightLevel}
                  <button onClick={() => setFilters({ ...filters, lightLevel: 'all' })} className="hover:text-primary-900" aria-label="Remove light level filter">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {filters.type !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-medium rounded-full border border-primary-200 dark:border-primary-700">
                  {filters.type}
                  <button onClick={() => setFilters({ ...filters, type: 'all' })} className="hover:text-primary-900" aria-label="Remove type filter">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button
                onClick={clearFilters}
                className="text-xs text-stone-500 hover:text-stone-700 dark:text-gray-400 dark:hover:text-gray-200 underline"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Filter panel */}
          {showFilters && (
            <div className="card animate-fade-slide-up space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif font-semibold text-stone-900 dark:text-gray-100">Filter Plants</h3>
                {activeFilterCount > 0 && (
                  <button onClick={clearFilters} className="text-sm text-primary-600 dark:text-primary-400 hover:underline">
                    Clear all
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-600 dark:text-gray-300 mb-2">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="input-field !py-2"
                  >
                    <option value="all">All Plants</option>
                    <option value="overdue">Overdue</option>
                    <option value="today">Needs Water Today</option>
                    <option value="upcoming">All Good</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-600 dark:text-gray-300 mb-2">Location</label>
                  <select
                    value={filters.location}
                    onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                    className="input-field !py-2"
                  >
                    <option value="all">All Locations</option>
                    {uniqueLocations.map(location => (
                      <option key={location} value={location}>{location}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-600 dark:text-gray-300 mb-2">Light Level</label>
                  <select
                    value={filters.lightLevel}
                    onChange={(e) => setFilters({ ...filters, lightLevel: e.target.value })}
                    className="input-field !py-2"
                  >
                    <option value="all">All Light Levels</option>
                    {uniqueLightLevels.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-600 dark:text-gray-300 mb-2">Plant Type</label>
                  <select
                    value={filters.type}
                    onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                    className="input-field !py-2"
                  >
                    <option value="all">All Types</option>
                    {uniqueTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-border-light dark:border-border-dark">
                <label className="block text-sm font-medium text-stone-600 dark:text-gray-300 mb-2">Sort By</label>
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
                      className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                        sortBy === option.value
                          ? 'bg-primary-600 text-white shadow-sm'
                          : 'bg-stone-100 dark:bg-gray-700 text-stone-600 dark:text-gray-300 hover:bg-stone-200 dark:hover:bg-gray-600'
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

        {/* Results info */}
        {(searchQuery || activeFilterCount > 0) && (
          <p className="text-sm text-stone-600 dark:text-gray-400 mb-4">
            Showing {filteredAndSortedPlants.length} of {plants.length} plants
          </p>
        )}

        {/* Plant Grid */}
        {plants.length === 0 ? (
          <div className="card px-8 py-16 text-center animate-fade-slide-up">
            <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <Sprout className="w-10 h-10 text-primary-500" />
            </div>

            <h3 className="text-2xl font-serif font-bold text-stone-900 dark:text-gray-100 mb-3">Your garden awaits</h3>
            <p className="text-stone-600 dark:text-gray-400 mb-8 max-w-sm mx-auto leading-relaxed">
              Track every plant, never miss a watering, and get AI-powered health checks — all in one place.
            </p>

            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {[
                { icon: Droplet, label: 'Watering reminders' },
                { icon: Sprout, label: 'AI health checks' },
                { icon: Sun, label: 'Light tracking' },
              ].map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-xs font-medium rounded-full border border-primary-200 dark:border-primary-800"
                >
                  <Icon className="w-3 h-3" />
                  {label}
                </span>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button onClick={() => navigate('/add-plant')} className="btn-primary inline-flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Add Your First Plant
              </button>
              <button onClick={() => navigate('/find-plant')} className="btn-secondary inline-flex items-center gap-2">
                <Sprout className="w-5 h-5" />
                Take our plant quiz
              </button>
            </div>
          </div>
        ) : filteredAndSortedPlants.length === 0 ? (
          <div className="card px-8 py-16 text-center animate-fade-slide-up">
            <div className="w-20 h-20 bg-stone-100 dark:bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-10 h-10 text-stone-300 dark:text-gray-600" />
            </div>
            <h3 className="text-2xl font-serif font-bold text-stone-900 dark:text-gray-100 mb-2">No plants found</h3>
            <p className="text-stone-600 dark:text-gray-400 mb-6">
              No plants match your current search or filters.
            </p>
            <button onClick={clearFilters} className="btn-secondary inline-flex items-center gap-2">
              <X className="w-4 h-4" />
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 stagger-enter">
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
