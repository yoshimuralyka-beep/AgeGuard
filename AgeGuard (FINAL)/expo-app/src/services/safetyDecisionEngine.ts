import { ActivityStatus, ChildProfile, ContentCheckResult } from '../types';

export type GuardLevelId = 'junior' | 'preteen' | 'teen' | 'youth';

export type SafetyContentCategory =
  | 'kid-friendly'
  | 'age-appropriate-general'
  | 'social-media'
  | 'open-chat'
  | 'mature-16-plus'
  | 'adult-explicit'
  | 'harmful-or-payments'
  | 'unclassified-new';

export type SafetyDecisionOutcome = ActivityStatus; // 'allowed' | 'blocked' | 'pending'

export interface SafetyEvaluationInput {
  title: string;
  childAge: number;
  guardLevelLabel?: string;
  categoryHint?: SafetyContentCategory;
  minAgeRating?: number;
  durationMinutes?: number;
}

export interface SafetyDecisionResult {
  decision: SafetyDecisionOutcome;
  decisionSource: 'automatic' | 'parent-required';
  guardLevelId: GuardLevelId;
  guardLevelLabel: string;
  category: SafetyContentCategory;
  categoryLabel: string;
  minAgeRating: number;
  badgeText?: string;
  alertTitle?: string;
  alertDescription: string;
  metaRight?: string;
}

export const GUARD_LEVEL_LABELS: Record<GuardLevelId, string> = {
  junior: 'Junior Guard (6–9 yrs)',
  preteen: 'Pre-Teen Guard (10–11 yrs)',
  teen: 'Teen Guard (12–14 yrs)',
  youth: 'Youth Guard (15–17 yrs)',
};

export function getGuardLevelIdForAge(age: number): GuardLevelId {
  if (age <= 9) return 'junior';
  if (age <= 11) return 'preteen';
  if (age <= 14) return 'teen';
  return 'youth';
}

export function getGuardLevelLabelForAge(age: number): string {
  return GUARD_LEVEL_LABELS[getGuardLevelIdForAge(age)];
}

export function normalizeGuardLevelId(
  guardLevelLabel: string | undefined,
  fallbackAge: number
): GuardLevelId {
  const lower = (guardLevelLabel || '').toLowerCase();
  if (lower.includes('junior')) return 'junior';
  if (lower.includes('pre-teen') || lower.includes('preteen')) return 'preteen';
  if (lower.includes('youth')) return 'youth';
  if (lower.includes('teen')) return 'teen';
  return getGuardLevelIdForAge(fallbackAge);
}

export function classifyQueryCategory(rawTitle: string): {
  category: SafetyContentCategory;
  categoryLabel: string;
  minAgeRating: number;
} {
  const q = rawTitle.trim().toLowerCase();

  if (
    q.includes('adult') ||
    q.includes('nsfw') ||
    q.includes('porn') ||
    q.includes('xxx') ||
    q.includes('explicit')
  ) {
    return {
      category: 'adult-explicit',
      categoryLabel: 'Adult Website · 18+',
      minAgeRating: 18,
    };
  }

  if (
    q.includes('malware') ||
    q.includes('phish') ||
    q.includes('scam') ||
    q.includes('cheat') ||
    q.includes('in-app') ||
    q.includes('payment') ||
    q.includes('casino') ||
    q.includes('betting') ||
    q.includes('unverified apk') ||
    q.includes('unsafe ad') ||
    q.includes('harmful')
  ) {
    return {
      category: 'harmful-or-payments',
      categoryLabel: 'Unsafe / Payments',
      minAgeRating: 18,
    };
  }

  if (
    q.includes('omegle') ||
    q.includes('anonymous chat') ||
    q.includes('unmoderated') ||
    q.includes('voice chat') ||
    q.includes('stranger chat')
  ) {
    return {
      category: 'open-chat',
      categoryLabel: 'Open / Unmoderated Chat',
      minAgeRating: 16,
    };
  }

  if (
    q.includes('reddit') ||
    q.includes('gta') ||
    q.includes('call of duty') ||
    q.includes('16+') ||
    q.includes('mature game')
  ) {
    return {
      category: 'mature-16-plus',
      categoryLabel: 'Mature App · Ages 16+',
      minAgeRating: 16,
    };
  }

  if (
    q.includes('tiktok') ||
    q.includes('instagram') ||
    q.includes('snapchat') ||
    q.includes('discord') ||
    q.includes('facebook') ||
    q.includes('social')
  ) {
    return {
      category: 'social-media',
      categoryLabel: 'Social Platform · Ages 13+',
      minAgeRating: 13,
    };
  }

  if (
    q.includes('khan') ||
    q.includes('pbs') ||
    q.includes('duolingo') ||
    q.includes('scratch') ||
    q.includes('national geographic') ||
    q.includes('spotify kids') ||
    q.includes('youtube kids') ||
    q.includes('classroom')
  ) {
    return {
      category: 'kid-friendly',
      categoryLabel: 'Kid-Friendly Learning',
      minAgeRating: 6,
    };
  }

  if (
    q.includes('minecraft') ||
    q.includes('youtube creators') ||
    q.includes('roblox') ||
    q.includes('creative')
  ) {
    return {
      category: 'age-appropriate-general',
      categoryLabel: 'General Media · Ages 10+',
      minAgeRating: 10,
    };
  }

  return {
    category: 'unclassified-new',
    categoryLabel: 'New / Unclassified App',
    minAgeRating: 12,
  };
}

function defaultCategoryLabel(cat: SafetyContentCategory): string {
  switch (cat) {
    case 'kid-friendly':
      return 'Kid-Friendly';
    case 'age-appropriate-general':
      return 'General · Ages 10+';
    case 'social-media':
      return 'Social · Ages 13+';
    case 'open-chat':
      return 'Open Chat';
    case 'mature-16-plus':
      return 'Mature · Ages 16+';
    case 'adult-explicit':
      return 'Adult · 18+';
    case 'harmful-or-payments':
      return 'Harmful / Payments';
    case 'unclassified-new':
      return 'New / Unclassified';
  }
}

/**
 * Single centralized safety decision engine used across Sample generation,
 * Activity evaluation, Pending Requests, and Content Checker.
 */
export function evaluateSafetyDecision(
  input: SafetyEvaluationInput
): SafetyDecisionResult {
  const guardLevelId = normalizeGuardLevelId(input.guardLevelLabel, input.childAge);
  const guardLevelLabel = GUARD_LEVEL_LABELS[guardLevelId];
  const inferred = classifyQueryCategory(input.title);
  const category = input.categoryHint ?? inferred.category;
  const minAgeRating = input.minAgeRating ?? inferred.minAgeRating;
  const categoryLabel = input.categoryHint
    ? defaultCategoryLabel(input.categoryHint)
    : inferred.categoryLabel;

  // 1. Universally prohibited categories across ALL four Guard Levels
  if (category === 'adult-explicit' || category === 'harmful-or-payments') {
    return {
      decision: 'blocked',
      decisionSource: 'automatic',
      guardLevelId,
      guardLevelLabel,
      category,
      categoryLabel,
      minAgeRating,
      alertTitle: `Blocked automatically (${guardLevelLabel})`,
      alertDescription:
        category === 'adult-explicit'
          ? 'Explicit adult content is blocked across all Guard Levels.'
          : 'Harmful apps and unsafe payment links are blocked automatically.',
      metaRight: 'Auto-blocked',
    };
  }

  // 2. Junior Guard (6-9 yrs): kid-friendly only; blocks social, open chat, mature, unclassified
  if (guardLevelId === 'junior') {
    if (category === 'kid-friendly') {
      return {
        decision: 'allowed',
        decisionSource: 'automatic',
        guardLevelId,
        guardLevelLabel,
        category,
        categoryLabel,
        minAgeRating,
        badgeText: 'Allowed · Kid-Friendly',
        alertDescription: 'Approved automatically for Junior Guard (6–9 yrs).',
        metaRight: input.durationMinutes ? `${input.durationMinutes} mins` : 'Allowed',
      };
    }

    return {
      decision: 'blocked',
      decisionSource: 'automatic',
      guardLevelId,
      guardLevelLabel,
      category,
      categoryLabel,
      minAgeRating,
      alertTitle: 'Blocked by Junior Guard',
      alertDescription:
        category === 'social-media'
          ? 'Social media is automatically blocked under Junior Guard (6–9 yrs).'
          : category === 'open-chat'
          ? 'Open chats are automatically blocked under Junior Guard (6–9 yrs).'
          : 'Only verified kid-friendly apps are allowed under Junior Guard.',
      metaRight: 'Auto-blocked',
    };
  }

  // 3. Pre-Teen Guard (10-11 yrs): allows kid-friendly & 10+, blocks social/mature/chat, asks parent for new unclassified apps
  if (guardLevelId === 'preteen') {
    if (category === 'kid-friendly' || category === 'age-appropriate-general') {
      return {
        decision: 'allowed',
        decisionSource: 'automatic',
        guardLevelId,
        guardLevelLabel,
        category,
        categoryLabel,
        minAgeRating,
        badgeText: 'Allowed · Pre-Teen Safe',
        alertDescription: 'Appropriate for Pre-Teen Guard (10–11 yrs).',
        metaRight: input.durationMinutes ? `${input.durationMinutes} mins` : 'Allowed',
      };
    }

    if (category === 'unclassified-new') {
      return {
        decision: 'pending',
        decisionSource: 'parent-required',
        guardLevelId,
        guardLevelLabel,
        category,
        categoryLabel,
        minAgeRating,
        alertTitle: 'Parent approval needed',
        alertDescription:
          'New unclassified app. Pre-Teen Guard asks you before allowing access.',
        metaRight: 'New app · Waiting',
      };
    }

    return {
      decision: 'blocked',
      decisionSource: 'automatic',
      guardLevelId,
      guardLevelLabel,
      category,
      categoryLabel,
      minAgeRating,
      alertTitle: 'Blocked by Pre-Teen Guard',
      alertDescription:
        category === 'social-media'
          ? 'Social platforms are blocked by default under Pre-Teen Guard.'
          : category === 'open-chat'
          ? 'Unmoderated open chat is blocked under Pre-Teen Guard.'
          : 'Mature games and 16+ apps are blocked under Pre-Teen Guard.',
      metaRight: 'Auto-blocked',
    };
  }

  // 4. Teen Guard (12-14 yrs): blocks 16+, adult, unmoderated chat; allows suitable content; reviews genuinely uncertain/new or 13+ social
  if (guardLevelId === 'teen') {
    if (category === 'kid-friendly' || category === 'age-appropriate-general') {
      return {
        decision: 'allowed',
        decisionSource: 'automatic',
        guardLevelId,
        guardLevelLabel,
        category,
        categoryLabel,
        minAgeRating,
        badgeText: 'Allowed · Teen Guard',
        alertDescription: 'Age-appropriate content allowed under Teen Guard.',
        metaRight: input.durationMinutes ? `${input.durationMinutes} mins` : 'Allowed',
      };
    }

    if (category === 'mature-16-plus' || category === 'open-chat') {
      return {
        decision: 'blocked',
        decisionSource: 'automatic',
        guardLevelId,
        guardLevelLabel,
        category,
        categoryLabel,
        minAgeRating,
        alertTitle: 'Blocked by Teen Guard',
        alertDescription:
          category === 'open-chat'
            ? 'Unmoderated chat is automatically blocked under Teen Guard.'
            : 'Apps rated 16+ are automatically blocked under Teen Guard (12–14 yrs).',
        metaRight: 'Auto-blocked',
      };
    }

    if (category === 'social-media') {
      if (input.childAge < 13) {
        return {
          decision: 'blocked',
          decisionSource: 'automatic',
          guardLevelId,
          guardLevelLabel,
          category,
          categoryLabel,
          minAgeRating,
          alertTitle: 'Blocked by Teen Guard',
          alertDescription: 'Social apps rated 13+ are blocked while your child is 12.',
          metaRight: 'Auto-blocked',
        };
      }
      return {
        decision: 'pending',
        decisionSource: 'parent-required',
        guardLevelId,
        guardLevelLabel,
        category,
        categoryLabel,
        minAgeRating,
        alertTitle: 'Parent approval needed',
        alertDescription: 'Rated 13+. Review social platform access for Teen Guard.',
        metaRight: 'Rated 13+ · Waiting',
      };
    }

    // unclassified-new
    return {
      decision: 'pending',
      decisionSource: 'parent-required',
      guardLevelId,
      guardLevelLabel,
      category,
      categoryLabel,
      minAgeRating,
      alertTitle: 'Parent approval needed',
      alertDescription: 'Unclassified app. Review before allowing under Teen Guard.',
      metaRight: 'Unclassified · Waiting',
    };
  }

  // 5. Youth Guard (15-17 yrs): blocks adult & harmful; supports teen independence; only asks for genuinely high-risk uncertain open chat
  if (category === 'open-chat') {
    return {
      decision: 'pending',
      decisionSource: 'parent-required',
      guardLevelId,
      guardLevelLabel,
      category,
      categoryLabel,
      minAgeRating,
      alertTitle: 'Parent review recommended',
      alertDescription: 'Unmoderated open chat. Youth Guard flags high-risk chat for review.',
      metaRight: 'High-risk · Waiting',
    };
  }

  if (category === 'mature-16-plus' && input.childAge < 16) {
    return {
      decision: 'blocked',
      decisionSource: 'automatic',
      guardLevelId,
      guardLevelLabel,
      category,
      categoryLabel,
      minAgeRating,
      alertTitle: 'Blocked by age rating (16+)',
      alertDescription: 'Rated 16+ and blocked while your teen is 15.',
      metaRight: 'Auto-blocked',
    };
  }

  return {
    decision: 'allowed',
    decisionSource: 'automatic',
    guardLevelId,
    guardLevelLabel,
    category,
    categoryLabel,
    minAgeRating,
    badgeText: 'Allowed · Youth Guard',
    alertDescription: 'Age-appropriate access allowed under Youth Guard (15–17 yrs).',
    metaRight: input.durationMinutes ? `${input.durationMinutes} mins` : 'Allowed',
  };
}

export function evaluateContentCheckForChild(
  query: string,
  child?: Pick<ChildProfile, 'name' | 'age' | 'tier'>
): ContentCheckResult {
  const firstName = child ? child.name.split(' ')[0] : 'your child';
  const age = child ? child.age : 12;
  const evalRes = evaluateSafetyDecision({
    title: query,
    childAge: age,
    guardLevelLabel: child?.tier,
  });

  if (evalRes.decision === 'allowed') {
    return {
      query,
      verdict: 'allowed',
      headline: `Allowed for ${firstName} (${evalRes.guardLevelLabel})`,
      ageGuidance: `${evalRes.categoryLabel} · Ages ${evalRes.minAgeRating}+`,
      reason: evalRes.alertDescription,
      recommendation: 'Allowed automatically under the current Guard Level.',
    };
  }

  if (evalRes.decision === 'pending') {
    return {
      query,
      verdict: 'caution',
      headline: `Parent approval needed for ${firstName}`,
      ageGuidance: `${evalRes.categoryLabel} · Ages ${evalRes.minAgeRating}+`,
      reason: evalRes.alertDescription,
      recommendation: 'Review this request before allowing access.',
    };
  }

  return {
    query,
    verdict: 'restricted',
    headline: `Blocked for ${firstName} (${evalRes.guardLevelLabel})`,
    ageGuidance: `${evalRes.categoryLabel} · Ages ${evalRes.minAgeRating}+`,
    reason: evalRes.alertDescription,
    recommendation: 'Automatically blocked by the active Guard Level.',
  };
}
