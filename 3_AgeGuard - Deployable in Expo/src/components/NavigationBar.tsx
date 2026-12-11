import React from 'react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../types';

type NavTabId = 'dashboard' | 'profiles' | 'activity' | 'settings';

interface NavigationBarProps {
  activeTab?: NavTabId;
  /**
   * 'anchor' renders <a data-path="..."> (used by Activity & Settings per Prototype Spec)
   * 'button' renders <button data-path="..." data-tab="..."> (used by Dashboard, Profiles, etc.)
   */
  elementType?: 'anchor' | 'button';
}

const NAV_ITEMS: Array<{
  id: NavTabId;
  label: string;
  icon: string;
}> = [
  { id: 'dashboard', label: 'Home', icon: 'home' },
  { id: 'profiles', label: 'Children', icon: 'family_restroom' },
  { id: 'activity', label: 'Activity', icon: 'history' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export const NavigationBar: React.FC<NavigationBarProps> = ({
  activeTab,
  elementType = 'button',
}) => {
  const { screen, navigate, activities, mayaRequestStatus } = useApp();

  const resolvedActive: NavTabId | null =
    activeTab ||
    (screen === 'dashboard' ||
    screen === 'profiles' ||
    screen === 'activity' ||
    screen === 'settings'
      ? screen
      : screen === 'content-warning'
      ? 'activity'
      : null);

  const pendingCount =
    activities.filter((a) => a.status === 'pending').length +
    (mayaRequestStatus === 'pending' ? 1 : 0);

  const handleSelect = (tabId: NavTabId) => {
    if (tabId === screen) return;
    navigate(tabId as ScreenId, 'none');
  };

  return (
    <nav
      id="bottomNav"
      aria-label="Primary Navigation"
      className="sticky bottom-0 w-full z-40 pb-safe bg-white/95 backdrop-blur-xl border-t border-surface-container shadow-[0_-2px_14px_rgba(11,25,44,0.06)] shrink-0"
    >
      <div className="max-w-5xl mx-auto flex justify-around sm:justify-center sm:gap-6 md:gap-10 items-center h-16 px-2 sm:px-6">
        {NAV_ITEMS.map((item) => {
          const isActive = resolvedActive === item.id;
          const showBadge = item.id === 'activity' && pendingCount > 0;

          const inner = (
            <>
              <span
                className={`relative flex items-center justify-center px-3.5 py-1 rounded-full transition-all ${
                  isActive
                    ? 'bg-teal-50 text-on-tertiary-container'
                    : 'text-on-surface-variant group-hover:bg-surface-container'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[22px]"
                  style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  {item.icon}
                </span>
                {showBadge && (
                  <span
                    className="absolute top-0.5 right-2 w-2.5 h-2.5 rounded-full bg-error ring-2 ring-white"
                    aria-label={`${pendingCount} waiting for approval`}
                  />
                )}
              </span>
              <span
                className={`text-[11px] sm:text-xs tracking-tight leading-none mt-0.5 ${
                  isActive
                    ? 'text-primary-container font-bold'
                    : 'text-on-surface-variant font-medium group-hover:text-on-surface'
                }`}
              >
                {item.label}
              </span>
            </>
          );

          const sharedClass =
            'nav-tab group flex flex-col items-center justify-center min-w-[64px] sm:min-w-[84px] min-h-[46px] rounded-xl transition-colors cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary';

          if (elementType === 'anchor') {
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                data-path={item.id}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelect(item.id);
                }}
                className={sharedClass}
              >
                {inner}
              </a>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              data-path={item.id}
              data-tab={item.id}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleSelect(item.id)}
              className={sharedClass}
            >
              {inner}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
