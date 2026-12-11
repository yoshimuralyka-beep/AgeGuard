import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ActivePairingToken,
  ChildProfile,
  SimulatedPairingRecord,
} from '../types';
import { QrCodeMatrix } from './QrCodeMatrix';

type DemoPhase = 'scanning' | 'verifying' | 'success';

interface DemoPairingSimulatorProps {
  isOpen: boolean;
  child: ChildProfile | null;
  activeToken?: ActivePairingToken;
  onEnsureToken: () => ActivePairingToken | null;
  onCompleteDemoPairing: (token?: ActivePairingToken) => SimulatedPairingRecord | null;
  onUnpairDemoDevice: () => void;
  onClose: () => void;
}

const VERIFY_STEPS = [
  'QR code recognized',
  'Verifying pairing request',
  'Connecting child device',
];

function formatPairingDateTime(ts: number): string {
  const date = new Date(ts);
  const datePart = date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export const DemoPairingSimulator: React.FC<DemoPairingSimulatorProps> = ({
  isOpen,
  child,
  activeToken,
  onEnsureToken,
  onCompleteDemoPairing,
  onUnpairDemoDevice,
  onClose,
}) => {
  const [phase, setPhase] = useState<DemoPhase>('scanning');
  const [verifyStage, setVerifyStage] = useState(0);
  const [demoToken, setDemoToken] = useState<ActivePairingToken | undefined>(activeToken);
  const [pairedResult, setPairedResult] = useState<SimulatedPairingRecord | null>(null);
  const [runCycle, setRunCycle] = useState(0);

  const ensureTokenRef = useRef(onEnsureToken);
  ensureTokenRef.current = onEnsureToken;
  const completeRef = useRef(onCompleteDemoPairing);
  completeRef.current = onCompleteDemoPairing;

  const beginDemoSequence = useCallback(
    (forceFreshToken = false) => {
      let resolved = activeToken;
      if (forceFreshToken || !resolved || resolved.payload.expiresAt <= Date.now()) {
        resolved = ensureTokenRef.current() || resolved;
      }
      setDemoToken(resolved);
      setPairedResult(null);
      setVerifyStage(0);
      setPhase('scanning');
      setRunCycle((c) => c + 1);
    },
    [activeToken]
  );

  useEffect(() => {
    if (!isOpen || !child) return;
    beginDemoSequence(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, child?.id]);

  useEffect(() => {
    if (!isOpen || !child || runCycle === 0) return;

    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        setPhase('verifying');
        setVerifyStage(1);
      }, 2100)
    );

    timers.push(
      window.setTimeout(() => {
        setVerifyStage(2);
      }, 2950)
    );

    timers.push(
      window.setTimeout(() => {
        setVerifyStage(3);
      }, 3800)
    );

    timers.push(
      window.setTimeout(() => {
        const record = completeRef.current(demoToken);
        setPairedResult(record);
        setPhase('success');
      }, 4550)
    );

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [isOpen, child, runCycle, demoToken]);

  if (!isOpen || !child) return null;

  const firstName = child.name.split(' ')[0] || child.name;
  const stepIndex = phase === 'scanning' ? 1 : phase === 'verifying' ? 2 : 3;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && phase === 'success') onClose();
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#2E1622]/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-[#FFF4F8] clay-card rounded-[28px] p-5 max-h-[92dvh] overflow-y-auto space-y-4">
        {/* Top Row */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full clay-peach text-xs font-bold text-[#2E1622]">
            <span className="material-symbols-outlined text-[14px]">science</span>
            <span>{phase === 'success' ? 'Demo Paired' : 'Simulated Child Device'}</span>
          </span>
          <button
            type="button"
            aria-label="Close demo pairing simulator"
            onClick={onClose}
            className="w-9 h-9 rounded-full clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* 3-Step Visual Indicator */}
        <div className="grid grid-cols-3 gap-2">
          {['Scan', 'Verify', 'Paired'].map((label, idx) => {
            const current = idx + 1;
            const isDone = stepIndex > current || (phase === 'success' && current === 3);
            const isActive = stepIndex === current && phase !== 'success';
            return (
              <div key={label} className="flex flex-col items-center gap-1">
                <div
                  className={`w-full h-1.5 rounded-full transition-colors ${
                    isDone
                      ? 'bg-[#FFB3D1]'
                      : isActive
                      ? 'bg-[#D82676]'
                      : 'bg-[#FFF0F6]'
                  }`}
                />
                <span
                  className={`text-[11.5px] font-semibold ${
                    isDone || isActive ? 'text-[#2E1622]' : 'text-[#755364]'
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {phase === 'scanning' && (
          <div className="flex flex-col items-center text-center gap-3.5 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full clay-peach text-xs font-semibold text-[#2E1622]">
              <span className="material-symbols-outlined text-[15px]">smartphone</span>
              Child&apos;s Phone Camera
            </span>

            <div>
              <h3 className="font-display text-xl font-bold text-[#2E1622]">
                Scanning for pairing code...
              </h3>
              <p className="text-[13px] text-[#755364] mt-1">
                Simulating {firstName}&apos;s phone reading your generated QR code
              </p>
            </div>

            {/* Animated Scanner Viewfinder */}
            <div className="relative w-[218px] h-[200px] rounded-3xl bg-[#D82676] border-2 border-[#FFB3D1] shadow-md flex items-center justify-center overflow-hidden">
              <div className="absolute top-2.5 left-2.5 w-6 h-6 border-t-[3px] border-l-[3px] border-[#FFE0EC] rounded-tl-lg" />
              <div className="absolute top-2.5 right-2.5 w-6 h-6 border-t-[3px] border-r-[3px] border-[#FFE0EC] rounded-tr-lg" />
              <div className="absolute bottom-2.5 left-2.5 w-6 h-6 border-b-[3px] border-l-[3px] border-[#FFE0EC] rounded-bl-lg" />
              <div className="absolute bottom-2.5 right-2.5 w-6 h-6 border-b-[3px] border-r-[3px] border-[#FFE0EC] rounded-br-lg" />

              <div className="p-2.5 rounded-2xl bg-white">
                {demoToken ? (
                  <QrCodeMatrix value={demoToken.qrValue} size={146} />
                ) : (
                  <span className="material-symbols-outlined text-[96px] text-[#2E1622]">
                    qr_code_2
                  </span>
                )}
              </div>

              <motion.div
                initial={{ y: -74 }}
                animate={{ y: [-74, 74, -74] }}
                transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute left-3.5 right-3.5 h-[3.5px] rounded-full bg-[#FFE0EC] shadow-[0_0_12px_#FFE0EC]"
              />
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full clay-subtle text-xs font-semibold text-[#2E1622]">
              <span className="w-2 h-2 rounded-full bg-[#C21E64] animate-pulse" />
              <span>Reading token {demoToken?.payload.shortCode || 'AG-DEMO'}...</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 text-[13px] font-semibold text-[#755364] hover:text-[#2E1622] cursor-pointer"
            >
              Cancel Demo
            </button>
          </div>
        )}

        {phase === 'verifying' && (
          <div className="flex flex-col items-center text-center gap-3.5 pt-2">
            <motion.div
              animate={{ scale: [1, 1.07, 1] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              className="w-20 h-20 rounded-3xl clay-peach flex items-center justify-center text-[#2E1622]"
            >
              <span className="material-symbols-outlined text-[38px]">verified_user</span>
            </motion.div>

            <div>
              <h3 className="font-display text-xl font-bold text-[#2E1622]">
                Verifying Pairing Request
              </h3>
              <p className="text-[13px] text-[#755364] mt-1">
                Connecting Child&apos;s Phone to {firstName}&apos;s profile
              </p>
            </div>

            <div className="w-full h-2 rounded-full bg-[#FFF0F6] overflow-hidden">
              <motion.div
                initial={{ width: '12%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 2.35, ease: 'easeOut' }}
                className="h-full rounded-full bg-[#D82676]"
              />
            </div>

            <div className="w-full space-y-2 text-left">
              {VERIFY_STEPS.map((stepText, idx) => {
                const stepNum = idx + 1;
                const isCompleted =
                  verifyStage > stepNum || (verifyStage === 3 && stepNum === 3);
                const isCurrent = verifyStage === stepNum && !isCompleted;
                return (
                  <div
                    key={stepText}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border text-[13px] transition-colors ${
                      isCompleted
                        ? 'clay-peach text-[#2E1622] font-bold'
                        : isCurrent
                        ? 'bg-[#FFE6F0] border-[#FFB3D1] text-[#2E1622] font-bold'
                        : 'clay-subtle text-[#755364] font-medium'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] ${
                        isCurrent ? 'animate-spin' : ''
                      }`}
                    >
                      {isCompleted ? 'check_circle' : isCurrent ? 'sync' : 'schedule'}
                    </span>
                    <span>{stepText}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {phase === 'success' && (
          <div className="flex flex-col items-center text-center gap-3 pt-1">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="w-20 h-20 rounded-3xl clay-peach flex items-center justify-center text-[#2E1622]"
            >
              <span className="material-symbols-outlined text-[44px] filled">
                check_circle
              </span>
            </motion.div>

            <h3 className="font-display text-[22px] font-bold text-[#2E1622]">
              Device Paired Successfully!
            </h3>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full clay-rose text-xs font-bold text-[#2E1622]">
              <span className="material-symbols-outlined text-[14px]">science</span>
              <span>Demo Paired · Simulated Pairing</span>
            </span>

            <p className="text-[13px] text-[#755364] leading-relaxed px-2">
              Saved locally on this device so you can preview the complete pairing experience.
            </p>

            {/* Summary Card */}
            <div className="w-full clay-card rounded-2xl p-4 space-y-2.5 text-[13px] text-left">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#755364] font-medium">Device</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#2E1622]">
                  <span className="material-symbols-outlined text-[15px] text-[#2E1622]">
                    smartphone
                  </span>
                  {pairedResult?.deviceLabel || "Child's Phone"}
                </span>
              </div>
              <div className="h-px bg-[#FFF0F6]" />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#755364] font-medium">Child Profile</span>
                <span className="font-bold text-[#2E1622]">{child.name}</span>
              </div>
              <div className="h-px bg-[#FFF0F6]" />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#755364] font-medium">Pairing Date</span>
                <span className="font-bold text-[#2E1622] tabular-nums">
                  {formatPairingDateTime(pairedResult?.pairedAt || Date.now())}
                </span>
              </div>
              <div className="h-px bg-[#FFF0F6]" />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#755364] font-medium">Status</span>
                <span className="px-2.5 py-0.5 rounded-full clay-peach text-[11.5px] font-bold text-[#2E1622]">
                  Demo Paired ({pairedResult?.shortCode || demoToken?.payload.shortCode})
                </span>
              </div>
            </div>

            <div className="w-full space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[50px] px-4 rounded-2xl clay-charcoal text-[#FFF4F8] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">check</span>
                <span>Done</span>
              </button>

              <div className="grid grid-cols-5 gap-2.5">
                <button
                  type="button"
                  onClick={() => beginDemoSequence(true)}
                  className="col-span-3 min-h-[46px] px-3 rounded-2xl clay-peach text-[#2E1622] text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">refresh</span>
                  <span>Run Demo Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUnpairDemoDevice();
                    onClose();
                  }}
                  className="col-span-2 min-h-[46px] px-3 rounded-2xl bg-[#FFE6F0] hover:bg-[#FFD8E6] border border-[#FFB3D1] text-[#A61244] text-[13px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">link_off</span>
                  <span>Unpair</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
