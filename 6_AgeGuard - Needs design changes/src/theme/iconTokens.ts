export type WarmOrchidIconTone =
  | 'primary'
  | 'navSelected'
  | 'navIdle'
  | 'lavender'
  | 'sage'
  | 'terracotta'
  | 'blocked'
  | 'charcoal'
  | 'onDark'
  | 'onDarkAccent'
  | 'disabled';

export interface WebIconToneDef {
  iconColor: string;
  containerBg: string;
  borderColor: string;
  textColor: string;
  /** Tailwind class trio for background, text, and border */
  boxClass: string;
  /** Tailwind class for standalone icon */
  iconClass: string;
}

export const ICON_TONES: Record<WarmOrchidIconTone, WebIconToneDef> = {
  primary: {
    iconColor: '#382A45',
    containerBg: '#EFEBF5',
    borderColor: '#D5C8EB',
    textColor: '#382A45',
    boxClass: 'bg-[#EFEBF5] text-[#382A45] border-[#D5C8EB]',
    iconClass: 'text-[#382A45]',
  },
  navSelected: {
    iconColor: '#382A45',
    containerBg: '#F1ECF8',
    borderColor: '#D5C8EB',
    textColor: '#382A45',
    boxClass: 'bg-[#F1ECF8] text-[#382A45] border-[#D5C8EB]',
    iconClass: 'text-[#382A45]',
  },
  navIdle: {
    iconColor: '#5F5965',
    containerBg: 'transparent',
    borderColor: 'transparent',
    textColor: '#5F5965',
    boxClass: 'bg-transparent text-[#5F5965] border-transparent',
    iconClass: 'text-[#5F5965]',
  },
  lavender: {
    iconColor: '#5E4B80',
    containerBg: '#F1ECF8',
    borderColor: '#D5C8EB',
    textColor: '#5E4B80',
    boxClass: 'bg-[#F1ECF8] text-[#5E4B80] border-[#D5C8EB]',
    iconClass: 'text-[#5E4B80]',
  },
  sage: {
    iconColor: '#485E3B',
    containerBg: '#F0F4EC',
    borderColor: '#CFD9C5',
    textColor: '#485E3B',
    boxClass: 'bg-[#F0F4EC] text-[#485E3B] border-[#CFD9C5]',
    iconClass: 'text-[#485E3B]',
  },
  terracotta: {
    iconColor: '#964732',
    containerBg: '#FBF1EE',
    borderColor: '#ECC5BA',
    textColor: '#964732',
    boxClass: 'bg-[#FBF1EE] text-[#964732] border-[#ECC5BA]',
    iconClass: 'text-[#964732]',
  },
  blocked: {
    iconColor: '#8C302B',
    containerBg: '#FCEEED',
    borderColor: '#EBC2C0',
    textColor: '#8C302B',
    boxClass: 'bg-[#FCEEED] text-[#8C302B] border-[#EBC2C0]',
    iconClass: 'text-[#8C302B]',
  },
  charcoal: {
    iconColor: '#302D33',
    containerBg: '#F2EDE6',
    borderColor: '#E4DDD2',
    textColor: '#302D33',
    boxClass: 'bg-[#F2EDE6] text-[#302D33] border-[#E4DDD2]',
    iconClass: 'text-[#302D33]',
  },
  onDark: {
    iconColor: '#F8F5F0',
    containerBg: 'rgba(184, 166, 217, 0.18)',
    borderColor: 'rgba(184, 166, 217, 0.35)',
    textColor: '#F8F5F0',
    boxClass: 'bg-[#B8A6D9]/20 text-[#F8F5F0] border-[#B8A6D9]/35',
    iconClass: 'text-[#F8F5F0]',
  },
  onDarkAccent: {
    iconColor: '#B8A6D9',
    containerBg: 'rgba(184, 166, 217, 0.22)',
    borderColor: 'rgba(184, 166, 217, 0.4)',
    textColor: '#E5DCF2',
    boxClass: 'bg-[#B8A6D9]/22 text-[#B8A6D9] border-[#B8A6D9]/40',
    iconClass: 'text-[#B8A6D9]',
  },
  disabled: {
    iconColor: '#9C94A4',
    containerBg: '#E9E2D8',
    borderColor: '#E4DDD2',
    textColor: '#787180',
    boxClass: 'bg-[#E9E2D8] text-[#9C94A4] border-[#E4DDD2]',
    iconClass: 'text-[#9C94A4]',
  },
};
