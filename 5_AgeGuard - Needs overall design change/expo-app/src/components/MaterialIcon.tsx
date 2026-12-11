import React from 'react';
import { StyleProp, TextStyle } from 'react-native';
import { MaterialIcons, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';

interface MaterialIconProps {
  name: string;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}

const MCI_MAP: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  lock_person: 'account-lock',
  lock_open_right: 'lock-open-variant',
  lock_clock: 'lock-clock',
  shield_lock: 'shield-lock',
  phonelink_erase: 'cellphone-remove',
  phonelink_lock: 'cellphone-lock',
  public_off: 'web-off',
  gpp_maybe: 'shield-alert',
  fact_check: 'clipboard-check-outline',
  smart_toy: 'robot-outline',
  smart_display: 'youtube-tv',
  family_restroom: 'human-male-female-child',
  travel_explore: 'earth',
  manage_search: 'text-box-search-outline',
  sensors: 'access-point',
  outgoing_mail: 'email-fast-outline',
  mark_email_read: 'email-check-outline',
  send_to_mobile: 'cellphone-arrow-down',
  privacy_tip: 'shield-account-outline',
  done_all: 'check-all',
  task_alt: 'check-circle-outline',
  pending_actions: 'clock-alert-outline',
  notification_important: 'bell-alert',
  notifications_active: 'bell-ring',
  verified_user: 'shield-check',
  nights_stay: 'weather-night',
  pin: 'dialpad',
  bar_chart: 'chart-bar',
};

const ION_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  wifi_off: 'wifi-outline',
};

const MI_FALLBACK: Record<string, keyof typeof MaterialIcons.glyphMap> = {
  add: 'add',
  add_circle: 'add-circle-outline',
  arrow_back: 'arrow-back',
  badge: 'badge',
  block: 'block',
  calendar_today: 'calendar-today',
  check: 'check',
  check_circle: 'check-circle',
  chevron_right: 'chevron-right',
  close: 'close',
  cloud_done: 'cloud-done',
  delete: 'delete-outline',
  download: 'download',
  download_done: 'download-done',
  edit: 'edit',
  error: 'error-outline',
  error_outline: 'error-outline',
  expand_less: 'expand-less',
  expand_more: 'expand-more',
  face: 'face',
  file_download: 'file-download',
  filter_list: 'filter-list',
  fingerprint: 'fingerprint',
  forum: 'forum',
  groups: 'groups',
  headphones: 'headphones',
  help: 'help-outline',
  history: 'history',
  home: 'home',
  hourglass_bottom: 'hourglass-bottom',
  hourglass_empty: 'hourglass-empty',
  hourglass_top: 'hourglass-top',
  info: 'info-outline',
  link: 'link',
  link_off: 'link-off',
  lock: 'lock',
  lock_open: 'lock-open',
  lock_reset: 'lock-reset',
  logout: 'logout',
  mail: 'mail-outline',
  manage_accounts: 'manage-accounts',
  menu_book: 'menu-book',
  notifications: 'notifications-none',
  pause_circle: 'pause-circle-outline',
  person_add: 'person-add-alt-1',
  policy: 'policy',
  refresh: 'refresh',
  restore: 'restore',
  schedule: 'schedule',
  school: 'school',
  science: 'science',
  search: 'search',
  security: 'security',
  settings: 'settings',
  shield: 'shield',
  smartphone: 'smartphone',
  sports_esports: 'sports-esports',
  sync: 'sync',
  timer: 'timer',
  tune: 'tune',
  undo: 'undo',
  verified: 'verified',
  visibility: 'visibility',
  visibility_off: 'visibility-off',
  warning: 'warning-amber',
  wifi: 'wifi',
  wifi_off: 'wifi-off',
};

export const MaterialIcon: React.FC<MaterialIconProps> = ({
  name,
  size = 20,
  color = '#0d1c2f',
  style,
}) => {
  if (MCI_MAP[name]) {
    return (
      <MaterialCommunityIcons
        name={MCI_MAP[name]}
        size={size}
        color={color}
        style={style}
      />
    );
  }
  const miName = MI_FALLBACK[name];
  if (miName) {
    return (
      <MaterialIcons
        name={miName}
        size={size}
        color={color}
        style={style}
      />
    );
  }
  if (ION_MAP[name]) {
    return (
      <Ionicons
        name={ION_MAP[name]}
        size={size}
        color={color}
        style={style}
      />
    );
  }
  return (
    <MaterialIcons
      name="help-outline"
      size={size}
      color={color}
      style={style}
    />
  );
};
