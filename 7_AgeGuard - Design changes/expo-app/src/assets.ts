import { ImageSourcePropType } from 'react-native';

export const ASSETS = {
  logo: require('../assets/images/ageguard_app_icon_clay_1796804235708.jpg') as ImageSourcePropType,
  onboardingProtect: require('../assets/images/onboarding_protect_clay_1796804233302.jpg') as ImageSourcePropType,
  onboardingInformed: require('../assets/images/onboarding_informed_clay_1796804233788.jpg') as ImageSourcePropType,
  onboardingControl: require('../assets/images/onboarding_control_clay_1796804234936.jpg') as ImageSourcePropType,
  sarahAvatar: require('../assets/images/sarah_avatar_1794843633500.jpg') as ImageSourcePropType,
  leoAvatar: require('../assets/images/leo_avatar_1794843633876.jpg') as ImageSourcePropType,
  mayaAvatar: require('../assets/images/maya_avatar_1794843634608.jpg') as ImageSourcePropType,
};

export function getChildAvatarSource(
  avatarKey?: 'leo' | 'maya' | string,
  age?: number
): ImageSourcePropType {
  if (avatarKey === 'maya') return ASSETS.mayaAvatar;
  if (avatarKey === 'leo') return ASSETS.leoAvatar;
  if (typeof age === 'number' && age <= 9) return ASSETS.mayaAvatar;
  return ASSETS.leoAvatar;
}
