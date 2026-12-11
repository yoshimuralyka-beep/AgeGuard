import React from 'react';
import { StyleProp, TextStyle } from 'react-native';
import { MaterialIcons, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme';

interface MaterialIconProps {
  name: string;
  size?: number;
  color?: string;
  filled?: boolean;
  style?: StyleProp<TextStyle>;
}

const MCI_OUTLINE_MAP: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  home: 'home-outline',
  settings: 'cog-outline',
  shield: 'shield-outline',
  check_circle: 'check-circle-outline',
  notifications: 'bell-outline',
  notifications_active: 'bell-ring-outline',
  notification_important: 'bell-alert-outline',
  person: 'account-outline',
  group: 'account-group-outline',
  groups: 'account-group-outline',
  lock: 'lock-outline',
  lock_open: 'lock-open-outline',
  lock_open_right: 'lock-open-variant-outline',
  lock_person: 'account-lock-outline',
  lock_clock: 'lock-clock',
  shield_lock: 'shield-lock-outline',
  phonelink_erase: 'cellphone-remove',
  phonelink_lock: 'cellphone-lock',
  phonelink_setup: 'cellphone-cog',
  public_off: 'web-off',
  gpp_maybe: 'shield-alert-outline',
  fact_check: 'clipboard-check-outline',
  smart_toy: 'robot-outline',
  smart_display: 'youtube-tv',
  family_restroom: 'human-male-female-child',
  travel_explore: 'earth',
  manage_search: 'text-box-search-outline',
  sensors: 'access-point',
  outgoing_mail: 'email-fast-outline',
  mark_email_read: 'email-check-outline',
  mark_email_unread: 'email-mark-as-unread',
  send_to_mobile: 'cellphone-arrow-down',
  privacy_tip: 'shield-account-outline',
  done_all: 'check-all',
  task_alt: 'check-circle-outline',
  pending_actions: 'clock-alert-outline',
  verified_user: 'shield-check-outline',
  nights_stay: 'weather-night',
  pin: 'dialpad',
  bar_chart: 'chart-bar',
  auto_awesome: 'auto-fix',
  password: 'form-textbox-password',
  sms_failed: 'message-alert-outline',
  videocam_off: 'video-off-outline',
  add_a_photo: 'camera-plus-outline',
  apps: 'apps',
  bug_report: 'bug-outline',
  delete: 'trash-can-outline',
  delete_outline: 'trash-can-outline',
  help: 'help-circle-outline',
  help_outline: 'help-circle-outline',
  info: 'information-outline',
  info_outline: 'information-outline',
  public: 'earth',
  restart_alt: 'restart',
  error: 'alert-circle-outline',
  error_outline: 'alert-circle-outline',
  warning: 'alert-outline',
  verified: 'check-decagram-outline',
  schedule: 'clock-outline',
  timer: 'timer-outline',
  photo_camera: 'camera-outline',
  photo_library: 'image-multiple-outline',
  edit: 'pencil-outline',
  block: 'cancel',
};

const MCI_FILLED_MAP: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  home: 'home',
  settings: 'cog',
  shield: 'shield',
  check_circle: 'check-circle',
  notifications: 'bell',
  notifications_active: 'bell-ring',
  notification_important: 'bell-alert',
  person: 'account',
  group: 'account-group',
  groups: 'account-group',
  lock: 'lock',
  lock_open: 'lock-open',
  lock_open_right: 'lock-open-variant',
  lock_person: 'account-lock',
  shield_lock: 'shield-lock',
  gpp_maybe: 'shield-alert',
  verified_user: 'shield-check',
  privacy_tip: 'shield-account',
  family_restroom: 'human-male-female-child',
  delete: 'trash-can',
  help: 'help-circle',
  info: 'information',
  error: 'alert-circle',
  warning: 'alert',
  verified: 'check-decagram',
  schedule: 'clock',
  timer: 'timer',
  photo_camera: 'camera',
  photo_library: 'image-multiple',
  edit: 'pencil',
  block: 'cancel',
};

const ION_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  wifi_off: 'wifi-outline',
};

const MI_FALLBACK: Record<string, keyof typeof MaterialIcons.glyphMap> = {
  add: 'add',
  add_alarm: 'add-alarm',
  add_circle: 'add-circle-outline',
  admin_panel_settings: 'admin-panel-settings',
  arrow_back: 'arrow-back',
  arrow_forward: 'arrow-forward',
  badge: 'badge',
  block: 'block',
  bolt: 'bolt',
  calendar_today: 'calendar-today',
  check: 'check',
  check_circle: 'check-circle',
  chevron_right: 'chevron-right',
  child_care: 'child-care',
  close: 'close',
  cloud_done: 'cloud-done',
  content_copy: 'content-copy',
  delete: 'delete-outline',
  download: 'download',
  download_done: 'download-done',
  edit: 'edit',
  edit_note: 'edit-note',
  error: 'error-outline',
  error_outline: 'error-outline',
  expand_less: 'expand-less',
  expand_more: 'expand-more',
  face: 'face',
  file_download: 'file-download',
  filter_list: 'filter-list',
  fingerprint: 'fingerprint',
  forum: 'forum',
  group: 'group',
  groups: 'groups',
  headphones: 'headphones',
  help: 'help-outline',
  help_outline: 'help-outline',
  history: 'history',
  home: 'home',
  hourglass_bottom: 'hourglass-bottom',
  hourglass_empty: 'hourglass-empty',
  hourglass_top: 'hourglass-top',
  info: 'info-outline',
  keyboard: 'keyboard',
  language: 'language',
  link: 'link',
  link_off: 'link-off',
  lock: 'lock',
  lock_open: 'lock-open',
  lock_outline: 'lock-outline',
  lock_reset: 'lock-reset',
  logout: 'logout',
  mail: 'mail-outline',
  manage_accounts: 'manage-accounts',
  menu_book: 'menu-book',
  notifications: 'notifications-none',
  pause_circle: 'pause-circle-outline',
  person: 'person',
  person_add: 'person-add-alt-1',
  phone_iphone: 'phone-iphone',
  photo_camera: 'photo-camera',
  photo_library: 'photo-library',
  policy: 'policy',
  qr_code_2: 'qr-code-2',
  qr_code_scanner: 'qr-code-scanner',
  record_voice_over: 'record-voice-over',
  refresh: 'refresh',
  remove: 'remove',
  restore: 'restore',
  schedule: 'schedule',
  school: 'school',
  science: 'science',
  search: 'search',
  security: 'security',
  settings: 'settings',
  shield: 'shield',
  slideshow: 'slideshow',
  smartphone: 'smartphone',
  sports_esports: 'sports-esports',
  swap_horiz: 'swap-horiz',
  sync: 'sync',
  timeline: 'timeline',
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
  color = COLORS.textPrimary,
  filled = false,
  style,
}) => {
  if (filled && MCI_FILLED_MAP[name]) {
    return (
      <MaterialCommunityIcons
        name={MCI_FILLED_MAP[name]}
        size={size}
        color={color}
        style={style}
      />
    );
  }
  if (MCI_OUTLINE_MAP[name]) {
    return (
      <MaterialCommunityIcons
        name={MCI_OUTLINE_MAP[name]}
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
    <MaterialCommunityIcons
      name="shield-outline"
      size={size}
      color={color}
      style={style}
    />
  );
};
