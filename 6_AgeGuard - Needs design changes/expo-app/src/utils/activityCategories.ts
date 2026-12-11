import { ActivityLogEntry } from '../types';

export type ActivityCategoryId =
  | 'all'
  | 'learning'
  | 'games'
  | 'videos'
  | 'web-social'
  | 'safety';

export interface ActivityCategoryDef {
  id: Exclude<ActivityCategoryId, 'all'>;
  label: string;
  shortLabel: string;
  description: string;
  icon: string;
  bgTint: string;
  iconColor: string;
}

export const ACTIVITY_CATEGORIES: ReadonlyArray<ActivityCategoryDef> = [
  {
    id: 'learning',
    label: 'School & Learning',
    shortLabel: 'Learning',
    description: 'Homework portals, science, and study apps',
    icon: 'school',
    bgTint: '#F0F4EC',
    iconColor: '#485E3B',
  },
  {
    id: 'games',
    label: 'Games & Apps',
    shortLabel: 'Games',
    description: 'Games and interactive play apps',
    icon: 'sports_esports',
    bgTint: '#F1ECF8',
    iconColor: '#5E4B80',
  },
  {
    id: 'videos',
    label: 'Videos & Audio',
    shortLabel: 'Videos',
    description: 'Video channels, tutorials, and audio stories',
    icon: 'smart_display',
    bgTint: '#FBF1EE',
    iconColor: '#964732',
  },
  {
    id: 'web-social',
    label: 'Web & Social',
    shortLabel: 'Web & Social',
    description: 'Websites, social invites, and AI chat filters',
    icon: 'travel_explore',
    bgTint: '#FCEEED',
    iconColor: '#8C302B',
  },
  {
    id: 'safety',
    label: 'Safety & Approvals',
    shortLabel: 'Safety',
    description: 'Device safety checks and parent decisions',
    icon: 'shield',
    bgTint: '#EFEBF5',
    iconColor: '#382A45',
  },
];

export function classifyActivityCategory(
  entry: ActivityLogEntry
): Exclude<ActivityCategoryId, 'all'> {
  const cat = entry.category.toLowerCase();
  const title = entry.title.toLowerCase();

  if (
    cat.includes('school') ||
    cat.includes('learning') ||
    cat.includes('homework') ||
    entry.icon === 'school' ||
    entry.icon === 'science' ||
    entry.icon === 'menu_book'
  ) {
    return 'learning';
  }

  if (
    cat.includes('gam') ||
    entry.icon === 'sports_esports' ||
    title.includes('roblox')
  ) {
    return 'games';
  }

  if (
    cat.includes('video') ||
    cat.includes('audio') ||
    cat.includes('stor') ||
    entry.icon === 'smart_display' ||
    entry.icon === 'headphones'
  ) {
    return 'videos';
  }

  if (
    cat.includes('social') ||
    cat.includes('web') ||
    cat.includes('ai') ||
    entry.icon === 'forum' ||
    entry.icon === 'smart_toy' ||
    entry.icon === 'gpp_maybe' ||
    entry.icon === 'block'
  ) {
    return 'web-social';
  }

  return 'safety';
}

export function getCategoryDef(
  id: Exclude<ActivityCategoryId, 'all'>
): ActivityCategoryDef {
  return (
    ACTIVITY_CATEGORIES.find((c) => c.id === id) ||
    ACTIVITY_CATEGORIES[ACTIVITY_CATEGORIES.length - 1]
  );
}

export function getProtectionExplanation(entry: ActivityLogEntry): {
  headline: string;
  ruleLabel: string;
  explanation: string;
} {
  if (entry.status === 'pending') {
    return {
      headline: `Waiting for your decision for ${entry.childName}`,
      ruleLabel: 'Parent Approval Required',
      explanation:
        entry.actionType === 'pending-playlist'
          ? `${entry.childName} requested to watch "${entry.title}" ("Origami Safari Tutorials"). It stays paused until you allow or block it.`
          : `${entry.childName} asked to open "${entry.title}". Nothing opens on their device until you allow it.`,
    };
  }

  if (entry.status === 'blocked') {
    return {
      headline: entry.alertTitle || 'Stopped automatically by AgeGuard',
      ruleLabel:
        entry.actionType === 'rule'
          ? 'Age & Content Rule'
          : entry.actionType === 'diagnostics'
          ? 'Safe Device & Web Check'
          : 'Blocked by Safety Rules',
      explanation:
        entry.alertDescription ||
        `AgeGuard stopped "${entry.title}" before it could open on ${entry.childName}'s device.`,
    };
  }

  return {
    headline: entry.badgeText || `Allowed safely for ${entry.childName}`,
    ruleLabel: 'Approved Safe Activity',
    explanation: entry.metaRight
      ? `"${entry.title}" matched ${entry.childName}'s safety rules (${entry.metaRight}).`
      : `"${entry.title}" matched ${entry.childName}'s safety rules and is safe to use.`,
  };
}
