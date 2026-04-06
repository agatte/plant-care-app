import { useNavigate } from 'react-router-dom';
import { Plus, Droplet, Search, X, Sprout, Sun } from 'lucide-react';
import PlantCard from './PlantCard';

const PlantGrid = ({ plants, filteredAndSortedPlants, searchQuery: _searchQuery, activeFilterCount: _activeFilterCount, clearFilters, onUpdate }) => {
  const navigate = useNavigate();

  if (plants.length === 0) {
    return (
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
    );
  }

  if (filteredAndSortedPlants.length === 0) {
    return (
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
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 stagger-enter">
      {filteredAndSortedPlants.map((plant) => (
        <PlantCard key={plant.id} plant={plant} onUpdate={onUpdate} />
      ))}
    </div>
  );
};

export default PlantGrid;
