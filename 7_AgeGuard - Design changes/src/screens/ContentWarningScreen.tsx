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
      <main className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col w-full bg-[#FFF5F5]">
        <div className="flex flex-col w-full px-5 sm:px-6 py-6 sm:py-8 max-w-lg mx-auto my-auto">
          {/* Shield Emblem */}
          <div className="flex flex-col items-center justify-center pt-2 pb-4 text-center">
            <div className="relative flex items-center justify-center w-24 h-24 mb-4 rounded-full bg-[#F4DCE1] border-2 border-[#FFFFFF] border-b-[3.5px] border-b-[#C28F99] text-[#66333D] shadow-md">
              <span
                className="material-symbols-outlined text-[46px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                shield
              </span>
            </div>

            <div className="clay-peach inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[#4A4A4A] text-xs font-bold mb-3">
              <span className="material-symbols-outlined text-[15px]">lock</span>
              <span>Waiting for Parent Approval</span>
            </div>

            <h2 className="font-display text-2xl font-bold text-[#4A4A4A] tracking-tight mb-2 text-balance">
              Your child cannot access this content yet
            </h2>
            <p className="text-sm text-[#665E60] max-w-sm leading-relaxed">
              Intended for ages 16+ or not yet approved by {guardianFirst}.
            </p>
          </div>

          {/* Blocked Target Info Card */}
          <div className="clay-card w-full mt-2 rounded-3xl p-5 space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F4DCE1] border border-[#E2B4BD] flex items-center justify-center shrink-0 text-[#66333D]">
                <span className="material-symbols-outlined text-[26px]">public_off</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#4A4A4A] truncate">
                    social-stream-app.io
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#66333D] bg-[#F4DCE1] border border-[#E2B4BD] px-2.5 py-0.5 rounded-full">
                    <span className="material-symbols-outlined text-[13px]">block</span>
                    Blocked
                  </span>
                </div>
                <p className="text-xs text-[#665E60] truncate mt-0.5">
                  Discord Web Invite · Open Chat &amp; Video Site
                </p>
              </div>
            </div>

            <div className="clay-subtle grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 rounded-2xl p-2.5">
              <button
                type="button"
                onClick={() => setActiveModal('classification')}
                className="flex flex-col text-left p-2.5 rounded-xl hover:bg-[#F7D6D0]/60 transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-bold text-[#665E60]">
                    Site type
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-[#7E414E]">
                    info
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="material-symbols-outlined text-[16px] text-[#4A4A4A]">
                    groups
                  </span>
                  <span className="text-xs font-semibold text-[#4A4A4A] truncate">
                    Open Social Chat
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('age-requirement')}
                className="flex flex-col text-left p-2.5 rounded-xl hover:bg-[#F7D6D0]/60 transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-bold text-[#665E60]">
                    Age guidance
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-[#7E414E]">
                    info
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="material-symbols-outlined text-[16px] text-[#4A4A4A]">
                    verified_user
                  </span>
                  <span className="text-xs font-semibold text-[#4A4A4A]">
                    Ages 16+
                  </span>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveModal('horizon-mode')}
              className="clay-peach w-full text-left flex items-center justify-between gap-2.5 p-3 rounded-2xl transition-transform active:scale-[0.99] cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-[19px] text-[#4A4A4A] shrink-0">
                  family_restroom
                </span>
                <p className="text-xs text-[#665E60] leading-snug">
                  {guardianFirst} enabled{' '}
                  <strong className="text-[#4A4A4A] underline decoration-[#C98F9B]">
                    Study &amp; Evening Rules
                  </strong>
                  . Tap for details.
                </p>
              </div>
              <span className="material-symbols-outlined text-[18px] text-[#4A4A4A] shrink-0">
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
              className={`w-full min-h-[50px] px-5 py-3 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                requestState === 'sent'
                  ? 'clay-peach text-[#4A4A4A] cursor-default'
                  : 'clay-charcoal hover:bg-[#363636] active:scale-[0.99] text-[#FFF5F5] cursor-pointer'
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
              className="clay-card w-full min-h-[48px] px-5 py-3 hover:bg-[#FBEAE6] active:scale-[0.99] text-[#4A4A4A] rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              <span>Go Back to Home</span>
            </button>
          </div>

          {/* Sent State Confirmation Banner */}
          {requestState === 'sent' && (
            <div className="clay-peach w-full mt-4 p-4 rounded-2xl text-[#4A4A4A]">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[#4A4A4A] text-[24px] mt-0.5">
                  mark_email_read
                </span>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-[#4A4A4A]">
                    Request Sent to {guardianFirst}
                  </h3>
                  <p className="text-xs text-[#665E60] mt-1 leading-relaxed">
                    {guardianFirst} can now review and allow or keep this site blocked from the
                    Home screen.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Simple Privacy Reassurance Footer */}
          <div className="mt-8 mb-4 text-center flex flex-col items-center gap-1">
            <div className="flex items-center gap-1.5 text-[#665E60] text-xs font-semibold">
              <span className="material-symbols-outlined text-[15px]">lock</span>
              <span>AgeGuard Family Protection</span>
            </div>
            <p className="text-xs text-[#766D70]">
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
          className="fixed inset-0 z-50 bg-[#4A4A4A]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="clay-card bg-[#FFF5F5] w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#EED3CE]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#F7D6D0] flex items-center justify-center text-[#4A4A4A]">
                  <span className="material-symbols-outlined text-[18px]">{modalData.icon}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#4A4A4A]">
                  {modalData.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close popup"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#665E60] hover:bg-[#F7D6D0] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="py-4 text-xs sm:text-sm text-[#665E60] space-y-3">
              <p className="text-[#4A4A4A] font-medium">{modalData.summary}</p>
              <ul className="list-disc list-inside space-y-1.5 leading-relaxed text-xs">
                {modalData.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <div className="clay-subtle p-3 rounded-2xl text-xs text-[#665E60]">
                {modalData.note}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="clay-charcoal w-full py-2.5 min-h-[46px] rounded-2xl text-[#FFF5F5] text-xs font-semibold cursor-pointer"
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
