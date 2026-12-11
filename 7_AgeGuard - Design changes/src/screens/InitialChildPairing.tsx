import React, { useEffect, useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { DemoPairingSimulator } from '../components/DemoPairingSimulator';
import { QrCodeMatrix } from '../components/QrCodeMatrix';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { formatCountdownMs } from '../services/qrPairing';

export const InitialChildPairing: React.FC = () => {
  const {
    childProfiles,
    selectedChild,
    guardianAccount,
    activePairingTokens,
    parentPairedDevices,
    generatePairingTokenForChild,
    completeDemoPairingForChild,
    unpairChildDevice,
    setInitialChildSetupPending,
    navigate,
    showToast,
  } = useApp();

  const childList = Object.values(childProfiles);
  const child = childProfiles[selectedChild] || childList[0];

  const [hasGeneratedHere, setHasGeneratedHere] = useState(false);
  const [showRawLink, setShowRawLink] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeToken = child ? activePairingTokens[child.id] : undefined;
  const pairedRecord = child ? parentPairedDevices[child.id] : undefined;

  useEffect(() => {
    if (!hasGeneratedHere && !activeToken) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasGeneratedHere, activeToken]);

  if (!child) {
    return (
      <div className="flex flex-col h-full bg-[#FFF5F5] text-[#4A4A4A] relative">
        <AppHeader
          title="Connect Child's Device"
          subtitle="Step 2 of 2 · Device Pairing"
          showNotifications={false}
          showProfileButton={false}
        />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-sm clay-card rounded-3xl p-6 text-center space-y-4">
            <span className="material-symbols-outlined text-[40px] text-[#4A4A4A]">
              child_care
            </span>
            <h1 className="font-display text-lg font-bold text-[#4A4A4A]">
              Create a child profile first
            </h1>
            <p className="text-sm text-[#665E60]">
              We need a child profile before generating a pairing QR code.
            </p>
            <button
              type="button"
              onClick={() => navigate('initial-child-setup', 'push_back')}
              className="w-full min-h-[50px] rounded-2xl clay-charcoal text-[#FFF5F5] text-sm font-semibold cursor-pointer"
            >
              Add Child Profile
            </button>
          </div>
        </main>
      </div>
    );
  }

  const firstName = child.name.split(' ')[0];
  const parentFirstName = guardianAccount.name.split(' ')[0] || 'Parent';
  const showQrPanel = hasGeneratedHere && Boolean(activeToken);
  const remainingMs = activeToken ? activeToken.payload.expiresAt - nowMs : 0;
  const isExpired = !activeToken || remainingMs <= 0;

  const handleGenerateQr = () => {
    const fresh = generatePairingTokenForChild(child.id);
    if (!fresh) {
      showToast('Could not generate QR code. Please try again.', 'error', 'danger');
      return;
    }
    setNowMs(Date.now());
    setHasGeneratedHere(true);
    showToast(
      `QR code ready for ${firstName} (${fresh.payload.shortCode}).`,
      'qr_code_2',
      'success'
    );
  };

  const handleCopyShortCode = async () => {
    if (!activeToken) return;
    try {
      await navigator.clipboard.writeText(activeToken.payload.shortCode);
      showToast(`Copied code ${activeToken.payload.shortCode}.`, 'content_copy', 'success');
    } catch {
      showToast('Unable to copy automatically.', 'error', 'danger');
    }
  };

  const handleCopyLink = async () => {
    if (!activeToken) return;
    try {
      await navigator.clipboard.writeText(activeToken.qrValue);
      showToast('Pairing link copied to clipboard.', 'content_copy', 'success');
    } catch {
      showToast('Unable to copy automatically. Use the short code instead.', 'error', 'danger');
    }
  };

  const handleOpenDemo = () => {
    if (!activeToken || activeToken.payload.expiresAt <= Date.now()) {
      const fresh = generatePairingTokenForChild(child.id);
      if (!fresh) {
        showToast('Could not start demo pairing. Please try again.', 'error', 'danger');
        return;
      }
      setNowMs(Date.now());
    }
    setHasGeneratedHere(true);
    setDemoOpen(true);
  };

  const handleUnpairDemo = () => {
    unpairChildDevice(child.id);
    showToast(`Unpaired device for ${firstName}.`, 'link_off', 'default');
  };

  const handleFinishToDashboard = (skipped = false) => {
    setInitialChildSetupPending(false);
    showToast(
      skipped
        ? `You can connect ${firstName}'s device anytime from Children.`
        : `Setup complete! ${firstName}'s profile is protected on AgeGuard.`,
      skipped ? 'info' : 'verified_user',
      skipped ? 'default' : 'success'
    );
    navigate('dashboard', 'push');
  };

  return (
    <div className="flex flex-col h-full bg-[#FFF5F5] text-[#4A4A4A] relative">
      <AppHeader
        title="Connect Child's Device"
        subtitle="Step 2 of 2 · Device Pairing"
        showNotifications={false}
        showProfileButton={false}
      />

      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-[#FFF5F5]">
        <div className="w-full max-w-md mx-auto px-5 sm:px-6 py-6 sm:py-8 space-y-5">
          {/* Guided 2-Step Progress */}
          <div className="space-y-2" aria-label="Setup progress: Step 2 of 2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#4A4A4A] inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px]">check_circle</span>
                <span>1. Child Profile</span>
              </span>
              <span className="text-[#7E414E] font-bold">2. Connect Device</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-2 rounded-full bg-[#E2B4BD]" />
              <div className="h-2 rounded-full bg-[#4A4A4A]" />
            </div>
          </div>

          {/* Newly Created Child Confirmation Card */}
          <div className="clay-peach rounded-3xl p-4 flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-full overflow-hidden bg-[#FFF5F5] border-2 border-[#FFF5F5] shrink-0">
              <SafeImage
                src={child.photoUri || child.avatar}
                alt={child.name}
                className="w-full h-full object-cover"
                fallbackInitials={child.initials}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-display text-base font-bold text-[#4A4A4A] truncate">
                  {child.name}
                </p>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF5F5] border border-[#E2B4BD] text-[11px] font-bold text-[#4A4A4A]">
                  <span className="material-symbols-outlined text-[13px]">check</span>
                  Profile Created
                </span>
              </div>
              <p className="text-xs text-[#665E60] mt-0.5 truncate">
                Age {child.age} · {child.tier}
              </p>
            </div>
          </div>

          {/* Clear Next Step Prompt */}
          <div className="space-y-1.5">
            <h1 className="font-display text-[25px] font-bold text-[#4A4A4A] tracking-tight">
              Connect {firstName}&apos;s device
            </h1>
            <p className="text-sm text-[#665E60] leading-relaxed">
              Generate a private QR code linked to{' '}
              <strong className="text-[#4A4A4A]">{firstName}&apos;s profile</strong> and{' '}
              <strong className="text-[#4A4A4A]">{parentFirstName}&apos;s parent account</strong>.
            </p>
          </div>

          {/* Pairing Action or Live QR Card */}
          <div className="clay-card rounded-3xl p-5 sm:p-6 space-y-5">
            {!showQrPanel ? (
              <>
                <div className="flex flex-col items-center text-center gap-3 py-2">
                  <div className="w-20 h-20 rounded-3xl clay-peach flex items-center justify-center text-[#4A4A4A]">
                    <span className="material-symbols-outlined text-[42px]">qr_code_2</span>
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-base font-bold text-[#4A4A4A]">
                      Ready to pair {firstName}&apos;s phone or tablet
                    </p>
                    <p className="text-xs text-[#665E60] leading-relaxed max-w-xs">
                      Scan the QR code on {firstName}&apos;s device to activate protection.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl clay-subtle p-4 space-y-2.5 text-xs text-[#665E60]">
                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#F7D6D0] border border-[#E2B4BD] text-[#4A4A4A] text-[11px] font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <p>
                      Tap <strong className="text-[#4A4A4A]">Generate QR Code</strong> to create a
                      10-minute code.
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#F7D6D0] border border-[#E2B4BD] text-[#4A4A4A] text-[11px] font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <p>
                      Open AgeGuard on {firstName}&apos;s device, choose{' '}
                      <strong className="text-[#4A4A4A]">Child</strong>, and scan.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleGenerateQr}
                    className="w-full min-h-[54px] px-5 py-3 rounded-2xl clay-charcoal text-[#FFF5F5] text-base font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[21px]">qr_code_2</span>
                    <span>Generate QR Code</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenDemo}
                    className="w-full min-h-[56px] px-4 py-2.5 rounded-2xl clay-peach flex items-center gap-3 text-left transition-all cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-xl bg-[#FFF5F5] flex items-center justify-center text-[#4A4A4A] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">phonelink_setup</span>
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-display text-sm font-bold text-[#4A4A4A]">
                        {pairedRecord?.isDemo ? 'Run Demo Again' : 'Try Demo Pairing'}
                      </span>
                      <span className="block text-[11.5px] text-[#665E60]">
                        Simulate child scan &amp; pairing on this device
                      </span>
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-[#4A4A4A] shrink-0">
                      arrow_forward
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFinishToDashboard(true)}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl text-[#665E60] hover:text-[#4A4A4A] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Skip Pairing for Now · Go to Dashboard
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Local Simulation Notice */}
                <div className="p-3.5 rounded-2xl clay-peach flex items-start gap-2.5 text-xs text-[#665E60] leading-relaxed">
                  <span className="material-symbols-outlined text-[17px] text-[#4A4A4A] shrink-0 mt-0.5">
                    science
                  </span>
                  <p>
                    <strong className="text-[#4A4A4A]">Local Simulation Mode:</strong> Valid locally
                    in storage. Multi-phone remote pairing requires a backend service later.
                  </p>
                </div>

                {pairedRecord && (
                  <div className="p-3.5 rounded-2xl clay-rose space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4A4A4A]">
                        <span className="material-symbols-outlined text-[17px]">
                          {pairedRecord.isDemo ? 'science' : 'check_circle'}
                        </span>
                        <span>
                          {pairedRecord.isDemo
                            ? `Demo Paired · ${pairedRecord.deviceLabel}`
                            : `Connected (Local Simulation · ${pairedRecord.shortCode})`}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={handleUnpairDemo}
                        className="px-3 py-1 rounded-xl bg-[#FFF5F5] border border-[#E2B4BD] text-[11px] font-semibold text-[#66333D] cursor-pointer"
                      >
                        Unpair
                      </button>
                    </div>
                    {pairedRecord.isDemo && (
                      <p className="text-[11.5px] text-[#4A4A4A]">
                        Simulated Pairing · {pairedRecord.shortCode}
                      </p>
                    )}
                  </div>
                )}

                {/* QR Display */}
                <div className="flex flex-col items-center gap-3">
                  <div className="relative p-3.5 rounded-3xl bg-[#FFF5F5] border-2 border-[#EED0D6] shadow-sm">
                    {activeToken && <QrCodeMatrix value={activeToken.qrValue} size={204} />}
                    {isExpired && (
                      <div className="absolute inset-0 bg-[#FFF5F5]/95 rounded-3xl flex flex-col items-center justify-center gap-2.5 p-4 text-center">
                        <span className="material-symbols-outlined text-[28px] text-[#66333D]">
                          schedule
                        </span>
                        <p className="text-sm font-bold text-[#66333D]">QR Code Expired</p>
                        <button
                          type="button"
                          onClick={handleGenerateQr}
                          className="min-h-[44px] px-4 py-2 rounded-2xl clay-charcoal text-[#FFF5F5] text-xs font-semibold cursor-pointer"
                        >
                          Generate New QR Code
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border tabular-nums ${
                        isExpired
                          ? 'bg-[#F4DCE1] border-[#E2B4BD] text-[#66333D]'
                          : 'clay-peach text-[#4A4A4A]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">timer</span>
                      {isExpired ? 'Expired' : `Expires in ${formatCountdownMs(remainingMs)}`}
                    </span>

                    {activeToken && (
                      <button
                        type="button"
                        onClick={handleCopyShortCode}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold clay-subtle text-[#4A4A4A] cursor-pointer"
                      >
                        <span>Code:</span>
                        <strong className="text-[#4A4A4A] tracking-wide">
                          {activeToken.payload.shortCode}
                        </strong>
                        <span className="material-symbols-outlined text-[13px] text-[#4A4A4A]">
                          content_copy
                        </span>
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-[#665E60] text-center">
                    Your child&apos;s device normally scans this QR code to pair.
                  </p>
                </div>

                {/* Try Demo Pairing */}
                <button
                  type="button"
                  onClick={handleOpenDemo}
                  className="w-full min-h-[56px] px-4 py-2.5 rounded-2xl clay-peach flex items-center gap-3 text-left transition-all cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#FFF5F5] flex items-center justify-center text-[#4A4A4A] shrink-0">
                    <span className="material-symbols-outlined text-[20px]">phonelink_setup</span>
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-display text-sm font-bold text-[#4A4A4A]">
                      {pairedRecord?.isDemo ? 'Run Demo Again' : 'Try Demo Pairing'}
                    </span>
                    <span className="block text-[11.5px] text-[#665E60]">
                      Simulate child scan &amp; verification on one device
                    </span>
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-[#4A4A4A] shrink-0">
                    arrow_forward
                  </span>
                </button>

                {/* Regenerate & Copy */}
                <div className="grid grid-cols-5 gap-2.5">
                  <button
                    type="button"
                    onClick={handleGenerateQr}
                    className="col-span-3 min-h-[48px] px-3 py-2.5 rounded-2xl clay-peach text-[#4A4A4A] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <span className="material-symbols-outlined text-[17px]">refresh</span>
                    <span>New QR Code</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="col-span-2 min-h-[48px] px-3 py-2.5 rounded-2xl clay-subtle text-[#4A4A4A] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">content_copy</span>
                    <span>Copy Link</span>
                  </button>
                </div>

                {activeToken && (
                  <div className="rounded-2xl clay-subtle px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => setShowRawLink((prev) => !prev)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-[#4A4A4A] cursor-pointer"
                    >
                      <span>
                        {showRawLink
                          ? 'Hide pairing link'
                          : 'Show pairing link for single-device test'}
                      </span>
                      <span className="material-symbols-outlined text-[18px]">
                        {showRawLink ? 'expand_less' : 'expand_more'}
                      </span>
                    </button>
                    {showRawLink && (
                      <p className="mt-1.5 text-[11px] text-[#665E60] break-all select-all">
                        {activeToken.qrValue}
                      </p>
                    )}
                  </div>
                )}

                {/* Clear Instructions */}
                <div className="rounded-2xl clay-subtle p-4 space-y-2 text-xs text-[#665E60] leading-relaxed">
                  <p className="font-display text-sm font-bold text-[#4A4A4A]">
                    Scan on {firstName}&apos;s phone
                  </p>
                  <p>
                    Open AgeGuard on {firstName}&apos;s phone, select{' '}
                    <strong className="text-[#4A4A4A]">Child</strong>, and scan this QR code (or
                    paste the short code to test on one device).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleFinishToDashboard(false)}
                  className="w-full min-h-[52px] px-5 py-3 rounded-2xl clay-charcoal text-[#FFF5F5] text-base font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>Done · Go to Family Dashboard</span>
                  <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                </button>
              </>
            )}
          </div>
        </div>
      </main>

      <DemoPairingSimulator
        isOpen={demoOpen}
        child={child}
        activeToken={activeToken}
        onEnsureToken={() => generatePairingTokenForChild(child.id)}
        onCompleteDemoPairing={(tok) => completeDemoPairingForChild(child.id, tok)}
        onUnpairDemoDevice={handleUnpairDemo}
        onClose={() => setDemoOpen(false)}
      />
    </div>
  );
};
