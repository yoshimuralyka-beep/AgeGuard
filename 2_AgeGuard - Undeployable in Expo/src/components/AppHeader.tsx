import React, { useState } from 'react';
import { ASSETS } from '../assets';
import { useApp } from '../context/AppContext';
import { SafeImage } from './SafeImage';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  backButton?: {
    id: string;
    ariaLabel: string;
    onClick: () => void;
  };
  profileButtonId?: string;
  rightSlot?: React.ReactNode;
  showNotifications?: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title = 'AgeGuard',
  subtitle,
  backButton,
  profileButtonId,
  rightSlot,
  showNotifications = true,
}) => {
  const {
    navigate,
    guardianAccount,
    isAuthenticated,
    notificationsRead,
    setNotificationsRead,
    mayaRequestStatus,
    childProfiles,
    setSelectedChild,
    activities,
    showToast,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);

  const guardianFirstName = guardianAccount.name.split(' ')[0];
  const guardianInitials = guardianAccount.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const unreadAlerts = !notificationsRead && (mayaRequestStatus === 'pending' || activities.some((a) => a.status === 'blocked'));
  const recentBlocked = activities.find((a) => a.status === 'blocked');

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#0b192c]/95 backdrop-blur-xl pt-safe shadow-[0_1px_8px_rgba(0,0,0,0.12)] border-b border-white/10 shrink-0">
        <div className="max-w-5xl mx-auto h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Optional Back Button + Brand Mark + Title */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            {backButton && (
              <button
                id={backButton.id}
                type="button"
                aria-label={backButton.ariaLabel}
                onClick={backButton.onClick}
                className="w-10 h-10 sm:w-11 sm:h-11 -ml-1.5 flex items-center justify-center rounded-full text-white/90 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[21px]">arrow_back</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('dashboard', 'none')}
              className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer focus:outline-none"
            >
              <SafeImage
                src={ASSETS.logo}
                alt="AgeGuard Logo"
                className="h-8 w-8 rounded-lg object-cover shrink-0 ring-1 ring-white/15 group-hover:ring-teal-400/50 transition-all"
                fallbackInitials="AG"
              />
              <div className="min-w-0">
                <span className="font-display font-bold text-sm sm:text-base tracking-tight text-white block truncate leading-tight">
                  {title}
                </span>
                {subtitle && (
                  <span className="text-[10px] text-teal-300/90 font-semibold tracking-wider uppercase block truncate leading-tight">
                    {subtitle}
                  </span>
                )}
              </div>
            </button>
          </div>

          {/* Right: Custom Slot + Notifications + Guardian Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {rightSlot}

            {showNotifications && (
              <button
                id="header-notif-btn"
                type="button"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-full text-white/85 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[21px]">notifications</span>
                {unreadAlerts && (
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-teal-400 ring-2 ring-[#0b192c]" />
                )}
              </button>
            )}

            <button
              id={profileButtonId}
              type="button"
              onClick={() => navigate('login', 'push')}
              aria-label={`Parent account: ${guardianAccount.name}`}
              title={
                isAuthenticated
                  ? `${guardianAccount.name} · Your parent account is verified`
                  : 'Sign in to your parent account'
              }
              className="flex items-center gap-2 pl-1 pr-1.5 sm:pr-2.5 py-1 min-h-[42px] rounded-full hover:bg-white/10 active:scale-95 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
            >
              <div className="relative shrink-0">
                <SafeImage
                  src={ASSETS.sarahAvatar}
                  alt={guardianAccount.name}
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-white/25"
                  fallbackInitials={guardianInitials || 'SJ'}
                />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#0b192c] ${
                    isAuthenticated ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
              </div>
              <span className="text-xs font-semibold text-white hidden sm:inline whitespace-nowrap">
                {guardianFirstName}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Unified Alerts Popover */}
      {notifOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setNotifOpen(false)}
            aria-hidden="true"
          />
          <div
            id="notifDrawer"
            className="fixed top-[calc(4rem+env(safe-area-inset-top))] right-3 left-3 sm:left-auto sm:right-6 sm:w-88 max-w-sm z-50"
          >
            <div className="bg-surface-container-lowest rounded-2xl shadow-2xl border border-surface-container p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-surface-container pb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-secondary">
                    notifications_active
                  </span>
                  <h4 className="text-xs font-bold text-on-surface">Parent Alerts</h4>
                </div>
                <button
                  id="markAllReadBtn"
                  type="button"
                  onClick={() => {
                    setNotificationsRead(true);
                    setNotifOpen(false);
                    showToast('All alerts marked as read', 'done_all', 'success');
                  }}
                  className="text-xs font-semibold text-secondary hover:underline px-2 py-1 cursor-pointer"
                >
                  Mark all read
                </button>
              </div>

              <div className="space-y-2 text-on-surface">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    setSelectedChild('Maya');
                    navigate('dashboard', 'none');
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container flex items-start gap-2.5 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px] text-error shrink-0 mt-0.5">
                    notification_important
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-on-surface leading-tight">
                      Waiting for your approval
                    </p>
                    <p className="text-[11px] text-on-surface-variant mt-0.5 truncate">
                      {childProfiles.Maya?.name.split(' ')[0] || 'Maya'} asked to watch &quot;Cosmic
                      Crafting&quot;
                    </p>
                  </div>
                </button>

                {recentBlocked && (
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('activity', 'none');
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-surface-container flex items-start gap-2.5 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-on-tertiary-container shrink-0 mt-0.5">
                      shield
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-on-surface leading-tight truncate">
                        Blocked: {recentBlocked.title}
                      </p>
                      <p className="text-[11px] text-on-surface-variant mt-0.5 truncate">
                        {recentBlocked.childName} · {recentBlocked.timestamp}
                      </p>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};
