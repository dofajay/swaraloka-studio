export const CURRENT_APP_VERSION = '2.4.0';

export type UiStylePresetId = 'classic-warm' | 'royal-concert' | 'sufi-velvet' | 'glass-studio';
export type CardRadiusMode = 'rounded' | 'crisp' | 'soft';
export type AccentPaletteId = 'gold' | 'emerald' | 'sapphire' | 'crimson' | 'violet' | 'teal';
export type BgStyleId =
  | 'auto'
  | 'piano-stage'
  | 'veena-temple'
  | 'sufi-mehfil'
  | 'violin-score'
  | 'classical'
  | 'stage'
  | 'rhythm'
  | 'studio'
  | 'craft'
  | 'none';

export interface StylePresetDefinition {
  id: UiStylePresetId;
  nameMl: string;
  nameEn: string;
  descMl: string;
  descEn: string;
  recommendedAccent: AccentPaletteId;
  recommendedBg: BgStyleId;
  recommendedDark: boolean;
  previewGradient: string;
}

export const UI_STYLE_PRESETS: StylePresetDefinition[] = [
  {
    id: 'classic-warm',
    nameMl: 'ക്ലാസിക്കൽ വാം (സ്വർണ്ണം)',
    nameEn: 'Classic Warm Gold',
    descMl: 'ശുദ്ധ സംഗീത കളറിംഗും ക്ലാസിക് ബോർഡറുകളും',
    descEn: 'Balanced warm surfaces with crisp borders',
    recommendedAccent: 'gold',
    recommendedBg: 'veena-temple',
    recommendedDark: false,
    previewGradient: 'from-amber-100 via-amber-50 to-white',
  },
  {
    id: 'royal-concert',
    nameMl: 'റോയൽ കോൺസേർട്ട് (ഡാർക്ക് സ്റ്റേജ്)',
    nameEn: 'Royal Concert Stage',
    descMl: 'ഗോൾഡൻ തിളക്കമുള്ള ഡാർക്ക് കച്ചേരി സ്റ്റൈൽ',
    descEn: 'Moody midnight concert hall with gold accents',
    recommendedAccent: 'gold',
    recommendedBg: 'piano-stage',
    recommendedDark: true,
    previewGradient: 'from-slate-900 via-amber-950 to-slate-950',
  },
  {
    id: 'sufi-velvet',
    nameMl: 'സൂഫി വെൽവെറ്റ് (ക്രിംസൺ & ഗോൾഡ്)',
    nameEn: 'Sufi Velvet Lounge',
    descMl: 'തബല & ഖവാലി സ്റ്റേജിന് ഇണങ്ങിയ ആഴമുള്ള നിറങ്ങൾ',
    descEn: 'Deep crimson accent and acoustic velvet contrast',
    recommendedAccent: 'crimson',
    recommendedBg: 'sufi-mehfil',
    recommendedDark: true,
    previewGradient: 'from-rose-950 via-slate-900 to-amber-950',
  },
  {
    id: 'glass-studio',
    nameMl: 'ക്രിസ്റ്റൽ ഗ്ലാസ് (മോഡേൺ സ്റ്റുഡിയോ)',
    nameEn: 'Crystal Studio Frost',
    descMl: 'ബാക്ക്ഗ്രൗണ്ട് ഫോട്ടോകൾ തെളിയുന്ന ഗ്ലാസ് ഓപ്ഷനുകൾ',
    descEn: 'Translucent studio glass cards revealing stage photos',
    recommendedAccent: 'sapphire',
    recommendedBg: 'violin-score',
    recommendedDark: false,
    previewGradient: 'from-blue-100 via-sky-50 to-indigo-100',
  },
];

export interface AppUpdateEntry {
  id: string;
  version: string;
  dateLabel: string;
  titleMl: string;
  titleEn: string;
  summaryMl: string;
  summaryEn: string;
  targetAction?: {
    tab: 'roadmap' | 'studio' | 'instruments' | 'tuner' | 'voice';
    subSection?: string;
    labelMl: string;
    labelEn: string;
  };
}

export const APP_UPDATE_LOG: AppUpdateEntry[] = [
  {
    id: 'upd-live-song-analyzer',
    version: '2.4.0',
    dateLabel: 'New Update',
    titleMl: 'ലൈവ് പാട്ട് / വാദ്യം -> കോർഡ്സ്, രാഗം, താളം & എല്ലാ വാദ്യ പൊസിഷനും',
    titleEn: 'Live Song & Instrument -> Chords, Raga, Beat & All Instrument Positions',
    summaryMl:
      'മൈക്കിൽ പാടിയാലോ വാദ്യം വായിച്ചാലോ അതിന്റെ കോർഡ്സ്, സ്കെയിൽ, രാഗം, താളം (BPM) എന്നിവയോടൊപ്പം ഗിറ്റാർ, പിയാനോ, വയലിൻ, ഫ്ലൂട്ട് പൊസിഷനുകൾ ഉടൻ കാണിക്കുകയും പറഞ്ഞു തരികയും ചെയ്യും.',
    summaryEn:
      'Sing or play live into the mic to auto-detect Chords, Scale, Carnatic/Hindustani Raga, Tala BPM, and finger positions across Guitar, Piano, Violin, and Flute.',
    targetAction: {
      tab: 'tuner',
      subSection: 'song-analyzer',
      labelMl: 'ലൈവ് അനലൈസർ തുറക്കൂ',
      labelEn: 'Open Live Analyzer',
    },
  },
  {
    id: 'upd-famous-musicians',
    version: '2.4.0',
    dateLabel: 'New Feature',
    titleMl: 'പ്രശസ്ത പാട്ടുകാരുടെയും സംഗീതജ്ഞരുടെയും വിവരങ്ങളും പാട്ടുകളുടെ ലിസ്റ്റും',
    titleEn: 'Famous Singers & Musicians Directory with Curated Song Lists',
    summaryMl:
      'യേശുദാസ്, ചിത്ര, എ. ആർ. റഹ്മാൻ, ഇളയരാജ, സുബ്ബലക്ഷ്മി തുടങ്ങി ലോകത്തിലെ ഏത് ഗായകന്റെയും വിവരങ്ങളും ഹിറ്റ് പാട്ടുകളുടെ രാഗവും കോർഡുകളും കാണാം.',
    summaryEn:
      'Browse legendary Malayalam, Indian Classical, Sufi, and Global singers with hit song chord charts, or search any musician worldwide.',
    targetAction: {
      tab: 'studio',
      subSection: 'musicians',
      labelMl: 'പാട്ടുകാരെ കാണൂ',
      labelEn: 'Open Musicians',
    },
  },
  {
    id: 'upd-style-wallpapers-icon',
    version: '2.4.0',
    dateLabel: 'Style & Icon',
    titleMl: 'പുതിയ സംഗീത വാൾപേപ്പറുകൾ, സ്റ്റൈൽ ഓപ്ഷനുകൾ & പുതിയ ആപ്പ് ഐക്കൺ',
    titleEn: 'New Music Wallpapers, Option Style Themes & Redesigned App Icon',
    summaryMl:
      'ഗ്രാൻഡ് പിയാനോ, വീണ, തബല, വയലിൻ വാൾപേപ്പർ ഫോട്ടോകളും, 4 പുതിയ സ്റ്റൈൽ പ്രീസെറ്റുകളും (Classic, Royal Concert, Sufi Velvet, Glass Frost), പുതിയ ഗോൾഡൻ വീണ ആപ്പ് ഐക്കണും.',
    summaryEn:
      'Includes 4 new music stage wallpapers, 4 UI option style presets, transparency control, and a new golden Veena launcher icon.',
  },
];
