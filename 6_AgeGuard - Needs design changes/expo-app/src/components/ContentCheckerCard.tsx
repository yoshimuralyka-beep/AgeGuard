import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { ChildId, ContentCheckResult, SavedContentRule } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { MaterialIcon } from './MaterialIcon';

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

  const getBadgeStyle = (verdict: ContentCheckResult['verdict']) => {
    switch (verdict) {
      case 'allowed':
        return {
          bg: COLORS.sageSoft,
          border: COLORS.sageBorder,
          text: '#24301D',
          pillBg: COLORS.sageSolid,
          icon: 'check_circle',
          label: 'Safe to Use',
        };
      case 'caution':
        return {
          bg: COLORS.terracottaSoft,
          border: COLORS.terracottaBorder,
          text: '#4F2115',
          pillBg: COLORS.terracottaSolid,
          icon: 'info',
          label: 'Use with Supervision',
        };
      case 'restricted':
        return {
          bg: COLORS.errorBg,
          border: COLORS.errorBorder,
          text: '#411210',
          pillBg: COLORS.error,
          icon: 'block',
          label: 'Blocked for Child',
        };
      default:
        return {
          bg: COLORS.lavenderSoft,
          border: COLORS.lavenderBorder,
          text: COLORS.textPrimary,
          pillBg: COLORS.lavenderDeep,
          icon: 'help',
          label: 'Needs Parent Review',
        };
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.topHeader}>
        <View style={styles.iconBox}>
          <MaterialIcon name="fact_check" size={22} color={COLORS.lavenderDeep} />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={styles.heading}>Content Checker</Text>
          <Text style={styles.subheading}>
            Check an app or site, then Allow or Block
          </Text>
        </View>
      </View>

      {/* Child selector */}
      {childList.length > 0 ? (
        <View style={styles.childToggleWrap}>
          {childList.map((c) => {
            const active = (activeChild?.id || targetChildId) === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                activeOpacity={0.8}
                onPress={() => {
                  setTargetChildId(c.id);
                  if (query.trim()) {
                    setResult(checkContentSafety(query.trim(), c.id));
                  }
                }}
                style={[styles.childPill, active && styles.childPillActive]}
              >
                <Text style={[styles.childPillText, active && styles.childPillTextActive]}>
                  {c.name.split(' ')[0]} ({c.age})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <View style={styles.noChildNotice}>
          <Text style={styles.noChildText}>
            Add a child profile to save custom rules.
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigate('profiles')}
            style={styles.noChildLinkBtn}
          >
            <Text style={styles.noChildLinkText}>Add Child</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Search Input + Check Button */}
      <View style={styles.formCol}>
        <View
          style={[
            styles.inputWrap,
            errorMsg ? styles.inputWrapError : styles.inputWrapDefault,
          ]}
        >
          <MaterialIcon name="search" size={19} color={COLORS.textSecondary} />
          <TextInput
            value={query}
            onChangeText={(txt) => {
              setQuery(txt);
              if (errorMsg) setErrorMsg(null);
            }}
            onSubmitEditing={() => runCheck(query)}
            returnKeyType="search"
            placeholder="App or site (e.g. Roblox, Discord)"
            placeholderTextColor={COLORS.textMuted}
            style={styles.textInput}
          />
        </View>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => runCheck(query)}
          style={styles.checkBtn}
        >
          <MaterialIcon name="verified_user" size={18} color="#F8F5F0" />
          <Text style={styles.checkBtnText}>Check</Text>
        </TouchableOpacity>
      </View>

      {/* Sample quick checks */}
      <View style={styles.samplesWrap}>
        <Text style={styles.samplesLabel}>Try:</Text>
        {SAMPLE_CHECKS.map((sample) => (
          <TouchableOpacity
            key={sample}
            activeOpacity={0.75}
            onPress={() => {
              setQuery(sample);
              runCheck(sample);
            }}
            style={styles.sampleBtn}
          >
            <Text style={styles.sampleBtnText}>{sample}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {Boolean(errorMsg) && (
        <View style={styles.errorAlert}>
          <MaterialIcon name="error" size={19} color={COLORS.error} style={{ marginTop: 1 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.errorTitle}>Please check this field</Text>
            <Text style={styles.errorBody}>{errorMsg}</Text>
          </View>
        </View>
      )}

      {result && (() => {
        const badge = getBadgeStyle(result.verdict);
        return (
          <View
            style={[
              styles.resultBox,
              { backgroundColor: badge.bg, borderColor: badge.border },
            ]}
          >
            <View style={styles.resultTopRow}>
              <View style={styles.resultHeadlineRow}>
                <MaterialIcon name={badge.icon} size={21} filled color={badge.text} />
                <Text style={[styles.resultHeadline, { color: badge.text }]}>
                  {result.headline}
                </Text>
              </View>
              <View style={[styles.verdictPill, { backgroundColor: badge.pillBg }]}>
                <Text style={styles.verdictPillText}>{badge.label}</Text>
              </View>
            </View>

            <Text style={[styles.resultGuidance, { color: badge.text }]}>
              {result.ageGuidance}
            </Text>
            <Text style={[styles.resultReason, { color: badge.text }]}>
              {result.reason}
            </Text>

            <View style={styles.resultFooter}>
              <Text style={[styles.resultNextStep, { color: badge.text }]}>
                <Text style={{ fontFamily: FONTS.sansBold }}>Next step: </Text>
                {result.recommendation}
              </Text>
              <View style={styles.saveActionsRow}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleSaveRuleRequest(result.query, 'allowed')}
                  style={[styles.saveRuleBtn, { backgroundColor: COLORS.sageSolid }]}
                >
                  <Text style={styles.saveRuleBtnText}>Save as Allowed</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleSaveRuleRequest(result.query, 'blocked')}
                  style={[styles.saveRuleBtn, { backgroundColor: COLORS.error }]}
                >
                  <Text style={styles.saveRuleBtnText}>Save as Blocked</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );
      })()}

      {/* Saved Games & Websites List */}
      <View style={styles.savedSection}>
        <View style={styles.savedHeader}>
          <Text style={styles.savedHeading}>
            Saved Rules ({savedContentRules.length})
          </Text>
          <Text style={styles.savedHint}>Custom rules</Text>
        </View>

        {savedContentRules.length === 0 ? (
          <Text style={styles.emptySavedText}>
            No saved rules yet. Check any app or site above.
          </Text>
        ) : (
          <View style={styles.savedList}>
            {savedContentRules.map((item) => (
              <View key={item.id} style={styles.savedRow}>
                <View style={styles.savedLeft}>
                  <View style={styles.savedNameRow}>
                    <MaterialIcon
                      name={item.rule === 'allowed' ? 'check_circle' : 'block'}
                      size={15}
                      color={item.rule === 'allowed' ? COLORS.sageDeep : COLORS.error}
                    />
                    <Text numberOfLines={1} style={styles.savedName}>
                      {item.name}
                    </Text>
                  </View>
                  <Text numberOfLines={1} style={styles.savedSub}>
                    {item.childName} · {item.rule === 'allowed' ? 'Allowed' : 'Blocked'}
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  accessibilityLabel={`Remove saved item ${item.name}`}
                  onPress={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingDeleteRule(item);
                  }}
                  style={styles.deleteBtn}
                >
                  <MaterialIcon name="delete" size={17} color={COLORS.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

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
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
    ...SHADOWS.sm,
  },
  noChildNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  noChildText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  noChildLinkBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.primarySoft,
  },
  noChildLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  heading: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.onSurface,
    lineHeight: 21,
  },
  subheading: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
    lineHeight: 18,
  },
  childToggleWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: COLORS.surfaceContainerLow,
    padding: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  childPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  childPillActive: {
    backgroundColor: COLORS.primaryContainer,
  },
  childPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  childPillTextActive: {
    color: COLORS.onPrimary,
  },
  formCol: {
    gap: 10,
  },
  inputWrap: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1.5,
  },
  inputWrapDefault: {
    borderColor: COLORS.surfaceContainer,
  },
  inputWrapError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorBg,
  },
  textInput: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    color: COLORS.onSurface,
    paddingVertical: 8,
  },
  checkBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  checkBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: '#F8F5F0',
  },
  samplesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 7,
  },
  samplesLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  sampleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  sampleBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  errorAlert: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 218, 214, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.25)',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  errorTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.error,
  },
  errorBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurface,
    marginTop: 2,
  },
  resultBox: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  resultTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  resultHeadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 180,
  },
  resultHeadline: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    flex: 1,
  },
  verdictPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  verdictPillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.onPrimary,
  },
  resultGuidance: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
  },
  resultReason: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    opacity: 0.9,
  },
  resultFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.08)',
    gap: 10,
  },
  resultNextStep: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    lineHeight: 17,
  },
  saveActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  saveRuleBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 9,
  },
  saveRuleBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onPrimary,
  },
  savedSection: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceContainer,
    gap: 10,
  },
  savedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  savedHeading: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: COLORS.onSurface,
  },
  savedHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  emptySavedText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    paddingVertical: 4,
  },
  savedList: {
    gap: 8,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
  },
  savedLeft: {
    flex: 1,
    minWidth: 0,
  },
  savedNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  savedName: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.onSurface,
    flex: 1,
  },
  savedSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
