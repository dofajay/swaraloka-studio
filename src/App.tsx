import {useEffect, useState} from 'react';
import {
  Bell,
  Guitar,
  Headphones,
  HelpCircle,
  ListOrdered,
  Moon,
  Music,
  Palette,
  Search,
  Sun,
  Video,
  X,
} from 'lucide-react';
import bgClassicalWarm from './assets/images/bg_classical_harmony_warm_1796849564314.jpg';
import bgConcertPiano from './assets/images/bg_concert_piano_stage_1796938347444.jpg';
import bgIndianVeena from './assets/images/bg_indian_veena_temple_1796938347867.jpg';
import bgRhythmStage from './assets/images/bg_rhythm_percussion_stage_1796849565831.jpg';
import bgStageDark from './assets/images/bg_stage_acoustic_dark_1796849563376.jpg';
import bgSufiTabla from './assets/images/bg_sufi_tabla_mehfil_1796938350041.jpg';
import bgViolinScore from './assets/images/bg_violin_sheet_score_1796938349192.jpg';
import heroMusicStudio from './assets/images/hero_music_studio_1796849122732.jpg';
import instrumentCraft from './assets/images/instrument_craft_detail_1796849123844.jpg';
import {DoubtDrawer} from './components/DoubtDrawer';
import {GlobalSearchModal} from './components/GlobalSearchModal';
import {InstrumentsHubView} from './components/InstrumentsHubView';
import {LessonsTutorView} from './components/LessonsTutorView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {OrderedCurriculumView, type AppTabId} from './components/OrderedCurriculumView';
import {PWAInstallButton} from './components/PWAInstallButton';
import {StudioStage} from './components/StudioStage';
import {TunerAndEarView} from './components/TunerAndEarView';
import {UpdateNotificationCenter} from './components/UpdateNotificationCenter';
import {
  UI_STYLE_PRESETS,
  type AccentPaletteId,
  type BgStyleId,
  type CardRadiusMode,
  type UiStylePresetId,
} from './data/appUpdates';
import {SUPPORTED_LANGUAGES, getUiStrings} from './data/languages';

const LANG_STORAGE_KEY = 'swaraloka_lang_v1';
const THEME_STORAGE_KEY = 'swaraloka_theme_v1';
const ACCENT_STORAGE_KEY = 'swaraloka_accent_v1';
const BG_STORAGE_KEY = 'swaraloka_bg_style_v1';
const UI_STYLE_STORAGE_KEY = 'swaraloka_ui_style_v1';
const CARD_SHAPE_STORAGE_KEY = 'swaraloka_card_shape_v1';
const BG_INTENSITY_STORAGE_KEY = 'swaraloka_bg_intensity_v1';

type BgIntensity = 'subtle' | 'balanced' | 'rich';

const ACCENT_OPTIONS: {id: AccentPaletteId; labelMl: string; labelEn: string; swatch: string}[] = [
  {id: 'gold', labelMl: 'സ്വർണ്ണം (Gold)', labelEn: 'Classical Gold', swatch: '#b45309'},
  {id: 'emerald', labelMl: 'മരതക പച്ച (Emerald)', labelEn: 'Emerald Forest', swatch: '#047857'},
  {id: 'sapphire', labelMl: 'നീല (Sapphire)', labelEn: 'Studio Sapphire', swatch: '#1d4ed8'},
  {id: 'crimson', labelMl: 'ചുവപ്പ് (Crimson)', labelEn: 'Sufi Crimson', swatch: '#be123c'},
  {id: 'violet', labelMl: 'വയലറ്റ് (Violet)', labelEn: 'Royal Raga', swatch: '#6d28d9'},
  {id: 'teal', labelMl: 'ടീൽ (Teal)', labelEn: 'Ocean Teal', swatch: '#0f766e'},
];

const BG_OPTIONS: {
  id: BgStyleId;
  labelMl: string;
  labelEn: string;
  img?: string;
}[] = [
  {id: 'auto', labelMl: 'ഓട്ടോ (Auto)', labelEn: 'Auto (Dark/Light)', img: bgConcertPiano},
  {id: 'piano-stage', labelMl: 'ഗ്രാൻഡ് പിയാനോ', labelEn: 'Grand Piano Concert', img: bgConcertPiano},
  {id: 'veena-temple', labelMl: 'സരസ്വതി വീണ & വിളക്ക്', labelEn: 'Veena & Classical Lamp', img: bgIndianVeena},
  {id: 'sufi-mehfil', labelMl: 'തബല, ഹാർമോണിയം & ഗിറ്റാർ', labelEn: 'Tabla & Sufi Stage', img: bgSufiTabla},
  {id: 'violin-score', labelMl: 'വയലിൻ & മ്യൂസിക് സ്കോർ', labelEn: 'Violin & Sheet Score', img: bgViolinScore},
  {id: 'classical', labelMl: 'ക്ലാസിക്കൽ ഹാർമണി', labelEn: 'Classical Warm', img: bgClassicalWarm},
  {id: 'stage', labelMl: 'അക്കൗസ്റ്റിക് സ്റ്റേജ്', labelEn: 'Acoustic Stage', img: bgStageDark},
  {id: 'rhythm', labelMl: 'റിഥം & ഡ്രംസ്', labelEn: 'Rhythm Percussion', img: bgRhythmStage},
  {id: 'studio', labelMl: 'മ്യൂസിക് സ്റ്റുഡിയോ', labelEn: 'Music Studio', img: heroMusicStudio},
  {id: 'craft', labelMl: 'വാദ്യകല (Craft)', labelEn: 'Instrument Craft', img: instrumentCraft},
  {id: 'none', labelMl: 'പ്ലെയിൻ കളർ', labelEn: 'Clean Minimal'},
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTabId>('roadmap');
  const [navRequest, setNavRequest] = useState<{
    subSection?: string;
    searchPayload?: string;
    seq: number;
  }>({seq: 0});
  const [doubtOpen, setDoubtOpen] = useState(false);
  const [doubtTopic, setDoubtTopic] = useState<string | undefined>(undefined);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [hasUnreadUpdates, setHasUnreadUpdates] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');

  const openSearch = (initialQuery = '') => {
    setSearchInitialQuery(initialQuery);
    setSearchOpen(true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigateTo = (tab: AppTabId, subSection?: string, searchPayload?: string) => {
    setActiveTab(tab);
    setNavRequest((prev) => ({subSection, searchPayload, seq: prev.seq + 1}));
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved) return saved === 'dark';
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [accentColor, setAccentColor] = useState<AccentPaletteId>(() => {
    try {
      const saved = localStorage.getItem(ACCENT_STORAGE_KEY) as AccentPaletteId | null;
      if (saved && ACCENT_OPTIONS.some((o) => o.id === saved)) return saved;
    } catch {
      // ignore
    }
    return 'gold';
  });

  const [bgStyle, setBgStyle] = useState<BgStyleId>(() => {
    try {
      const saved = localStorage.getItem(BG_STORAGE_KEY) as BgStyleId | null;
      if (saved && BG_OPTIONS.some((o) => o.id === saved)) return saved;
    } catch {
      // ignore
    }
    return 'piano-stage';
  });

  const [uiStylePreset, setUiStylePreset] = useState<UiStylePresetId>(() => {
    try {
      const saved = localStorage.getItem(UI_STYLE_STORAGE_KEY) as UiStylePresetId | null;
      if (saved && UI_STYLE_PRESETS.some((p) => p.id === saved)) return saved;
    } catch {
      // ignore
    }
    return 'classic-warm';
  });

  const [cardShape, setCardShape] = useState<CardRadiusMode>(() => {
    try {
      const saved = localStorage.getItem(CARD_SHAPE_STORAGE_KEY) as CardRadiusMode | null;
      if (saved === 'rounded' || saved === 'crisp' || saved === 'soft') return saved;
    } catch {
      // ignore
    }
    return 'rounded';
  });

  const [bgIntensity, setBgIntensity] = useState<BgIntensity>(() => {
    try {
      const saved = localStorage.getItem(BG_INTENSITY_STORAGE_KEY) as BgIntensity | null;
      if (saved === 'subtle' || saved === 'balanced' || saved === 'rich') return saved;
    } catch {
      // ignore
    }
    return 'balanced';
  });

  const [langCode, setLangCode] = useState<string>(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) || 'ml';
    } catch {
      return 'ml';
    }
  });
  const [customLanguage, setCustomLanguage] = useState<string>('');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    if (accentColor === 'gold') {
      document.documentElement.removeAttribute('data-accent');
    } else {
      document.documentElement.setAttribute('data-accent', accentColor);
    }
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, accentColor);
    } catch {
      // ignore
    }
  }, [accentColor]);

  useEffect(() => {
    document.documentElement.setAttribute('data-ui-style', uiStylePreset);
    try {
      localStorage.setItem(UI_STYLE_STORAGE_KEY, uiStylePreset);
    } catch {
      // ignore
    }
  }, [uiStylePreset]);

  useEffect(() => {
    if (cardShape === 'rounded') {
      document.documentElement.removeAttribute('data-card-style');
    } else {
      document.documentElement.setAttribute('data-card-style', cardShape);
    }
    try {
      localStorage.setItem(CARD_SHAPE_STORAGE_KEY, cardShape);
    } catch {
      // ignore
    }
  }, [cardShape]);

  useEffect(() => {
    try {
      localStorage.setItem(BG_STORAGE_KEY, bgStyle);
    } catch {
      // ignore
    }
  }, [bgStyle]);

  useEffect(() => {
    try {
      localStorage.setItem(BG_INTENSITY_STORAGE_KEY, bgIntensity);
    } catch {
      // ignore
    }
  }, [bgIntensity]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, langCode);
    } catch {
      // ignore
    }
  }, [langCode]);

  const applyFullStylePreset = (presetId: UiStylePresetId) => {
    const found = UI_STYLE_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setUiStylePreset(found.id);
    setAccentColor(found.recommendedAccent);
    setBgStyle(found.recommendedBg);
    setIsDark(found.recommendedDark);
  };

  const strings = getUiStrings(langCode);
  const selectedLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === langCode) ?? SUPPORTED_LANGUAGES[0];
  const effectiveTargetLanguage = customLanguage.trim() || selectedLangObj.name;
  const isRtl = !customLanguage.trim() && selectedLangObj.dir === 'rtl';
  const isMl = langCode === 'ml';

  const navItems: {id: AppTabId; label: string; icon: typeof Music}[] = [
    {id: 'roadmap', label: strings.navRoadmap, icon: ListOrdered},
    {id: 'studio', label: strings.navStudio, icon: Music},
    {id: 'instruments', label: strings.navInstruments, icon: Guitar},
    {id: 'tuner', label: strings.navTunerEar, icon: Headphones},
    {id: 'voice', label: strings.navVoiceVideo, icon: Video},
  ];

  const openDoubtDrawer = (topic?: string) => {
    setDoubtTopic(topic);
    setDoubtOpen(true);
  };

  const resolvedBgImageSrc: string | null =
    bgStyle === 'none'
      ? null
      : bgStyle === 'piano-stage'
        ? bgConcertPiano
        : bgStyle === 'veena-temple'
          ? bgIndianVeena
          : bgStyle === 'sufi-mehfil'
            ? bgSufiTabla
            : bgStyle === 'violin-score'
              ? bgViolinScore
              : bgStyle === 'classical'
                ? bgClassicalWarm
                : bgStyle === 'stage'
                  ? bgStageDark
                  : bgStyle === 'rhythm'
                    ? bgRhythmStage
                    : bgStyle === 'studio'
                      ? heroMusicStudio
                      : bgStyle === 'craft'
                        ? instrumentCraft
                        : isDark
                          ? bgConcertPiano
                          : bgIndianVeena;

  const imgOpacityClass =
    bgIntensity === 'subtle'
      ? 'opacity-22 dark:opacity-30'
      : bgIntensity === 'rich'
        ? 'opacity-58 dark:opacity-65'
        : 'opacity-40 dark:opacity-50';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="relative min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100 pb-20 md:pb-12"
    >
      {/* Music-themed Atmospheric Background Wallpaper Layer */}
      {resolvedBgImageSrc && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src={resolvedBgImageSrc}
            alt=""
            className={`h-full w-full object-cover transition-opacity duration-300 ${imgOpacityClass}`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-50/82 via-slate-50/70 to-slate-50/90 dark:from-slate-950/80 dark:via-slate-950/68 dark:to-slate-950/90" />
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-8 px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTo('roadmap')}
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 sm:text-xl"
          >
            <img
              src="/pwa-192x192.png"
              alt="SwaraLoka icon"
              className="h-8 w-8 rounded-lg object-cover shadow-xs"
            />
            <span>SwaraLoka</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-b-2 border-amber-700 font-semibold text-slate-900 dark:border-amber-400 dark:text-white'
                      : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openSearch()}
              aria-label={isMl ? 'സെർച്ച് (Search)' : 'Search SwaraLoka'}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Search className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <span className="hidden sm:inline">{isMl ? 'സെർച്ച്' : 'Search'}</span>
            </button>
            <PWAInstallButton
              label={strings.installApp}
              doubtLabel={strings.askDoubtBtn}
              onDoubtClick={() => openDoubtDrawer()}
            />
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'roadmap' && (
          <OrderedCurriculumView
            langCode={langCode}
            customLanguage={customLanguage}
            targetLanguageName={effectiveTargetLanguage}
            onLangChange={setLangCode}
            onCustomLanguageChange={setCustomLanguage}
            onNavigate={navigateTo}
            onAskDoubtWithContext={(topic) => openDoubtDrawer(topic)}
            onOpenColorOptions={() => setColorPickerOpen(true)}
            onOpenUpdates={() => setUpdatesOpen(true)}
            onOpenSearch={(q) => openSearch(q)}
          />
        )}
        {activeTab === 'studio' && (
          <StudioStage
            strings={strings}
            langCode={langCode}
            customLanguage={customLanguage}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            onLangChange={setLangCode}
            onCustomLanguageChange={setCustomLanguage}
            onNavigate={navigateTo}
            requestedSubSection={navRequest.subSection}
            searchPayload={navRequest.searchPayload}
            requestSeq={navRequest.seq}
          />
        )}
        {activeTab === 'instruments' && (
          <InstrumentsHubView
            langCode={langCode}
            requestedTab={navRequest.subSection}
            requestSeq={navRequest.seq}
          />
        )}
        {activeTab === 'tuner' && (
          <TunerAndEarView
            strings={strings}
            langCode={langCode}
            targetLanguageName={effectiveTargetLanguage}
            requestedSubSection={navRequest.subSection}
            requestSeq={navRequest.seq}
          />
        )}
        {activeTab === 'voice' && (
          <LessonsTutorView
            strings={strings}
            targetLanguageName={effectiveTargetLanguage}
            langCode={langCode}
          />
        )}
      </main>

      {/* Upgraded Style Options & Music Wallpaper Photo Gallery Modal */}
      {colorPickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Style options, theme coloring, and music wallpaper gallery"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {isMl
                    ? 'സ്റ്റൈൽ ഓപ്ഷനുകൾ, നിറങ്ങൾ & സംഗീത വാൾപേപ്പറുകൾ'
                    : 'Style Presets, Coloring & Music Wallpapers'}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isMl
                    ? 'അപ്‌ഡേറ്റ് സ്റ്റൈലുകൾ, ബട്ടൺ ആകൃതി, ബാക്ക്ഗ്രൗണ്ട് ഫോട്ടോകൾ എന്നിവ ഇവിടെ മാറ്റാം'
                    : 'Customize option card styles, accent colors, and live music stage wallpapers'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setColorPickerOpen(false)}
                aria-label="Close style and wallpaper options"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 1. Update Option Style Presets */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {isMl ? '1. ഓപ്ഷൻ & ആപ്പ് സ്റ്റൈൽ മാറ്റുക (Style Presets):' : '1. Studio Style Presets:'}
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {UI_STYLE_PRESETS.map((preset) => {
                  const active = uiStylePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyFullStylePreset(preset.id)}
                      className={`rounded-xl border p-2.5 text-left transition-all ${
                        active
                          ? 'border-amber-600 ring-2 ring-amber-500/30 bg-amber-50/70 dark:bg-amber-950/40'
                          : 'border-slate-200 bg-slate-50 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-800/80'
                      }`}
                    >
                      <div className={`mb-2 h-8 w-full rounded-lg bg-gradient-to-r ${preset.previewGradient} border border-slate-200/50`} />
                      <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-tight">
                        {isMl ? preset.nameMl : preset.nameEn}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                        {isMl ? preset.descMl : preset.descEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Card Shape + Accent Color */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isMl ? '2. ആപ്പ് നിറം (Accent Palette):' : '2. Accent Color:'}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {ACCENT_OPTIONS.map((opt) => {
                    const selected = accentColor === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAccentColor(opt.id)}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition-colors ${
                          selected
                            ? 'border-amber-700 bg-amber-50 dark:border-amber-400 dark:bg-amber-950/60'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800'
                        }`}
                      >
                        <span
                          className="h-5 w-5 rounded-full border border-white shadow"
                          style={{backgroundColor: opt.swatch}}
                        />
                        <span className="text-[10px] font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                          {isMl ? opt.labelMl.split(' ')[0] : opt.labelEn.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isMl ? '3. ബട്ടൺ & കാർഡ് ആകൃതി:' : '3. Card & Option Shape:'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        {id: 'rounded', ml: 'സാധാരണ', en: 'Balanced'},
                        {id: 'crisp', ml: 'ഷാർപ്പ്', en: 'Crisp Box'},
                        {id: 'soft', ml: 'സോഫ്റ്റ്', en: 'Ultra Soft'},
                      ] as {id: CardRadiusMode; ml: string; en: string}[]
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setCardShape(s.id)}
                        className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                          cardShape === s.id
                            ? 'border-amber-700 bg-amber-700 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {isMl ? s.ml : s.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isMl ? '4. വാൾപേപ്പർ തെളിച്ചം:' : '4. Wallpaper Visibility:'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        {id: 'subtle', ml: 'നേർത്തത്', en: 'Subtle'},
                        {id: 'balanced', ml: 'മധ്യമം', en: 'Balanced'},
                        {id: 'rich', ml: 'നല്ല തെളിച്ചം', en: 'Vivid'},
                      ] as {id: BgIntensity; ml: string; en: string}[]
                    ).map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setBgIntensity(lvl.id)}
                        className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                          bgIntensity === lvl.id
                            ? 'border-amber-700 bg-amber-700 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {isMl ? lvl.ml : lvl.en}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Music-Related Wallpaper Photo Gallery */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {isMl
                  ? '5. മ്യൂസിക് വാൾപേപ്പർ ഫോട്ടോകൾ (Background Photos):'
                  : '5. Curated Music Wallpaper Photos:'}
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {BG_OPTIONS.map((opt) => {
                  const selected = bgStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBgStyle(opt.id)}
                      className={`group overflow-hidden rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-amber-600 ring-2 ring-amber-500/35'
                          : 'border-slate-200 hover:border-amber-400 dark:border-slate-700'
                      }`}
                    >
                      {opt.img ? (
                        <div className="relative h-20 w-full overflow-hidden bg-slate-900">
                          <img
                            src={opt.img}
                            alt={opt.labelEn}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                          <span className="absolute bottom-1.5 left-2 right-2 truncate text-[10.5px] font-bold text-white">
                            {isMl ? opt.labelMl : opt.labelEn}
                          </span>
                        </div>
                      ) : (
                        <div className="flex h-20 w-full items-center justify-center bg-slate-100 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {isMl ? opt.labelMl : opt.labelEn}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Right Quick Controls: Search + Ask Doubt + Notification Bell + Style/Wallpapers + Theme Switch */}
      <div className="fixed bottom-18 right-4 z-40 flex items-center gap-2 md:bottom-5 md:right-5">
        <button
          type="button"
          onClick={() => openSearch()}
          aria-label={isMl ? 'എല്ലാം തിരയൂ (Search)' : 'Search Everything'}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-amber-700 shadow-lg backdrop-blur-md transition-transform hover:scale-105 dark:border-slate-700 dark:bg-slate-900/95 dark:text-amber-300"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => openDoubtDrawer()}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-amber-600 bg-amber-700 px-4 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-amber-800"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          <span className="whitespace-nowrap">{strings.askDoubtBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => setUpdatesOpen(true)}
          aria-label={isMl ? 'അപ്‌ഡേഷൻ നോട്ടിഫിക്കേഷനുകൾ' : 'App Updates & Notifications'}
          className="relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-amber-700 shadow-lg backdrop-blur-md transition-transform hover:scale-105 dark:border-slate-700 dark:bg-slate-900/95 dark:text-amber-300"
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {hasUnreadUpdates && (
            <span className="absolute top-2 right-2.5 h-2.5 w-2.5 rounded-full bg-rose-600 ring-2 ring-white dark:ring-slate-900" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setColorPickerOpen((v) => !v)}
          aria-label={isMl ? 'സ്റ്റൈൽ & വാൾപേപ്പർ ഓപ്ഷനുകൾ' : 'Style & Wallpaper Options'}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-amber-700 shadow-lg backdrop-blur-md transition-transform hover:scale-105 dark:border-slate-700 dark:bg-slate-900/95 dark:text-amber-300"
        >
          <Palette className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setIsDark((d) => !d)}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-800 shadow-lg backdrop-blur-md transition-transform hover:scale-105 dark:border-slate-700 dark:bg-slate-900/95 dark:text-amber-300"
        >
          {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile Bottom Thumb Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden pb-safe"
      >
        <div className="grid h-14 grid-cols-5 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                  active
                    ? 'font-semibold text-amber-700 dark:text-amber-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-full truncate text-[9.5px] tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <DoubtDrawer
        isOpen={doubtOpen}
        onClose={() => setDoubtOpen(false)}
        langCode={langCode}
        targetLanguageName={effectiveTargetLanguage}
        initialContextTopic={doubtTopic}
      />

      <UpdateNotificationCenter
        langCode={langCode}
        isOpen={updatesOpen}
        onClose={() => setUpdatesOpen(false)}
        onOpen={() => setUpdatesOpen(true)}
        activeStylePreset={uiStylePreset}
        onApplyStylePreset={applyFullStylePreset}
        onOpenStyleCustomizer={() => setColorPickerOpen(true)}
        onNavigate={navigateTo}
        onHasUnreadChange={setHasUnreadUpdates}
      />

      <GlobalSearchModal
        isOpen={searchOpen}
        initialQuery={searchInitialQuery}
        langCode={langCode}
        targetLanguageName={effectiveTargetLanguage}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigateTo}
        onAskDoubt={(topic) => openDoubtDrawer(topic)}
      />

      <OfflineIndicator />
    </div>
  );
}
