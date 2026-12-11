import React, {useEffect, useRef, useState} from 'react';
import {
  Drum,
  Film,
  Guitar,
  Lightbulb,
  Loader2,
  Mic,
  Music2,
  Piano,
  Play,
  Plus,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import rhythmStageBannerImg from '../assets/images/bg_rhythm_percussion_stage_1796849565831.jpg';
import {
  EASY_LEARNING_SHORTCUTS,
  FLUTE_FINGERINGS,
  GUITAR_CHORDS,
  GUITAR_STRINGS_OPEN,
  INSTRUMENT_VIDEO_LESSONS,
  KEYBOARD_NOTES,
  SCALES_AND_RAGAS,
  VOCAL_CLASSES,
  findNoteById,
  getNoteInfoFromMidi,
  type GuitarChord,
  type ScaleDefinition,
  type VideoInstrumentKind,
} from '../data/musicTheory';
import {audioEngine, type DrumPadId} from '../utils/audioEngine';
import {speakVoiceCoach, stopVoiceCoach} from '../utils/voiceCoach';
import {
  QUICK_ADD_INSTRUMENT_PRESETS,
  buildFallbackInstrumentProfile,
  type CustomInstrumentProfile,
} from '../data/customInstruments';
import {CustomInstrumentLab} from './CustomInstrumentLab';
import {DawStudioView} from './DawStudioView';
import {InteractiveVideoPlayer} from './InteractiveVideoPlayer';
import {NotationStaffView} from './NotationStaffView';
import {PianoKeyboard, type NotationMode} from './PianoKeyboard';
import {PianoGuitarJamStudio} from './PianoGuitarJamStudio';
import {YouTubeVideoSection, type YouTubeQuickQuery} from './YouTubeVideoSection';

interface InstrumentsHubViewProps {
  langCode: string;
  requestedTab?: string;
  requestSeq?: number;
}

type BuiltInInstrumentTab =
  | 'piano-guitar'
  | 'vocal'
  | 'guitar'
  | 'keyboard'
  | 'drums'
  | 'flute'
  | 'violin'
  | 'daw'
  | 'shortcuts';
const CUSTOM_INST_STORAGE_KEY = 'swaraloka_custom_instruments_v1';

const DRUM_PADS: {id: DrumPadId; label: string; keyHint: string}[] = [
  {id: 'kick', label: 'Kick Bass', keyHint: '1'},
  {id: 'snare', label: 'Snare', keyHint: '2'},
  {id: 'hihat', label: 'Closed Hat', keyHint: '3'},
  {id: 'openhat', label: 'Open Hat', keyHint: '4'},
  {id: 'tom', label: 'Mid Tom', keyHint: '5'},
  {id: 'crash', label: 'Crash', keyHint: '6'},
  {id: 'tabla-dayan', label: 'Tabla Dayan', keyHint: '7'},
  {id: 'tabla-bayan', label: 'Tabla Bayan', keyHint: '8'},
];

const VIOLIN_MODES = {
  carnatic: {
    label: 'Carnatic Violin (Pa · Sa · Pa · Sa)',
    strings: [
      {name: '4th (Pa)', baseMidi: 55}, // G3
      {name: '3rd (Sa)', baseMidi: 60}, // C4
      {name: '2nd (Pa)', baseMidi: 67}, // G4
      {name: '1st (Sa)', baseMidi: 72}, // C5
    ],
  },
  western: {
    label: 'Western Violin (G · D · A · E)',
    strings: [
      {name: '4th (G)', baseMidi: 55}, // G3
      {name: '3rd (D)', baseMidi: 62}, // D4
      {name: '2nd (A)', baseMidi: 69}, // A4
      {name: '1st (E)', baseMidi: 76}, // E5
    ],
  },
};

export const InstrumentsHubView: React.FC<InstrumentsHubViewProps> = ({
  langCode,
  requestedTab,
  requestSeq,
}) => {
  const isMl = langCode === 'ml';
  const [subTab, setSubTab] = useState<string>('piano-guitar');
  const [bannerError, setBannerError] = useState(false);

  useEffect(() => {
    if (requestedTab) {
      setSubTab(requestedTab);
    }
  }, [requestedTab, requestSeq]);

  // User-Added Custom Instruments State (persisted in localStorage)
  const [customInstruments, setCustomInstruments] = useState<CustomInstrumentProfile[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_INST_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as CustomInstrumentProfile[];
    } catch {
      // ignore storage error
    }
    return [];
  });
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [newInstName, setNewInstName] = useState('');
  const [addingInstLoading, setAddingInstLoading] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_INST_STORAGE_KEY, JSON.stringify(customInstruments));
    } catch {
      // ignore
    }
  }, [customInstruments]);

  // Shared Scale Selector across Guitar, Keyboard, Flute, Violin
  const [selectedScale, setSelectedScale] = useState<ScaleDefinition>(SCALES_AND_RAGAS[0]);
  const [showVideoClass, setShowVideoClass] = useState(true);

  // Vocal Class state
  const [vocalIdx, setVocalIdx] = useState(0);
  const [isVocalPlaying, setIsVocalPlaying] = useState(false);
  const [activeVocalStep, setActiveVocalStep] = useState(-1);
  const [vocalVoiceLoading, setVocalVoiceLoading] = useState(false);
  const vocalTimersRef = useRef<number[]>([]);

  // Guitar state
  const [guitarMode, setGuitarMode] = useState<'scales' | 'chords'>('scales');
  const [selectedChord, setSelectedChord] = useState<GuitarChord>(GUITAR_CHORDS[0]);
  const [isProgressionPlaying, setIsProgressionPlaying] = useState(false);
  const [activeGuitarCell, setActiveGuitarCell] = useState<string | null>(null);
  const progTimersRef = useRef<number[]>([]);

  // Keyboard state
  const [kbNotation, setKbNotation] = useState<NotationMode>('dual');
  const [activeKbNoteId, setActiveKbNoteId] = useState<string | null>(null);

  // Drums state
  const [drumBpm, setDrumBpm] = useState(100);
  const [isGroovePlaying, setIsGroovePlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [pattern, setPattern] = useState<Record<string, boolean[]>>({
    kick: [true, false, false, false, true, false, false, false],
    snare: [false, false, true, false, false, false, true, false],
    hihat: [true, true, true, true, true, true, true, true],
    'tabla-bayan': [true, false, false, true, false, false, true, false],
  });
  const grooveIntervalRef = useRef<number | null>(null);
  const stepCounterRef = useRef(0);

  // Flute state
  const [selectedFluteIdx, setSelectedFluteIdx] = useState(0);

  // Violin state
  const [violinMode, setViolinMode] = useState<'carnatic' | 'western'>('carnatic');

  useEffect(() => {
    return () => {
      progTimersRef.current.forEach((t) => window.clearTimeout(t));
      vocalTimersRef.current.forEach((t) => window.clearTimeout(t));
      if (grooveIntervalRef.current) window.clearInterval(grooveIntervalRef.current);
      stopVoiceCoach();
    };
  }, []);

  useEffect(() => {
    if (!isGroovePlaying) {
      if (grooveIntervalRef.current) {
        window.clearInterval(grooveIntervalRef.current);
        grooveIntervalRef.current = null;
      }
      setActiveStep(-1);
      stepCounterRef.current = 0;
      return;
    }

    const stepMs = (60 / drumBpm / 2) * 1000;
    const runStep = () => {
      const s = stepCounterRef.current % 8;
      setActiveStep(s);
      (Object.keys(pattern) as DrumPadId[]).forEach((pad) => {
        if (pattern[pad]?.[s]) {
          audioEngine.playDrumHit(pad);
        }
      });
      stepCounterRef.current += 1;
    };

    runStep();
    grooveIntervalRef.current = window.setInterval(runStep, stepMs);
    return () => {
      if (grooveIntervalRef.current) {
        window.clearInterval(grooveIntervalRef.current);
        grooveIntervalRef.current = null;
      }
    };
  }, [isGroovePlaying, drumBpm, pattern]);

  const stopVocalExercise = () => {
    vocalTimersRef.current.forEach((t) => window.clearTimeout(t));
    vocalTimersRef.current = [];
    setIsVocalPlaying(false);
    setActiveVocalStep(-1);
  };

  const playVocalExercise = () => {
    if (isVocalPlaying) {
      stopVocalExercise();
      return;
    }
    const lesson = VOCAL_CLASSES[vocalIdx];
    setIsVocalPlaying(true);
    let elapsed = 0;
    lesson.notes.forEach((step, idx) => {
      const t = window.setTimeout(() => {
        setActiveVocalStep(idx);
        const found = findNoteById(step.noteId);
        if (found) {
          audioEngine.playNote(found.freq, 'vocal', (step.durationMs / 1000) * 0.95);
        }
        if (idx === lesson.notes.length - 1) {
          const endT = window.setTimeout(() => {
            setIsVocalPlaying(false);
            setActiveVocalStep(-1);
          }, step.durationMs);
          vocalTimersRef.current.push(endT);
        }
      }, elapsed);
      vocalTimersRef.current.push(t);
      elapsed += step.durationMs;
    });
  };

  const speakVocalGuide = async () => {
    const lesson = VOCAL_CLASSES[vocalIdx];
    setVocalVoiceLoading(true);
    try {
      const script = isMl ? lesson.voiceScriptMl : lesson.voiceScriptEn;
      await speakVoiceCoach(script, langCode, 'Warm, encouraging Carnatic & Western vocal guru');
    } finally {
      setVocalVoiceLoading(false);
    }
  };

  const toggleProgression = () => {
    if (isProgressionPlaying) {
      progTimersRef.current.forEach((t) => window.clearTimeout(t));
      progTimersRef.current = [];
      setIsProgressionPlaying(false);
      return;
    }

    setIsProgressionPlaying(true);
    const seq = ['C', 'G', 'Am', 'F'];
    seq.forEach((id, idx) => {
      const t = window.setTimeout(() => {
        const chord = GUITAR_CHORDS.find((c) => c.id === id);
        if (chord) {
          setSelectedChord(chord);
          audioEngine.strumGuitarChord(chord.freqs);
        }
        if (idx === seq.length - 1) {
          const endT = window.setTimeout(() => setIsProgressionPlaying(false), 1200);
          progTimersRef.current.push(endT);
        }
      }, idx * 1400);
      progTimersRef.current.push(t);
    });
  };

  const playSelectedScaleOnTimbre = (timbre: 'guitar' | 'piano' | 'flute' | 'violin') => {
    selectedScale.semitones.forEach((semi, idx) => {
      window.setTimeout(() => {
        const n = KEYBOARD_NOTES[semi];
        if (n) {
          audioEngine.playNote(n.freq, timbre, 0.45);
          if (timbre === 'piano') setActiveKbNoteId(n.id);
        }
        if (idx === selectedScale.semitones.length - 1) {
          window.setTimeout(() => setActiveKbNoteId(null), 500);
        }
      }, idx * 360);
    });
  };

  const applyDrumPreset = (preset: 'rock' | 'sufi' | 'adi') => {
    if (preset === 'rock') {
      setPattern({
        kick: [true, false, false, false, true, false, false, false],
        snare: [false, false, true, false, false, false, true, false],
        hihat: [true, true, true, true, true, true, true, true],
        'tabla-bayan': [false, false, false, false, false, false, false, false],
      });
    } else if (preset === 'sufi') {
      setPattern({
        kick: [true, false, false, true, false, false, true, false],
        snare: [false, false, false, false, false, false, false, false],
        hihat: [true, false, true, true, false, true, true, false],
        'tabla-bayan': [true, false, true, false, true, false, true, false],
      });
    } else {
      setPattern({
        kick: [true, false, false, false, true, false, true, false],
        snare: [false, false, true, false, false, true, false, true],
        hihat: [true, true, true, true, true, true, true, true],
        'tabla-bayan': [true, false, false, false, true, false, true, false],
      });
    }
  };

  const toggleGridCell = (pad: string, step: number) => {
    setPattern((prev) => ({
      ...prev,
      [pad]: prev[pad].map((v, i) => (i === step ? !v : v)),
    }));
  };

  const playShortcutNotes = (notes: string[]) => {
    notes.forEach((nId, idx) => {
      window.setTimeout(() => {
        const found = findNoteById(nId);
        if (found) audioEngine.playNote(found.freq, 'piano', 0.45);
      }, idx * 380);
    });
  };

  const subTabs: {id: BuiltInInstrumentTab; label: string}[] = [
    {
      id: 'piano-guitar',
      label: isMl
        ? '00. പിയാനോ & ഗിറ്റാർ (Chords · Root · Carnatic/Western)'
        : '00. Piano & Guitar (Chords & Root)',
    },
    {id: 'vocal', label: isMl ? '01. വോക്കൽ (Voice)' : '01. Vocal (Voice)'},
    {id: 'guitar', label: isMl ? '02. ഗിറ്റാർ (Scales & Chords)' : '02. Guitar (Scales & Chords)'},
    {id: 'keyboard', label: isMl ? '03. കീബോർഡ് (Scales)' : '03. Keyboard (Scales)'},
    {id: 'drums', label: isMl ? '04. ഡ്രംസ് & തബല' : '04. Drums & Tabla'},
    {id: 'flute', label: isMl ? '05. ഫ്ലൂട്ട് (Scales)' : '05. Flute (Scales)'},
    {id: 'violin', label: isMl ? '06. വയലിൻ (Scales)' : '06. Violin (Scales)'},
    {id: 'daw', label: isMl ? '07. Music Softwares (DAW)' : '07. Music Softwares (DAW)'},
    {id: 'shortcuts', label: isMl ? '08. എളുപ്പവഴികൾ' : '08. Easy Shortcuts'},
  ];

  const handleAddPresetInstrument = (preset: CustomInstrumentProfile) => {
    setCustomInstruments((prev) => {
      const exists = prev.find((p) => p.id === preset.id);
      return exists ? prev : [...prev, preset];
    });
    setSubTab(preset.id);
    setShowAddDrawer(false);
  };

  const handleAddCustomInstrument = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newInstName.trim();
    if (!clean) return;

    // Check if preset or already added
    const existing = customInstruments.find(
      (c) => c.name.toLowerCase() === clean.toLowerCase() || c.nameMl.toLowerCase() === clean.toLowerCase()
    );
    if (existing) {
      setSubTab(existing.id);
      setNewInstName('');
      setShowAddDrawer(false);
      return;
    }

    const presetMatch = QUICK_ADD_INSTRUMENT_PRESETS.find(
      (p) => clean.toLowerCase().includes(p.name.toLowerCase())
    );
    if (presetMatch) {
      handleAddPresetInstrument(presetMatch);
      setNewInstName('');
      return;
    }

    setAddingInstLoading(true);
    let profile: CustomInstrumentProfile;
    try {
      const res = await fetch('/api/music/instrument-profile', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          instrumentName: clean,
          language: isMl ? 'Malayalam' : 'English',
        }),
      });
      if (!res.ok) throw new Error('API fallback');
      const data = await res.json();
      const fallback = buildFallbackInstrumentProfile(clean);
      profile = {
        ...fallback,
        ...data,
        id: fallback.id,
        name: data.name || clean,
        nameMl: data.nameMl || clean,
        tuningNotes: data.tuningNotes?.length ? data.tuningNotes : fallback.tuningNotes,
        howToUseMl: data.howToUseMl?.length ? data.howToUseMl : fallback.howToUseMl,
        howToUseEn: data.howToUseEn?.length ? data.howToUseEn : fallback.howToUseEn,
        howToLearnMl: data.howToLearnMl?.length ? data.howToLearnMl : fallback.howToLearnMl,
        howToLearnEn: data.howToLearnEn?.length ? data.howToLearnEn : fallback.howToLearnEn,
        chords: data.chords?.length ? data.chords : fallback.chords,
        rhythmPatterns: data.rhythmPatterns?.length ? data.rhythmPatterns : fallback.rhythmPatterns,
      };
    } catch {
      profile = buildFallbackInstrumentProfile(clean);
    } finally {
      setAddingInstLoading(false);
    }

    setCustomInstruments((prev) => [...prev, profile]);
    setSubTab(profile.id);
    setNewInstName('');
    setShowAddDrawer(false);
  };

  const handleRemoveCustomInstrument = (id: string) => {
    setCustomInstruments((prev) => prev.filter((item) => item.id !== id));
    setSubTab('guitar');
  };

  const activeCustomInstrument = customInstruments.find((c) => c.id === subTab) ?? null;

  const isScaleMidi = (midi: number) => {
    const semitone = ((midi % 12) + 12) % 12;
    return selectedScale.semitones.some((s) => s % 12 === semitone);
  };

  const renderBuiltInInstrumentVideo = (kind: VideoInstrumentKind) => {
    if (!showVideoClass) return null;
    const vid = INSTRUMENT_VIDEO_LESSONS.find((v) => v.instrument === kind) ?? INSTRUMENT_VIDEO_LESSONS[0];
    return (
      <InteractiveVideoPlayer
        instrument={vid.instrument}
        titleMl={vid.titleMl}
        titleEn={vid.titleEn}
        voiceIntroMl={vid.voiceIntroMl}
        voiceIntroEn={vid.voiceIntroEn}
        steps={vid.steps}
        langCode={langCode}
      />
    );
  };

  const renderScaleControlBar = (timbre: 'guitar' | 'piano' | 'flute' | 'violin') => (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
      <div className="flex flex-wrap items-center gap-2.5">
        <label htmlFor="inst-scale-select" className="text-xs font-bold text-slate-800 dark:text-slate-100">
          {isMl ? 'സ്കെയിൽ / രാഗം തിരഞ്ഞെടുക്കൂ:' : 'Select Scale / Raga:'}
        </label>
        <select
          id="inst-scale-select"
          value={selectedScale.id}
          onChange={(e) => {
            const found = SCALES_AND_RAGAS.find((s) => s.id === e.target.value);
            if (found) setSelectedScale(found);
          }}
          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
        >
          {SCALES_AND_RAGAS.map((sc) => (
            <option key={sc.id} value={sc.id}>
              [{sc.tradition}] {sc.name} · {sc.carnaticName}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono-data text-xs font-semibold text-amber-800 dark:text-amber-300">
          {selectedScale.semitones.map((s) => KEYBOARD_NOTES[s]?.western ?? '').join(' ')} ·{' '}
          {selectedScale.arohanamSwaras.join(' ')}
        </span>
        <button
          type="button"
          onClick={() => playSelectedScaleOnTimbre(timbre)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
        >
          <Play className="h-3.5 w-3.5" />
          <span>{isMl ? 'സ്കെയിൽ കേൾക്കൂ' : 'Hear Scale'}</span>
        </button>
      </div>
    </div>
  );

  const activeFluteNote = FLUTE_FINGERINGS[selectedFluteIdx];
  const activeViolin = VIOLIN_MODES[violinMode];
  const activeVocalLesson = VOCAL_CLASSES[vocalIdx];

  return (
    <div className="space-y-6">
      {/* Stage Artwork Header Banner */}
      <div className="relative h-40 overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800 sm:h-48">
        {!bannerError ? (
          <img
            src={rhythmStageBannerImg}
            alt="Classical tabla drums and acoustic cymbals on a warm studio stage"
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />
        <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-end justify-between gap-3 text-white">
          <div>
            <p className="text-xs font-medium text-amber-300">
              Scales · Staff Notation · Alphabet Notes · Vocal Voice · Built-In Video Classes
            </p>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              {isMl ? 'എല്ലാ വാദ്യങ്ങളും സ്കെയിലുകളും വീഡിയോ ക്ലാസ്സുകളും' : 'All Instruments: Scales, Notation & Video Studio'}
            </h2>
          </div>

          {subTab !== 'daw' && subTab !== 'shortcuts' && subTab !== 'piano-guitar' && (
            <button
              type="button"
              onClick={() => setShowVideoClass((v) => !v)}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-amber-400/50 bg-slate-950/80 px-3.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-slate-900 whitespace-nowrap shrink-0"
            >
              <Film className="h-4 w-4" aria-hidden="true" />
              <span>
                {showVideoClass
                  ? isMl
                    ? 'വീഡിയോ ക്ലാസ് മറയ്ക്കൂ'
                    : 'Hide Video Class'
                  : isMl
                    ? 'വീഡിയോ ക്ലാസ് കാണൂ'
                    : 'Show Video Class'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Instrument Selector Bar + User-Added Instruments + Add Button */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
        {subTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
              subTab === t.id
                ? 'bg-slate-900 text-white dark:bg-amber-600'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}

        {customInstruments.map((ci) => (
          <button
            key={ci.id}
            type="button"
            onClick={() => setSubTab(ci.id)}
            className={`min-h-[42px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
              subTab === ci.id
                ? 'border-amber-600 bg-amber-700 text-white'
                : 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200'
            }`}
          >
            {isMl ? ci.nameMl : ci.name}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setShowAddDrawer((v) => !v)}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border-2 border-dashed border-amber-600 bg-amber-50/80 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-200 whitespace-nowrap shrink-0 sm:text-sm"
        >
          {showAddDrawer ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{isMl ? 'കൂടുതൽ വാദ്യങ്ങൾ ചേർക്കൂ' : 'Add Instrument'}</span>
        </button>
      </div>

      {/* ADD NEW INSTRUMENT STUDIO PANEL */}
      {showAddDrawer && (
        <section className="rounded-2xl border border-amber-300 bg-white/95 p-5 shadow-md backdrop-blur-sm dark:border-amber-700/70 dark:bg-slate-900/95 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? 'പുതിയ വാദ്യം ചേർക്കൂ — സ്കെയിൽസ്, കോർഡുകൾ, താളം, പഠനരീതി എല്ലാം ഓട്ടോമാറ്റിക്കായി ലഭിക്കും'
                  : 'Add Any Instrument — Full Scales, Chords, Tala/Rhythm & Tutorials Auto-Generated'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'താഴെയുള്ള വാദ്യങ്ങളിൽ ഒന്നിൽ തൊടുക അല്ലെങ്കിൽ നിങ്ങൾക്ക് പഠിക്കേണ്ട ഏതെങ്കിലും വാദ്യത്തിന്റെ പേര് ടൈപ്പ് ചെയ്യുക'
                  : 'Pick an instrument below or type any custom instrument name in Malayalam or English'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddDrawer(false)}
              aria-label="Close add instrument panel"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={(e) => void handleAddCustomInstrument(e)} className="flex flex-wrap gap-2.5">
            <input
              type="text"
              value={newInstName}
              onChange={(e) => setNewInstName(e.target.value)}
              placeholder={
                isMl
                  ? 'ഉദാ: Ukulele, Harmonium, Chenda, Mridangam, Mandolin, Santoor, Oud, Cello...'
                  : 'Type any instrument (e.g. Mandolin, Santoor, Cello, Accordion, Oud, Thavil)...'
              }
              aria-label="Custom instrument name"
              className="min-h-[44px] flex-1 min-w-[230px] rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={addingInstLoading || !newInstName.trim()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-700 px-5 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50 whitespace-nowrap shrink-0 sm:text-sm"
            >
              {addingInstLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>{isMl ? 'ഓട്ടോമാറ്റിക് സ്റ്റുഡിയോ ചേർക്കൂ' : 'Auto-Create Studio'}</span>
            </button>
          </form>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isMl ? 'ഒറ്റ ക്ലിക്കിൽ ചേർക്കാവുന്ന വാദ്യങ്ങൾ (Quick Add):' : 'One-Tap Instant Instrument Studios:'}
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_ADD_INSTRUMENT_PRESETS.map((preset) => {
                const alreadyAdded = customInstruments.some((c) => c.id === preset.id);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleAddPresetInstrument(preset)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      alreadyAdded
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-amber-600 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                    <span>{isMl ? preset.nameMl : preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* USER-ADDED CUSTOM INSTRUMENT STUDIO */}
      {activeCustomInstrument && (
        <CustomInstrumentLab
          profile={activeCustomInstrument}
          langCode={langCode}
          showVideoClass={showVideoClass}
          onRemove={handleRemoveCustomInstrument}
        />
      )}

      {/* PLAYABLE PIANO & GUITAR JAM STUDIO (CHORDS + ROOT + CARNATIC / WESTERN) */}
      {subTab === 'piano-guitar' && <PianoGuitarJamStudio langCode={langCode} />}

      {/* GUITAR MODULE (SCALES FRETBOARD + CHORDS + STAFF NOTATION + VIDEO CLASS) */}
      {subTab === 'guitar' && (
        <div className="space-y-6">
          {renderBuiltInInstrumentVideo('guitar')}

          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Guitar className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {isMl ? 'ഗിറ്റാർ സ്കെയിലുകളും കോർഡുകളും (Scales, Fretboard & Notation)' : 'Guitar Scales Fretboard & Chord Lab'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isMl
                      ? 'ഓരോ ഫ്രെറ്റിലും ഇംഗ്ലീഷ് അക്ഷരങ്ങളും (C D E) സ്വരങ്ങളും (സ രി ഗ) കണ്ട് പ്ലേ ചെയ്യൂ'
                      : 'Explore every scale on the 12-fret guitar neck with Western Alphabet letters and Indian Swaras'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setGuitarMode('scales')}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    guitarMode === 'scales'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isMl ? 'സ്കെയിലുകൾ (Scales)' : 'Scales Fretboard'}
                </button>
                <button
                  type="button"
                  onClick={() => setGuitarMode('chords')}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    guitarMode === 'chords'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isMl ? 'കോർഡുകൾ (Chords)' : 'Open Chords'}
                </button>
              </div>
            </div>

            {guitarMode === 'scales' ? (
              <div className="space-y-5">
                {renderScaleControlBar('guitar')}

                {/* Interactive 12-Fret Guitar Scale Board */}
                <div className="overflow-x-auto pb-2">
                  <div className="min-w-[760px] rounded-xl border border-amber-900/20 bg-stone-900 p-4 text-white">
                    <div className="mb-2 grid grid-cols-14 gap-1 text-center font-mono-data text-[10px] text-amber-300">
                      <span>String</span>
                      <span>Open</span>
                      {Array.from({length: 12}, (_, f) => (
                        <span key={f}>F{f + 1}</span>
                      ))}
                    </div>

                    <div className="space-y-2">
                      {GUITAR_STRINGS_OPEN.map((str) => (
                        <div key={str.stringNumber} className="grid grid-cols-14 items-center gap-1">
                          <span className="font-mono-data text-[11px] font-semibold text-stone-300">{str.label}</span>
                          {Array.from({length: 13}, (_, fret) => {
                            const midi = str.openMidi + fret;
                            const info = getNoteInfoFromMidi(midi);
                            const inScale = isScaleMidi(midi);
                            const isRoot = info.western === 'C';
                            const cellId = `${str.stringNumber}-${fret}`;
                            const active = activeGuitarCell === cellId;
                            return (
                              <button
                                key={fret}
                                type="button"
                                onClick={() => {
                                  setActiveGuitarCell(cellId);
                                  audioEngine.playNote(info.freq, 'guitar', 0.8);
                                }}
                                className={`flex min-h-[38px] flex-col items-center justify-center rounded-md border text-[10px] leading-tight transition-colors ${
                                  active
                                    ? 'border-amber-300 bg-amber-500 text-slate-950 font-bold'
                                    : isRoot
                                      ? 'border-amber-500 bg-amber-700 text-white font-bold'
                                      : inScale
                                        ? 'border-amber-600/60 bg-stone-800 text-amber-200 hover:bg-stone-700'
                                        : 'border-stone-800 bg-stone-950/60 text-stone-500 hover:text-stone-300'
                                }`}
                              >
                                <span className="font-mono-data font-bold">{info.western}</span>
                                <span className="text-[9px] opacity-85">{info.swaraMl}</span>
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <NotationStaffView
                  items={selectedScale.semitones.map((semi) => ({
                    noteId: KEYBOARD_NOTES[semi]?.id ?? 'C4',
                  }))}
                  timbre="guitar"
                  langCode={langCode}
                  title={
                    isMl
                      ? `${selectedScale.name} — ഗിറ്റാർ സ്റ്റാഫ് നോട്ടേഷൻ & അക്ഷരങ്ങൾ`
                      : `${selectedScale.name} — Guitar Staff Notation & Alphabets`
                  }
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {isMl ? 'താഴെ കൊടുത്ത കോർഡുകളിൽ തൊടുക:' : 'Tap any chord to hear & view fingers:'}
                    </span>
                    <button
                      type="button"
                      onClick={toggleProgression}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
                    >
                      {isProgressionPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      <span>{isProgressionPlaying ? 'Stop' : 'Play 4-Chord Loop (C-G-Am-F)'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {GUITAR_CHORDS.map((chord) => {
                      const active = selectedChord.id === chord.id;
                      return (
                        <button
                          key={chord.id}
                          type="button"
                          onClick={() => {
                            setSelectedChord(chord);
                            audioEngine.strumGuitarChord(chord.freqs);
                          }}
                          className={`min-h-[60px] rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? 'border-amber-700 bg-amber-50 text-slate-950 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-100'
                              : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          <div className="text-base font-bold">{chord.name}</div>
                          <div className="font-mono-data text-xs text-slate-500 dark:text-slate-400">
                            {chord.notes.join(' · ')}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <NotationStaffView
                    items={selectedChord.notes.slice(0, 4).map((n) => ({
                      noteId: n.replace('2', '4').replace('3', '4'),
                    }))}
                    timbre="guitar"
                    langCode={langCode}
                    title={`${selectedChord.name} — Chord Notes (Alphabet + Swara)`}
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-950 lg:col-span-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">{selectedChord.name} Diagram</h4>
                    <button
                      type="button"
                      onClick={() => audioEngine.strumGuitarChord(selectedChord.freqs)}
                      className="min-h-[38px] rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600"
                    >
                      Strum Again
                    </button>
                  </div>
                  <svg
                    viewBox="0 0 240 220"
                    className="mx-auto w-full max-w-[240px]"
                    role="img"
                    aria-label={`${selectedChord.name} guitar chord chart`}
                  >
                    <rect x="35" y="34" width="170" height="6" fill="#B45309" rx="2" />
                    {[0, 1, 2, 3].map((fret) => (
                      <line
                        key={fret}
                        x1="35"
                        y1={38 + (fret + 1) * 40}
                        x2="205"
                        y2={38 + (fret + 1) * 40}
                        stroke="#64748B"
                        strokeOpacity="0.45"
                        strokeWidth="2"
                      />
                    ))}
                    {[0, 1, 2, 3, 4, 5].map((s) => {
                      const x = 38 + s * 32.8;
                      const fretVal = selectedChord.frets[s];
                      return (
                        <g key={s}>
                          <line x1={x} y1="38" x2={x} y2="198" stroke="#94A3B8" strokeWidth={2.4 - s * 0.25} />
                          {fretVal === -1 && (
                            <text x={x} y="24" textAnchor="middle" fontSize="13" fontWeight="700" fill="#EF4444">
                              ✕
                            </text>
                          )}
                          {fretVal === 0 && (
                            <circle cx={x} cy="20" r="6" fill="none" stroke="#D97706" strokeWidth="2" />
                          )}
                          {fretVal > 0 && (
                            <>
                              <circle cx={x} cy={38 + fretVal * 40 - 20} r="12" fill="#D97706" />
                              <text
                                x={x}
                                y={38 + fretVal * 40 - 16}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="700"
                                fill="#FFFFFF"
                              >
                                {selectedChord.fingers[s]}
                              </text>
                            </>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                  <div className="flex justify-between px-4 font-mono-data text-[11px] text-slate-500 dark:text-slate-400">
                    <span>E</span>
                    <span>A</span>
                    <span>D</span>
                    <span>G</span>
                    <span>B</span>
                    <span>e</span>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* KEYBOARD MODULE (SCALES + STAFF + ALPHABETS + VIDEO CLASS) */}
      {subTab === 'keyboard' && (
        <div className="space-y-6">
          {renderBuiltInInstrumentVideo('keyboard')}

          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Piano className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {isMl ? 'കീബോർഡ് / പിയാനോ സ്കെയിലുകളും നോട്ടേഷനും' : 'Keyboard & Piano Scales + Dual Notation'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isMl
                      ? 'വെസ്റ്റേൺ അക്ഷരങ്ങളും (C D E) ഇന്ത്യൻ സ്വരങ്ങളും (സ രി ഗ) സ്റ്റാഫ് നോട്ടേഷനും ഒന്നിച്ച് പഠിക്കൂ'
                      : 'Learn scales with both Alphabet letters (C D E), Swara syllables (Sa Ri Ga), and Staff notation'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {(
                  [
                    {id: 'dual', label: 'Both (C · സ)'},
                    {id: 'western', label: 'Alphabet (C D E)'},
                    {id: 'swara', label: 'Swara (സ രി ഗ)'},
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setKbNotation(m.id)}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      kbNotation === m.id
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {renderScaleControlBar('piano')}

            <NotationStaffView
              items={selectedScale.semitones.map((semi) => ({
                noteId: KEYBOARD_NOTES[semi]?.id ?? 'C4',
              }))}
              timbre="piano"
              activeNoteId={activeKbNoteId}
              langCode={langCode}
              onNoteClick={(n) => setActiveKbNoteId(n.id)}
            />

            <PianoKeyboard
              notation={kbNotation}
              timbre="piano"
              highlightedSemitones={selectedScale.semitones}
              activeNoteId={activeKbNoteId}
            />
          </section>
        </div>
      )}

      {/* VOCAL MODULE (REAL VOICE TEACHER + SINGING SYNTH + STAFF NOTATION + VIDEO CLASS) */}
      {subTab === 'vocal' && (
        <div className="space-y-6">
          {renderBuiltInInstrumentVideo('vocal')}

          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Mic className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {isMl ? 'വോക്കൽ ക്ലാസ് — വോയിസ് ഗൈഡും സ്വര സാധകവും' : 'Vocal Classes with Real Voice & Singing Guide'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isMl
                      ? 'വോയിസ് വിശദീകരണം കേൾക്കുകയും സ്വരങ്ങൾ ഒപ്പം പാടി പരിശീലിക്കുകയും ചെയ്യൂ'
                      : 'Hear spoken vocal coaching in your language and sing along with warm formant vocal synthesis'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={vocalVoiceLoading}
                  onClick={() => void speakVocalGuide()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-700 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200 whitespace-nowrap shrink-0"
                >
                  {vocalVoiceLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
                  <span>{isMl ? 'ടീച്ചർ വോയിസ് കേൾക്കൂ' : 'Hear Teacher Voice'}</span>
                </button>

                <button
                  type="button"
                  onClick={playVocalExercise}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
                >
                  {isVocalPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isVocalPlaying ? (isMl ? 'നിർത്തൂ' : 'Stop Singing') : isMl ? 'വോക്കൽ സ്വരങ്ങൾ പാടൂ' : 'Play Vocal Pitch Guide'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {VOCAL_CLASSES.map((vc, idx) => (
                <button
                  key={vc.id}
                  type="button"
                  onClick={() => {
                    stopVocalExercise();
                    setVocalIdx(idx);
                  }}
                  className={`min-h-[72px] rounded-xl border p-3.5 text-left transition-colors ${
                    vocalIdx === idx
                      ? 'border-amber-700 bg-amber-50 text-slate-950 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-100'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">{vc.tradition}</div>
                  <div className="mt-1 text-xs font-bold leading-snug">{isMl ? vc.titleMl : vc.titleEn}</div>
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70 space-y-2">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {isMl ? activeVocalLesson.voiceScriptMl : activeVocalLesson.voiceScriptEn}
              </p>
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                {isMl ? activeVocalLesson.breathingCueMl : activeVocalLesson.breathingCueEn}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {activeVocalLesson.notes.map((n, idx) => {
                const found = findNoteById(n.noteId);
                return (
                  <button
                    key={`${n.noteId}-${idx}`}
                    type="button"
                    onClick={() => {
                      if (found) audioEngine.playNote(found.freq, 'vocal', 0.65);
                    }}
                    className={`min-h-[60px] rounded-xl border p-2 text-center transition-colors ${
                      activeVocalStep === idx
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div className="text-sm font-bold">{isMl ? n.syllableMl : n.syllableEn}</div>
                    <div className="font-mono-data text-[11px] opacity-75">{n.noteId}</div>
                  </button>
                );
              })}
            </div>

            <NotationStaffView
              items={activeVocalLesson.notes.map((n) => ({noteId: n.noteId}))}
              timbre="vocal"
              activeIdx={activeVocalStep}
              langCode={langCode}
              title={
                isMl
                  ? `${activeVocalLesson.titleMl} — സ്റ്റാഫ് നോട്ടേഷൻ & അക്ഷരങ്ങൾ`
                  : `${activeVocalLesson.titleEn} — Staff Notation & Alphabets`
              }
            />
          </section>
        </div>
      )}

      {/* DRUMS & TABLA MODULE */}
      {subTab === 'drums' && (
        <div className="space-y-6">
          {renderBuiltInInstrumentVideo('drums')}

          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Drum className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {isMl ? 'ഡ്രംസ് & തബല പാഡുകൾ' : 'Interactive Drum Kit & Tabla Pads'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isMl
                      ? 'ഓരോ പാഡിലും തൊട്ട് ലൈവ് റിഥം വായിക്കൂ, അല്ലെങ്കിൽ സീക്വൻസർ പ്ലേ ചെയ്യൂ'
                      : 'Tap pads directly or program your 8-step beat pattern below'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyDrumPreset('rock')}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  4/4 Western Beat
                </button>
                <button
                  type="button"
                  onClick={() => applyDrumPreset('sufi')}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Sufi Qawwali Groove
                </button>
                <button
                  type="button"
                  onClick={() => applyDrumPreset('adi')}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Adi Tala Fusion
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {DRUM_PADS.map((pad) => (
                <button
                  key={pad.id}
                  type="button"
                  onPointerDown={() => audioEngine.playDrumHit(pad.id)}
                  className="flex min-h-[76px] flex-col items-start justify-between rounded-xl border border-slate-700 bg-slate-900 p-4 text-left text-white transition-transform duration-100 active:scale-[0.97] hover:bg-slate-800 dark:bg-slate-950"
                >
                  <span className="font-mono-data text-[11px] text-amber-400">Pad {pad.keyHint}</span>
                  <span className="text-sm font-bold">{pad.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setIsGroovePlaying((v) => !v)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
                  >
                    {isGroovePlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isGroovePlaying ? 'Stop Groove' : 'Play Groove'}</span>
                  </button>
                  <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="drum-bpm" className="font-semibold text-slate-700 dark:text-slate-300">
                      Tempo:
                    </label>
                    <input
                      id="drum-bpm"
                      type="range"
                      min={60}
                      max={160}
                      value={drumBpm}
                      onChange={(e) => setDrumBpm(Number(e.target.value))}
                      className="w-28 accent-amber-700"
                    />
                    <span className="font-mono-data font-bold text-slate-900 dark:text-slate-100">{drumBpm} BPM</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 overflow-x-auto">
                {(Object.keys(pattern) as DrumPadId[]).map((padKey) => (
                  <div key={padKey} className="flex min-w-[460px] items-center gap-2">
                    <span className="w-24 shrink-0 text-xs font-semibold text-slate-700 dark:text-slate-300 capitalize">
                      {padKey.replace('-', ' ')}
                    </span>
                    <div className="grid flex-1 grid-cols-8 gap-1.5">
                      {pattern[padKey].map((on, stepIdx) => (
                        <button
                          key={stepIdx}
                          type="button"
                          aria-label={`${padKey} step ${stepIdx + 1}`}
                          onClick={() => toggleGridCell(padKey, stepIdx)}
                          className={`h-9 rounded-lg border transition-colors ${
                            activeStep === stepIdx
                              ? on
                                ? 'border-amber-700 bg-amber-600'
                                : 'border-slate-400 bg-slate-200 dark:bg-slate-600'
                              : on
                                ? 'border-slate-900 bg-slate-900 dark:border-amber-500 dark:bg-amber-700'
                                : 'border-slate-200 bg-white hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* FLUTE MODULE (SCALES + FINGERING + STAFF NOTATION + VIDEO CLASS) */}
      {subTab === 'flute' && (
        <div className="space-y-6">
          {renderBuiltInInstrumentVideo('flute')}

          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
              <Music2 className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {isMl ? 'ഓടക്കുഴൽ സ്കെയിലുകളും ഫിംഗറിംഗ് ഗൈഡും' : 'Flute (Bansuri / Venu) Scales & Fingering'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isMl
                    ? 'ഓരോ സ്വരത്തിലും തൊട്ട് ശബ്ദവും അടയ്ക്കേണ്ട സുഷിരങ്ങളും സ്റ്റാഫ് നോട്ടേഷനും കാണൂ'
                    : 'Tap any note to hear flute tone, see the 6 finger holes, and read Staff + Alphabet notation'}
                </p>
              </div>
            </div>

            {renderScaleControlBar('flute')}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {FLUTE_FINGERINGS.map((item, idx) => (
                    <button
                      key={item.western}
                      type="button"
                      onClick={() => {
                        setSelectedFluteIdx(idx);
                        audioEngine.playNote(item.freq, 'flute', 0.85);
                      }}
                      className={`min-h-[60px] rounded-xl border p-3 text-left transition-colors ${
                        selectedFluteIdx === idx
                          ? 'border-amber-700 bg-amber-50 text-slate-950 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-100'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <div className="text-sm font-bold">{item.swara}</div>
                      <div className="font-mono-data text-xs text-slate-500 dark:text-slate-400">{item.western}</div>
                    </button>
                  ))}
                </div>

                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70 space-y-1.5">
                  <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    {activeFluteNote.swara} · {activeFluteNote.western}
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{activeFluteNote.tipMl}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{activeFluteNote.tipEn}</p>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-700 dark:bg-slate-950 space-y-4 lg:col-span-5">
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isMl ? 'സുഷിരങ്ങളുടെ സ്ഥാനം (Filled = അടയ്ക്കുക)' : '6-Hole Fingering Chart (Filled = Closed)'}
                </h4>
                <div className="flex items-center gap-3 rounded-full border border-amber-700/30 bg-amber-100 px-6 py-5 shadow-inner dark:bg-amber-950/80">
                  <div className="h-5 w-5 rounded-full border-2 border-amber-900 bg-white dark:border-amber-400" title="Blow hole" />
                  <div className="mx-2 h-8 w-0.5 bg-amber-700/30" />
                  <div className="flex items-center gap-3">
                    {activeFluteNote.holes.map((closed, i) => (
                      <div
                        key={i}
                        className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[10px] font-bold transition-colors ${
                          closed
                            ? 'border-slate-900 bg-slate-900 text-white dark:border-amber-400 dark:bg-amber-600'
                            : 'border-amber-800 bg-white text-amber-900 dark:border-amber-400 dark:bg-slate-900 dark:text-amber-200'
                        }`}
                      >
                        {i + 1}
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => audioEngine.playNote(activeFluteNote.freq, 'flute', 0.9)}
                  className="min-h-[42px] rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                >
                  Play Flute Tone ({activeFluteNote.western})
                </button>
              </div>
            </div>

            <NotationStaffView
              items={selectedScale.semitones.map((semi) => ({
                noteId: KEYBOARD_NOTES[semi]?.id ?? 'C5',
              }))}
              timbre="flute"
              langCode={langCode}
              title={
                isMl
                  ? `${selectedScale.name} — ഫ്ലൂട്ട് സ്റ്റാഫ് നോട്ടേഷൻ & അക്ഷരങ്ങൾ`
                  : `${selectedScale.name} — Flute Staff Notation & Alphabets`
              }
            />
          </section>
        </div>
      )}

      {/* VIOLIN MODULE (SCALE FINGERBOARD + STAFF NOTATION + VIDEO CLASS) */}
      {subTab === 'violin' && (
        <div className="space-y-6">
          {renderBuiltInInstrumentVideo('violin')}

          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {isMl ? 'വയലിൻ സ്കെയിലുകളും ഫിംഗർബോർഡും (Carnatic & Western)' : 'Violin Scales & Fingerboard (Carnatic & Western)'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isMl
                    ? 'തിരഞ്ഞെടുത്ത സ്കെയിലിലെ നോട്ടുകൾ വയലിൻ കമ്പികളിൽ ഹൈലൈറ്റ് ചെയ്തു കാണാം'
                    : 'Highlighted positions show exact notes in your chosen Scale/Raga with Alphabets & Swaras'}
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setViolinMode('carnatic')}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    violinMode === 'carnatic'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Carnatic (Pa-Sa-Pa-Sa)
                </button>
                <button
                  type="button"
                  onClick={() => setViolinMode('western')}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    violinMode === 'western'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Western (G-D-A-E)
                </button>
              </div>
            </div>

            {renderScaleControlBar('violin')}

            <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">{activeViolin.label}</div>

            <div className="space-y-3 overflow-x-auto">
              {activeViolin.strings.map((str) => (
                <div
                  key={str.name}
                  className="grid min-w-[540px] grid-cols-12 items-center gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70"
                >
                  <div className="col-span-2 text-xs font-bold text-slate-900 dark:text-slate-100">{str.name}</div>
                  <div className="col-span-10 grid grid-cols-6 gap-1.5">
                    {[0, 1, 2, 3, 4, 5].map((semiOffset) => {
                      const info = getNoteInfoFromMidi(str.baseMidi + semiOffset);
                      const inScale = isScaleMidi(info.midi);
                      return (
                        <button
                          key={semiOffset}
                          type="button"
                          onClick={() => audioEngine.playNote(info.freq, 'violin', 0.85)}
                          className={`min-h-[48px] rounded-lg border px-2 py-1.5 text-center text-xs transition-colors ${
                            inScale
                              ? 'border-amber-600 bg-amber-50 font-bold text-slate-950 hover:bg-amber-100 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200'
                              : 'border-slate-200 bg-white text-slate-400 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500'
                          }`}
                        >
                          <div className="font-mono-data">
                            {semiOffset === 0 ? `Open · ${info.id}` : `+${semiOffset} · ${info.id}`}
                          </div>
                          <div className="text-[10px]">
                            {info.swara} / {info.swaraMl}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <NotationStaffView
              items={selectedScale.semitones.map((semi) => ({
                noteId: KEYBOARD_NOTES[semi]?.id ?? 'C4',
              }))}
              timbre="violin"
              langCode={langCode}
              title={
                isMl
                  ? `${selectedScale.name} — വയലിൻ സ്റ്റാഫ് നോട്ടേഷൻ & അക്ഷരങ്ങൾ`
                  : `${selectedScale.name} — Violin Staff Notation & Alphabets`
              }
            />
          </section>
        </div>
      )}

      {/* DAW SOFTWARE STUDIO MODULE */}
      {subTab === 'daw' && <DawStudioView langCode={langCode} />}

      {/* EASY SHORTCUTS & THEORY MODULE */}
      {subTab === 'shortcuts' && (
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-2">
            <div className="flex items-center gap-2.5">
              <Lightbulb className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isMl ? 'മ്യൂസിക് വേഗത്തിൽ പഠിക്കാൻ എളുപ്പവഴികൾ' : 'Easy Shortcuts to Learn Music Faster'}
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {isMl
                ? 'തുടക്കക്കാർക്ക് കർണാടക, ഹിന്ദുസ്ഥാനി, സൂഫി, വെസ്റ്റേൺ സംഗീതം എളുപ്പത്തിൽ മനസ്സിലാക്കാനും വായിക്കാനുമുള്ള പ്രായോഗിക സൂത്രവാക്യങ്ങൾ.'
                : 'Practical shortcuts in Malayalam and English to start playing melodies, chords, and ragas right away.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {EASY_LEARNING_SHORTCUTS.map((card) => (
              <article
                key={card.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4"
              >
                <div className="space-y-2">
                  <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {isMl ? card.titleMl : card.titleEn}
                  </h4>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{card.summaryMl}</p>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{card.summaryEn}</p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="font-mono-data text-xs text-slate-500 dark:text-slate-400">
                    {card.playableNotes.join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => playShortcutNotes(card.playableNotes)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500 whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>{isMl ? 'കേട്ടുനോക്കൂ' : 'Hear Demo'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* YOUTUBE TUTORIAL VIDEOS FOR ACTIVE BUILT-IN INSTRUMENT & SCALE */}
      {subTab !== 'daw' && !activeCustomInstrument && (() => {
        const configByTab: Record<
          Exclude<BuiltInInstrumentTab, 'daw'>,
          {titleMl: string; titleEn: string; query: string; quickQueries: YouTubeQuickQuery[]}
        > = {
          'piano-guitar': {
            titleMl: 'പിയാനോ & ഗിറ്റാർ കോർഡുകൾ (Carnatic & Western) — YouTube പാഠങ്ങൾ',
            titleEn: 'Piano & Guitar Chords (Carnatic & Western) — YouTube Video Classes',
            query: `piano guitar chords carnatic western beginner ${isMl ? 'malayalam' : 'tutorial'}`,
            quickQueries: [
              {
                label: isMl ? 'പിയാനോ കോർഡുകളും റൂട്ടും' : 'Piano Chords & Root',
                query: `piano chords root note scales ${isMl ? 'malayalam' : 'beginner tutorial'}`,
              },
              {
                label: isMl ? 'ഗിറ്റാർ കോർഡ്സ് & കർണാടക രാഗം' : 'Guitar Carnatic & Chords',
                query: 'guitar carnatic raga chords strumming lesson',
              },
            ],
          },
          guitar: {
            titleMl: 'ഗിറ്റാർ സ്കെയിലുകളും കോർഡുകളും — YouTube വീഡിയോ ക്ലാസുകൾ',
            titleEn: 'Guitar Scales, Chords & Strumming — YouTube Video Classes',
            query: `guitar scales chords beginner ${isMl ? 'malayalam' : 'tutorial lesson'}`,
            quickQueries: [
              {
                label: isMl ? 'മലയാളം ഗിറ്റാർ ക്ലാസ്' : 'Beginner Guitar Chords',
                query: `guitar chords beginner tutorial ${isMl ? 'malayalam' : 'lesson'}`,
              },
              {
                label: `${selectedScale.name.split(' ')[0]} Scale`,
                query: `guitar ${selectedScale.name} scale fretboard tutorial`,
              },
              {
                label: isMl ? 'ഗിറ്റാർ സ്ട്രമ്മിംഗ് & പാട്ടുകൾ' : 'Strumming & Songs',
                query: `guitar strumming patterns songs ${isMl ? 'malayalam' : 'beginner tutorial'}`,
              },
            ],
          },
          keyboard: {
            titleMl: 'കീബോർഡ് / പിയാനോ സ്കെയിലുകളും നോട്സും — YouTube വീഡിയോകൾ',
            titleEn: 'Keyboard & Piano Scales, Staff & Chords — YouTube Video Classes',
            query: `keyboard piano scales notes beginner ${isMl ? 'malayalam' : 'tutorial'}`,
            quickQueries: [
              {
                label: isMl ? 'മലയാളം കീബോർഡ് ക്ലാസ്' : 'Piano Scales Basics',
                query: `keyboard piano beginner class ${isMl ? 'malayalam' : 'scales tutorial'}`,
              },
              {
                label: `${selectedScale.carnaticName} / ${selectedScale.name}`,
                query: `${selectedScale.carnaticName} ${selectedScale.name} piano keyboard tutorial`,
              },
              {
                label: isMl ? 'സ്റ്റാഫ് നോട്ടേഷൻ വായന' : 'Read Sheet Music',
                query: 'how to read piano sheet music staff notation beginner tutorial',
              },
            ],
          },
          vocal: {
            titleMl: 'വോക്കൽ ട്രെയിനിംഗ് & സരളി വരിശൈ — YouTube പാഠങ്ങൾ',
            titleEn: 'Vocal Training, Shruti & Raga Singing — YouTube Video Classes',
            query: `carnatic vocal sarali varisai singing class ${isMl ? 'malayalam' : 'beginners'}`,
            quickQueries: [
              {
                label: isMl ? 'കർണാടക വോക്കൽ മലയാളം' : 'Carnatic Sarali Varisai',
                query: `carnatic vocal beginner class ${isMl ? 'malayalam' : 'sarali varisai'}`,
              },
              {
                label: 'Hindustani & Sufi Singing',
                query: 'hindustani vocal riyaaz sufi qawwali singing lesson tutorial',
              },
              {
                label: isMl ? 'ശ്വാസനിയന്ത്രണം (Breath Control)' : 'Western Breath & Pitch',
                query: `vocal warmup breath control pitch singing ${isMl ? 'malayalam' : 'tutorial'}`,
              },
            ],
          },
          violin: {
            titleMl: 'വയലിൻ ബോയിംഗും സ്കെയിലുകളും — YouTube വീഡിയോ ക്ലാസുകൾ',
            titleEn: 'Violin Bowing, Carnatic & Western Scales — YouTube Video Classes',
            query: `violin beginner class ${isMl ? 'malayalam' : 'tutorial bowing scales'}`,
            quickQueries: [
              {
                label: isMl ? 'കർണാടക വയലിൻ മലയാളം' : 'Carnatic Violin',
                query: `carnatic violin beginner lesson ${isMl ? 'malayalam' : 'sarali varisai'}`,
              },
              {
                label: 'Western Violin Scales',
                query: `western violin ${selectedScale.name} bowing finger placement tutorial`,
              },
              {
                label: isMl ? 'വയലിൻ ട്യൂണിംഗ്' : 'Violin Tuning',
                query: 'how to tune violin carnatic western beginner tutorial',
              },
            ],
          },
          flute: {
            titleMl: 'ഓടക്കുഴൽ (Bansuri / Venu) — YouTube പഠന വീഡിയോകൾ',
            titleEn: 'Bamboo Flute (Bansuri / Carnatic Venu) — YouTube Video Classes',
            query: `flute bansuri beginner lesson ${isMl ? 'malayalam' : 'how to blow sarali'}`,
            quickQueries: [
              {
                label: isMl ? 'മലയാളം ഫ്ലൂട്ട് ക്ലാസ്' : 'Flute Blowing Basics',
                query: `flute beginner class ${isMl ? 'malayalam' : 'bansuri tutorial'}`,
              },
              {
                label: `${selectedScale.carnaticName} Flute`,
                query: `${selectedScale.carnaticName} bansuri flute raga tutorial`,
              },
            ],
          },
          drums: {
            titleMl: 'ഡ്രംസ് & തബല താള പാഠങ്ങൾ — YouTube വീഡിയോ ക്ലാസുകൾ',
            titleEn: 'Drums Kit & Tabla Tala Grooves — YouTube Video Classes',
            query: `drums tabla beginner rhythm beat lesson ${isMl ? 'malayalam OR hindi' : 'tutorial'}`,
            quickQueries: [
              {
                label: isMl ? 'ഡ്രംസ് ബേസിക്സ്' : 'Drum Kit Basics',
                query: `drum kit beginner beats 4/4 groove ${isMl ? 'malayalam' : 'tutorial'}`,
              },
              {
                label: isMl ? 'തബല (കഹെർവ / ദാദ്ര)' : 'Tabla & Sufi Tala',
                query: 'tabla beginner lesson keherwa dadra qawwali theka tutorial',
              },
            ],
          },
          shortcuts: {
            titleMl: 'സംഗീതം വേഗത്തിൽ പഠിക്കാനുള്ള എളുപ്പവഴികൾ — YouTube വീഡിയോകൾ',
            titleEn: 'Music Learning Shortcuts & 4-Chord Tricks — YouTube Videos',
            query: `music theory shortcuts 4 chords pentatonic ${isMl ? 'malayalam' : 'tutorial'}`,
            quickQueries: [
              {
                label: isMl ? 'മോഹനം / പെന്ററ്റോണിക് ട്രിക്ക്' : 'Pentatonic Trick',
                query: 'mohanam raga pentatonic scale easy songs piano guitar tutorial',
              },
              {
                label: isMl ? '4 കോർഡ് ഫോർമുല' : '4-Chord Songs Trick',
                query: `4 chords hundreds of songs guitar keyboard ${isMl ? 'malayalam' : 'tutorial'}`,
              },
            ],
          },
        };
        const cfg = configByTab[subTab as Exclude<BuiltInInstrumentTab, 'daw'>];
        if (!cfg) return null;
        return (
          <YouTubeVideoSection
            query={cfg.query}
            titleMl={cfg.titleMl}
            titleEn={cfg.titleEn}
            langCode={langCode}
            quickQueries={cfg.quickQueries}
          />
        );
      })()}
    </div>
  );
};
