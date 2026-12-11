import React, {useEffect, useState} from 'react';
import {
  Activity,
  ArrowRight,
  AudioLines,
  Bell,
  CheckCircle2,
  Circle,
  Compass,
  Disc3,
  Drum,
  Globe,
  Guitar,
  HelpCircle,
  Layers,
  ListOrdered,
  Mic,
  Music,
  Palette,
  PenTool,
  Piano,
  Search,
  Sparkles,
  Video,
} from 'lucide-react';
import {SUPPORTED_LANGUAGES} from '../data/languages';
import {MusicEssentialsSuite} from './MusicEssentialsSuite';
import {YouTubeVideoSection} from './YouTubeVideoSection';

export type AppTabId = 'roadmap' | 'studio' | 'instruments' | 'tuner' | 'voice';

interface CurriculumStep {
  id: string;
  orderLabel: string;
  titleMl: string;
  titleEn: string;
  descriptionMl: string;
  descriptionEn: string;
  topicsMl: string[];
  topicsEn: string[];
  targetTab: AppTabId;
  targetSubSection?: string;
  doubtTopic: string;
}

const CURRICULUM_STEPS: CurriculumStep[] = [
  {
    id: 'step-01-shruti',
    orderLabel: '01',
    titleMl: 'ഘട്ടം 1: ശ്രുതി, സ്വരങ്ങൾ & വെസ്റ്റേൺ നോട്സ് (Foundation)',
    titleEn: 'Stage 1: Shruti Alignment, 7 Swaras & Western Notes',
    descriptionMl:
      'തംബുരു ശ്രുതി ഓൺ ചെയ്ത് സ-രി-ഗ-മ-പ-ധ-നി (C-D-E-F-G-A-B) എന്നിവയുടെ കൃത്യമായ ശബ്ദം തിരിച്ചറിയുകയും പാടുകയും ചെയ്യുക.',
    descriptionEn:
      'Begin with the Tanpura drone, learn how the 7 Swaras map to Western notes (C-B), and practice vocal/ear alignment.',
    topicsMl: ['തംബുരു ശ്രുതി & സ-പ-സ', '12 സ്വരസ്ഥാനങ്ങൾ', 'മേജർ / ശങ്കരാഭരണം സ്കെയിൽ'],
    topicsEn: ['Tanpura Shruti & Sa-Pa-Sa', '12 Chromatic Swaras', 'Major / Shankarabharanam Scale'],
    targetTab: 'studio',
    targetSubSection: 'workbench',
    doubtTopic: 'Basic Swaras, Western Notes & Shruti alignment',
  },
  {
    id: 'step-02-rhythm-tuner',
    orderLabel: '02',
    titleMl: 'ഘട്ടം 2: താളം, ശ്രുതി തിരിച്ചറിയൽ & ട്യൂണിംഗ് (Rhythm & Ear)',
    titleEn: 'Stage 2: Tala/Metronome, Ear Training & Instrument Tuning',
    descriptionMl:
      'ആദിതാളം, 4/4, 6/8 സൂഫി ഖവാലി താളങ്ങൾ എന്നിവ മെട്രോനോം വഴി പഠിക്കുക. ഗിറ്റാറും വയലിനും ശരിയായി ട്യൂൺ ചെയ്യാൻ ശീലിക്കുക.',
    descriptionEn:
      'Master steady beat timing (4/4, Adi Tala, 6/8 Sufi Dadra), train your ear to recognize notes, and tune Guitar/Violin accurately.',
    topicsMl: ['മെട്രോനോം & താളം', 'ഗിറ്റാർ / വയലിൻ ലൈവ് ട്യൂണിംഗ്', 'ശ്രുതി തിരിച്ചറിയൽ ക്വിസ്'],
    topicsEn: ['Metronome & Tala Beats', 'Guitar & Violin Live Mic Tuning', 'Ear & Swara Recognition Quiz'],
    targetTab: 'tuner',
    targetSubSection: 'tuner',
    doubtTopic: 'Rhythm, Tala counting, Ear Training, or Guitar/Violin tuning',
  },
  {
    id: 'step-03-repertoire',
    orderLabel: '03',
    titleMl: 'ഘട്ടം 3: രാഗങ്ങൾ, സൂഫി മഖാമുകൾ & കീർത്തനങ്ങൾ (Repertoire)',
    titleEn: 'Stage 3: Ragas, Sufi Maqams, Keerthanams & Western Pieces',
    descriptionMl:
      'ഗീതം (ശ്രീ ഗണനാഥ, വരവീണ), കീർത്തനം (വാതാപി), ഹിന്ദുസ്ഥാനി ബന്ദിഷ് (യമൻ), സൂഫി കലാം (ഛാപ് തിലക്), വെസ്റ്റേൺ നോട്സ് (Ode to Joy) എന്നിവ ക്രമമായി വായിച്ചു പഠിക്കുക.',
    descriptionEn:
      'Progress from simple Mohanam/Malahari Geethams to Vatapi Krithi, Raga Yaman Bandish, Sufi Qawwali Kalams, and Western classics.',
    topicsMl: ['മലഹരി & മോഹനം ഗീതം', 'വാതാപി കീർത്തനം & യമൻ', 'സൂഫി കലാം & വെസ്റ്റേൺ നോട്സ്'],
    topicsEn: ['Malahari & Mohanam Geetham', 'Vatapi Krithi & Yaman Bandish', 'Sufi Kalam & Western Pieces'],
    targetTab: 'studio',
    targetSubSection: 'repertoire',
    doubtTopic: 'Carnatic Keerthanams, Hindustani Ragas, Sufi Maqams, or Western Sheet Notes',
  },
  {
    id: 'step-04-instruments',
    orderLabel: '04',
    titleMl: 'ഘട്ടം 4: വാദ്യങ്ങൾ പ്രാക്റ്റിക്കൽ & എളുപ്പവഴികൾ (Instruments)',
    titleEn: 'Stage 4: Guitar, Drums, Flute, Violin & Easy Shortcuts',
    descriptionMl:
      'ഗിറ്റാർ 4-കോർഡ് ഫോർമുല, ഡ്രംസ് & തബല പാഡുകൾ, ഓടക്കുഴൽ ഫിംഗറിംഗ്, കർണാടക/വെസ്റ്റേൺ വയലിൻ പൊസിഷനുകൾ എന്നിവ പ്രാക്ടീസ് ചെയ്യുക.',
    descriptionEn:
      'Hands-on practice across Guitar chords, Drum/Tabla groove programming, 6-hole Flute fingering, Violin fingerboard, and quick song shortcuts.',
    topicsMl: ['ഗിറ്റാർ കോർഡുകൾ (C-G-Am-F)', 'ഡ്രംസ് & തബല സീക്വൻസർ', 'ഫ്ലൂട്ട് ഫിംഗറിംഗ് & വയലിൻ'],
    topicsEn: ['Guitar Chords & Strumming', 'Drums & Tabla Sequencer', 'Flute Fingering & Violin Positions'],
    targetTab: 'instruments',
    targetSubSection: 'piano-guitar',
    doubtTopic: 'Piano & Guitar chords, Root Shruti, Carnatic/Western scales, Drums/Tabla, or Flute',
  },
  {
    id: 'step-05-daw-voice',
    orderLabel: '05',
    titleMl: 'ഘട്ടം 5: വോയിസ്/വീഡിയോ പാഠങ്ങളും DAW പ്രൊഡക്ഷനും (Production)',
    titleEn: 'Stage 5: Voice/Video Coaching & DAW Production (Logic, FL, Cubase, Studio One, Pro Tools)',
    descriptionMl:
      'സ്വന്തം പാട്ട് റെക്കോർഡ് ചെയ്ത് പരിശോധിക്കുക. Logic Pro, Studio One, Cubase, FL Studio, Pro Tools എന്നിവയിൽ റെക്കോർഡിംഗും മിക്സിംഗും പ്രാക്റ്റിക്കലായി പഠിക്കുക.',
    descriptionEn:
      'Record and review your vocal/instrument video clips, and master recording, MIDI, and mixing workflows across all 5 industry DAWs.',
    topicsMl: ['വോയിസ് & വീഡിയോ AI പാഠങ്ങൾ', 'സ്വന്തം പ്രാക്ടീസ് വീഡിയോ റെക്കോർഡിംഗ്', 'Logic Pro / FL / Cubase / Studio One / Pro Tools'],
    topicsEn: ['AI Voice & Video Lessons', 'Self-Practice Video Recording', '5 DAW Practical Mixing Console'],
    targetTab: 'instruments',
    targetSubSection: 'daw',
    doubtTopic: 'Logic Pro, Studio One, Cubase, FL Studio, Pro Tools, or Vocal recording',
  },
];

type HubSectionTab = 'all' | 'syllabus' | 'essentials' | 'videos';

interface QuickDirectoryItem {
  num: string;
  titleMl: string;
  titleEn: string;
  hintMl: string;
  hintEn: string;
  icon: typeof Music;
  action: () => void;
}

const PROGRESS_STORAGE_KEY = 'swaraloka_curriculum_progress_v1';

interface OrderedCurriculumViewProps {
  langCode: string;
  customLanguage?: string;
  targetLanguageName?: string;
  onLangChange?: (code: string) => void;
  onCustomLanguageChange?: (val: string) => void;
  onNavigate: (tab: AppTabId, subSection?: string) => void;
  onAskDoubtWithContext: (topic: string) => void;
  onOpenColorOptions?: () => void;
  onOpenUpdates?: () => void;
  onOpenSearch?: (initialQuery?: string) => void;
}

export const OrderedCurriculumView: React.FC<OrderedCurriculumViewProps> = ({
  langCode,
  customLanguage = '',
  targetLanguageName,
  onLangChange,
  onCustomLanguageChange,
  onNavigate,
  onAskDoubtWithContext,
  onOpenColorOptions,
  onOpenUpdates,
  onOpenSearch,
}) => {
  const isMl = langCode === 'ml';
  const activeLanguageLabel = targetLanguageName || (isMl ? 'Malayalam' : 'English');
  const [hubSearchInput, setHubSearchInput] = useState('');
  const [activeSection, setActiveSection] = useState<HubSectionTab>('all');
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(completedIds));
    } catch {
      // ignore
    }
  }, [completedIds]);

  const toggleCompleted = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const completedCount = completedIds.length;

  const quickDirectory: QuickDirectoryItem[] = [
    {
      num: '01',
      titleMl: 'സ്വരങ്ങൾ, സ്കെയിൽ & കീബോർഡ്',
      titleEn: 'Swaras, Scales & Keyboard',
      hintMl: 'തംബുരു ശ്രുതി + പിയാനോ + നോട്ടേഷൻ',
      hintEn: 'Tanpura Shruti + Piano + Staff Notes',
      icon: Piano,
      action: () => onNavigate('studio', 'workbench'),
    },
    {
      num: '02',
      titleMl: 'കീർത്തനങ്ങൾ & പാട്ടുകൾ',
      titleEn: 'Keerthanams & Songs',
      hintMl: 'പാടി കേൾക്കാം + വീഡിയോ + അർത്ഥം',
      hintEn: 'Sing Along + Video Stage + Lyrics',
      icon: Music,
      action: () => onNavigate('studio', 'repertoire'),
    },
    {
      num: '03',
      titleMl: 'കരോക്കെ, സ്പ്ലിറ്റർ & ലിറിക്സ്',
      titleEn: 'Karaoke, Stem Splitter & Lyrics',
      hintMl: 'YouTube കരോക്കെ + Vocal/Inst Split',
      hintEn: 'YouTube Karaoke + Vocal/Inst Split + Lyrics',
      icon: AudioLines,
      action: () => onNavigate('studio', 'karaoke'),
    },
    {
      num: '04',
      titleMl: 'കമ്പോസർ, കോർഡ്സ് & ലിറിക്സ്',
      titleEn: 'Compose Song, Chords & Lyrics',
      hintMl: 'മ്യൂസിക് കമ്പോസ് + കോർഡ് അറേഞ്ച് + വരികൾ',
      hintEn: 'Multi-track composer + chords + lyrics pad',
      icon: PenTool,
      action: () => onNavigate('studio', 'composer'),
    },
    {
      num: '05',
      titleMl: 'പ്രശസ്ത പാട്ടുകാർ & ഗാനങ്ങൾ',
      titleEn: 'Famous Singers & Song Lists',
      hintMl: 'യേശുദാസ്, ചിത്ര, റഹ്മാൻ & ഏത് ഗായകനും',
      hintEn: 'Bios, Ragas & Song Chords Directory',
      icon: Disc3,
      action: () => onNavigate('studio', 'musicians'),
    },
    {
      num: '06',
      titleMl: 'പിയാനോ & ഗിറ്റാർ (Chords, Root & വാദ്യങ്ങൾ)',
      titleEn: 'Playable Piano & Guitar (Chords, Root, Carnatic/Western)',
      hintMl: 'പിയാനോ + ഗിറ്റാർ വായിക്കാം · കർണാടക / വെസ്റ്റേൺ · റൂട്ട് & കോർഡ്സ്',
      hintEn: 'Live Piano & Guitar pad with Chords, Root & Carnatic/Western modes',
      icon: Guitar,
      action: () => onNavigate('instruments', 'piano-guitar'),
    },
    {
      num: '07',
      titleMl: 'Music Softwares (DAW)',
      titleEn: 'DAW Software Studio',
      hintMl: 'Logic, Studio One, FL, Cubase, Pro Tools',
      hintEn: 'Logic, Studio One, FL, Cubase & Pro Tools',
      icon: Layers,
      action: () => onNavigate('instruments', 'daw'),
    },
    {
      num: '08',
      titleMl: 'ലൈവ് പാട്ട് & കോർഡ്സ് (All Positions)',
      titleEn: 'Live Song -> Chords, Raga & Positions',
      hintMl: 'പാടിയാൽ കോർഡ്സ്, രാഗം, ഗിറ്റാർ/പിയാനോ/വയലിൻ',
      hintEn: 'Sing/play -> Chords, Raga, Beat & 4 Instruments',
      icon: Sparkles,
      action: () => onNavigate('tuner', 'song-analyzer'),
    },
    {
      num: '09',
      titleMl: 'Yousician ലൈവ് ട്യൂണർ',
      titleEn: 'Yousician Live Tuner',
      hintMl: 'കയ്യിലിരുന്ന് വായിച്ച് ട്യൂൺ ചെയ്യാം',
      hintEn: 'Hands-free auto string lock & mic pitch',
      icon: Activity,
      action: () => onNavigate('tuner', 'tuner'),
    },
    {
      num: '10',
      titleMl: 'വോയിസ് പാടി Scale കണ്ടെത്താം',
      titleEn: 'Vocal Scale & Raga Finder',
      hintMl: 'നിങ്ങൾ പാടുന്ന രാഗവും സ്കെയിലും',
      hintEn: 'Sing live to detect your scale & raga',
      icon: Mic,
      action: () => onNavigate('tuner', 'vocal-scale'),
    },
    {
      num: '11',
      titleMl: 'താളം Tempo (BPM) അളക്കാം',
      titleEn: 'Tala & Beat Tempo Analyzer',
      hintMl: 'കൈകൊട്ടിയോ ടാപ്പ് ചെയ്തോ BPM അറിയാം',
      hintEn: 'Mic claps or Tap pad BPM meter',
      icon: Drum,
      action: () => onNavigate('tuner', 'tempo'),
    },
    {
      num: '12',
      titleMl: 'Chord AI (YouTube + Mic)',
      titleEn: 'Chord AI Song Practice',
      hintMl: 'പാട്ടിനൊപ്പം ലൈവ് കോർഡ്സ് ഡയഗ്രം',
      hintEn: 'Synced YouTube chords + guitar diagrams',
      icon: Sparkles,
      action: () => onNavigate('tuner', 'chord-ai'),
    },
    {
      num: '13',
      titleMl: 'വോയിസ് & വീഡിയോ AI ട്യൂട്ടർ',
      titleEn: 'Voice & Video AI Tutor',
      hintMl: 'പാട്ട് വരികളും സ്കെയിൽ വിശകലനവും',
      hintEn: 'AI music classes & lyrics trainer',
      icon: Video,
      action: () => onNavigate('voice'),
    },
    {
      num: '14',
      titleMl: 'റിയാസ്, റെക്കോർഡർ & സർക്കിൾ',
      titleEn: 'Riyaz Timer, Recorder & Fifths',
      hintMl: 'ദിവസേന പ്രാക്ടീസ് + Circle of Fifths',
      hintEn: 'Practice log, audio recorder & theory',
      icon: Compass,
      action: () => setActiveSection('essentials'),
    },
  ];

  const showSection = (sec: Exclude<HubSectionTab, 'all'>) =>
    activeSection === 'all' || activeSection === sec;

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <ListOrdered className="h-4 w-4" aria-hidden="true" />
              <span>
                {isMl
                  ? '01 മുതൽ 12 വരെ — എല്ലാം ക്രമത്തിലും ഒറ്റ ക്ലിക്കിലും'
                  : 'Complete Ordered Hub (01 – 12 Direct Access)'}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
              {isMl ? 'സംഗീത പഠനവും സ്റ്റുഡിയോയും — എളുപ്പവഴി' : 'SwaraLoka Ordered Studio & Learning Hub'}
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {isMl
                ? 'കീർത്തനങ്ങൾ, കരോക്കെ & സ്പ്ലിറ്റർ, മ്യൂസിക് കമ്പോസർ & കോർഡ് അറേഞ്ചർ, ലിറിക്സ് എഴുത്ത്, വാദ്യങ്ങൾ, DAW സോഫ്റ്റ്‌വെയറുകൾ, Yousician ട്യൂണർ, Chord AI എന്നിവയെല്ലാം താഴെ 01 മുതൽ 12 വരെ ക്രമീകരിച്ചിരിക്കുന്നു.'
                : 'Every feature—from Swaras, Keerthanams, Karaoke & Stem Splitter, Music Composer & Chord Arranger, Lyrics Pad, and DAW softwares to Yousician Tuner and Chord AI—is numbered 01 to 12 below for 1-tap access.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenUpdates && (
              <button
                type="button"
                onClick={onOpenUpdates}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200"
              >
                <Bell className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                <span>{isMl ? 'പുതിയ അപ്‌ഡേഷൻ & നോട്ടിഫിക്കേഷൻ' : 'Updates & Alerts'}</span>
              </button>
            )}

            {onOpenColorOptions && (
              <button
                type="button"
                onClick={onOpenColorOptions}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Palette className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>{isMl ? 'സ്റ്റൈൽ, വാൾപേപ്പർ & നിറം' : 'Style & Wallpapers'}</span>
              </button>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-right dark:border-slate-700 dark:bg-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {isMl ? 'പൂർത്തിയാക്കിയ ഘട്ടങ്ങൾ' : 'Progress'}
              </div>
              <div className="font-mono-data text-lg font-bold text-slate-900 dark:text-amber-300">
                {completedCount} / {CURRICULUM_STEPS.length}
              </div>
            </div>
          </div>
        </div>

        {/* Any-Language Global Learning Selector */}
        {onLangChange && onCustomLanguageChange && (
          <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
              <Globe className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <span>{isMl ? 'പഠന ഭാഷ (ഏത് ഭാഷയിലും):' : 'Study Language:'}</span>
            </div>
            <select
              aria-label="Select study language"
              value={langCode}
              onChange={(e) => onLangChange(e.target.value)}
              className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.name})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={customLanguage}
              onChange={(e) => onCustomLanguageChange(e.target.value)}
              placeholder={
                isMl
                  ? 'മറ്റ് ഏത് ഭാഷയും ടൈപ്പ് ചെയ്യൂ (ഉദാ: Hindi, Tamil, Bengali, Urdu, French)...'
                  : 'Or type any world language (e.g. Hindi, Tamil, Bengali, Urdu, Italian)...'
              }
              className="min-h-[38px] flex-1 min-w-[200px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
              {activeLanguageLabel}
            </span>
          </div>
        )}

        {/* Universal Quick Search Bar */}
        {onOpenSearch && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onOpenSearch(hubSearchInput.trim());
            }}
            className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800"
          >
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={hubSearchInput}
                onChange={(e) => setHubSearchInput(e.target.value)}
                onFocus={() => onOpenSearch(hubSearchInput.trim())}
                placeholder={
                  isMl
                    ? 'സെർച്ച്: പാട്ട്, ഗായകൻ (Yesudas, Chithra), രാഗം (Mohanam), കോർഡ്, എല്ലാ സോഴ്‌സുകളും...'
                    : 'Search songs, singers, ragas, chords, instruments, DAW, or all web sources...'
                }
                aria-label={isMl ? 'എല്ലാം സെർച്ച് ചെയ്യൂ' : 'Search everything'}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-500 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-700 px-5 py-2 text-xs font-bold text-white hover:bg-amber-800 whitespace-nowrap"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{isMl ? 'തിരയൂ (All Sources)' : 'Search'}</span>
            </button>
          </form>
        )}
      </section>

      {/* ORDERED 01-14 QUICK-ACCESS LAUNCHPAD */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {isMl ? 'എല്ലാ സൗകര്യങ്ങളും ക്രമത്തിൽ (01 – 14 Quick Launch)' : 'All Tools in Order (01 – 14 Quick Launch)'}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isMl ? 'ഏതെങ്കിലും ഒന്നിൽ ക്ലിക്ക് ചെയ്യൂ' : 'Tap any card to open directly'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {quickDirectory.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.num}
                type="button"
                onClick={item.action}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-left transition-all hover:border-amber-600 hover:bg-amber-50/60 dark:border-slate-800 dark:bg-slate-800/80 dark:hover:border-amber-500 dark:hover:bg-amber-950/30"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="font-mono-data text-xs font-bold text-amber-800 dark:text-amber-300">
                    {item.num}
                  </span>
                  <Icon
                    className="h-4 w-4 text-slate-500 transition-colors group-hover:text-amber-700 dark:text-slate-400 dark:group-hover:text-amber-300"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-2 space-y-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {isMl ? item.titleMl : item.titleEn}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                    {isMl ? item.hintMl : item.hintEn}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ORDERED HOME SECTION TABS */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
        {(
          [
            {id: 'all', labelMl: 'എല്ലാം (All Sections)', labelEn: 'All Sections'},
            {id: 'syllabus', labelMl: '1. ഘട്ടം 01–05 പാഠ്യക്രമം', labelEn: '1. Stages 01–05 Syllabus'},
            {id: 'essentials', labelMl: '2. റിയാസ് ടൈമർ, റെക്കോർഡർ & സർക്കിൾ', labelEn: '2. Riyaz, Recorder & Circle of Fifths'},
            {id: 'videos', labelMl: '3. YouTube പഠന വീഡിയോകൾ', labelEn: '3. YouTube Video Library'},
          ] as {id: HubSectionTab; labelMl: string; labelEn: string}[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSection(tab.id)}
            className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSection === tab.id
                ? 'bg-amber-700 text-white'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {isMl ? tab.labelMl : tab.labelEn}
          </button>
        ))}
      </div>

      {/* SECTION 1: STAGES 01-05 SYLLABUS */}
      {showSection('syllabus') && (
        <div className="space-y-4">
          {CURRICULUM_STEPS.map((step) => {
            const isDone = completedIds.includes(step.id);
            const topics = isMl ? step.topicsMl : step.topicsEn;
            return (
              <article
                key={step.id}
                className={`rounded-2xl border p-6 backdrop-blur-sm transition-colors ${
                  isDone
                    ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                    : 'border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-900/90'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <button
                      type="button"
                      onClick={() => toggleCompleted(step.id)}
                      aria-label={isDone ? 'Mark incomplete' : 'Mark complete'}
                      className="mt-0.5 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-400" />
                      )}
                    </button>

                    <div className="space-y-2">
                      <div className="font-mono-data text-xs font-semibold text-amber-800 dark:text-amber-300">
                        Stage {step.orderLabel} · {isDone ? (isMl ? 'പൂർത്തിയായി' : 'Completed') : (isMl ? 'പഠിക്കുക' : 'In Order')}
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {isMl ? step.titleMl : step.titleEn}
                      </h2>
                      <p className="max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {isMl ? step.descriptionMl : step.descriptionEn}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {topics.map((topic, idx) => (
                          <React.Fragment key={topic}>
                            {idx > 0 && <span aria-hidden="true">·</span>}
                            <span>{topic}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:pl-14 lg:pl-0">
                    <button
                      type="button"
                      onClick={() => onAskDoubtWithContext(step.doubtTopic)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                    >
                      <HelpCircle className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                      <span>{isMl ? 'സംശയം ചോദിക്കൂ' : 'Ask Doubt'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate(step.targetTab, step.targetSubSection)}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
                    >
                      <span>{isMl ? 'പഠനം തുടങ്ങൂ' : 'Open Stage'}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* SECTION 2: DAILY RIYAZ, PRACTICE RECORDER, CIRCLE OF FIFTHS */}
      {showSection('essentials') && <MusicEssentialsSuite langCode={langCode} />}

      {/* SECTION 3: ORDERED YOUTUBE LIBRARY */}
      {showSection('videos') && (
        <YouTubeVideoSection
          query={
            isMl
              ? 'malayalam music singing guitar keyboard beginner class tutorial'
              : 'learn music theory singing guitar keyboard beginner course tutorial'
          }
          titleMl="ഘട്ടം 1 മുതൽ 5 വരെ — YouTube പഠന വീഡിയോ ലൈബ്രറി"
          titleEn="Stages 01 to 05 — YouTube Video Learning Library"
          langCode={langCode}
          quickQueries={[
            {
              label: isMl ? '01. സ്വരങ്ങളും ശ്രുതിയും' : '01. Swaras & Shruti',
              query: `carnatic sarali varisai shruti lesson ${isMl ? 'malayalam' : 'beginners'}`,
            },
            {
              label: isMl ? '02. താളം & ട്യൂണിംഗ്' : '02. Tala & Tuning',
              query: `adi tala rhythm guitar tuning ${isMl ? 'malayalam' : 'tutorial'}`,
            },
            {
              label: isMl ? '03. സൂഫി / ഹിന്ദുസ്ഥാനി / വെസ്റ്റേൺ' : '03. Sufi & Classical',
              query: 'hindustani raga sufi qawwali western scales beginner lesson',
            },
            {
              label: isMl ? '04. ഗിറ്റാർ / കീബോർഡ് / ഫ്ലൂട്ട്' : '04. Instruments',
              query: `guitar keyboard flute violin beginner ${isMl ? 'malayalam' : 'lesson'}`,
            },
            {
              label: isMl ? '05. Logic / FL / Cubase / Pro Tools' : '05. DAW Software',
              query: 'logic pro fl studio cubase studio one beginner tutorial',
            },
          ]}
        />
      )}
    </div>
  );
};
