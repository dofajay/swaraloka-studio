import {useEffect, useState} from 'react';
import {
  Guitar,
  Headphones,
  HelpCircle,
  ListOrdered,
  Moon,
  Music,
  Palette,
  Sun,
  Video,
  X,
} from 'lucide-react';
import bgClassicalWarm from './assets/images/bg_classical_harmony_warm_1796849564314.jpg';
import bgRhythmStage from './assets/images/bg_rhythm_percussion_stage_1796849565831.jpg';
import bgStageDark from './assets/images/bg_stage_acoustic_dark_1796849563376.jpg';
import heroMusicStudio from './assets/images/hero_music_studio_1796849122732.jpg';
import instrumentCraft from './assets/images/instrument_craft_detail_1796849123844.jpg';
import {DoubtDrawer} from './components/DoubtDrawer';
import {InstrumentsHubView} from './components/InstrumentsHubView';
import {LessonsTutorView} from './components/LessonsTutorView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {OrderedCurriculumView, type AppTabId} from './components/OrderedCurriculumView';
import {PWAInstallButton} from './components/PWAInstallButton';
import {StudioStage} from './components/StudioStage';
import {TunerAndEarView} from './components/TunerAndEarView';
import {SUPPORTED_LANGUAGES, getUiStrings} from './data/languages';

const LANG_STORAGE_KEY = 'swaraloka_lang_v1';
const THEME_STORAGE_KEY = 'swaraloka_theme_v1';
const ACCENT_STORAGE_KEY = 'swaraloka_accent_v1';
const BG_STORAGE_KEY = 'swaraloka_bg_style_v1';

type AccentPaletteId = 'gold' | 'emerald' | 'sapphire' | 'crimson' | 'violet' | 'teal';
type BgStyleId = 'auto' | 'classical' | 'stage' | 'rhythm' | 'studio' | 'craft' | 'none';

const ACCENT_OPTIONS: {id: AccentPaletteId; labelMl: string; labelEn: string; swatch: string}[] = [
  {id: 'gold', labelMl: 'സ്വർണ്ണം (Gold)', labelEn: 'Classical Gold', swatch: '#b45309'},
  {id: 'emerald', labelMl: 'മരതക പച്ച (Emerald)', labelEn: 'Emerald Forest', swatch: '#047857'},
  {id: 'sapphire', labelMl: 'നീല (Sapphire)', labelEn: 'Studio Sapphire', swatch: '#1d4ed8'},
  {id: 'crimson', labelMl: 'ചുവപ്പ് (Crimson)', labelEn: 'Sufi Crimson', swatch: '#be123c'},
  {id: 'violet', labelMl: 'വയലറ്റ് (Violet)', labelEn: 'Royal Raga', swatch: '#6d28d9'},
  {id: 'teal', labelMl: 'ടീൽ (Teal)', labelEn: 'Ocean Teal', swatch: '#0f766e'},
];

const BG_OPTIONS: {id: BgStyleId; labelMl: string; labelEn: string}[] = [
  {id: 'auto', labelMl: 'ഓട്ടോ (Auto)', labelEn: 'Auto (Dark/Light)'},
  {id: 'classical', labelMl: 'ക്ലാസിക്കൽ ഹാർമണി', labelEn: 'Classical Warm'},
  {id: 'stage', labelMl: 'അക്കൗസ്റ്റിക് സ്റ്റേജ്', labelEn: 'Acoustic Stage'},
  {id: 'rhythm', labelMl: 'റിഥം & ഡ്രംസ്', labelEn: 'Rhythm Stage'},
  {id: 'studio', labelMl: 'മ്യൂസിക് സ്റ്റുഡിയോ', labelEn: 'Music Studio'},
  {id: 'craft', labelMl: 'വാദ്യകല (Craft)', labelEn: 'Instrument Craft'},
  {id: 'none', labelMl: 'സാധാരണ പ്ലെയിൻ', labelEn: 'Clean Minimal'},
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTabId>('roadmap');
  const [navRequest, setNavRequest] = useState<{subSection?: string; seq: number}>({seq: 0});
  const [doubtOpen, setDoubtOpen] = useState(false);
  const [doubtTopic, setDoubtTopic] = useState<string | undefined>(undefined);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);

  const navigateTo = (tab: AppTabId, subSection?: string) => {
    setActiveTab(tab);
    setNavRequest((prev) => ({subSection, seq: prev.seq + 1}));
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
    return 'auto';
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
    try {
      localStorage.setItem(BG_STORAGE_KEY, bgStyle);
    } catch {
      // ignore
    }
  }, [bgStyle]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, langCode);
    } catch {
      // ignore
    }
  }, [langCode]);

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
                  ? bgStageDark
                  : bgClassicalWarm;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="relative min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100 pb-20 md:pb-12"
    >
      {/* Music-themed Atmospheric Background Layer */}
      {resolvedBgImageSrc && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src={resolvedBgImageSrc}
            alt=""
            className="h-full w-full object-cover opacity-35 dark:opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-50/85 via-slate-50/75 to-slate-50/92 dark:from-slate-950/82 dark:via-slate-950/72 dark:to-slate-950/92" />
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-8 px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTo('roadmap')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 sm:text-xl"
          >
            SwaraLoka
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

          <div className="flex items-center shrink-0">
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
            onNavigate={navigateTo}
            onAskDoubtWithContext={(topic) => openDoubtDrawer(topic)}
            onOpenColorOptions={() => setColorPickerOpen(true)}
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

      {/* Theme Coloring & Stage Background Picker Popover */}
      {colorPickerOpen && (
        <div
          role="dialog"
          aria-label="Theme coloring and background selector"
          className="fixed bottom-32 right-4 z-50 w-72 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 md:bottom-20 md:right-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {isMl ? 'കളറിംഗ് & തീം (Coloring Options)' : 'Theme Coloring & Stage'}
            </span>
            <button
              type="button"
              onClick={() => setColorPickerOpen(false)}
              aria-label="Close color options"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isMl ? 'ആപ്പ് നിറം തിരഞ്ഞെടുക്കൂ:' : 'Accent Color Palette:'}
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

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isMl ? 'ബാക്ക്ഗ്രൗണ്ട് ചിത്രം:' : 'Background Image:'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {BG_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBgStyle(opt.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold text-left transition-colors ${
                    bgStyle === opt.id
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {isMl ? opt.labelMl : opt.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Right Quick Controls: Ask Doubt + Coloring Picker + Theme Switch */}
      <div className="fixed bottom-18 right-4 z-40 flex items-center gap-2 md:bottom-5 md:right-5">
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
          onClick={() => setColorPickerOpen((v) => !v)}
          aria-label={isMl ? 'കളറിംഗ് ഓപ്ഷനുകൾ' : 'Color & Background Options'}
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

      <OfflineIndicator />
    </div>
  );
}
