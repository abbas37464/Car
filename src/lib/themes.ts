export type UIThemeId =
  | 'mercedes'
  | 'diagnostic'
  | 'burgundy'
  | 'emerald'
  | 'carbon'
  | 'gallery';

export interface UITheme {
  id: UIThemeId;
  name: string;
  subtitle: string;
  mode: 'dark' | 'light';
  modeLabel: string;
  backgroundUrl: string;
  backgroundAlt: string;
  overlayGradient: string;
  accentHex: string;
  accentHoverHex: string;
  accentSoftRgba: string;
  accentTextHex: string;
  accentOnSolidHex: string;
  swatchColors: [string, string, string];
  sidebarClass: string;
  headerClass: string;
  landingHeaderClass: string;
  landingCardClass: string;
  landingTextClass: string;
  landingMutedClass: string;
  activeNavClass: string;
  inactiveNavClass: string;
  primaryButtonClass: string;
  iconButtonClass: string;
  fallbackGradient: string;
}

export const THEME_STORAGE_KEY = 'easy-fault-ui-theme';
export const DEFAULT_THEME_ID: UIThemeId = 'mercedes';

export const UI_THEMES: UITheme[] = [
  {
    id: 'mercedes',
    name: 'المرسيدس الملكية',
    subtitle: 'أسود أوبسيديان · ذهبي مصقول',
    mode: 'dark',
    modeLabel: 'داكن',
    backgroundUrl: '/src/assets/images/mercedes_black_workshop_1797946533813.jpg',
    backgroundAlt: 'سيارة مرسيدس سوداء داخل ورشة تصليح حديثة',
    overlayGradient:
      'linear-gradient(180deg, rgba(8,10,14,0.70) 0%, rgba(8,10,14,0.52) 48%, rgba(8,10,14,0.84) 100%)',
    accentHex: '#d4a64a',
    accentHoverHex: '#e4bd68',
    accentSoftRgba: 'rgba(212, 166, 74, 0.16)',
    accentTextHex: '#f1d082',
    accentOnSolidHex: '#14110b',
    swatchColors: ['#0f1217', '#d4a64a', '#262930'],
    sidebarClass: 'bg-slate-950/76 border-white/12 text-white',
    headerClass: 'bg-slate-950/64 border-white/12 text-white',
    landingHeaderClass: 'bg-slate-950/48 border-white/12 text-white',
    landingCardClass: 'bg-slate-950/60 border-white/14 text-white',
    landingTextClass: 'text-white',
    landingMutedClass: 'text-slate-200',
    activeNavClass: 'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] font-semibold',
    inactiveNavClass: 'text-slate-300 hover:bg-white/10 hover:text-white',
    primaryButtonClass:
      'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)]',
    iconButtonClass: 'border-white/20 bg-white/10 text-white hover:bg-white/20',
    fallbackGradient: 'linear-gradient(135deg, #0b0d11 0%, #1d1a14 55%, #090a0d 100%)',
  },
  {
    id: 'diagnostic',
    name: 'غرفة التشخيص المتطورة',
    subtitle: 'كحلي ليلي · تيتانيوم فولاذي',
    mode: 'dark',
    modeLabel: 'داكن',
    backgroundUrl: '/src/assets/images/hero_diagnostic_bay_1797943942820.jpg',
    backgroundAlt: 'منصة تشخيص سيارات متطورة بإضاءة فولاذية',
    overlayGradient:
      'linear-gradient(180deg, rgba(7,15,29,0.74) 0%, rgba(10,20,38,0.56) 50%, rgba(6,12,24,0.86) 100%)',
    accentHex: '#60a5fa',
    accentHoverHex: '#93c5fd',
    accentSoftRgba: 'rgba(96, 165, 250, 0.16)',
    accentTextHex: '#93c5fd',
    accentOnSolidHex: '#071324',
    swatchColors: ['#0b1628', '#60a5fa', '#213450'],
    sidebarClass: 'bg-[#081326]/80 border-sky-200/15 text-white',
    headerClass: 'bg-[#081326]/66 border-sky-200/15 text-white',
    landingHeaderClass: 'bg-[#081326]/50 border-sky-200/15 text-white',
    landingCardClass: 'bg-[#0b1830]/64 border-sky-200/16 text-white',
    landingTextClass: 'text-white',
    landingMutedClass: 'text-slate-200',
    activeNavClass: 'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] font-semibold',
    inactiveNavClass: 'text-slate-300 hover:bg-sky-300/12 hover:text-white',
    primaryButtonClass:
      'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)]',
    iconButtonClass: 'border-sky-200/20 bg-sky-200/10 text-white hover:bg-sky-200/20',
    fallbackGradient: 'linear-gradient(135deg, #071324 0%, #162a47 55%, #060e1c 100%)',
  },
  {
    id: 'burgundy',
    name: 'الصالون البورغندي',
    subtitle: 'عنابي عميق · شمبانيا ذهبي',
    mode: 'dark',
    modeLabel: 'داكن',
    backgroundUrl: '/src/assets/images/theme_burgundy_salon_1797948400428.jpg',
    backgroundAlt: 'سيارة فاخرة بلون عنابي داخل صالة عرض دافئة',
    overlayGradient:
      'linear-gradient(180deg, rgba(22,8,12,0.72) 0%, rgba(28,10,15,0.52) 50%, rgba(16,6,9,0.86) 100%)',
    accentHex: '#d9a79c',
    accentHoverHex: '#e7bfb5',
    accentSoftRgba: 'rgba(217, 167, 156, 0.16)',
    accentTextHex: '#edd0c7',
    accentOnSolidHex: '#200b0e',
    swatchColors: ['#210c11', '#d9a79c', '#4b2329'],
    sidebarClass: 'bg-[#19080c]/80 border-rose-100/14 text-white',
    headerClass: 'bg-[#19080c]/66 border-rose-100/14 text-white',
    landingHeaderClass: 'bg-[#19080c]/50 border-rose-100/14 text-white',
    landingCardClass: 'bg-[#210b10]/62 border-rose-100/16 text-white',
    landingTextClass: 'text-white',
    landingMutedClass: 'text-stone-200',
    activeNavClass: 'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] font-semibold',
    inactiveNavClass: 'text-stone-300 hover:bg-rose-100/10 hover:text-white',
    primaryButtonClass:
      'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)]',
    iconButtonClass: 'border-rose-100/20 bg-rose-100/10 text-white hover:bg-rose-100/20',
    fallbackGradient: 'linear-gradient(135deg, #1b070b 0%, #3d1720 55%, #120508 100%)',
  },
  {
    id: 'emerald',
    name: 'الأميرالد الليلي',
    subtitle: 'أخضر بريطاني · ذهب فاتح',
    mode: 'dark',
    modeLabel: 'داكن',
    backgroundUrl: '/src/assets/images/theme_emerald_garage_1797948399358.jpg',
    backgroundAlt: 'سيارة كوبيه خضراء داكنة في مرآب معماري ليلي ممطر',
    overlayGradient:
      'linear-gradient(180deg, rgba(6,19,16,0.72) 0%, rgba(8,26,21,0.52) 50%, rgba(5,14,11,0.86) 100%)',
    accentHex: '#d5c185',
    accentHoverHex: '#e5d4a2',
    accentSoftRgba: 'rgba(213, 193, 133, 0.16)',
    accentTextHex: '#eadcad',
    accentOnSolidHex: '#0b1c17',
    swatchColors: ['#091d17', '#d5c185', '#1a3b31'],
    sidebarClass: 'bg-[#071814]/80 border-emerald-100/14 text-white',
    headerClass: 'bg-[#071814]/66 border-emerald-100/14 text-white',
    landingHeaderClass: 'bg-[#071814]/48 border-emerald-100/14 text-white',
    landingCardClass: 'bg-[#09201a]/62 border-emerald-100/16 text-white',
    landingTextClass: 'text-white',
    landingMutedClass: 'text-emerald-50/90',
    activeNavClass: 'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] font-semibold',
    inactiveNavClass: 'text-emerald-100/80 hover:bg-emerald-100/10 hover:text-white',
    primaryButtonClass:
      'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)]',
    iconButtonClass: 'border-emerald-100/20 bg-emerald-100/10 text-white hover:bg-emerald-100/20',
    fallbackGradient: 'linear-gradient(135deg, #061712 0%, #13352b 55%, #05110d 100%)',
  },
  {
    id: 'carbon',
    name: 'الأداء الرياضي',
    subtitle: 'فحمي كربوني · أحمر قرمزي',
    mode: 'dark',
    modeLabel: 'داكن',
    backgroundUrl: '/src/assets/images/theme_carbon_workshop_1797948399107.jpg',
    backgroundAlt: 'سيارة رياضية رمادية مطفية في ورشة هندسية كربونية',
    overlayGradient:
      'linear-gradient(180deg, rgba(12,13,15,0.72) 0%, rgba(15,16,19,0.52) 50%, rgba(10,11,13,0.88) 100%)',
    accentHex: '#dc4545',
    accentHoverHex: '#ec6060',
    accentSoftRgba: 'rgba(220, 69, 69, 0.16)',
    accentTextHex: '#f89c9c',
    accentOnSolidHex: '#ffffff',
    swatchColors: ['#131417', '#dc4545', '#2a2d33'],
    sidebarClass: 'bg-[#101114]/82 border-white/12 text-white',
    headerClass: 'bg-[#101114]/68 border-white/12 text-white',
    landingHeaderClass: 'bg-[#101114]/52 border-white/12 text-white',
    landingCardClass: 'bg-[#15171b]/66 border-white/14 text-white',
    landingTextClass: 'text-white',
    landingMutedClass: 'text-zinc-200',
    activeNavClass: 'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] font-semibold',
    inactiveNavClass: 'text-zinc-300 hover:bg-white/10 hover:text-white',
    primaryButtonClass:
      'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)]',
    iconButtonClass: 'border-white/20 bg-white/10 text-white hover:bg-white/20',
    fallbackGradient: 'linear-gradient(135deg, #101114 0%, #24262b 55%, #0c0d0f 100%)',
  },
  {
    id: 'gallery',
    name: 'المعرض الأبيض',
    subtitle: 'عاجي مشرق · غرافيت وفولاذ',
    mode: 'light',
    modeLabel: 'فاتح',
    backgroundUrl: '/src/assets/images/theme_white_gallery_1797948398925.jpg',
    backgroundAlt: 'سيارة أوروبية فضية داخل معرض أبيض مضيء',
    overlayGradient:
      'linear-gradient(180deg, rgba(247,248,250,0.72) 0%, rgba(244,246,248,0.52) 48%, rgba(240,242,246,0.78) 100%)',
    accentHex: '#2563eb',
    accentHoverHex: '#1d4ed8',
    accentSoftRgba: 'rgba(37, 99, 235, 0.12)',
    accentTextHex: '#1e40af',
    accentOnSolidHex: '#ffffff',
    swatchColors: ['#f6f7f9', '#2563eb', '#1f2937'],
    sidebarClass: 'bg-white/82 border-slate-900/10 text-slate-900',
    headerClass: 'bg-white/76 border-slate-900/10 text-slate-900',
    landingHeaderClass: 'bg-white/72 border-slate-900/10 text-slate-900',
    landingCardClass: 'bg-white/78 border-slate-900/10 text-slate-900 shadow-sm',
    landingTextClass: 'text-slate-900',
    landingMutedClass: 'text-slate-700',
    activeNavClass: 'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] font-semibold',
    inactiveNavClass: 'text-slate-700 hover:bg-slate-900/8 hover:text-slate-950',
    primaryButtonClass:
      'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)]',
    iconButtonClass: 'border-slate-900/15 bg-slate-900/5 text-slate-800 hover:bg-slate-900/12',
    fallbackGradient: 'linear-gradient(135deg, #f7f8fa 0%, #e5e9ef 55%, #f1f3f6 100%)',
  },
];

export function getThemeById(id: string | null | undefined): UITheme {
  return UI_THEMES.find((t) => t.id === id) ?? UI_THEMES[0];
}

export function loadSavedThemeId(): UIThemeId {
  if (typeof window === 'undefined') return DEFAULT_THEME_ID;
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw && UI_THEMES.some((t) => t.id === raw)) {
      return raw as UIThemeId;
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_THEME_ID;
}

export function saveThemeId(id: UIThemeId): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // Ignore storage write errors
  }
}

export function applyThemeToDocument(theme: UITheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-ui-theme', theme.id);
  root.style.setProperty('--ef-accent', theme.accentHex);
  root.style.setProperty('--ef-accent-hover', theme.accentHoverHex);
  root.style.setProperty('--ef-accent-soft', theme.accentSoftRgba);
  root.style.setProperty('--ef-accent-text', theme.accentTextHex);
  root.style.setProperty('--ef-accent-on', theme.accentOnSolidHex);
  root.style.setProperty('--ef-accent-icon', theme.mode === 'light' ? '#60a5fa' : theme.accentHoverHex);

  if (theme.mode === 'dark') {
    root.classList.add('dark');
    localStorage.setItem('easy-fault-theme', 'dark');
  } else {
    root.classList.remove('dark');
    localStorage.setItem('easy-fault-theme', 'light');
  }
}
