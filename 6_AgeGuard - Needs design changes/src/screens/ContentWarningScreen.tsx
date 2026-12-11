import React, { useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { NavigationBar } from '../components/NavigationBar';
import { useApp } from '../context/AppContext';

type CriteriaModalType = 'classification' | 'age-requirement' | 'horizon-mode' | null;

export const ContentWarningScreen: React.FC = () => {
  const {
    navigate,
    guardianAccount,
    childProfiles,
    selectedChild,
    pushActivity,
    setNotificationsRead,
    showToast,
  } = useApp();
  const [requestState, setRequestState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [activeModal, setActiveModal] = useState<CriteriaModalType>(null);

  const guardianFirst = guardianAccount.name.split(' ')[0];
  const targetChild =
    childProfiles[selectedChild] ||
    childProfiles.Leo ||
    Object.values(childProfiles)[0];

  const handleRequestApproval = () => {
    if (requestState !== 'idle') return;
    setRequestState('sending');
    window.setTimeout(() => {
      pushActivity({
        title: 'social-stream-app.io (Discord Invite)',
        category: 'Child Permission Request',
        childId: targetChild?.id || 'Family',
        childName: targetChild ? targetChild.name.split(' ')[0] : 'Child',
        status: 'pending',
        icon: 'public_off',
        metaRight: 'Waiting for approval',
      });
      setNotificationsRead(false);
      setRequestState('sent');
      showToast(
        `Sent a permission request to ${guardianFirst}’s Home screen`,
        'mark_email_read',
        'success'
      );
    }, 550);
  };

  const criteriaContent = {
    classification: {
      title: 'Why This Site Is Restricted',
      icon: 'groups',
      summary: 'This website or app has open public chat and videos from strangers.',
      bullets: [
        'People outside the family can send messages here',
        'Videos and posts are not checked for kids before showing up',
        'Trackers on this site collect browsing information',
      ],
      note: `${guardianFirst} can still allow this site with one tap if you trust it.`,
    },
    'age-requirement': {
      title: 'Age Guidance (16+)',
      icon: 'verified_user',
      summary: 'Intended for ages 16 and above based on app store and safety ratings.',
      bullets: [
        'Includes mature topics and open public chat rooms',
        'Meant for older teens or adults rather than younger kids',
      ],
      note: 'This profile currently blocks apps and websites meant for ages 16 and above.',
    },
    'horizon-mode': {
      title: 'Study & Evening Rules',
      icon: 'family_restroom',
      summary: `${guardianFirst} turned on quiet hours for schoolwork and bedtime.`,
      bullets: [
        'Runs on weekday afternoons and evenings (Mon–Fri, 3:30 PM – 8:30 PM)',
        'Keeps homework and school websites working',
        'Pauses entertainment and social media apps until homework is done',
      ],
      note: `${guardianFirst} can give a 30-minute break anytime from the Child Settings page.`,
    },
  };

  const modalData = activeModal ? criteriaContent[activeModal] : null;

  return (
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      {/* Unified Top Sticky Header */}
      <AppHeader
        title="Safety Notice"
        subtitle="Blocked Content"
        backButton={{
          id: 'nav-back-btn',
          ariaLabel: 'Back to Activity History',
          onClick: () => navigate('activity', 'push_back'),
        }}
      />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col w-full bg-surface">
        <div className="flex flex-col w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-lg mx-auto my-auto">
          {/* Shield Emblem */}
          <div className="flex flex-col items-center justify-center pt-2 pb-4 text-center">
            <div className="relative flex items-center justify-center w-24 h-24 mb-4 rounded-full bg-[#FCEEED] border-2 border-[#EBC2C0] text-[#C4514B] shadow-sm">
              <span
                className="material-symbols-outlined text-[48px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                shield
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F1ECF8] border border-[#D5C8EB] text-[#5E4B80] text-xs font-bold mb-3">
              <span className="material-symbols-outlined text-[15px]">lock</span>
              <span>Waiting for Parent Approval</span>
            </div>

            <h2 className="font-display text-2xl font-bold text-on-surface tracking-tight mb-2 text-balance">
              Your child cannot access this content yet
            </h2>
            <p className="text-sm text-on-surface-variant max-w-sm leading-relaxed">
              This website or app is intended for ages 16 and above, or has not been approved yet.
            </p>
          </div>

          {/* Blocked Target Info Card */}
          <div className="w-full mt-2 bg-surface-container-lowest rounded-2xl p-4 shadow-sm border border-surface-container/70">
            <div className="flex items-start gap-3 pb-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#FCEEED] flex items-center justify-center shrink-0 text-[#C4514B]">
                <span className="material-symbols-outlined text-[26px]">public_off</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-on-surface truncate">
                    social-stream-app.io
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-on-error-container bg-error-container px-2.5 py-0.5 rounded-md">
                    <span className="material-symbols-outlined text-[13px]">block</span>
                    Blocked
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant truncate mt-0.5">
                  Discord Web Invite · Open Chat &amp; Video Site
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 bg-surface-container-low rounded-xl p-2.5">
              <button
                type="button"
                onClick={() => setActiveModal('classification')}
                className="flex flex-col text-left p-2.5 rounded-lg hover:bg-surface-container transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-bold text-on-surface-variant">
                    What kind of site?
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-[#5E4B80]">
                    info
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="material-symbols-outlined text-[16px] text-[#5E4B80]">
                    groups
                  </span>
                  <span className="text-xs font-semibold text-on-surface truncate">
                    Open Social Chat
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('age-requirement')}
                className="flex flex-col text-left p-2.5 rounded-lg hover:bg-surface-container transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-bold text-on-surface-variant">
                    Age guidance
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-[#5E4B80]">
                    info
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="material-symbols-outlined text-[16px] text-[#5E4B80]">
                    verified_user
                  </span>
                  <span className="text-xs font-semibold text-on-surface">
                    Ages 16 and above
                  </span>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveModal('horizon-mode')}
              className="w-full text-left flex items-center justify-between gap-2.5 mt-3 p-3 rounded-xl bg-surface-container-low border border-outline-variant hover:bg-surface-container transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-[19px] text-[#5E4B80] shrink-0">
                  family_restroom
                </span>
                <p className="text-xs text-on-surface-variant leading-snug">
                  {guardianFirst} turned on{' '}
                  <strong className="text-on-surface underline decoration-[#B8A6D9]/80">
                    Study &amp; Evening Rules
                  </strong>{' '}
                  during homework hours. Tap to learn more.
                </p>
              </div>
              <span className="material-symbols-outlined text-[18px] text-[#5E4B80] shrink-0">
                chevron_right
              </span>
            </button>
          </div>

          {/* Interactive Action Buttons */}
          <div className="w-full flex flex-col gap-3 mt-6">
            <button
              id="request-button"
              type="button"
              disabled={requestState !== 'idle'}
              onClick={handleRequestApproval}
              className={`w-full min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                requestState === 'sent'
                  ? 'bg-[#F0F4EC] border border-[#CFD9C5] text-[#485E3B] shadow-none cursor-default'
                  : 'bg-primary-container hover:bg-inverse-surface active:scale-[0.99] text-on-primary shadow-sm'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  requestState === 'sending' ? 'animate-spin' : ''
                }`}
              >
                {requestState === 'sending'
                  ? 'sync'
                  : requestState === 'sent'
                  ? 'check_circle'
                  : 'send_to_mobile'}
              </span>
              <span>
                {requestState === 'sending'
                  ? `Sending note to ${guardianFirst}...`
                  : requestState === 'sent'
                  ? `Permission Request Sent to ${guardianFirst}`
                  : `Ask ${guardianFirst} for Approval`}
              </span>
            </button>

            <button
              id="safe-retreat-btn"
              type="button"
              onClick={() => {
                showToast('Returned safely to your Home screen', 'verified_user');
                navigate('dashboard', 'push_back');
              }}
              className="w-full min-h-[48px] px-5 py-3 bg-surface-container hover:bg-surface-container-high active:scale-[0.99] text-on-secondary-container rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              <span>Go Back to Home</span>
            </button>
          </div>

          {/* Sent State Confirmation Banner */}
          {requestState === 'sent' && (
            <div className="w-full mt-4 p-4 rounded-2xl bg-[#F0F4EC] border border-[#CFD9C5] text-on-surface shadow-sm">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[#485E3B] text-[24px] mt-0.5">
                  mark_email_read
                </span>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-[#35472B]">
                    Request Sent to {guardianFirst}
                  </h3>
                  <p className="text-xs text-[#485E3B] mt-1 leading-relaxed">
                    {guardianFirst} can now review and allow or keep this site blocked from the
                    Home screen.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Simple Privacy Reassurance Footer */}
          <div className="mt-8 mb-4 text-center flex flex-col items-center gap-1">
            <div className="flex items-center gap-1.5 text-on-surface-variant text-xs font-semibold">
              <span className="material-symbols-outlined text-[15px]">lock</span>
              <span>AgeGuard Family Protection</span>
            </div>
            <p className="text-xs text-on-surface-variant/80">
              Your child&apos;s activity stays private to parents only.
            </p>
          </div>
        </div>
      </main>

      {/* Plain-Language Criteria Modal */}
      {modalData && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
          className="fixed inset-0 z-50 bg-[#382A45]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-surface-container-lowest w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 shadow-xl border border-surface-variant/60">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container">
                  <span className="material-symbols-outlined text-[18px]">{modalData.icon}</span>
                </div>
                <h3 className="font-display text-base font-bold text-on-surface">
                  {modalData.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close popup"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="py-4 text-xs sm:text-sm text-on-surface-variant space-y-3">
              <p className="text-on-surface font-medium">{modalData.summary}</p>
              <ul className="list-disc list-inside space-y-1.5 leading-relaxed text-xs">
                {modalData.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <div className="p-3 rounded-xl bg-surface-container text-xs text-on-surface-variant">
                {modalData.note}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="w-full py-2.5 min-h-[44px] rounded-xl bg-primary-container text-on-primary text-xs font-semibold cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Unified Bottom Sticky Navigation Bar */}
      <NavigationBar activeTab="activity" elementType="button" />
    </div>
  );
};
