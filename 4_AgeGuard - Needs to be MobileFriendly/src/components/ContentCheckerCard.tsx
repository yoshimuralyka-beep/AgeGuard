import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ChildId, ContentCheckResult, SavedContentRule } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface ContentCheckerCardProps {
  defaultChildId?: ChildId;
}

const SAMPLE_CHECKS = ['Khan Academy', 'Minecraft', 'Discord', 'unverified-site.xyz'];

export const ContentCheckerCard: React.FC<ContentCheckerCardProps> = ({
  defaultChildId,
}) => {
  const {
    navigate,
    childProfiles,
    selectedChild,
    checkContentSafety,
    savedContentRules,
    addSavedContentRule,
    removeSavedContentRule,
    restoreSavedContentRule,
    ensureParentAuthorized,
    showToast,
  } = useApp();

  const childList = Object.values(childProfiles);

  const [targetChildId, setTargetChildId] = useState<ChildId>(
    defaultChildId || selectedChild || childList[0]?.id || ''
  );
  const [query, setQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ContentCheckResult | null>(null);
  const [pendingSaveAction, setPendingSaveAction] = useState<{
    name: string;
    rule: 'allowed' | 'blocked';
  } | null>(null);
  const [pendingDeleteRule, setPendingDeleteRule] = useState<SavedContentRule | null>(null);

  useEffect(() => {
    if (defaultChildId && childProfiles[defaultChildId]) {
      setTargetChildId(defaultChildId);
    }
  }, [defaultChildId, childProfiles]);

  const activeChild = childProfiles[targetChildId] || childList[0];

  const runCheck = (inputQuery: string) => {
    const trimmed = inputQuery.trim();
    if (!trimmed) {
      setErrorMsg('Please complete all required fields before continuing.');
      setResult(null);
      return;
    }
    if (trimmed.length < 2) {
      setErrorMsg('Please enter at least 2 letters or numbers so we can check it.');
      setResult(null);
      return;
    }

    setErrorMsg(null);
    const checked = checkContentSafety(trimmed, activeChild?.id || targetChildId);
    setResult(checked);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCheck(query);
  };

  const handleSaveRuleRequest = (name: string, rule: 'allowed' | 'blocked') => {
    if (!ensureParentAuthorized()) return;
    if (!activeChild) {
      setErrorMsg('Please add a child profile first before saving custom rules.');
      showToast('Add a child profile first to save custom rules.', 'person_add', 'danger');
      return;
    }
    const duplicate = savedContentRules.some(
      (r) =>
        r.childId === activeChild.id &&
        r.name.trim().toLowerCase() === name.trim().toLowerCase()
    );
    if (duplicate) {
      setErrorMsg('This game or website is already in your saved list.');
      showToast('This game or website is already in your saved list.', 'info', 'danger');
      return;
    }
    setPendingSaveAction({ name, rule });
  };

  const confirmSaveRule = () => {
    if (!pendingSaveAction || !activeChild) return;
    const { name, rule } = pendingSaveAction;
    const res = addSavedContentRule({
      name,
      childId: activeChild.id,
      rule,
    });
    setPendingSaveAction(null);

    if (!res.ok || !res.item) {
      setErrorMsg(
        res.error || 'Something went wrong. Your changes were not saved. Please try again.'
      );
      showToast(
        res.error || 'Something went wrong. Your changes were not saved. Please try again.',
        'error',
        'danger'
      );
      return;
    }

    const createdItem = res.item;
    showToast(
      `Saved "${createdItem.name}" as ${
        rule === 'allowed' ? 'Allowed' : 'Blocked'
      } for ${createdItem.childName}.`,
      rule === 'allowed' ? 'check_circle' : 'block',
      'success',
      {
        label: 'UNDO',
        onUndo: () => {
          removeSavedContentRule(createdItem.id);
          showToast('Saved game or website change reversed.', 'undo');
        },
      }
    );
  };

  const confirmDeleteSavedRule = () => {
    if (!pendingDeleteRule) return;
    if (!ensureParentAuthorized()) {
      setPendingDeleteRule(null);
      return;
    }
    const removed = removeSavedContentRule(pendingDeleteRule.id);
    setPendingDeleteRule(null);

    if (!removed) {
      showToast(
        'Something went wrong. Your changes were not saved. Please try again.',
        'error',
        'danger'
      );
      return;
    }

    showToast(
      `Removed "${removed.item.name}" from saved list.`,
      'delete',
      'default',
      {
        label: 'UNDO',
        onUndo: () => {
          restoreSavedContentRule(removed.item, removed.index);
          showToast(`"${removed.item.name}" restored to saved list.`, 'restore', 'success');
        },
      }
    );
  };

  const badgeStyle = (verdict: ContentCheckResult['verdict']) => {
    switch (verdict) {
      case 'allowed':
        return {
          wrap: 'bg-emerald-50 border-emerald-200 text-emerald-950',
          pill: 'bg-emerald-700 text-white',
          icon: 'check_circle',
          label: 'Safe to Use',
        };
      case 'caution':
        return {
          wrap: 'bg-amber-50 border-amber-200 text-amber-950',
          pill: 'bg-amber-700 text-white',
          icon: 'info',
          label: 'Use with Supervision',
        };
      case 'restricted':
        return {
          wrap: 'bg-red-50 border-red-200 text-red-950',
          pill: 'bg-red-700 text-white',
          icon: 'block',
          label: 'Blocked for Child',
        };
      default:
        return {
          wrap: 'bg-slate-100 border-slate-300 text-slate-900',
          pill: 'bg-slate-700 text-white',
          icon: 'help',
          label: 'Needs Parent Review',
        };
    }
  };

  return (
    <section
      aria-labelledby="content-checker-heading"
      className="rounded-2xl bg-surface-container-lowest p-4 sm:p-5 shadow-sm border border-outline-variant space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#DDF2EE] text-[#1F6E61] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">fact_check</span>
          </div>
          <div>
            <h3
              id="content-checker-heading"
              className="font-display text-base sm:text-lg font-bold text-on-surface"
            >
              Check &amp; Save Websites, Apps, or Games
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
              Check if something is right for your child, then save it as Allowed or Blocked.
            </p>
          </div>
        </div>

        {/* Child selector for Content Checker */}
        {childList.length > 0 ? (
          <div className="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-xl flex-wrap border border-outline-variant">
            {childList.map((c) => {
              const active = (activeChild?.id || targetChildId) === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setTargetChildId(c.id);
                    if (query.trim()) {
                      setResult(checkContentSafety(query.trim(), c.id));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {c.name.split(' ')[0]} ({c.age})
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-surface-container-low border border-outline-variant px-3 py-1.5 rounded-xl text-xs">
            <span className="text-on-surface-variant">No child profiles yet.</span>
            <button
              type="button"
              onClick={() => navigate('profiles')}
              className="font-semibold text-primary hover:underline cursor-pointer"
            >
              Add Child
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[20px] pointer-events-none">
            search
          </span>
          <input
            id="content-checker-input"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Type a game or website (e.g. Roblox, Discord, Khan Academy)"
            aria-label="Website, app, or game name"
            aria-invalid={Boolean(errorMsg)}
            className={`w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-low text-sm text-on-surface border focus:bg-surface-container-lowest focus:outline-none transition-all ${
              errorMsg
                ? 'border-error ring-2 ring-error/20'
                : 'border-surface-container focus:ring-2 focus:ring-primary-container'
            }`}
          />
        </div>
        <button
          id="content-checker-submit"
          type="submit"
          className="h-12 px-5 rounded-xl bg-primary-container hover:bg-inverse-surface text-on-primary text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[19px]">verified_user</span>
          <span>Check Suitability</span>
        </button>
      </form>

      {/* Sample quick-check suggestions */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-on-surface-variant font-medium">Try an example:</span>
        {SAMPLE_CHECKS.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              setQuery(sample);
              runCheck(sample);
            }}
            className="px-2.5 py-1 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface font-medium transition-colors cursor-pointer"
          >
            {sample}
          </button>
        ))}
      </div>

      {/* Friendly Validation Error State */}
      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-error-container/45 border border-error/25 flex items-start gap-2.5 text-xs sm:text-sm text-error"
        >
          <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">error</span>
          <div>
            <p className="font-bold">Please check this field</p>
            <p className="text-on-surface mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Clear Plain-Language Result */}
      {result &&
        (() => {
          const style = badgeStyle(result.verdict);
          return (
            <div
              className={`p-4 rounded-2xl border space-y-3 transition-all ${style.wrap}`}
              role="status"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-[22px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    {style.icon}
                  </span>
                  <h4 className="font-display text-base font-bold">{result.headline}</h4>
                </div>
                <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${style.pill}`}>
                  {style.label}
                </span>
              </div>

              <div className="text-xs sm:text-sm font-semibold opacity-90">
                {result.ageGuidance}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed opacity-90">{result.reason}</p>
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-black/10 text-xs">
                <span className="font-medium">
                  <strong>Next step:</strong> {result.recommendation}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveRuleRequest(result.query, 'allowed')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                  >
                    Save as Allowed
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveRuleRequest(result.query, 'blocked')}
                    className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-semibold cursor-pointer"
                  >
                    Save as Blocked
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* Saved Games & Websites List */}
      <div className="pt-2 border-t border-surface-container space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider">
            Saved Games &amp; Websites ({savedContentRules.length})
          </h4>
          <span className="text-[11px] text-on-surface-variant">
            Rules you saved manually
          </span>
        </div>

        {savedContentRules.length === 0 ? (
          <p className="text-xs text-on-surface-variant py-2">
            No saved games or websites yet. Check any title above to add one.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {savedContentRules.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-container-low border border-surface-container"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`material-symbols-outlined text-[15px] ${
                        item.rule === 'allowed' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {item.rule === 'allowed' ? 'check_circle' : 'block'}
                    </span>
                    <span className="text-xs font-bold text-on-surface truncate">
                      {item.name}
                    </span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant truncate mt-0.5">
                    {item.childName} · {item.rule === 'allowed' ? 'Always Allowed' : 'Always Blocked'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove saved item ${item.name}`}
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingDeleteRule(item);
                  }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-colors cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[17px]">delete</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirm Saving Game or Website Rule */}
      <ConfirmDialog
        isOpen={Boolean(pendingSaveAction)}
        title={
          pendingSaveAction?.rule === 'allowed'
            ? `Allow "${pendingSaveAction?.name}"?`
            : `Block "${pendingSaveAction?.name}"?`
        }
        message={
          pendingSaveAction?.rule === 'allowed'
            ? `Save "${pendingSaveAction?.name}" to ${activeChild?.name.split(' ')[0]}'s allowed list?`
            : `Save "${pendingSaveAction?.name}" to ${activeChild?.name.split(' ')[0]}'s blocked list?`
        }
        consequenceNote={
          pendingSaveAction?.rule === 'allowed'
            ? `${activeChild?.name.split(' ')[0]} will be able to open "${pendingSaveAction?.name}" without asking again.`
            : `${activeChild?.name.split(' ')[0]} will not be able to open "${pendingSaveAction?.name}".`
        }
        confirmLabel={
          pendingSaveAction?.rule === 'allowed' ? 'Save as Allowed' : 'Save as Blocked'
        }
        destructive={pendingSaveAction?.rule === 'blocked'}
        onConfirm={confirmSaveRule}
        onCancel={() => setPendingSaveAction(null)}
      />

      {/* Confirm Removing Saved Game or Website */}
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteRule)}
        title="Remove Saved Game or Website?"
        message={`Are you sure you want to remove "${pendingDeleteRule?.name}" from ${pendingDeleteRule?.childName}'s saved list?`}
        consequenceNote="AgeGuard will return to using its automatic age filter for this title."
        confirmLabel="Remove"
        destructive
        onConfirm={confirmDeleteSavedRule}
        onCancel={() => setPendingDeleteRule(null)}
      />
    </section>
  );
};
