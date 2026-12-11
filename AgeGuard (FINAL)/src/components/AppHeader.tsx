import React, { useState } from 'react';
import { ASSETS } from '../assets';
import { useApp } from '../context/AppContext';
import { AgeGuardLogo } from './AgeGuardLogo';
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
  showProfileButton?: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title = 'AgeGuard',
  subtitle,
  backButton,
  profileButtonId,
  rightSlot,
  showNotifications = true,
  showProfileButton = true,
}) => {
  const {
    screen,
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

  const hasMayaRequest = Boolean(childProfiles.Maya) && mayaRequestStatus === 'pending';
  const recentBlocked = activities.find((a) => a.status === 'blocked');
  const firstPendingActivity = activities.find((a) => a.status === 'pending');
  const pendingActivitiesCount = activities.filter((a) => a.status === 'pending').length;
  const hasAnyAlert = hasMayaRequest || Boolean(recentBlocked) || pendingActivitiesCount > 0;
  const unreadAlerts = !notificationsRead && hasAnyAlert;

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#FFF4F8]/95 backdrop-blur-md pt-safe border-b-2 border-[#F7BFD4] shadow-[0_4px_14px_rgba(216,38,118,0.08)] shrink-0">
        <div className="max-w-5xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {backButton && (
              <button
                id={backButton.id}
                type="button"
                aria-label={backButton.ariaLabel}
                onClick={backButton.onClick}
                className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-2xl clay-peach text-[#2E1622] hover:brightness-98 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (screen === 'initial-child-setup' || screen === 'initial-child-pairing') {
                  return;
                }
                navigate(isAuthenticated ? 'dashboard' : 'login', 'none');
              }}
              className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer focus:outline-none"
            >
              <div className="w-9 h-9 rounded-2xl clay-peach flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                <AgeGuardLogo variant="icon" tone="primary" size={24} />
              </div>
              <div className="min-w-0">
                <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#2E1622] block truncate leading-tight">
                  {title}
                </span>
                {subtitle && (
                  <span className="text-[11px] text-[#C21E64] font-semibold tracking-wider uppercase block truncate leading-tight">
                    {subtitle}
                  </span>
                )}
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {rightSlot}

            {showNotifications && isAuthenticated && (
              <button
                id="header-notif-btn"
                type="button"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-2xl clay-subtle text-[#2E1622] hover:bg-[#FFE0EC] active:scale-95 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">notifications</span>
                {unreadAlerts && (
                  <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#C21E64] ring-2 ring-[#FFF4F8]" />
                )}
              </button>
            )}

            {showProfileButton && isAuthenticated && (
              <button
                id={profileButtonId}
                type="button"
                onClick={() => navigate('settings', 'none')}
                aria-label={`Parent account: ${guardianAccount.name}`}
                title={`${guardianAccount.name} · Parent Settings`}
                className="flex items-center gap-2 pl-1 pr-1.5 sm:pr-3 py-1 min-h-[42px] rounded-full clay-peach hover:brightness-98 active:scale-95 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D82676]"
              >
                <div className="relative shrink-0">
                  <SafeImage
                    src={ASSETS.sarahAvatar}
                    alt={guardianAccount.name}
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-white"
                    fallbackInitials={guardianInitials || 'AG'}
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#FFE0EC] bg-[#D82676]" />
                </div>
                <span className="text-[13px] font-semibold text-[#2E1622] hidden sm:inline whitespace-nowrap">
                  {guardianFirstName}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {notifOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-[#2E1622]/20 backdrop-blur-[1px]"
            onClick={() => setNotifOpen(false)}
            aria-hidden="true"
          />
          <div
            id="notifDrawer"
            className="fixed top-[calc(4.25rem+env(safe-area-inset-top))] right-4 left-4 sm:left-auto sm:right-6 sm:w-88 max-w-sm z-50"
          >
            <div className="bg-[#FFF4F8] clay-card rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#F7BFD4] pb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-[#2E1622]">
                    notifications_active
                  </span>
                  <h4 className="text-sm font-bold text-[#2E1622]">Parent Alerts</h4>
                </div>
                {hasAnyAlert && (
                  <button
                    id="markAllReadBtn"
                    type="button"
                    onClick={() => {
                      setNotificationsRead(true);
                      setNotifOpen(false);
                      showToast('All alerts marked as read', 'done_all', 'success');
                    }}
                    className="text-xs font-semibold text-[#C21E64] hover:underline px-2 py-1 cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="space-y-2 text-[#2E1622]">
                {!hasAnyAlert ? (
                  <div className="py-4 px-2 text-center">
                    <span className="material-symbols-outlined text-[24px] text-[#2E1622]">
                      check_circle
                    </span>
                    <p className="text-sm font-bold text-[#2E1622] mt-1">
                      You&apos;re all caught up
                    </p>
                    <p className="text-xs text-[#755364] mt-0.5">
                      No new permission requests or blocked alerts right now.
                    </p>
                  </div>
                ) : (
                  <>
                    {hasMayaRequest && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          setSelectedChild('Maya');
                          navigate('dashboard', 'none');
                        }}
                        className="w-full text-left p-3 rounded-2xl clay-peach flex items-start gap-2.5 transition-transform active:scale-[0.98] cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px] text-[#C21E64] shrink-0 mt-0.5">
                          notification_important
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#2E1622] leading-tight">
                            Waiting for your approval
                          </p>
                          <p className="text-xs text-[#755364] mt-0.5 truncate">
                            {childProfiles.Maya?.name.split(' ')[0] || 'Maya'} asked to watch &quot;Cosmic
                            Crafting&quot;
                          </p>
                        </div>
                      </button>
                    )}

                    {firstPendingActivity && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('activity', 'none');
                        }}
                        className="w-full text-left p-3 rounded-2xl bg-[#FFE6F0] border border-white flex items-start gap-2.5 transition-transform active:scale-[0.98] cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px] text-[#2E1622] shrink-0 mt-0.5">
                          pending_actions
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#2E1622] leading-tight truncate">
                            {firstPendingActivity.childName}: {firstPendingActivity.title}
                          </p>
                          <p className="text-xs text-[#755364] mt-0.5 truncate">
                            {pendingActivitiesCount}{' '}
                            {pendingActivitiesCount === 1
                              ? 'activity request waiting'
                              : 'activity requests waiting'}{' '}
                            · Tap to review
                          </p>
                        </div>
                      </button>
                    )}

                    {recentBlocked && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('activity', 'none');
                        }}
                        className="w-full text-left p-3 rounded-2xl bg-[#FFD8E6] border border-white flex items-start gap-2.5 transition-transform active:scale-[0.98] cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px] text-[#A61244] shrink-0 mt-0.5">
                          shield
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#2E1622] leading-tight truncate">
                            Blocked: {recentBlocked.title}
                          </p>
                          <p className="text-xs text-[#755364] mt-0.5 truncate">
                            {recentBlocked.childName} · {recentBlocked.timestamp}
                          </p>
                        </div>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};
