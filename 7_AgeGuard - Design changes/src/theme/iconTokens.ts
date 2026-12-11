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
    iconColor: '#4A4A4A',
    containerBg: '#F7D6D0',
    borderColor: '#E6C3CA',
    textColor: '#4A4A4A',
    boxClass: 'bg-[#F7D6D0] text-[#4A4A4A] border-[#E6C3CA]',
    iconClass: 'text-[#4A4A4A]',
  },
  navSelected: {
    iconColor: '#4A4A4A',
    containerBg: '#E2B4BD',
    borderColor: '#CFA0A9',
    textColor: '#4A4A4A',
    boxClass: 'bg-[#E2B4BD] text-[#4A4A4A] border-[#CFA0A9]',
    iconClass: 'text-[#4A4A4A]',
  },
  navIdle: {
    iconColor: '#665E60',
    containerBg: 'transparent',
    borderColor: 'transparent',
    textColor: '#665E60',
    boxClass: 'bg-transparent text-[#665E60] border-transparent',
    iconClass: 'text-[#665E60]',
  },
  lavender: {
    iconColor: '#7E414E',
    containerBg: '#F4DCE1',
    borderColor: '#E2B4BD',
    textColor: '#7E414E',
    boxClass: 'bg-[#F4DCE1] text-[#7E414E] border-[#E2B4BD]',
    iconClass: 'text-[#7E414E]',
  },
  sage: {
    iconColor: '#4A4A4A',
    containerBg: '#F7D6D0',
    borderColor: '#EED3CE',
    textColor: '#4A4A4A',
    boxClass: 'bg-[#F7D6D0] text-[#4A4A4A] border-[#EED3CE]',
    iconClass: 'text-[#4A4A4A]',
  },
  terracotta: {
    iconColor: '#7E414E',
    containerBg: '#F4DCE1',
    borderColor: '#E2B4BD',
    textColor: '#7E414E',
    boxClass: 'bg-[#F4DCE1] text-[#7E414E] border-[#E2B4BD]',
    iconClass: 'text-[#7E414E]',
  },
  blocked: {
    iconColor: '#66333D',
    containerBg: '#F4DCE1',
    borderColor: '#E2B4BD',
    textColor: '#66333D',
    boxClass: 'bg-[#F4DCE1] text-[#66333D] border-[#E2B4BD]',
    iconClass: 'text-[#66333D]',
  },
  charcoal: {
    iconColor: '#4A4A4A',
    containerBg: '#FBEAE6',
    borderColor: '#EED3CE',
    textColor: '#4A4A4A',
    boxClass: 'bg-[#FBEAE6] text-[#4A4A4A] border-[#EED3CE]',
    iconClass: 'text-[#4A4A4A]',
  },
  onDark: {
    iconColor: '#FFF5F5',
    containerBg: 'rgba(247, 214, 208, 0.22)',
    borderColor: 'rgba(226, 180, 189, 0.45)',
    textColor: '#FFF5F5',
    boxClass: 'bg-[#F7D6D0]/20 text-[#FFF5F5] border-[#E2B4BD]/45',
    iconClass: 'text-[#FFF5F5]',
  },
  onDarkAccent: {
    iconColor: '#F7D6D0',
    containerBg: 'rgba(226, 180, 189, 0.25)',
    borderColor: 'rgba(247, 214, 208, 0.45)',
    textColor: '#FFF5F5',
    boxClass: 'bg-[#E2B4BD]/25 text-[#F7D6D0] border-[#F7D6D0]/45',
    iconClass: 'text-[#F7D6D0]',
  },
  disabled: {
    iconColor: '#766D70',
    containerBg: '#FBEAE6',
    borderColor: '#EED3CE',
    textColor: '#766D70',
    boxClass: 'bg-[#FBEAE6] text-[#766D70] border-[#EED3CE]',
    iconClass: 'text-[#766D70]',
  },
};
