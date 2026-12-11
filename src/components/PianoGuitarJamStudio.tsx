import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  BookOpen,
  Compass,
  Guitar,
  Heart,
  Music,
  Piano,
  Play,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CHORD_QUALITY_GUIDES,
  CHORD_SITUATION_PRESETS,
  getDegreeRoleNote,
  type ChordSituationPreset,
} from '../data/chordGuides';
import {
  GUITAR_STRINGS_OPEN,
  KEYBOARD_NOTES,
  findGuitarChordOrTriad,
  getNoteInfoFromMidi,
  type MusicNote,
} from '../data/musicTheory';
import {audioEngine} from '../utils/audioEngine';

interface PianoGuitarJamStudioProps {
  langCode: string;
}

type TraditionMode = 'carnatic' | 'western';
type ChordQuality = '' | 'm' | '7' | 'maj7' | 'm7' | 'sus4' | 'dim';
type PlaybackInstrument = 'both' | 'piano' | 'guitar';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const KATTAI_NAMES = [
  '1 Kattai',
  '1.5 Kattai',
  '2 Kattai',
  '2.5 Kattai',
  '3 Kattai',
  '4 Kattai',
  '4.5 Kattai',
  '5 Kattai',
  '5.5 Kattai',
  '6 Kattai',
  '6.5 Kattai',
  '7 Kattai',
];

const RELATIVE_SWARA_EN = ['S', 'R1', 'R2', 'G2', 'G3', 'M1', 'M2', 'P', 'D1', 'D2', 'N2', 'N3'];
const RELATIVE_SWARA_ML = ['സ', 'രി1', 'രി2', 'ഗ2', 'ഗ3', 'മ1', 'മ2', 'പ', 'ധ1', 'ധ2', 'നി2', 'നി3'];
const INTERVAL_LABELS = ['R', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'];

interface ModeScalePreset {
  id: string;
  tradition: TraditionMode;
  nameEn: string;
  nameMl: string;
  subtitle: string;
  intervals: number[];
}

const MODE_SCALES: ModeScalePreset[] = [
  // Carnatic Ragas
  {
    id: 'carnatic-shankarabharanam',
    tradition: 'carnatic',
    nameEn: 'Shankarabharanam (29th Melakarta)',
    nameMl: 'ശങ്കരാഭരണം (മേജർ / 29-ാം മേളകർത്താ)',
    subtitle: 'S R2 G3 M1 P D2 N3',
    intervals: [0, 2, 4, 5, 7, 9, 11],
  },
  {
    id: 'carnatic-mayamalavagowla',
    tradition: 'carnatic',
    nameEn: 'Mayamalavagowla (15th Melakarta)',
    nameMl: 'മായാമാളവഗൗള (15-ാം മേളകർത്താ)',
    subtitle: 'S R1 G3 M1 P D1 N3',
    intervals: [0, 1, 4, 5, 7, 8, 11],
  },
  {
    id: 'carnatic-kalyani',
    tradition: 'carnatic',
    nameEn: 'Mechakalyani / Kalyani (65th)',
    nameMl: 'കല്യാണി / മേചകല്യാണി (തീവ്ര മ2)',
    subtitle: 'S R2 G3 M2 P D2 N3',
    intervals: [0, 2, 4, 6, 7, 9, 11],
  },
  {
    id: 'carnatic-mohanam',
    tradition: 'carnatic',
    nameEn: 'Mohanam (Audava Pentatonic)',
    nameMl: 'മോഹനം (5 സ്വര രാഗം)',
    subtitle: 'S R2 G3 P D2',
    intervals: [0, 2, 4, 7, 9],
  },
  {
    id: 'carnatic-kharaharapriya',
    tradition: 'carnatic',
    nameEn: 'Kharaharapriya (22nd Melakarta)',
    nameMl: 'ഖരഹരപ്രിയ (22-ാം മേളകർത്താ)',
    subtitle: 'S R2 G2 M1 P D2 N2',
    intervals: [0, 2, 3, 5, 7, 9, 10],
  },
  {
    id: 'carnatic-natabhairavi',
    tradition: 'carnatic',
    nameEn: 'Natabhairavi (20th Melakarta)',
    nameMl: 'നഠഭൈരവി (മൈനർ രാഗം)',
    subtitle: 'S R2 G2 M1 P D1 N2',
    intervals: [0, 2, 3, 5, 7, 8, 10],
  },
  {
    id: 'carnatic-harikambhoji',
    tradition: 'carnatic',
    nameEn: 'Harikambhoji (28th Melakarta)',
    nameMl: 'ഹരികാംബോജി (28-ാം മേളകർത്താ)',
    subtitle: 'S R2 G3 M1 P D2 N2',
    intervals: [0, 2, 4, 5, 7, 9, 10],
  },
  {
    id: 'carnatic-hanumatodi',
    tradition: 'carnatic',
    nameEn: 'Hanumatodi / Todi (8th Melakarta)',
    nameMl: 'ഹനുമത്തോടി / തോടി (8-ാം മേളകർത്താ)',
    subtitle: 'S R1 G2 M1 P D1 N2',
    intervals: [0, 1, 3, 5, 7, 8, 10],
  },
  {
    id: 'carnatic-hindolam',
    tradition: 'carnatic',
    nameEn: 'Hindolam (Minor Pentatonic)',
    nameMl: 'ഹിന്ദോളം (5 സ്വര രാഗം)',
    subtitle: 'S G2 M1 D1 N2',
    intervals: [0, 3, 5, 8, 10],
  },
  // Western Scales
  {
    id: 'western-major',
    tradition: 'western',
    nameEn: 'Major Scale (Ionian)',
    nameMl: 'മേജർ സ്കെയിൽ (Ionian)',
    subtitle: '1 2 3 4 5 6 7',
    intervals: [0, 2, 4, 5, 7, 9, 11],
  },
  {
    id: 'western-minor',
    tradition: 'western',
    nameEn: 'Natural Minor (Aeolian)',
    nameMl: 'നാച്ചുറൽ മൈനർ (Aeolian)',
    subtitle: '1 2 b3 4 5 b6 b7',
    intervals: [0, 2, 3, 5, 7, 8, 10],
  },
  {
    id: 'western-dorian',
    tradition: 'western',
    nameEn: 'Dorian Mode',
    nameMl: 'ഡോറിയൻ മോഡ് (Dorian)',
    subtitle: '1 2 b3 4 5 6 b7',
    intervals: [0, 2, 3, 5, 7, 9, 10],
  },
  {
    id: 'western-mixolydian',
    tradition: 'western',
    nameEn: 'Mixolydian Mode (Dominant)',
    nameMl: 'മിക്സോലിഡിയൻ (Mixolydian)',
    subtitle: '1 2 3 4 5 6 b7',
    intervals: [0, 2, 4, 5, 7, 9, 10],
  },
  {
    id: 'western-lydian',
    tradition: 'western',
    nameEn: 'Lydian Mode (#4)',
    nameMl: 'ലിഡിയൻ മോഡ് (Lydian)',
    subtitle: '1 2 3 #4 5 6 7',
    intervals: [0, 2, 4, 6, 7, 9, 11],
  },
  {
    id: 'western-maj-pent',
    tradition: 'western',
    nameEn: 'Major Pentatonic',
    nameMl: 'മേജർ പെന്റടോണിക് (5 Notes)',
    subtitle: '1 2 3 5 6',
    intervals: [0, 2, 4, 7, 9],
  },
  {
    id: 'western-min-pent',
    tradition: 'western',
    nameEn: 'Minor Pentatonic / Blues',
    nameMl: 'മൈനർ പെന്റടോണിക്',
    subtitle: '1 b3 4 5 b7',
    intervals: [0, 3, 5, 7, 10],
  },
  {
    id: 'western-harmonic-min',
    tradition: 'western',
    nameEn: 'Harmonic Minor',
    nameMl: 'ഹാർമോണിക് മൈനർ',
    subtitle: '1 2 b3 4 5 b6 7',
    intervals: [0, 2, 3, 5, 7, 8, 11],
  },
];

interface BuiltChord {
  symbol: string;
  rootPc: number;
  quality: ChordQuality;
  degreeLabel: string;
  pitchClasses: number[];
  pianoFreqs: number[];
  noteNames: string[];
}

function getIntervalsForQuality(q: ChordQuality): number[] {
  switch (q) {
    case 'm':
      return [0, 3, 7];
    case '7':
      return [0, 4, 7, 10];
    case 'maj7':
      return [0, 4, 7, 11];
    case 'm7':
      return [0, 3, 7, 10];
    case 'sus4':
      return [0, 5, 7];
    case 'dim':
      return [0, 3, 6];
    default:
      return [0, 4, 7];
  }
}

function buildChordData(rootPc: number, quality: ChordQuality, degreeLabel: string): BuiltChord {
  const intervals = getIntervalsForQuality(quality);
  const pitchClasses = intervals.map((iv) => (rootPc + iv) % 12);
  const rootMidi = 60 + rootPc; // C4..B4 octave
  const pianoFreqs = intervals.map((iv) =>
    Number((440 * Math.pow(2, (rootMidi + iv - 69) / 12)).toFixed(2))
  );
  const noteNames = pitchClasses.map((pc) => NOTE_NAMES[pc]);
  return {
    symbol: `${NOTE_NAMES[rootPc]}${quality}`,
    rootPc,
    quality,
    degreeLabel,
    pitchClasses,
    pianoFreqs,
    noteNames,
  };
}

function deriveDiatonicChords(rootPc: number, scaleIntervals: number[]): BuiltChord[] {
  const scaleSet = new Set(scaleIntervals.map((iv) => (rootPc + iv) % 12));
  const romanMajor = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const result: BuiltChord[] = [];

  scaleIntervals.forEach((iv, idx) => {
    const chordRoot = (rootPc + iv) % 12;
    const hasMaj3 = scaleSet.has((chordRoot + 4) % 12);
    const hasMin3 = scaleSet.has((chordRoot + 3) % 12);
    const hasPerf5 = scaleSet.has((chordRoot + 7) % 12);
    const hasDim5 = scaleSet.has((chordRoot + 6) % 12);

    let q: ChordQuality = '';
    if (hasMin3 && hasDim5) {
      q = 'dim';
    } else if (hasMin3 && !hasMaj3) {
      q = 'm';
    } else if (!hasMaj3 && !hasMin3 && scaleSet.has((chordRoot + 5) % 12)) {
      q = 'sus4';
    } else if (!hasPerf5 && !hasDim5) {
      q = hasMin3 ? 'm' : '';
    }

    const baseRoman = romanMajor[idx] ?? `${idx + 1}`;
    const deg = q === 'm' ? baseRoman.toLowerCase() : q === 'dim' ? `${baseRoman.toLowerCase()}°` : baseRoman;
    result.push(buildChordData(chordRoot, q, deg));
  });

  return result;
}

export const PianoGuitarJamStudio: React.FC<PianoGuitarJamStudioProps> = ({langCode}) => {
  const isMl = langCode === 'ml';

  const [traditionMode, setTraditionMode] = useState<TraditionMode>('carnatic');
  const [rootPc, setRootPc] = useState<number>(0); // 0 = C (1 Kattai)
  const [scaleId, setScaleId] = useState<string>('carnatic-shankarabharanam');
  const [playbackTarget, setPlaybackTarget] = useState<PlaybackInstrument>('both');
  const [droneOn, setDroneOn] = useState(false);
  const [pianoChordMode, setPianoChordMode] = useState(false);
  const [selectedChord, setSelectedChord] = useState<BuiltChord>(() =>
    buildChordData(0, '', 'I / Sa')
  );
  const [activeNoteMsg, setActiveNoteMsg] = useState<string>('');
  const [pressedPianoIds, setPressedPianoIds] = useState<Record<string, boolean>>({});
  const [activeGuitarCell, setActiveGuitarCell] = useState<string | null>(null);
  const [isJamLooping, setIsJamLooping] = useState(false);
  const [jamStepIdx, setJamStepIdx] = useState(-1);
  const [moodFilter, setMoodFilter] = useState<'all' | ChordSituationPreset['category']>('all');
  const [activeSituationId, setActiveSituationId] = useState<string | null>(null);
  const [activeSituationStep, setActiveSituationStep] = useState(-1);

  const jamIntervalRef = useRef<number | null>(null);
  const jamCountRef = useRef(0);
  const situationTimersRef = useRef<number[]>([]);

  const availableScales = useMemo(
    () => MODE_SCALES.filter((s) => s.tradition === traditionMode),
    [traditionMode]
  );

  const activeScale = useMemo(
    () => availableScales.find((s) => s.id === scaleId) ?? availableScales[0],
    [availableScales, scaleId]
  );

  const scalePitchClasses = useMemo(
    () => activeScale.intervals.map((iv) => (rootPc + iv) % 12),
    [activeScale, rootPc]
  );

  const diatonicChords = useMemo(
    () => deriveDiatonicChords(rootPc, activeScale.intervals),
    [rootPc, activeScale]
  );

  const rootVariations = useMemo<BuiltChord[]>(
    () =>
      (['', 'm', '7', 'maj7', 'm7', 'sus4', 'dim'] as ChordQuality[]).map((q) =>
        buildChordData(rootPc, q, q === '' ? 'Root Maj' : `Root ${q}`)
      ),
    [rootPc]
  );

  const rootFreq = useMemo(
    () => Number((440 * Math.pow(2, (60 + rootPc - 69) / 12)).toFixed(2)),
    [rootPc]
  );

  // Sync first diatonic chord & drone frequency whenever Root or Mode/Scale shifts
  useEffect(() => {
    setSelectedChord(diatonicChords[0] ?? buildChordData(rootPc, '', 'Root'));
    if (droneOn) {
      audioEngine.startDrone(rootFreq);
    }
  }, [rootPc, activeScale.id]);

  const clearSituationPlayback = () => {
    situationTimersRef.current.forEach((id) => window.clearTimeout(id));
    situationTimersRef.current = [];
    setActiveSituationId(null);
    setActiveSituationStep(-1);
  };

  useEffect(() => {
    return () => {
      if (jamIntervalRef.current) window.clearInterval(jamIntervalRef.current);
      clearSituationPlayback();
      audioEngine.stopDrone();
    };
  }, []);

  const handleTraditionSwitch = (mode: TraditionMode) => {
    setTraditionMode(mode);
    const first = MODE_SCALES.find((s) => s.tradition === mode);
    if (first) setScaleId(first.id);
  };

  const toggleDrone = () => {
    if (droneOn) {
      audioEngine.stopDrone();
      setDroneOn(false);
    } else {
      audioEngine.startDrone(rootFreq);
      setDroneOn(true);
    }
  };

  const getChordGuitarInfo = (chord: BuiltChord) => {
    const matched = findGuitarChordOrTriad(chord.symbol);
    // Compute live guitar frequencies matching the chord's actual pitch classes if exact chord is absent
    const exactMatch = matched.id.toLowerCase() === chord.symbol.toLowerCase();
    const guitarFreqs = exactMatch
      ? matched.freqs
      : [
          chord.pianoFreqs[0] * 0.5,
          chord.pianoFreqs[1] * 0.5,
          chord.pianoFreqs[2] * 0.5,
          chord.pianoFreqs[0],
          chord.pianoFreqs[1],
        ];
    return {diagramChord: matched, exactMatch, guitarFreqs};
  };

  const playBuiltChord = (chord: BuiltChord, overrideTarget?: PlaybackInstrument) => {
    setSelectedChord(chord);
    const target = overrideTarget ?? playbackTarget;
    const {guitarFreqs} = getChordGuitarInfo(chord);

    if (target === 'piano') {
      audioEngine.playChord(chord.pianoFreqs, 'piano', 0.95, 16);
    } else if (target === 'guitar') {
      audioEngine.strumGuitarChord(guitarFreqs);
    } else {
      audioEngine.playChord(chord.pianoFreqs, 'piano', 0.95, 14);
      audioEngine.strumGuitarChord(guitarFreqs);
    }
  };

  // Auto-Jam 4-chord progression (I -> IV -> V -> I or available diatonic indices)
  const jamProgression = useMemo(() => {
    if (diatonicChords.length >= 6) {
      return [diatonicChords[0], diatonicChords[4], diatonicChords[5], diatonicChords[3]];
    }
    if (diatonicChords.length >= 4) {
      return [diatonicChords[0], diatonicChords[1], diatonicChords[2], diatonicChords[3]];
    }
    return [diatonicChords[0], rootVariations[1], rootVariations[2], diatonicChords[0]];
  }, [diatonicChords, rootVariations]);

  useEffect(() => {
    if (!isJamLooping) {
      if (jamIntervalRef.current) {
        window.clearInterval(jamIntervalRef.current);
        jamIntervalRef.current = null;
      }
      setJamStepIdx(-1);
      jamCountRef.current = 0;
      return;
    }

    const triggerSlot = () => {
      const idx = jamCountRef.current % jamProgression.length;
      setJamStepIdx(idx);
      const ch = jamProgression[idx];
      if (ch) {
        playBuiltChord(ch);
      }
      jamCountRef.current += 1;
    };

    triggerSlot();
    jamIntervalRef.current = window.setInterval(triggerSlot, 1300);
    return () => {
      if (jamIntervalRef.current) {
        window.clearInterval(jamIntervalRef.current);
        jamIntervalRef.current = null;
      }
    };
  }, [isJamLooping, jamProgression, playbackTarget]);

  const formatNoteTag = (midi: number) => {
    const pc = ((midi % 12) + 12) % 12;
    const rel = ((pc - rootPc) % 12 + 12) % 12;
    const western = NOTE_NAMES[pc];
    const swara = isMl ? RELATIVE_SWARA_ML[rel] : RELATIVE_SWARA_EN[rel];
    const ivLabel = INTERVAL_LABELS[rel];
    return {
      pc,
      rel,
      western,
      swara,
      ivLabel,
      inScale: scalePitchClasses.includes(pc),
      isRoot: pc === rootPc,
      inChord: selectedChord.pitchClasses.includes(pc),
      isChordRoot: pc === selectedChord.rootPc,
    };
  };

  const triggerPianoKey = (note: MusicNote) => {
    const tag = formatNoteTag(note.midi);
    setPressedPianoIds((prev) => ({...prev, [note.id]: true}));
    window.setTimeout(() => {
      setPressedPianoIds((prev) => {
        const next = {...prev};
        delete next[note.id];
        return next;
      });
    }, 240);

    if (pianoChordMode) {
      // Play diatonic chord rooted on this key if in scale, otherwise Major triad
      const matchDiatonic = diatonicChords.find((c) => c.rootPc === tag.pc);
      const chordToPlay = matchDiatonic ?? buildChordData(tag.pc, '', 'Key');
      playBuiltChord(chordToPlay, 'piano');
      setActiveNoteMsg(`${chordToPlay.symbol} (${chordToPlay.noteNames.join(' · ')})`);
    } else {
      audioEngine.playNote(note.freq, 'piano', 0.72);
      setActiveNoteMsg(
        traditionMode === 'carnatic'
          ? `${tag.swara} (${note.id}) · ${note.freq} Hz`
          : `${note.id} (${tag.ivLabel}) · ${note.freq} Hz`
      );
    }
  };

  const triggerPianoKeyRef = useRef(triggerPianoKey);
  triggerPianoKeyRef.current = triggerPianoKey;

  // Computer keyboard playback support on the piano keys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const ch = e.key.toUpperCase();
      const matched = KEYBOARD_NOTES.find((n) => n.shortcut === ch);
      if (matched) {
        triggerPianoKeyRef.current(matched);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const whitePianoKeys = useMemo(() => KEYBOARD_NOTES.filter((n) => !n.isBlack), []);
  const blackPianoKeys = useMemo(() => KEYBOARD_NOTES.filter((n) => n.isBlack), []);

  const whiteIndexBeforeBlack = (midi: number) =>
    whitePianoKeys.findIndex((w) => w.midi > midi) - 1;

  const {diagramChord, exactMatch} = getChordGuitarInfo(selectedChord);

  const playGuitarScaleRun = () => {
    const ordered = [...activeScale.intervals, 12];
    ordered.forEach((iv, idx) => {
      window.setTimeout(() => {
        const midi = 60 + rootPc + iv;
        const freq = Number((440 * Math.pow(2, (midi - 69) / 12)).toFixed(2));
        audioEngine.playNote(
          freq,
          playbackTarget === 'piano' ? 'piano' : 'guitar',
          0.52
        );
      }, idx * 310);
    });
  };

  const playSituationProgression = (preset: ChordSituationPreset) => {
    if (activeSituationId === preset.id) {
      clearSituationPlayback();
      return;
    }
    setIsJamLooping(false);
    clearSituationPlayback();
    setActiveSituationId(preset.id);

    preset.steps.forEach((step, idx) => {
      const timerId = window.setTimeout(() => {
        const chordRoot = (rootPc + step.semitoneOffset) % 12;
        const built = buildChordData(chordRoot, step.quality, step.degreeLabel);
        setActiveSituationStep(idx);
        playBuiltChord(built);
        setActiveNoteMsg(
          `${built.symbol} (${step.degreeLabel}) — ${isMl ? step.whyHereMl : step.whyHereEn}`
        );
      }, idx * 1200);
      situationTimersRef.current.push(timerId);
    });

    const endTimer = window.setTimeout(() => {
      setActiveSituationId(null);
      setActiveSituationStep(-1);
    }, preset.steps.length * 1200 + 400);
    situationTimersRef.current.push(endTimer);
  };

  const activeQualityGuide = CHORD_QUALITY_GUIDES[selectedChord.quality];
  const activeDegreeNote = getDegreeRoleNote(selectedChord.degreeLabel);
  const filteredSituations = useMemo(
    () =>
      moodFilter === 'all'
        ? CHORD_SITUATION_PRESETS
        : CHORD_SITUATION_PRESETS.filter((p) => p.category === moodFilter),
    [moodFilter]
  );

  return (
    <section className="rounded-2xl border-2 border-amber-300 bg-white/95 p-5 shadow-sm backdrop-blur-sm dark:border-amber-800 dark:bg-slate-900/90 sm:p-6 space-y-6">
      {/* Header + Carnatic / Western Mode Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>
              {isMl
                ? 'പിയാനോ & ഗിറ്റാർ ലൈവ് സ്റ്റുഡിയോ — Chords · Root · Carnatic & Western'
                : 'Playable Piano & Guitar Studio — Chords · Root Shruti · Carnatic & Western'}
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50 sm:text-2xl">
            {isMl
              ? 'പിയാനോയും ഗിറ്റാറും വായിക്കൂ (കോർഡ്സ്, റൂട്ട്, കർണാട്ടിക് / വെസ്റ്റേൺ)'
              : 'Interactive Piano & Guitar Pad with Root, All Chords & Carnatic / Western Modes'}
          </h2>
          <p className="max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {isMl
              ? 'കർണാടക രാഗങ്ങളിലോ വെസ്റ്റേൺ സ്കെയിലുകളിലോ റൂട്ട് (ശ്രുതി/കട്ടൈ) തിരഞ്ഞെടുത്ത് പിയാനോയും ഗിറ്റാറും കോർഡുകളും നേരിട്ട് വായിക്കൂ. ഒരു കോർഡ് തൊടുമ്പോൾ പിയാനോ കട്ടകളിലും ഗിറ്റാർ ഫ്രെറ്റുകളിലും അത് ഒന്നിച്ച് തെളിയും.'
              : 'Switch between Carnatic (transposed Swaras + Tanpura Shruti) and Western (Notes + Modes), set any Root key, and jam live on playable Piano keys, 6 Guitar strings, 12-fret fretboard, and dynamic chords.'}
          </p>
        </div>

        {/* CARNATIC vs WESTERN MODE SWITCH */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Music tradition mode"
            className="flex rounded-xl border border-amber-300 bg-amber-50 p-1 dark:border-amber-800 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => handleTraditionSwitch('carnatic')}
              className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors ${
                traditionMode === 'carnatic'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300'
              }`}
            >
              {isMl ? 'കർണാടക (Carnatic)' : 'Carnatic (സ രി ഗ)'}
            </button>
            <button
              type="button"
              onClick={() => handleTraditionSwitch('western')}
              className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors ${
                traditionMode === 'western'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300'
              }`}
            >
              {isMl ? 'വെസ്റ്റേൺ (Western)' : 'Western (C D E)'}
            </button>
          </div>
        </div>
      </div>

      {/* ROOT NOTE (SHRUTI / KEY) + RAGA/SCALE + SOUND TARGET CONTROLS */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 12 Root Selector */}
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900 dark:bg-indigo-950/25 space-y-3 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
              {traditionMode === 'carnatic'
                ? isMl
                  ? '1. റൂട്ട് / ആധാര ശ്രുതി (Kattai / Sa):'
                  : '1. Select Root Shruti (Kattai / Adhara Sa):'
                : isMl
                  ? '1. റൂട്ട് നോട്ട് (Key / Tonic):'
                  : '1. Select Root Key (Tonic):'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => audioEngine.playNote(rootFreq, 'piano', 0.9)}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-900 border border-indigo-200 hover:bg-indigo-100 dark:bg-slate-900 dark:text-indigo-200 dark:border-indigo-800"
              >
                <Play className="h-3 w-3" />
                <span>{NOTE_NAMES[rootPc]} ({rootFreq} Hz)</span>
              </button>
              <button
                type="button"
                onClick={toggleDrone}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white transition-colors ${
                  droneOn ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-700 hover:bg-indigo-800'
                }`}
              >
                {droneOn ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                <span>{droneOn ? (isMl ? 'ശ്രുതി ഓൺ' : 'Drone On') : (isMl ? 'തംബുരു ശ്രുതി' : 'Shruti Drone')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
            {NOTE_NAMES.map((noteName, pc) => {
              const active = rootPc === pc;
              return (
                <button
                  key={noteName}
                  type="button"
                  onClick={() => setRootPc(pc)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-1.5 px-1 transition-all ${
                    active
                      ? 'border-indigo-700 bg-indigo-700 text-white shadow-xs'
                      : 'border-indigo-200/80 bg-white text-slate-800 hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <span className="font-mono-data text-xs font-bold">{noteName}</span>
                  {traditionMode === 'carnatic' && (
                    <span className={`text-[9.5px] ${active ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      {KATTAI_NAMES[pc].replace(' Kattai', 'K')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Raga / Scale Selector + Instrument Sound Selector */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/70 space-y-3 lg:col-span-6 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="jam-scale-select" className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {traditionMode === 'carnatic'
                  ? isMl
                    ? '2. കർണാടക രാഗം തിരഞ്ഞെടുക്കൂ:'
                    : '2. Carnatic Raga:'
                  : isMl
                    ? '2. വെസ്റ്റേൺ സ്കെയിൽ തിരഞ്ഞെടുക്കൂ:'
                    : '2. Western Scale / Mode:'}
              </label>
              <button
                type="button"
                onClick={playGuitarScaleRun}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-800"
              >
                <Play className="h-3 w-3" />
                <span>{isMl ? 'സ്കെയിൽ വായിച്ചു കേൾക്കൂ' : 'Play Scale'}</span>
              </button>
            </div>
            <select
              id="jam-scale-select"
              value={activeScale.id}
              onChange={(e) => setScaleId(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
            >
              {availableScales.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {isMl ? sc.nameMl : sc.nameEn}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-data text-amber-800 dark:text-amber-300">
              <span>{activeScale.subtitle}</span>
              <span aria-hidden="true">·</span>
              <span>
                Notes: {scalePitchClasses.map((pc) => NOTE_NAMES[pc]).join(' ')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-700">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {isMl ? 'കോർഡ്സ് ശബ്ദം:' : 'Chord Sound:'}
            </span>
            <div className="flex rounded-lg bg-white p-0.5 border border-slate-200 dark:bg-slate-900 dark:border-slate-700">
              {(
                [
                  {id: 'both', ml: 'പിയാനോ + ഗിറ്റാർ', en: 'Both'},
                  {id: 'piano', ml: 'പിയാനോ മാത്രം', en: 'Piano'},
                  {id: 'guitar', ml: 'ഗിറ്റാർ മാത്രം', en: 'Guitar'},
                ] as {id: PlaybackInstrument; ml: string; en: string}[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlaybackTarget(opt.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                    playbackTarget === opt.id
                      ? 'bg-amber-700 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isMl ? opt.ml : opt.en}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ALL CHORDS FOR SELECTED ROOT & SCALE + DIAGRAM */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/70 dark:bg-emerald-950/20 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Music className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span>
                {isMl
                  ? `${NOTE_NAMES[rootPc]} റൂട്ടിലും ${activeScale.nameMl.split('(')[0].trim()} സ്കെയിലിലുമുള്ള കോർഡുകൾ`
                  : `All Chords for Root ${NOTE_NAMES[rootPc]} (${traditionMode === 'carnatic' ? KATTAI_NAMES[rootPc] : activeScale.nameEn})`}
              </span>
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setIsJamLooping((v) => !v)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white transition-colors ${
              isJamLooping ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-700 hover:bg-emerald-800'
            }`}
          >
            {isJamLooping ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>
              {isJamLooping
                ? isMl
                  ? 'ലൂപ്പ് നിർത്തുക'
                  : 'Stop Loop'
                : isMl
                  ? 'ഓട്ടോ കോർഡ് ലൂപ്പ് കേൾക്കൂ'
                  : 'Auto Jam Loop'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {/* Scale Diatonic Chords */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                {isMl ? 'സ്കെയിലിൽ വരുന്ന കോർഡുകൾ (Scale Chords):' : 'Scale Diatonic Chords:'}
              </div>
              <div className="flex flex-wrap gap-2">
                {diatonicChords.map((ch, idx) => {
                  const active = selectedChord.symbol === ch.symbol;
                  const loopingNow = isJamLooping && jamProgression[jamStepIdx]?.symbol === ch.symbol;
                  return (
                    <button
                      key={`${ch.symbol}-${idx}`}
                      type="button"
                      onClick={() => playBuiltChord(ch)}
                      className={`flex min-w-[74px] flex-col items-center rounded-xl border px-3 py-2 transition-all ${
                        loopingNow
                          ? 'border-rose-500 bg-rose-600 text-white scale-105 shadow-md'
                          : active
                            ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                            : 'border-emerald-200 bg-white text-slate-900 hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <span className="text-[10px] font-semibold opacity-80">{ch.degreeLabel}</span>
                      <span className="font-display text-base font-bold">{ch.symbol}</span>
                      <span className="font-mono-data text-[9.5px] opacity-80">
                        {ch.noteNames.join('-')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Root Chord Type Variations */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                {isMl
                  ? `${NOTE_NAMES[rootPc]} റൂട്ടിലെ എല്ലാ കോർഡ് രൂപങ്ങളും (Major / Minor / 7th / Sus4):`
                  : `${NOTE_NAMES[rootPc]} Root Chord Types (Major, Minor, 7th, Maj7, m7, Sus4, Dim):`}
              </div>
              <div className="flex flex-wrap gap-2">
                {rootVariations.map((ch) => {
                  const active = selectedChord.symbol === ch.symbol;
                  return (
                    <button
                      key={ch.symbol}
                      type="button"
                      onClick={() => playBuiltChord(ch)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                        active
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      {ch.symbol}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Chord Guitar Diagram + Audio Quick Buttons */}
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-950 lg:col-span-4">
            <svg viewBox="0 0 156 150" className="h-32 w-32 shrink-0" aria-label={`${selectedChord.symbol} chord shape`}>
              <rect x="4" y="4" width="148" height="142" rx="10" className="fill-slate-50 dark:fill-slate-900" />
              <text x="78" y="19" textAnchor="middle" className="fill-slate-900 dark:fill-white text-[12px] font-bold">
                {exactMatch ? selectedChord.symbol : `${diagramChord.id} Shape`}
              </text>
              <line x1="28" y1="32" x2="128" y2="32" stroke="currentColor" strokeWidth="3.5" className="text-slate-900 dark:text-slate-200" />
              {[1, 2, 3, 4].map((row) => (
                <line
                  key={row}
                  x1="28"
                  y1={32 + row * 22}
                  x2="128"
                  y2={32 + row * 22}
                  stroke="currentColor"
                  strokeWidth="1"
                  className="text-slate-300 dark:text-slate-700"
                />
              ))}
              {[28, 48, 68, 88, 108, 128].map((x, idx) => {
                const fr = diagramChord.frets[idx];
                return (
                  <g key={idx}>
                    <line x1={x} y1="32" x2={x} y2="120" stroke="currentColor" strokeWidth={idx < 2 ? '1.8' : '1.2'} className="text-slate-400" />
                    {fr === -1 && (
                      <text x={x} y="28" textAnchor="middle" className="fill-rose-500 text-[9px] font-bold">
                        X
                      </text>
                    )}
                    {fr === 0 && (
                      <circle cx={x} cy="25" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-emerald-600" />
                    )}
                    {fr > 0 && (
                      <g>
                        <circle cx={x} cy={32 + (Math.min(fr, 4) - 0.5) * 22} r="6.5" className="fill-amber-700 dark:fill-amber-500" />
                        <text
                          x={x}
                          y={32 + (Math.min(fr, 4) - 0.5) * 22 + 3}
                          textAnchor="middle"
                          className="fill-white text-[8.5px] font-bold"
                        >
                          {diagramChord.fingers[idx] === 'B' ? fr : diagramChord.fingers[idx]}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
              <text x="78" y="138" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono-data">
                {selectedChord.noteNames.join(' · ')}
              </text>
            </svg>

            <div className="space-y-2 flex-1 min-w-0">
              <div className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {selectedChord.symbol}
              </div>
              <div className="text-[11px] font-mono-data text-slate-600 dark:text-slate-300">
                {selectedChord.noteNames.join(' + ')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => playBuiltChord(selectedChord, 'piano')}
                  className="rounded-lg bg-slate-900 px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-slate-800 dark:bg-amber-600"
                >
                  Piano
                </button>
                <button
                  type="button"
                  onClick={() => playBuiltChord(selectedChord, 'guitar')}
                  className="rounded-lg bg-amber-700 px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-amber-800"
                >
                  Guitar Strum
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* LIVE CHORD FEEL, SITUATIONS & NEXT CHORD RESOLUTION DETAIL BOX */}
        <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-4 dark:border-emerald-800/70 dark:bg-slate-900/90 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-emerald-700 px-2.5 py-0.5 font-display text-sm font-bold text-white">
                  {selectedChord.symbol}
                </span>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {isMl ? activeQualityGuide.titleMl : activeQualityGuide.titleEn}
                </span>
              </div>
              {activeDegreeNote && (
                <p className="text-xs font-medium text-indigo-800 dark:text-indigo-300">
                  {isMl
                    ? `${activeDegreeNote.roleMl}: ${activeDegreeNote.whenToUseMl}`
                    : `${activeDegreeNote.roleEn}: ${activeDegreeNote.whenToUseEn}`}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(isMl ? activeQualityGuide.emotionTagsMl : activeQualityGuide.emotionTagsEn).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-amber-100/90 px-2 py-0.5 text-[10.5px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="space-y-2 md:col-span-5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMl ? 'ഈ കോർഡിന്റെ ഫീൽ (Musical Feel)' : 'Emotional Feel & Sound'}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {isMl ? activeQualityGuide.feelSummaryMl : activeQualityGuide.feelSummaryEn}
              </p>
              <div className="rounded-lg bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-600 dark:bg-slate-800/80 dark:text-slate-300 space-y-1">
                <div>
                  <strong className="text-slate-800 dark:text-slate-100">
                    {isMl ? 'പാട്ടിലെ സ്ഥാനം: ' : 'Song Section: '}
                  </strong>
                  {isMl ? activeQualityGuide.songSectionsMl : activeQualityGuide.songSectionsEn}
                </div>
                <div>
                  <strong className="text-amber-800 dark:text-amber-300">
                    {isMl ? 'കർണാടക രാഗ ബന്ധം: ' : 'Carnatic Link: '}
                  </strong>
                  {isMl ? activeQualityGuide.carnaticConnectionMl : activeQualityGuide.carnaticConnectionEn}
                </div>
              </div>
            </div>

            <div className="space-y-2 md:col-span-7">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isMl
                    ? 'ഏതെല്ലാം സിറ്റുവേഷനിൽ ഉപയോഗിക്കണം? (When & Where to Use)'
                    : 'Best Musical Situations to Use This Chord'}
                </span>
              </div>
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {(isMl ? activeQualityGuide.situationsMl : activeQualityGuide.situationsEn).map((sit) => (
                  <li key={sit} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                    <span>{sit}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mr-1">
                  {isMl ? 'അടുത്തതായി പരീക്ഷിക്കാവുന്ന കോർഡുകൾ:' : 'Try Next Chord:'}
                </span>
                {activeQualityGuide.nextChordSuggestions.map((sug) => {
                  const nextRoot = (selectedChord.rootPc + sug.semitoneFromChordRoot) % 12;
                  const nextChord = buildChordData(nextRoot, sug.targetQuality, 'Next');
                  return (
                    <button
                      key={`${sug.labelEn}-${nextChord.symbol}`}
                      type="button"
                      onClick={() => playBuiltChord(nextChord)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
                    >
                      <span>{nextChord.symbol}</span>
                      <span className="font-normal opacity-80">
                        ({isMl ? sug.labelMl : sug.labelEn})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1. PLAYABLE PIANO KEYBOARD (CARNATIC SWARAS OR WESTERN LETTERS + 1-FINGER CHORD OPTION) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Piano className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? `1. പിയാനോ വായിക്കൂ (${traditionMode === 'carnatic' ? 'കർണാടക സ്വരങ്ങൾ' : 'വെസ്റ്റേൺ നോട്സ്'})`
                  : `1. Playable Piano (${traditionMode === 'carnatic' ? 'Transposed Carnatic Swaras' : 'Western Notes & Chords'})`}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {activeNoteMsg ||
                  (isMl
                    ? 'പച്ച = റൂട്ട് (സ) · സ്വർണ്ണം = തിരഞ്ഞെടുത്ത കോർഡ് കട്ടകൾ · കീബോർഡ് (A–;) വഴിയും വായിക്കാം'
                    : 'Indigo/Green = Root (Sa) · Gold = Selected Chord Keys · Tap keys or press A–; on keyboard')}
              </p>
            </div>
          </div>

          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setPianoChordMode(false)}
              className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                !pianoChordMode
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {isMl ? 'സിംഗിൾ നോട്ട്' : 'Single Notes'}
            </button>
            <button
              type="button"
              onClick={() => setPianoChordMode(true)}
              className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                pianoChordMode
                  ? 'bg-white text-emerald-800 shadow-xs dark:bg-slate-950 dark:text-emerald-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {isMl ? 'ഒറ്റ കട്ടയിൽ കോർഡ്' : '1-Key Chords'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="relative h-48 min-w-[680px] select-none rounded-xl border border-slate-200 bg-slate-100 p-2 shadow-inner dark:border-slate-800 dark:bg-slate-950 sm:h-52">
            <div className="relative flex h-full w-full gap-1">
              {whitePianoKeys.map((note) => {
                const tag = formatNoteTag(note.midi);
                const isPressed = !!pressedPianoIds[note.id];
                return (
                  <button
                    key={note.id}
                    type="button"
                    onPointerDown={() => triggerPianoKey(note)}
                    aria-label={`${note.id} ${tag.swara}`}
                    className={`relative flex flex-1 flex-col items-center justify-end rounded-b-lg border pb-2 transition-transform duration-75 active:scale-[0.98] ${
                      isPressed
                        ? 'border-amber-600 bg-amber-200 text-slate-950'
                        : tag.isRoot
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                          : tag.inChord
                            ? 'border-amber-400 bg-amber-50 text-slate-950'
                            : tag.inScale
                              ? 'border-slate-300 bg-white text-slate-900'
                              : 'border-slate-300 bg-slate-50/90 text-slate-500'
                    }`}
                  >
                    {tag.inScale && (
                      <span
                        className={`mb-auto mt-2 h-2 w-2 rounded-full ${
                          tag.isRoot
                            ? 'bg-indigo-600'
                            : tag.inChord
                              ? 'bg-amber-600'
                              : 'bg-emerald-500'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {note.shortcut && (
                      <span className="font-mono-data mb-0.5 hidden text-[9.5px] text-slate-400 sm:block">
                        {note.shortcut}
                      </span>
                    )}
                    <span className="text-[10.5px] font-bold leading-tight whitespace-nowrap">
                      {traditionMode === 'carnatic' ? tag.swara : note.id}
                    </span>
                    <span className="text-[9px] text-slate-500 leading-none">
                      {traditionMode === 'carnatic' ? note.id : tag.ivLabel}
                    </span>
                  </button>
                );
              })}

              {blackPianoKeys.map((note) => {
                const prevWhiteIdx = whiteIndexBeforeBlack(note.midi);
                const leftPercent = ((prevWhiteIdx + 1) / whitePianoKeys.length) * 100;
                const tag = formatNoteTag(note.midi);
                const isPressed = !!pressedPianoIds[note.id];
                return (
                  <button
                    key={note.id}
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      triggerPianoKey(note);
                    }}
                    style={{left: `calc(${leftPercent}% - 2.1%)`}}
                    aria-label={`${note.id} ${tag.swara}`}
                    className={`absolute top-0 z-10 flex h-[59%] w-[4.2%] min-w-[28px] flex-col items-center justify-end rounded-b-lg border pb-1.5 transition-transform duration-75 active:scale-[0.97] ${
                      isPressed
                        ? 'border-amber-400 bg-amber-600 text-white'
                        : tag.isRoot
                          ? 'border-indigo-400 bg-indigo-900 text-indigo-100'
                          : tag.inChord
                            ? 'border-amber-500 bg-amber-900 text-amber-100'
                            : tag.inScale
                              ? 'border-emerald-500/70 bg-slate-800 text-emerald-200'
                              : 'border-slate-950 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {tag.inScale && (
                      <span
                        className={`mb-auto mt-1.5 h-1.5 w-1.5 rounded-full ${
                          tag.isRoot ? 'bg-indigo-300' : 'bg-amber-400'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-[9.5px] font-bold leading-none">
                      {traditionMode === 'carnatic' ? tag.swara : note.western}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 2. PLAYABLE GUITAR (6 INTERACTIVE STRINGS + 12-FRET BOARD IN CARNATIC / WESTERN) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Guitar className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? `2. ഗിറ്റാർ വായിക്കൂ (${traditionMode === 'carnatic' ? 'കർണാടക സ്വരം' : 'വെസ്റ്റേൺ നോട്സ്'} · 6 Strings & 12 Frets)`
                  : `2. Playable Guitar (${traditionMode === 'carnatic' ? 'Carnatic Swaras' : 'Western Notes'} · 6 Strings & 12 Frets)`}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'ഏത് ഫ്രെറ്റിലും കമ്പിയിലും തൊട്ട് വായിക്കൂ — ഇൻഡിഗോ: റൂട്ട് (സ) · സ്വർണ്ണം: ആക്റ്റീവ് കോർഡ് നോട്ടുകൾ'
                  : 'Tap any string or fret to pluck — Indigo: Root (Sa) · Amber: Active Chord · Stone: Scale Notes'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => playBuiltChord(selectedChord, 'guitar')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-800"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{isMl ? `${selectedChord.symbol} കോർഡ് സ്ട്രം ചെയ്യൂ` : `Strum ${selectedChord.symbol}`}</span>
          </button>
        </div>

        {/* 6 Interactive Guitar Pluck Strings synced to Active Chord Frets */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {GUITAR_STRINGS_OPEN.map((str, sIdx) => {
            const chordFret = diagramChord.frets[sIdx] ?? 0;
            const effectiveFret = chordFret > 0 ? chordFret : 0;
            const midi = str.openMidi + effectiveFret;
            const info = getNoteInfoFromMidi(midi);
            const tag = formatNoteTag(midi);
            const isMuted = chordFret === -1;

            return (
              <button
                key={str.stringNumber}
                type="button"
                onClick={() => audioEngine.playNote(info.freq, 'guitar', 1.1)}
                className={`flex flex-col items-center justify-center rounded-xl border p-2.5 transition-transform active:scale-95 ${
                  isMuted
                    ? 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-900'
                    : tag.isRoot
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-950 dark:bg-indigo-950/60 dark:text-indigo-100'
                      : 'border-amber-300 bg-amber-50/70 text-slate-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100'
                }`}
              >
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  String {str.stringNumber} ({str.label})
                </span>
                <span className="font-display text-sm font-bold">
                  {traditionMode === 'carnatic' ? `${tag.swara} (${info.western})` : info.id}
                </span>
                <span className="text-[10px] font-mono-data text-amber-800 dark:text-amber-300">
                  {isMuted ? 'Open pluck' : chordFret === 0 ? 'Open (0)' : `Fret ${chordFret}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Full 12-Fret Interactive Neck */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[760px] rounded-xl border border-amber-900/20 bg-stone-900 p-4 text-white">
            <div className="mb-2 grid grid-cols-14 gap-1 text-center font-mono-data text-[10px] text-amber-300">
              <span>String</span>
              <span>Open</span>
              {Array.from({length: 12}, (_, f) => (
                <span key={f}>F{f + 1}</span>
              ))}
            </div>

            <div className="space-y-1.5">
              {[...GUITAR_STRINGS_OPEN].reverse().map((str) => (
                <div key={str.stringNumber} className="grid grid-cols-14 items-center gap-1">
                  <span className="font-mono-data text-[11px] font-semibold text-stone-300">
                    {str.label}
                  </span>
                  {Array.from({length: 13}, (_, fret) => {
                    const midi = str.openMidi + fret;
                    const info = getNoteInfoFromMidi(midi);
                    const tag = formatNoteTag(midi);
                    const cellId = `jam-${str.stringNumber}-${fret}`;
                    const active = activeGuitarCell === cellId;
                    return (
                      <button
                        key={fret}
                        type="button"
                        onPointerDown={() => {
                          setActiveGuitarCell(cellId);
                          audioEngine.playNote(info.freq, 'guitar', 0.85);
                          setActiveNoteMsg(
                            `${str.label} String Fret ${fret}: ${info.id} · ${tag.swara}`
                          );
                        }}
                        className={`flex min-h-[36px] flex-col items-center justify-center rounded-md border text-[10px] leading-tight transition-colors ${
                          active
                            ? 'border-white bg-amber-400 text-slate-950 font-bold'
                            : tag.isRoot
                              ? 'border-indigo-400 bg-indigo-700 text-white font-bold'
                              : tag.inChord
                                ? 'border-amber-500 bg-amber-700/85 text-white font-bold'
                                : tag.inScale
                                  ? 'border-amber-600/50 bg-stone-800 text-amber-200 hover:bg-stone-700'
                                  : 'border-stone-800 bg-stone-950/60 text-stone-500 hover:text-stone-300'
                        }`}
                      >
                        <span className="font-mono-data font-bold">
                          {traditionMode === 'carnatic' ? tag.swara : info.western}
                        </span>
                        <span className="text-[8.5px] opacity-85">
                          {traditionMode === 'carnatic' ? info.western : tag.ivLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. COMPLETE CHORD SITUATIONS & MOOD/FEEL GUIDE (PLAYABLE DEMOS TRANSPOSED TO ACTIVE ROOT) */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/70 dark:bg-indigo-950/20 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-indigo-100 pb-3 dark:border-indigo-900/50">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <BookOpen className="h-4 w-4 text-indigo-700 dark:text-indigo-400" aria-hidden="true" />
              <span>
                {isMl
                  ? `3. കോർഡുകളുടെ ഫീലും ഉപയോഗിക്കേണ്ട സിറ്റുവേഷനുകളും (${NOTE_NAMES[rootPc]} റൂട്ടിൽ)`
                  : `3. Detailed Chord Situations & Emotional Feel Guide (in ${NOTE_NAMES[rootPc]})`}
              </span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {isMl
                ? 'സന്തോഷം, വിരഹം, പ്രണയം, ഭക്തി, സസ്‌പെൻസ്, സൂഫി തുടങ്ങി ഓരോ സിറ്റുവേഷനിലും ഏതെല്ലാം കോർഡുകൾ ഉപയോഗിക്കണമെന്ന് വായിച്ചും പ്ലേ ചെയ്തു കേട്ടും പഠിക്കാം.'
                : 'Tap any mood progression below to hear exactly how Major, Minor, Maj7, m7, Sus4, Dim, and 7th chords create each emotion in real songs.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                {id: 'all', ml: 'എല്ലാം', en: 'All'},
                {id: 'happy', ml: 'സന്തോഷം', en: 'Happy'},
                {id: 'sad', ml: 'വിരഹം / സങ്കടം', en: 'Sad'},
                {id: 'romantic', ml: 'പ്രണയം', en: 'Romantic'},
                {id: 'devotional', ml: 'ഭക്തി / ശാന്തി', en: 'Devotional'},
                {id: 'suspense', ml: 'സസ്‌പെൻസ്', en: 'Suspense'},
                {id: 'groove', ml: 'സൂഫി / ഗ്രൂവ്', en: 'Sufi / Groove'},
              ] as {id: 'all' | ChordSituationPreset['category']; ml: string; en: string}[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setMoodFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  moodFilter === f.id
                    ? 'bg-indigo-700 text-white'
                    : 'border border-indigo-200 bg-white text-slate-700 hover:bg-indigo-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {isMl ? f.ml : f.en}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredSituations.map((preset) => {
            const isPlayingThis = activeSituationId === preset.id;
            return (
              <article
                key={preset.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors space-y-3 ${
                  isPlayingThis
                    ? 'border-indigo-600 bg-white shadow-md dark:border-indigo-400 dark:bg-slate-900'
                    : 'border-indigo-200/80 bg-white/95 dark:border-slate-800 dark:bg-slate-900/90'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        {isMl ? preset.feelBadgeMl : preset.feelBadgeEn}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {isMl ? preset.titleMl : preset.titleEn}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => playSituationProgression(preset)}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-[11px] font-bold text-white shrink-0 ${
                        isPlayingThis ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-700 hover:bg-indigo-800'
                      }`}
                    >
                      {isPlayingThis ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      <span>
                        {isPlayingThis
                          ? isMl
                            ? 'നിർത്തുക'
                            : 'Stop'
                          : isMl
                            ? 'ഫീൽ കേൾക്കൂ'
                            : 'Play Feel'}
                      </span>
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {isMl ? preset.feelDetailMl : preset.feelDetailEn}
                  </p>

                  {/* Interactive Transposed Chords for this Situation */}
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {preset.steps.map((st, sIdx) => {
                      const cRoot = (rootPc + st.semitoneOffset) % 12;
                      const built = buildChordData(cRoot, st.quality, st.degreeLabel);
                      const isStepActive = isPlayingThis && activeSituationStep === sIdx;
                      return (
                        <button
                          key={`${preset.id}-${sIdx}`}
                          type="button"
                          onClick={() => playBuiltChord(built)}
                          className={`flex flex-col items-start rounded-xl border p-2 text-left transition-all ${
                            isStepActive
                              ? 'border-amber-500 bg-amber-100 text-slate-950 scale-[1.03] dark:bg-amber-900/60 dark:text-white'
                              : selectedChord.symbol === built.symbol
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100'
                                : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="font-display text-sm font-bold">{built.symbol}</span>
                            <span className="font-mono-data text-[9.5px] font-bold text-indigo-700 dark:text-indigo-300">
                              {st.degreeLabel}
                            </span>
                          </div>
                          <span className="mt-0.5 text-[10px] leading-tight text-slate-500 dark:text-slate-400">
                            {isMl ? st.whyHereMl : st.whyHereEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* When to Use Situations */}
                  <div className="space-y-1 pt-1">
                    <div className="text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                      {isMl ? 'ഉപയോഗിക്കേണ്ട സിറ്റുവേഷനുകൾ:' : 'When to Use:'}
                    </div>
                    <ul className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      {(isMl ? preset.situationsMl : preset.situationsEn).map((line) => (
                        <li key={line} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-indigo-500" aria-hidden="true" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[10.5px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <span className="font-semibold text-amber-800 dark:text-amber-300">
                    {isMl ? preset.carnaticRagaHintMl : preset.carnaticRagaHintEn}
                  </span>
                  <span className="font-mono-data">{preset.tempoHint}</span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
