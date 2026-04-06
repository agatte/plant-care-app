import { useNavigate } from 'react-router-dom';
import { Search, X, SlidersHorizontal, Sprout, Plus } from 'lucide-react';

const SearchFilterBar = ({
  searchQuery, setSearchQuery,
  filters, setFilters,
  sortBy, setSortBy,
  showFilters, setShowFilters,
  activeFilterCount, clearFilters,
  uniqueLocations, uniqueLightLevels, uniqueTypes,
}) => {
  const navigate = useNavigate();

  return (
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
  );
};

export default SearchFilterBar;
