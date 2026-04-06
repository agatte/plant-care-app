import { Leaf, Moon, Sun, Settings, ChevronDown } from 'lucide-react';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const DashboardHeader = ({ user, isDarkMode, toggleDarkMode, showSettings, setShowSettings, showUserMenu, setShowUserMenu, logout }) => {
  return (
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
  );
};

export default DashboardHeader;
