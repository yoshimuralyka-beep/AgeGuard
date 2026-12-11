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
    iconColor: '#C21E64',
    containerBg: '#FFE0EC',
    borderColor: '#F7BDD3',
    textColor: '#2E1622',
    boxClass: 'bg-[#FFE0EC] text-[#C21E64] border-[#F7BDD3]',
    iconClass: 'text-[#C21E64]',
  },
  navSelected: {
    iconColor: '#C21E64',
    containerBg: '#FFB3D1',
    borderColor: '#E278A3',
    textColor: '#2E1622',
    boxClass: 'bg-[#FFB3D1] text-[#2E1622] border-[#E278A3]',
    iconClass: 'text-[#C21E64]',
  },
  navIdle: {
    iconColor: '#755364',
    containerBg: 'transparent',
    borderColor: 'transparent',
    textColor: '#755364',
    boxClass: 'bg-transparent text-[#755364] border-transparent',
    iconClass: 'text-[#755364]',
  },
  lavender: {
    iconColor: '#5832C9',
    containerBg: '#EDE8FF',
    borderColor: '#C6B7FC',
    textColor: '#5832C9',
    boxClass: 'bg-[#EDE8FF] text-[#5832C9] border-[#C6B7FC]',
    iconClass: 'text-[#5832C9]',
  },
  sage: {
    iconColor: '#5832C9',
    containerBg: '#EDE8FF',
    borderColor: '#C6B7FC',
    textColor: '#2E1622',
    boxClass: 'bg-[#EDE8FF] text-[#5832C9] border-[#C6B7FC]',
    iconClass: 'text-[#5832C9]',
  },
  terracotta: {
    iconColor: '#C21E64',
    containerBg: '#FFE6F0',
    borderColor: '#FFB3D1',
    textColor: '#C21E64',
    boxClass: 'bg-[#FFE6F0] text-[#C21E64] border-[#FFB3D1]',
    iconClass: 'text-[#C21E64]',
  },
  blocked: {
    iconColor: '#A61244',
    containerBg: '#FFD8E6',
    borderColor: '#F7A1C4',
    textColor: '#A61244',
    boxClass: 'bg-[#FFD8E6] text-[#A61244] border-[#F7A1C4]',
    iconClass: 'text-[#A61244]',
  },
  charcoal: {
    iconColor: '#2E1622',
    containerBg: '#FFF0F6',
    borderColor: '#F7BFD4',
    textColor: '#2E1622',
    boxClass: 'bg-[#FFF0F6] text-[#2E1622] border-[#F7BFD4]',
    iconClass: 'text-[#2E1622]',
  },
  onDark: {
    iconColor: '#FFFFFF',
    containerBg: 'rgba(255, 255, 255, 0.22)',
    borderColor: 'rgba(255, 224, 236, 0.45)',
    textColor: '#FFFFFF',
    boxClass: 'bg-[#FFFFFF]/22 text-[#FFFFFF] border-[#FFE0EC]/45',
    iconClass: 'text-[#FFFFFF]',
  },
  onDarkAccent: {
    iconColor: '#FFE0EC',
    containerBg: 'rgba(255, 179, 209, 0.25)',
    borderColor: 'rgba(255, 224, 236, 0.45)',
    textColor: '#FFFFFF',
    boxClass: 'bg-[#FFB3D1]/25 text-[#FFE0EC] border-[#FFE0EC]/45',
    iconClass: 'text-[#FFE0EC]',
  },
  disabled: {
    iconColor: '#8F6A7D',
    containerBg: '#FFF0F6',
    borderColor: '#F7BFD4',
    textColor: '#8F6A7D',
    boxClass: 'bg-[#FFF0F6] text-[#8F6A7D] border-[#F7BFD4]',
    iconClass: 'text-[#8F6A7D]',
  },
};
