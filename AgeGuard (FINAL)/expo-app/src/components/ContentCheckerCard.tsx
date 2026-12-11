import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { BUTTON_STYLES, CARD_STYLES, COLORS, FONTS } from '../theme';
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
      setErrorMsg('Please enter an app or website name first.');
      setResult(null);
      return;
    }
    if (trimmed.length < 2) {
      setErrorMsg('Please enter at least 2 characters.');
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
        res.error || 'Something went wrong. Your changes were not saved.'
      );
      showToast(
        res.error || 'Something went wrong. Your changes were not saved.',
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
          showToast('Saved rule change reversed.', 'undo');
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
      showToast('Could not remove item. Please try again.', 'error', 'danger');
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
          showToast(`"${removed.item.name}" restored.`, 'restore', 'success');
        },
      }
    );
  };

  const getBadgeStyle = (verdict: ContentCheckResult['verdict']) => {
    switch (verdict) {
      case 'allowed':
        return {
          bg: COLORS.peachClay,
          border: COLORS.roseBorder,
          text: COLORS.softCharcoal,
          icon: 'check_circle',
          label: 'Safe to Use',
        };
      case 'caution':
        return {
          bg: COLORS.surfaceSubtle,
          border: COLORS.dustyRose,
          text: COLORS.roseDeep,
          icon: 'info',
          label: 'Use with Supervision',
        };
      case 'restricted':
        return {
          bg: COLORS.errorBg,
          border: COLORS.dustyRose,
          text: COLORS.error,
          icon: 'block',
          label: 'Blocked for Child',
        };
      default:
        return {
          bg: COLORS.surfaceSubtle,
          border: COLORS.dustyRose,
          text: COLORS.softCharcoal,
          icon: 'help',
          label: 'Needs Parent Review',
        };
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.heading}>Content Checker</Text>
          <Text style={styles.subheading}>Check any app or site, then allow or block</Text>
        </View>
      </View>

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
                style={[styles.childChip, active && styles.childChipActive]}
              >
                <Text style={[styles.childChipText, active && styles.childChipTextActive]}>
                  {c.name.split(' ')[0]} · {c.age}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <View style={styles.noChildNotice}>
          <Text style={styles.noChildText}>Add a child profile to save custom rules.</Text>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigate('profiles')}
            style={styles.noChildLinkBtn}
          >
            <Text style={styles.noChildLinkText}>Add Child</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.searchRow}>
        <View
          style={[
            styles.inputWrap,
            errorMsg ? styles.inputWrapError : styles.inputWrapDefault,
          ]}
        >
          <MaterialIcon name="search" size={18} color={COLORS.textSecondary} />
          <TextInput
            value={query}
            onChangeText={(txt) => {
              setQuery(txt);
              if (errorMsg) setErrorMsg(null);
            }}
            onSubmitEditing={() => runCheck(query)}
            returnKeyType="search"
            placeholder="App or website name"
            placeholderTextColor={COLORS.textMuted}
            style={styles.textInput}
          />
        </View>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => runCheck(query)}
          style={styles.checkBtn}
        >
          <Text style={styles.checkBtnText}>Check</Text>
        </TouchableOpacity>
      </View>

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
          <MaterialIcon name="error" size={18} color={COLORS.error} style={{ marginTop: 1 }} />
          <Text style={styles.errorBody}>{errorMsg}</Text>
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
                <MaterialIcon name={badge.icon} size={19} filled color={badge.text} />
                <Text style={[styles.resultHeadline, { color: badge.text }]}>
                  {result.headline}
                </Text>
              </View>
              <Text style={[styles.verdictText, { color: badge.text }]}>{badge.label}</Text>
            </View>

            <Text style={[styles.resultGuidance, { color: badge.text }]}>
              {result.ageGuidance}
            </Text>
            <Text style={[styles.resultReason, { color: badge.text }]}>
              {result.reason}
            </Text>

            <View style={styles.resultFooter}>
              <Text style={[styles.resultNextStep, { color: badge.text }]}>
                <Text style={{ fontFamily: FONTS.sansBold }}>Next: </Text>
                {result.recommendation}
              </Text>
              <View style={styles.saveActionsRow}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleSaveRuleRequest(result.query, 'allowed')}
                  style={[styles.saveRuleBtn, styles.saveRuleAllow]}
                >
                  <Text style={styles.saveRuleBtnText}>Save Allowed</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleSaveRuleRequest(result.query, 'blocked')}
                  style={[styles.saveRuleBtn, styles.saveRuleBlock]}
                >
                  <Text style={styles.saveRuleBtnText}>Save Blocked</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );
      })()}

      <View style={styles.savedSection}>
        <Text style={styles.savedHeading}>
          Saved Rules ({savedContentRules.length})
        </Text>

        {savedContentRules.length === 0 ? (
          <Text style={styles.emptySavedText}>
            No saved rules yet. Check any app or site above.
          </Text>
        ) : (
          <View style={styles.savedList}>
            {savedContentRules.map((item, idx) => (
              <View
                key={item.id}
                style={[
                  styles.savedRow,
                  idx < savedContentRules.length - 1 && styles.savedRowDivider,
                ]}
              >
                <View style={styles.savedLeft}>
                  <MaterialIcon
                    name={item.rule === 'allowed' ? 'check_circle' : 'block'}
                    size={16}
                    color={item.rule === 'allowed' ? COLORS.softCharcoal : COLORS.error}
                  />
                  <View style={styles.savedTextCol}>
                    <Text numberOfLines={1} style={styles.savedName}>
                      {item.name}
                    </Text>
                    <Text numberOfLines={1} style={styles.savedSub}>
                      {item.childName} · {item.rule === 'allowed' ? 'Allowed' : 'Blocked'}
                    </Text>
                  </View>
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
                  <MaterialIcon name="delete_outline" size={18} color={COLORS.textSecondary} />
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
        title="Remove Saved Rule?"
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
    ...CARD_STYLES.base,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  heading: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.softCharcoal,
  },
  subheading: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  childToggleWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  childChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    minHeight: 34,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    justifyContent: 'center',
  },
  childChipActive: {
    backgroundColor: COLORS.peachClay,
    borderColor: COLORS.dustyRose,
  },
  childChipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  childChipTextActive: {
    color: COLORS.softCharcoal,
    fontFamily: FONTS.sansBold,
  },
  noChildNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noChildText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  noChildLinkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.peachClay,
  },
  noChildLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  inputWrap: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
  },
  inputWrapDefault: {
    borderColor: COLORS.border,
  },
  inputWrapError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorBg,
  },
  textInput: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
    paddingVertical: 8,
  },
  checkBtn: {
    ...BUTTON_STYLES.primary,
    minHeight: 46,
    paddingHorizontal: 16,
  },
  checkBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.blushWhite,
  },
  samplesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  samplesLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  sampleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.hairline,
  },
  sampleBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  errorAlert: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  errorBody: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.errorDeep,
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
    gap: 6,
  },
  resultHeadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 160,
  },
  resultHeadline: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    flex: 1,
  },
  verdictText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
  },
  resultGuidance: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
  },
  resultReason: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  resultFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(74, 74, 74, 0.12)',
    gap: 10,
  },
  resultNextStep: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    lineHeight: 18,
  },
  saveActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  saveRuleBtn: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveRuleAllow: {
    backgroundColor: COLORS.softCharcoal,
  },
  saveRuleBlock: {
    backgroundColor: COLORS.error,
  },
  saveRuleBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.blushWhite,
  },
  savedSection: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    gap: 8,
  },
  savedHeading: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  emptySavedText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
    paddingVertical: 2,
  },
  savedList: {
    marginTop: 2,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
  },
  savedRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  savedLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  savedTextCol: {
    flex: 1,
    minWidth: 0,
  },
  savedName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  savedSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  deleteBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
