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
          wrap: 'bg-[#F7D6D0] border-white text-[#4A4A4A]',
          pill: 'bg-[#4A4A4A] text-[#FFF5F5]',
          icon: 'check_circle',
          label: 'Safe to Use',
        };
      case 'caution':
        return {
          wrap: 'bg-[#FBEAE6] border-[#E2B4BD] text-[#7E414E]',
          pill: 'bg-[#7E414E] text-[#FFF5F5]',
          icon: 'info',
          label: 'Use with Supervision',
        };
      case 'restricted':
        return {
          wrap: 'bg-[#EED0D6] border-[#E2B4BD] text-[#66333D]',
          pill: 'bg-[#66333D] text-[#FFF5F5]',
          icon: 'block',
          label: 'Blocked for Child',
        };
      default:
        return {
          wrap: 'bg-[#F4DCE1] border-[#E2B4BD] text-[#4A4A4A]',
          pill: 'bg-[#4A4A4A] text-[#FFF5F5]',
          icon: 'help',
          label: 'Needs Parent Review',
        };
    }
  };

  return (
    <section
      aria-labelledby="content-checker-heading"
      className="rounded-3xl clay-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl clay-peach text-[#4A4A4A] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">fact_check</span>
          </div>
          <div>
            <h3
              id="content-checker-heading"
              className="font-display text-[19px] font-bold text-[#4A4A4A]"
            >
              Content Checker
            </h3>
            <p className="text-[12.5px] text-[#665E60] mt-0.5">
              Check an app or site, then Allow or Block
            </p>
          </div>
        </div>

        {/* Child selector for Content Checker */}
        {childList.length > 0 ? (
          <div className="flex items-center gap-1.5 clay-subtle p-1.5 rounded-2xl flex-wrap">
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
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'clay-rose text-[#4A4A4A] font-bold'
                      : 'text-[#665E60] hover:text-[#4A4A4A]'
                  }`}
                >
                  {c.name.split(' ')[0]} ({c.age})
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 clay-subtle px-3 py-1.5 rounded-2xl text-xs">
            <span className="text-[#665E60]">No child profiles yet.</span>
            <button
              type="button"
              onClick={() => navigate('profiles')}
              className="font-bold text-[#4A4A4A] hover:underline cursor-pointer"
            >
              Add Child
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#665E60] text-[20px] pointer-events-none">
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
            placeholder="App or site (e.g. Roblox, Discord)"
            aria-label="Website, app, or game name"
            aria-invalid={Boolean(errorMsg)}
            className={`w-full h-[50px] pl-11 pr-4 rounded-2xl text-[15px] text-[#4A4A4A] focus:bg-[#FFFAFA] focus:outline-none transition-all ${
              errorMsg
                ? 'bg-[#F4DCE1] border-2 border-[#7E414E]'
                : 'clay-input focus:ring-2 focus:ring-[#E2B4BD]'
            }`}
          />
        </div>
        <button
          id="content-checker-submit"
          type="submit"
          className="h-[50px] px-5 rounded-2xl clay-charcoal text-[#FFF5F5] text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[19px]">verified_user</span>
          <span>Check</span>
        </button>
      </form>

      {/* Sample quick-check suggestions */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#665E60] font-medium">Try:</span>
        {SAMPLE_CHECKS.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              setQuery(sample);
              runCheck(sample);
            }}
            className="px-3 py-1.5 rounded-xl clay-peach text-[#4A4A4A] font-semibold hover:brightness-98 transition-all cursor-pointer"
          >
            {sample}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#F4DCE1] border border-[#E2B4BD] flex items-start gap-2.5 text-xs sm:text-sm text-[#66333D]"
        >
          <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-[#7E414E]">error</span>
          <div>
            <p className="font-bold">Please check this field</p>
            <p className="text-[#4A4A4A] mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {result &&
        (() => {
          const style = badgeStyle(result.verdict);
          return (
            <div
              className={`p-4 rounded-2xl border-2 space-y-3 transition-all ${style.wrap}`}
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
                <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${style.pill}`}>
                  {style.label}
                </span>
              </div>

              <div className="text-xs sm:text-sm font-semibold opacity-95">
                {result.ageGuidance}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed opacity-90">{result.reason}</p>
              <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#4A4A4A]/15 text-xs">
                <span className="font-medium">
                  <strong>Next step:</strong> {result.recommendation}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveRuleRequest(result.query, 'allowed')}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl clay-charcoal text-[#FFF5F5] font-semibold cursor-pointer active:scale-[0.98] transition-all"
                  >
                    Save as Allowed
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveRuleRequest(result.query, 'blocked')}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#7E414E] border-b-2 border-b-[#5B2B35] hover:bg-[#66333D] text-[#FFF5F5] font-semibold cursor-pointer active:scale-[0.98] transition-all"
                  >
                    Save as Blocked
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* Saved Games & Websites List */}
      <div className="pt-3 border-t border-[#EED3CE] space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-[#4A4A4A] uppercase tracking-wider">
            Saved Rules ({savedContentRules.length})
          </h4>
          <span className="text-[11px] text-[#665E60]">
            Custom rules
          </span>
        </div>

        {savedContentRules.length === 0 ? (
          <p className="text-xs text-[#665E60] py-2">
            No saved rules yet. Check any app or site above.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {savedContentRules.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-3 rounded-2xl clay-subtle"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`material-symbols-outlined text-[15px] ${
                        item.rule === 'allowed' ? 'text-[#4A4A4A]' : 'text-[#7E414E]'
                      }`}
                    >
                      {item.rule === 'allowed' ? 'check_circle' : 'block'}
                    </span>
                    <span className="text-[13px] font-bold text-[#4A4A4A] truncate">
                      {item.name}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#665E60] truncate mt-0.5">
                    {item.childName} · {item.rule === 'allowed' ? 'Allowed' : 'Blocked'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove saved item ${item.name}`}
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingDeleteRule(item);
                  }}
                  className="w-9 h-9 rounded-xl bg-[#FFFAFA] flex items-center justify-center text-[#665E60] hover:text-[#7E414E] hover:bg-[#F4DCE1] transition-colors cursor-pointer shrink-0"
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
