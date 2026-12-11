import React from 'react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../types';

type NavTabId = 'dashboard' | 'profiles' | 'activity' | 'settings';

interface NavigationBarProps {
  activeTab?: NavTabId;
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
  const { screen, navigate, activities, mayaRequestStatus, childProfiles } = useApp();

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
    (Boolean(childProfiles.Maya) && mayaRequestStatus === 'pending' ? 1 : 0);

  const handleSelect = (tabId: NavTabId) => {
    if (tabId === screen) return;
    navigate(tabId as ScreenId, 'none');
  };

  return (
    <nav
      id="bottomNav"
      aria-label="Primary Navigation"
      className="sticky bottom-0 w-full z-40 pb-safe bg-[#FFFAFA] rounded-t-3xl border-t-2 border-white shadow-[0_-6px_20px_rgba(143,106,112,0.12)] shrink-0"
    >
      <div className="max-w-5xl mx-auto flex justify-around sm:justify-center sm:gap-6 md:gap-10 items-center h-[66px] px-3 sm:px-6">
        {NAV_ITEMS.map((item) => {
          const isActive = resolvedActive === item.id;
          const showBadge = item.id === 'activity' && pendingCount > 0;

          const inner = (
            <>
              <span
                className={`relative flex items-center justify-center px-4 py-1 rounded-2xl transition-all ${
                  isActive
                    ? 'clay-rose text-[#4A4A4A]'
                    : 'text-[#665E60] group-hover:bg-[#FBEAE6] group-hover:text-[#4A4A4A]'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[21px]"
                  style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  {item.icon}
                </span>
                {showBadge && (
                  <span
                    className="absolute top-0.5 right-2 w-2.5 h-2.5 rounded-full bg-[#7E414E] ring-2 ring-[#FFF5F5]"
                    aria-label={`${pendingCount} waiting for approval`}
                  />
                )}
              </span>
              <span
                className={`text-xs tracking-tight leading-none mt-1 ${
                  isActive
                    ? 'text-[#4A4A4A] font-bold'
                    : 'text-[#665E60] font-medium group-hover:text-[#4A4A4A]'
                }`}
              >
                {item.label}
              </span>
            </>
          );

          const sharedClass =
            'nav-tab group flex flex-col items-center justify-center min-w-[64px] sm:min-w-[84px] min-h-[50px] rounded-2xl transition-transform active:scale-95 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A4A4A]';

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
