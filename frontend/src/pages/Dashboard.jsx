import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../utils/api';
import useGardenReturn from '../utils/useGardenReturn';
import { daysUntil } from '../utils/plantHelpers';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import EmailVerificationBanner from '../components/EmailVerificationBanner';
import NotificationSettings from '../components/NotificationSettings';
import DashboardHeader from '../components/DashboardHeader';
import GardenStats from '../components/GardenStats';
import SearchFilterBar from '../components/SearchFilterBar';
import PlantGrid from '../components/PlantGrid';
import notificationService from '../utils/notificationService';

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

  const [fetchError, setFetchError] = useState(false);
  const { healthy, needsAttention, unchecked, needsWatering } = plants.reduce((stats, plant) => {
    const due = daysUntil(plant.nextWateringDate);
    if (due != null && due <= 0) stats.needsWatering++;
    const status = plant.healthChecks?.[0]?.status;
    if (status === 'Healthy') stats.healthy++;
    else if (['Needs Attention', 'Critical'].includes(status)) stats.needsAttention++;
    else stats.unchecked++;
    return stats;
  }, { healthy: 0, needsAttention: 0, unchecked: 0, needsWatering: 0 });
  const stats = { total: plants.length, healthy, needsAttention, unchecked, needsWatering };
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

  const latestLoad = useRef(0);
  const fetchPlants = async () => {
    const request = ++latestLoad.current;
    try {
      const response = await api.get('/plants');
      if (request !== latestLoad.current) return;
      const plantsData = response.data;

      if (!Array.isArray(plantsData)) throw new Error('Invalid garden response');
      setPlants(plantsData);
      setFetchError(false);
    } catch {
      if (request === latestLoad.current) setFetchError(true);
    } finally {
      if (request === latestLoad.current) setLoading(false);
    }
  };

  useGardenReturn(fetchPlants);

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
        const days = daysUntil(plant.nextWateringDate);
        if (days === null) return false;
        if (filters.status === 'overdue') return days < 0;
        if (filters.status === 'today') return days === 0;
        if (filters.status === 'upcoming') return days > 0;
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
          return daysUntil(a.nextWateringDate) - daysUntil(b.nextWateringDate);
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

      <DashboardHeader
        user={user}
        isDarkMode={isDarkMode}
        toggleDarkMode={toggleDarkMode}
        showSettings={showSettings}
        setShowSettings={setShowSettings}
        showUserMenu={showUserMenu}
        setShowUserMenu={setShowUserMenu}
        logout={logout}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showSettings && (
          <div className="mb-6 animate-fade-slide-up">
            <NotificationSettings />
          </div>
        )}

        {fetchError && (
          <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 text-sm text-red-700 dark:text-red-300" role="alert">
            <p>Could not load your garden.{plants.length > 0 ? ' Showing the last list. Dates may be out of date.' : ''}</p>
            <button type="button" className="btn-secondary" onClick={fetchPlants}>Retry</button>
          </div>
        )}
        {(!fetchError || plants.length > 0) && <>
        <GardenStats stats={stats} onRefresh={fetchPlants} />

        <SearchFilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filters={filters}
          setFilters={setFilters}
          sortBy={sortBy}
          setSortBy={setSortBy}
          showFilters={showFilters}
          setShowFilters={setShowFilters}
          activeFilterCount={activeFilterCount}
          clearFilters={clearFilters}
          uniqueLocations={uniqueLocations}
          uniqueLightLevels={uniqueLightLevels}
          uniqueTypes={uniqueTypes}
        />

        {(searchQuery || activeFilterCount > 0) && (
          <p className="text-sm text-stone-600 dark:text-gray-400 mb-4">
            Showing {filteredAndSortedPlants.length} of {plants.length} plants
          </p>
        )}

        <PlantGrid
          plants={plants}
          filteredAndSortedPlants={filteredAndSortedPlants}
          searchQuery={searchQuery}
          activeFilterCount={activeFilterCount}
          clearFilters={clearFilters}
          onUpdate={fetchPlants}
        />
        </>}
      </main>
    </div>
  );
};

export default Dashboard;
