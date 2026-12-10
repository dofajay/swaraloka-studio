import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Download,
  FileText,
  ListMusic,
  Loader2,
  Music,
  PenTool,
  Play,
  Plus,
  Shuffle,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  findGuitarChordOrTriad,
  findNoteById,
  KEYBOARD_NOTES,
  SCALES_AND_RAGAS,
} from '../data/musicTheory';
import {audioEngine} from '../utils/audioEngine';
import {
  COMMON_CHORD_BANK,
  DRUM_PRESETS,
  playLiveComposerStep,
  renderComposedSongToWavBlob,
  type ArrangedBar,
  type ChordFeel,
  type ComposerLeadTimbre,
  type ComposerProject,
  type DrumGridState,
  type SectionTag,
} from '../utils/composerAudio';
import {speakVoiceCoach, stopVoiceCoach} from '../utils/voiceCoach';

interface SongComposerStudioProps {
  langCode: string;
}

type ComposerSubTab = 'all' | 'chords' | 'sequencer' | 'lyrics';

const STORAGE_KEY = 'swaraloka_composed_songs_v1';

const SECTION_TAGS: SectionTag[] = [
  'Intro',
  'Pallavi / Verse 1',
  'Anupallavi / Chorus',
  'Charanam / Verse 2',
  'Outro',
];

const LEAD_TIMBRES: {id: ComposerLeadTimbre; labelMl: string; labelEn: string}[] = [
  {id: 'piano', labelMl: 'പിയാനോ', labelEn: 'Piano'},
  {id: 'flute', labelMl: 'ഫ്ലൂട്ട്', labelEn: 'Flute'},
  {id: 'veena', labelMl: 'വീണ', labelEn: 'Veena'},
  {id: 'violin', labelMl: 'വയലിൻ', labelEn: 'Violin'},
  {id: 'guitar', labelMl: 'ഗിറ്റാർ', labelEn: 'Guitar'},
];

const CHORD_TEMPLATES: {label: string; chords: string[]}[] = [
  {label: 'Classic Pop (C - G - Am - F)', chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C']},
  {label: 'Soulful Minor (Am - F - G - Em)', chords: ['Am', 'F', 'G', 'Em', 'Am', 'Dm', 'E7', 'Am']},
  {label: 'Warm Acoustic (G - D - Em - C)', chords: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'G']},
  {label: 'Sufi Qawwali (Dm - C - Bb - A7)', chords: ['Dm', 'C', 'Bb', 'A7', 'Dm', 'Gm', 'C', 'Dm']},
];

function createDefaultProject(isMl: boolean): ComposerProject {
  return {
    id: `song-${Date.now()}`,
    title: isMl ? 'മഴനിലാവ് (പുതിയ പാട്ട്)' : 'Morning Breeze (New Song)',
    updatedAt: Date.now(),
    scaleId: 'mohanam',
    bpm: 90,
    leadTimbre: 'flute',
    bars: [
      {id: 'b1', section: 'Intro', chord: 'C', feel: 'arp'},
      {id: 'b2', section: 'Intro', chord: 'G', feel: 'arp'},
      {id: 'b3', section: 'Pallavi / Verse 1', chord: 'C', feel: 'strum'},
      {id: 'b4', section: 'Pallavi / Verse 1', chord: 'Am', feel: 'strum'},
      {id: 'b5', section: 'Anupallavi / Chorus', chord: 'F', feel: 'strum'},
      {id: 'b6', section: 'Anupallavi / Chorus', chord: 'G', feel: 'strum'},
      {id: 'b7', section: 'Charanam / Verse 2', chord: 'Am', feel: 'strum'},
      {id: 'b8', section: 'Outro', chord: 'C', feel: 'block'},
    ],
    melodySteps: ['C4', 'D4', 'E4', '-', 'G4', 'E4', 'D4', '-', 'E4', 'G4', 'A4', '-', 'G4', 'E4', 'D4', 'C4'],
    drums: {
      kick: [...DRUM_PRESETS[0].drums.kick],
      snare: [...DRUM_PRESETS[0].drums.snare],
      hihat: [...DRUM_PRESETS[0].drums.hihat],
      bayan: [...DRUM_PRESETS[0].drums.bayan],
    },
    lyrics: isMl
      ? {
          verse1:
            '[C] പുലരി മഞ്ഞിൽ വിരിയും രാഗം പോലെ\n[Am] മനസ്സിൽ ഒഴുകും മധുര ഗാനം...',
          chorus:
            '[F] പാടാം നമുക്കീ [G] സ്വരലോക തീരത്ത്\n[C] സ്നേഹം തുളുമ്പും ഇശലുകളായി',
          verse2:
            '[Am] കാറ്റിൽ അലിയും തംബുരു നാദം\n[C] പുതിയൊരു പുലരിക്ക് നിറം പകരട്ടെ',
        }
      : {
          verse1:
            '[C] Morning light across the quiet hills\n[Am] Wakes a gentle song inside the heart...',
          chorus:
            '[F] Sing along with [G] chords that softly chime\n[C] Weaving golden melodies in time',
          verse2:
            '[Am] Every beat and swara finds its place\n[C] Carrying the music filled with grace',
        },
    levels: {
      melodyMute: false,
      chordsMute: false,
      bassMute: false,
      drumsMute: false,
      melodyVol: 0.9,
      chordsVol: 0.75,
      bassVol: 0.8,
      drumsVol: 0.8,
    },
  };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const SongComposerStudio: React.FC<SongComposerStudioProps> = ({langCode}) => {
  const isMl = langCode === 'ml';
  const [subTab, setSubTab] = useState<ComposerSubTab>('all');

  const [projects, setProjects] = useState<ComposerProject[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ComposerProject[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage read issues
    }
    return [createDefaultProject(langCode === 'ml')];
  });

  const [activeId, setActiveId] = useState<string>(() => projects[0]?.id || '');
  const project = useMemo(
    () => projects.find((p) => p.id === activeId) || projects[0],
    [projects, activeId]
  );

  const [selectedBarIdx, setSelectedBarIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playBarIdx, setPlayBarIdx] = useState<number>(0);
  const [playStepIdx, setPlayStepIdx] = useState<number>(-1);

  const [aiTheme, setAiTheme] = useState('');
  const [aiStyle, setAiStyle] = useState('Malayalam Acoustic Melody');
  const [aiLang, setAiLang] = useState(isMl ? 'Malayalam' : 'English');
  const [isComposingAi, setIsComposingAi] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState<string | null>(null);
  const [isExportingWav, setIsExportingWav] = useState(false);
  const [isReciting, setIsReciting] = useState(false);

  const projectRef = useRef(project);
  projectRef.current = project;
  const playTickRef = useRef<number | null>(null);
  const tickCounterRef = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // ignore storage quota errors
    }
  }, [projects]);

  const updateProject = useCallback(
    (updater: (prev: ComposerProject) => ComposerProject) => {
      setProjects((prevList) =>
        prevList.map((item) =>
          item.id === projectRef.current.id
            ? {...updater(item), updatedAt: Date.now()}
            : item
        )
      );
    },
    []
  );

  const stopPlayback = useCallback(() => {
    if (playTickRef.current !== null) {
      window.clearInterval(playTickRef.current);
      playTickRef.current = null;
    }
    setIsPlaying(false);
    setPlayStepIdx(-1);
    setPlayBarIdx(0);
    tickCounterRef.current = 0;
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
      stopVoiceCoach();
    };
  }, [stopPlayback]);

  // Restart interval cleanly if BPM changes during playback
  useEffect(() => {
    if (!isPlaying) return;
    if (playTickRef.current !== null) {
      window.clearInterval(playTickRef.current);
    }
    const stepMs = (60 / project.bpm / 4) * 1000;
    playTickRef.current = window.setInterval(() => {
      const current = projectRef.current;
      const totalBars = Math.max(1, current.bars.length);
      const stepInSong = tickCounterRef.current % (totalBars * 16);
      const barIdx = Math.floor(stepInSong / 16);
      const stepInBar = stepInSong % 16;

      setPlayBarIdx(barIdx);
      setPlayStepIdx(stepInBar);
      const ctx = audioEngine.getContext();
      playLiveComposerStep(ctx, current, barIdx, stepInBar);
      tickCounterRef.current += 1;
    }, stepMs);

    return () => {
      if (playTickRef.current !== null) {
        window.clearInterval(playTickRef.current);
        playTickRef.current = null;
      }
    };
  }, [isPlaying, project.bpm]);

  const togglePlayback = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      tickCounterRef.current = 0;
      const ctx = audioEngine.getContext();
      setPlayBarIdx(0);
      setPlayStepIdx(0);
      playLiveComposerStep(ctx, projectRef.current, 0, 0);
      tickCounterRef.current = 1;
      setIsPlaying(true);
    }
  };

  const activeScale = useMemo(
    () => SCALES_AND_RAGAS.find((s) => s.id === project.scaleId) || SCALES_AND_RAGAS[0],
    [project.scaleId]
  );

  // Build available note rows from the active scale (top-to-bottom descending for intuitive Piano Roll feel)
  const scaleNotes = useMemo(() => {
    return [...activeScale.semitones]
      .reverse()
      .map((semi) => KEYBOARD_NOTES[semi])
      .filter((n): n is NonNullable<typeof n> => Boolean(n));
  }, [activeScale]);

  const safeBarIdx = Math.min(selectedBarIdx, Math.max(0, project.bars.length - 1));
  const selectedBar = project.bars[safeBarIdx];
  const activePlayingBar = project.bars[playBarIdx] || project.bars[0];

  const handleSelectProject = (id: string) => {
    stopPlayback();
    setActiveId(id);
    setSelectedBarIdx(0);
  };

  const handleNewSong = () => {
    stopPlayback();
    const fresh = createDefaultProject(isMl);
    fresh.title = isMl ? `പുതിയ പാട്ട് ${projects.length + 1}` : `Untitled Song ${projects.length + 1}`;
    setProjects((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setSelectedBarIdx(0);
  };

  const handleDeleteSong = () => {
    if (projects.length <= 1) return;
    stopPlayback();
    const remaining = projects.filter((p) => p.id !== project.id);
    setProjects(remaining);
    setActiveId(remaining[0].id);
    setSelectedBarIdx(0);
  };

  const handleAiCompose = async (customTheme?: string, customStyle?: string) => {
    const promptTheme = (customTheme ?? aiTheme).trim() || (isMl ? 'മഴയും പ്രതീക്ഷയും' : 'Rainy evening melody and hope');
    const styleToUse = customStyle || aiStyle;
    setIsComposingAi(true);
    setAiStatusMsg(null);

    try {
      const resp = await fetch('/api/music/compose', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          theme: promptTheme,
          language: aiLang,
          scaleOrRaga: project.scaleId,
          bpm: project.bpm,
          style: styleToUse,
        }),
      });

      const data = (await resp.json()) as {
        error?: string;
        title?: string;
        scaleId?: string;
        bpm?: number;
        chords?: string[];
        melodyNotes?: string[];
        sections?: {verse1?: string; chorus?: string; verse2?: string};
      };

      if (!resp.ok) {
        throw new Error(data.error || 'Could not generate composition.');
      }

      const sectionMap: SectionTag[] = [
        'Intro',
        'Intro',
        'Pallavi / Verse 1',
        'Pallavi / Verse 1',
        'Anupallavi / Chorus',
        'Anupallavi / Chorus',
        'Charanam / Verse 2',
        'Outro',
      ];

      const nextBars: ArrangedBar[] = (data.chords || ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'])
        .slice(0, 8)
        .map((ch, idx) => ({
          id: `bar-${Date.now()}-${idx}`,
          section: sectionMap[idx] || 'Pallavi / Verse 1',
          chord: ch,
          feel: idx < 2 ? 'arp' : idx === 7 ? 'block' : 'strum',
        }));

      const nextMelody = Array.from({length: 16}, (_, i) => {
        const raw = data.melodyNotes?.[i] || '-';
        if (raw === '-') return '-';
        return findNoteById(raw)?.id || '-';
      });

      updateProject((prev) => ({
        ...prev,
        title: data.title || prev.title,
        scaleId: SCALES_AND_RAGAS.some((s) => s.id === data.scaleId) ? (data.scaleId as string) : prev.scaleId,
        bpm: Math.min(160, Math.max(60, Number(data.bpm) || prev.bpm)),
        bars: nextBars,
        melodySteps: nextMelody,
        lyrics: {
          verse1: data.sections?.verse1 || prev.lyrics.verse1,
          chorus: data.sections?.chorus || prev.lyrics.chorus,
          verse2: data.sections?.verse2 || prev.lyrics.verse2,
        },
      }));

      setAiStatusMsg(
        isMl
          ? 'പുതിയ പാട്ടിന്റെ കോർഡ്സും മെലഡിയും ലിറിക്സും തയ്യാറായി!'
          : 'Generated chords, 16-step melody, and lyrics into your studio!'
      );
    } catch (err) {
      setAiStatusMsg(err instanceof Error ? err.message : 'Composition failed');
    } finally {
      setIsComposingAi(false);
    }
  };

  const handleExportWav = async () => {
    setIsExportingWav(true);
    try {
      const blob = await renderComposedSongToWavBlob(project);
      const safeName = (project.title || 'swaraloka-song').replace(/[^a-zA-Z0-9\u0D00-\u0D7F_-]+/g, '_');
      triggerDownload(blob, `${safeName}.wav`);
    } finally {
      setIsExportingWav(false);
    }
  };

  const handleExportTxt = () => {
    const chordSummary = project.bars
      .map((b, i) => `Bar ${String(i + 1).padStart(2, '0')} [${b.section}]: ${b.chord} (${b.feel})`)
      .join('\n');

    const text = [
      `TITLE: ${project.title}`,
      `SCALE / RAGA: ${activeScale.carnaticName} (${activeScale.name})`,
      `TEMPO: ${project.bpm} BPM | LEAD INSTRUMENT: ${project.leadTimbre}`,
      '',
      '--- CHORD & SECTION ARRANGEMENT ---',
      chordSummary,
      '',
      '--- PALLAVI / VERSE 1 ---',
      project.lyrics.verse1,
      '',
      '--- ANUPALLAVI / CHORUS ---',
      project.lyrics.chorus,
      '',
      '--- CHARANAM / VERSE 2 ---',
      project.lyrics.verse2,
      '',
      '--- MELODY SEQUENCE (16 STEPS) ---',
      project.melodySteps.join(' '),
    ].join('\n');

    const blob = new Blob([text], {type: 'text/plain;charset=utf-8'});
    const safeName = (project.title || 'swaraloka-lyrics').replace(/[^a-zA-Z0-9\u0D00-\u0D7F_-]+/g, '_');
    triggerDownload(blob, `${safeName}_lyrics_chords.txt`);
  };

  const handleReciteLyrics = async () => {
    if (isReciting) {
      stopVoiceCoach();
      setIsReciting(false);
      return;
    }
    const cleanText = [project.lyrics.verse1, project.lyrics.chorus, project.lyrics.verse2]
      .join('\n')
      .replace(/\[[^\]]+\]/g, '')
      .trim();
    if (!cleanText) return;
    setIsReciting(true);
    try {
      await speakVoiceCoach(cleanText, isMl ? 'ml' : 'en', 'Expressive poetic lyric recitation');
    } catch {
      // ignore fallback errors
    } finally {
      setIsReciting(false);
    }
  };

  const updateBar = (idx: number, patch: Partial<ArrangedBar>) => {
    updateProject((prev) => ({
      ...prev,
      bars: prev.bars.map((b, i) => (i === idx ? {...b, ...patch} : b)),
    }));
  };

  const addBar = () => {
    if (project.bars.length >= 16) return;
    const base = selectedBar || project.bars[project.bars.length - 1];
    const newBar: ArrangedBar = {
      id: `bar-${Date.now()}`,
      section: base?.section || 'Pallavi / Verse 1',
      chord: base?.chord || 'C',
      feel: base?.feel || 'strum',
    };
    updateProject((prev) => ({...prev, bars: [...prev.bars, newBar]}));
    setSelectedBarIdx(project.bars.length);
  };

  const moveBar = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= project.bars.length) return;
    updateProject((prev) => {
      const next = [...prev.bars];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return {...prev, bars: next};
    });
    setSelectedBarIdx(target);
  };

  const duplicateBar = (idx: number) => {
    if (project.bars.length >= 16) return;
    const src = project.bars[idx];
    if (!src) return;
    updateProject((prev) => {
      const next = [...prev.bars];
      next.splice(idx + 1, 0, {...src, id: `bar-${Date.now()}`});
      return {...prev, bars: next};
    });
    setSelectedBarIdx(idx + 1);
  };

  const removeBar = (idx: number) => {
    if (project.bars.length <= 2) return;
    updateProject((prev) => ({
      ...prev,
      bars: prev.bars.filter((_, i) => i !== idx),
    }));
    setSelectedBarIdx(Math.max(0, idx - 1));
  };

  const applyChordTemplate = (chords: string[]) => {
    updateProject((prev) => ({
      ...prev,
      bars: chords.map((c, idx) => ({
        id: prev.bars[idx]?.id || `bar-${Date.now()}-${idx}`,
        section: prev.bars[idx]?.section || (idx < 2 ? 'Intro' : idx < 4 ? 'Pallavi / Verse 1' : idx < 6 ? 'Anupallavi / Chorus' : 'Charanam / Verse 2'),
        chord: c,
        feel: prev.bars[idx]?.feel || 'strum',
      })),
    }));
  };

  const toggleMelodyCell = (stepIdx: number, noteId: string) => {
    const currentVal = project.melodySteps[stepIdx];
    const nextVal = currentVal === noteId ? '-' : noteId;
    if (nextVal !== '-') {
      const n = findNoteById(nextVal);
      if (n) audioEngine.playNote(n.freq, project.leadTimbre, 0.35);
    }
    updateProject((prev) => {
      const nextSteps = [...prev.melodySteps];
      nextSteps[stepIdx] = nextVal;
      return {...prev, melodySteps: nextSteps};
    });
  };

  const fillScaleMelody = () => {
    const asc = activeScale.semitones.map((s) => KEYBOARD_NOTES[s]?.id || 'C4');
    const pattern = Array.from({length: 16}, (_, i) => {
      if (i % 4 === 3) return '-';
      return asc[i % asc.length] || 'C4';
    });
    updateProject((prev) => ({...prev, melodySteps: pattern}));
  };

  const randomizeMelody = () => {
    const pool = activeScale.semitones.map((s) => KEYBOARD_NOTES[s]?.id || 'C4');
    const pattern = Array.from({length: 16}, (_, i) => {
      if (i > 0 && Math.random() < 0.25) return '-';
      return pool[Math.floor(Math.random() * pool.length)] || 'C4';
    });
    updateProject((prev) => ({...prev, melodySteps: pattern}));
  };

  const toggleDrumCell = (row: keyof DrumGridState, stepIdx: number) => {
    const willActivate = !project.drums[row][stepIdx];
    if (willActivate) {
      audioEngine.playDrumHit(row === 'bayan' ? 'tabla-bayan' : row);
    }
    updateProject((prev) => ({
      ...prev,
      drums: {
        ...prev.drums,
        [row]: prev.drums[row].map((val, i) => (i === stepIdx ? willActivate : val)),
      },
    }));
  };

  const showPart = (tab: Exclude<ComposerSubTab, 'all'>) => subTab === 'all' || subTab === tab;

  return (
    <section className="space-y-6 rounded-2xl border border-slate-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-6">
      {/* HEADER & PROJECT TRANSPORT BAR */}
      <div className="space-y-4 border-b border-slate-100 pb-5 dark:border-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <Music className="h-4 w-4" aria-hidden="true" />
              <span>
                {isMl
                  ? 'കമ്പോസർ, കോർഡ് അറേഞ്ചർ & ലിറിക്സ് സ്റ്റുഡിയോ'
                  : 'Music Composer, Chord Arranger & Lyrics Studio'}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
              {isMl
                ? 'സ്വന്തം പാട്ട് കമ്പോസ് ചെയ്യാം, കോർഡ്സ് അറേഞ്ച് ചെയ്യാം, വരികൾ എഴുതാം'
                : 'Compose Multi-Track Songs, Arrange Chords & Write Lyrics'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={togglePlayback}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors ${
                isPlaying ? 'bg-rose-600 hover:bg-rose-700' : 'bg-amber-700 hover:bg-amber-800'
              }`}
            >
              {isPlaying ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>
                {isPlaying
                  ? isMl
                    ? `നിർത്തൂ (Bar ${playBarIdx + 1}/${project.bars.length})`
                    : `Stop (Bar ${playBarIdx + 1}/${project.bars.length})`
                  : isMl
                    ? 'കമ്പോസിഷൻ പ്ലേ ചെയ്യൂ'
                    : 'Play Composition'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportWav}
              disabled={isExportingWav}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {isExportingWav ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 text-amber-700 dark:text-amber-400" />}
              <span>{isMl ? 'ഓഡിയോ (.WAV)' : 'Export .WAV'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportTxt}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <FileText className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <span>{isMl ? 'ലിറിക്സ് & കോർഡ്സ് (.TXT)' : 'Export .TXT'}</span>
            </button>
          </div>
        </div>

        {/* PROJECT NAME + SAVED SONGS SWITCHER */}
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
          <input
            type="text"
            value={project.title}
            onChange={(e) => updateProject((prev) => ({...prev, title: e.target.value}))}
            placeholder={isMl ? 'പാട്ടിന്റെ പേര് നൽകൂ...' : 'Song Title...'}
            aria-label={isMl ? 'പാട്ടിന്റെ പേര്' : 'Song title'}
            className="min-h-[40px] flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />

          <select
            aria-label={isMl ? 'സേവ് ചെയ്ത പാട്ടുകൾ' : 'Saved songs'}
            value={project.id}
            onChange={(e) => handleSelectProject(e.target.value)}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title || 'Untitled'} ({p.bpm} BPM)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleNewSong}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isMl ? 'പുതിയ പാട്ട്' : 'New Song'}</span>
          </button>

          {projects.length > 1 && (
            <button
              type="button"
              onClick={handleDeleteSong}
              aria-label={isMl ? 'പാട്ട് ഡിലീറ്റ് ചെയ്യൂ' : 'Delete song'}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* AI SONGWRITER & ARRANGEMENT GENERATOR */}
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>
                {isMl
                  ? 'AI കമ്പോസർ & ലിറിക്സ് സഹായി (ആശയം നൽകൂ -> പാട്ടും കോർഡ്സും വരികളും നേടാം)'
                  : 'AI Songwriter & Arrangement Generator (Describe mood -> get lyrics, chords & melody)'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                {labelMl: 'മലയാളം മെലഡി', labelEn: 'Malayalam Melody', theme: 'Peaceful rain and golden twilight', style: 'Malayalam Acoustic Melody'},
                {labelMl: 'ഭക്തിഗാനം', labelEn: 'Devotional', theme: 'Morning temple prayer and serenity', style: 'Carnatic Devotional'},
                {labelMl: 'അക്കോസ്റ്റിക് പോപ്പ്', labelEn: 'Acoustic Pop', theme: 'Road trip joy and friendship', style: 'Modern Acoustic Pop'},
                {labelMl: 'സൂഫി ഖവാലി', labelEn: 'Sufi Qawwali', theme: 'Mystical moonlit devotion', style: 'Sufi 6/8 Qawwali'},
              ].map((preset) => (
                <button
                  key={preset.style}
                  type="button"
                  onClick={() => {
                    setAiTheme(preset.theme);
                    setAiStyle(preset.style);
                    void handleAiCompose(preset.theme, preset.style);
                  }}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
                >
                  {isMl ? preset.labelMl : preset.labelEn}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={aiTheme}
              onChange={(e) => setAiTheme(e.target.value)}
              placeholder={
                isMl
                  ? 'പാട്ടിന്റെ വിഷയം എഴുതൂ (ഉദാ: കടൽത്തീരത്തെ സായാഹ്നം, സൗഹൃദം, മഴ...)'
                  : 'Describe your song idea (e.g., Sunset melody, Hope, Acoustic love song...)'
              }
              className="min-h-[42px] flex-1 min-w-[220px] rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-amber-800 dark:bg-slate-900 dark:text-slate-100"
            />
            <select
              aria-label="Lyrics language"
              value={aiLang}
              onChange={(e) => setAiLang(e.target.value)}
              className="min-h-[42px] rounded-xl border border-amber-300 bg-white px-3 text-xs font-semibold text-slate-800 dark:border-amber-800 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="Malayalam">Malayalam (മലയാളം)</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिन्दी)</option>
              <option value="Tamil">Tamil (தமிழ்)</option>
            </select>
            <button
              type="button"
              onClick={() => void handleAiCompose()}
              disabled={isComposingAi}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-60"
            >
              {isComposingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>{isMl ? 'AI പാട്ട് ഉണ്ടാക്കൂ' : 'Generate Song'}</span>
            </button>
          </div>
          {aiStatusMsg && (
            <p className="text-xs font-medium text-amber-900 dark:text-amber-200">{aiStatusMsg}</p>
          )}
        </div>

        {/* SECTION VIEW TABS */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {id: 'all', labelMl: 'എല്ലാം (All Composer Tools)', labelEn: 'All Composer Tools', icon: Sliders},
              {id: 'chords', labelMl: '1. കോർഡ്സ് & സെക്ഷൻ അറേഞ്ച്', labelEn: '1. Chord Arranger', icon: ListMusic},
              {id: 'sequencer', labelMl: '2. മെലഡി & ബീറ്റ് കമ്പോസർ', labelEn: '2. Melody & Beat Sequencer', icon: Music},
              {id: 'lyrics', labelMl: '3. ലിറിക്സ് എഴുതാം', labelEn: '3. Lyrics Pad', icon: PenTool},
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  subTab === tab.id
                    ? 'bg-slate-900 text-white dark:bg-amber-600'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMl ? tab.labelMl : tab.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* PANEL 1: CHORD PROGRESSION & SECTION ARRANGER */}
      {showPart('chords') && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? '1. കോർഡ്സ് & പാട്ട് സെക്ഷനുകൾ അറേഞ്ച് ചെയ്യാം (Bar Arrangement)'
                  : '1. Chord Progression & Section Arranger'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'ഓരോ ബാറിലും ക്ലിക്ക് ചെയ്ത് കോർഡും (C, Am, F, G), സ്ട്രമ്മിംഗും, പാട്ടിന്റെ ഭാഗവും (Intro / Pallavi / Chorus) ക്രമീകരിക്കാം.'
                  : 'Click any bar to change its Chord, Section tag (Intro / Verse / Chorus), Strum/Arp feel, or reorder bars.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {CHORD_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => applyChordTemplate(tpl.chords)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-amber-600 hover:text-amber-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {tpl.label}
                </button>
              ))}
              <button
                type="button"
                onClick={addBar}
                disabled={project.bars.length >= 16}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isMl ? 'ബാർ ചേർക്കൂ' : 'Add Bar'}</span>
              </button>
            </div>
          </div>

          {/* BAR TIMELINE GRID */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
            {project.bars.map((bar, idx) => {
              const isSelected = idx === safeBarIdx;
              const isCurrentPlay = isPlaying && idx === playBarIdx;
              return (
                <button
                  key={bar.id}
                  type="button"
                  onClick={() => {
                    setSelectedBarIdx(idx);
                    const chordInfo = findGuitarChordOrTriad(bar.chord);
                    audioEngine.strumGuitarChord(chordInfo.freqs);
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                    isCurrentPlay
                      ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/40 dark:border-emerald-400 dark:bg-emerald-950/40'
                      : isSelected
                        ? 'border-amber-600 bg-amber-50/90 ring-2 ring-amber-600/30 dark:border-amber-400 dark:bg-amber-950/30'
                        : 'border-slate-200 bg-white hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    <span className="font-mono-data">BAR {String(idx + 1).padStart(2, '0')}</span>
                    <span className="uppercase">{bar.feel}</span>
                  </div>
                  <div className="my-1.5 font-mono-data text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                    {bar.chord}
                  </div>
                  <div className="truncate text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                    {bar.section}
                  </div>
                </button>
              );
            })}
          </div>

          {/* SELECTED BAR INSPECTOR */}
          {selectedBar && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono-data text-xs font-bold text-amber-800 dark:text-amber-300">
                  Bar {String(safeBarIdx + 1).padStart(2, '0')}
                </span>

                <select
                  aria-label="Bar chord"
                  value={selectedBar.chord}
                  onChange={(e) => {
                    const nextChord = e.target.value;
                    updateBar(safeBarIdx, {chord: nextChord});
                    audioEngine.strumGuitarChord(findGuitarChordOrTriad(nextChord).freqs);
                  }}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {COMMON_CHORD_BANK.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Bar section"
                  value={selectedBar.section}
                  onChange={(e) => updateBar(safeBarIdx, {section: e.target.value as SectionTag})}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {SECTION_TAGS.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                  {(['strum', 'arp', 'block'] as ChordFeel[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => updateBar(safeBarIdx, {feel: f})}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize ${
                        selectedBar.feel === f
                          ? 'bg-white text-amber-800 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveBar(safeBarIdx, -1)}
                  disabled={safeBarIdx === 0}
                  aria-label="Move bar left"
                  className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-slate-300 px-2.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveBar(safeBarIdx, 1)}
                  disabled={safeBarIdx >= project.bars.length - 1}
                  aria-label="Move bar right"
                  className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-slate-300 px-2.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => duplicateBar(safeBarIdx)}
                  disabled={project.bars.length >= 16}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{isMl ? 'ഡ്യൂപ്ലിക്കേറ്റ്' : 'Duplicate'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeBar(safeBarIdx)}
                  disabled={project.bars.length <= 2}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{isMl ? 'നീക്കം' : 'Remove'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PANEL 2: MULTI-TRACK MELODY & DRUM/TABLA COMPOSER SEQUENCER */}
      {showPart('sequencer') && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-700">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? '2. മ്യൂസിക് കമ്പോസർ — മെലഡി പിയാനോ റോൾ & ഡ്രംസ്/തബല ബീറ്റ്സ്'
                  : '2. Multi-Track Music Composer — Melody Roll & Drum/Tabla Grid'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'തിരഞ്ഞെടുത്ത രാഗം/സ്കെയിലിനനുസരിച്ച് 16 സ്റ്റെപ്പുകളിൽ ട്യൂൺ നിർമ്മിക്കുക. താഴെ ഡ്രംസും തബലയും ചേർക്കാം.'
                  : 'Click cells in the scale-locked 16-step melody grid and program Drums & Tabla below.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Scale or Raga"
                value={project.scaleId}
                onChange={(e) => updateProject((prev) => ({...prev, scaleId: e.target.value}))}
                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {SCALES_AND_RAGAS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.carnaticName} · {s.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Lead instrument"
                value={project.leadTimbre}
                onChange={(e) =>
                  updateProject((prev) => ({...prev, leadTimbre: e.target.value as ComposerLeadTimbre}))
                }
                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {LEAD_TIMBRES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {isMl ? t.labelMl : t.labelEn}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                <span className="font-mono-data">{project.bpm} BPM</span>
                <input
                  type="range"
                  min={60}
                  max={160}
                  value={project.bpm}
                  onChange={(e) => updateProject((prev) => ({...prev, bpm: Number(e.target.value)}))}
                  className="w-24 accent-amber-700"
                />
              </label>
            </div>
          </div>

          {/* 4-TRACK MIXER BAR */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {key: 'melody', labelMl: 'മെലഡി (Lead)', labelEn: 'Melody Lead', muteKey: 'melodyMute', volKey: 'melodyVol'},
                {key: 'chords', labelMl: 'കോർഡ്സ് (Chords)', labelEn: 'Chord Accomp', muteKey: 'chordsMute', volKey: 'chordsVol'},
                {key: 'bass', labelMl: 'ബാസ് (Bass Line)', labelEn: 'Bass Line', muteKey: 'bassMute', volKey: 'bassVol'},
                {key: 'drums', labelMl: 'ഡ്രംസ് & തബല', labelEn: 'Drums & Tabla', muteKey: 'drumsMute', volKey: 'drumsVol'},
              ] as const
            ).map((trk) => {
              const isMuted = project.levels[trk.muteKey];
              const vol = project.levels[trk.volKey];
              return (
                <div
                  key={trk.key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() =>
                      updateProject((prev) => ({
                        ...prev,
                        levels: {...prev.levels, [trk.muteKey]: !prev.levels[trk.muteKey]},
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold ${
                      isMuted
                        ? 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                    }`}
                  >
                    {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{isMl ? trk.labelMl : trk.labelEn}</span>
                  </button>
                  <input
                    type="range"
                    aria-label={`${trk.labelEn} volume`}
                    min={0}
                    max={1}
                    step={0.05}
                    value={vol}
                    onChange={(e) =>
                      updateProject((prev) => ({
                        ...prev,
                        levels: {...prev.levels, [trk.volKey]: Number(e.target.value)},
                      }))
                    }
                    className="w-20 accent-amber-700"
                  />
                </div>
              );
            })}
          </div>

          {/* MELODY 16-STEP ROLL */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isMl
                  ? `മെലഡി നോട്ട് ഗ്രിഡ് (${activeScale.carnaticName})`
                  : `Melody Piano Roll (${activeScale.name})`}
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={fillScaleMelody}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {isMl ? 'സ്കെയിൽ ഫിൽ' : 'Scale Fill'}
                </button>
                <button
                  type="button"
                  onClick={randomizeMelody}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Shuffle className="h-3 w-3" />
                  <span>{isMl ? 'പുതിയ ഈണം' : 'Randomize Tune'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateProject((prev) => ({...prev, melodySteps: Array(16).fill('-')}))}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {isMl ? 'ക്ലിയർ' : 'Clear'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
              <div className="min-w-[660px] space-y-1">
                {scaleNotes.map((note) => (
                  <div key={note.id} className="grid grid-cols-[84px_repeat(16,minmax(0,1fr))] items-center gap-1">
                    <button
                      type="button"
                      onClick={() => audioEngine.playNote(note.freq, project.leadTimbre, 0.45)}
                      className="truncate rounded-md bg-slate-100 px-2 py-1 text-left font-mono-data text-[11px] font-bold text-slate-800 hover:bg-amber-100 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {note.id} · {note.swaraMl}
                    </button>
                    {Array.from({length: 16}, (_, stepIdx) => {
                      const active = project.melodySteps[stepIdx] === note.id;
                      const isCursor = isPlaying && playStepIdx === stepIdx;
                      const isBeatStart = stepIdx % 4 === 0;
                      return (
                        <button
                          key={stepIdx}
                          type="button"
                          onClick={() => toggleMelodyCell(stepIdx, note.id)}
                          aria-label={`Step ${stepIdx + 1} ${note.id}`}
                          className={`h-7 rounded-md border text-[10px] font-bold transition-all ${
                            active
                              ? isCursor
                                ? 'border-emerald-500 bg-emerald-600 text-white shadow-sm'
                                : 'border-amber-700 bg-amber-600 text-white'
                              : isCursor
                                ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                                : isBeatStart
                                  ? 'border-slate-300 bg-slate-100/90 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800'
                                  : 'border-slate-200 bg-slate-50 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-800/50'
                          }`}
                        >
                          {active ? note.swara : ''}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* DRUMS & TABLA 16-STEP BEAT GRID */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isMl ? 'താളം: ഡ്രംസ് & തബല പാറ്റേൺ' : 'Rhythm: Drums & Tabla Sequencer'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DRUM_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateProject((prev) => ({
                        ...prev,
                        bpm: preset.bpm,
                        drums: {
                          kick: [...preset.drums.kick],
                          snare: [...preset.drums.snare],
                          hihat: [...preset.drums.hihat],
                          bayan: [...preset.drums.bayan],
                        },
                      }))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-amber-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {isMl ? preset.labelMl : preset.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
              <div className="min-w-[660px] space-y-1">
                {(
                  [
                    {row: 'kick', label: isMl ? 'Kick (ബേസ്)' : 'Kick'},
                    {row: 'snare', label: isMl ? 'Snare (താളം)' : 'Snare'},
                    {row: 'hihat', label: isMl ? 'Hi-Hat (ഹൈ-ഹാറ്റ്)' : 'Hi-Hat'},
                    {row: 'bayan', label: isMl ? 'Tabla (തബല ബായൻ)' : 'Tabla Bayan'},
                  ] as const
                ).map((item) => (
                  <div key={item.row} className="grid grid-cols-[84px_repeat(16,minmax(0,1fr))] items-center gap-1">
                    <span className="truncate px-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {item.label}
                    </span>
                    {project.drums[item.row].map((on, stepIdx) => {
                      const isCursor = isPlaying && playStepIdx === stepIdx;
                      const isBeatStart = stepIdx % 4 === 0;
                      return (
                        <button
                          key={stepIdx}
                          type="button"
                          onClick={() => toggleDrumCell(item.row, stepIdx)}
                          aria-label={`${item.label} step ${stepIdx + 1}`}
                          className={`h-7 rounded-md border transition-all ${
                            on
                              ? isCursor
                                ? 'border-emerald-500 bg-emerald-600'
                                : 'border-slate-900 bg-slate-900 dark:border-amber-500 dark:bg-amber-600'
                              : isCursor
                                ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                                : isBeatStart
                                  ? 'border-slate-300 bg-slate-100 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800'
                                  : 'border-slate-200 bg-slate-50 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-800/50'
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PANEL 3: LYRICS WRITING PAD */}
      {showPart('lyrics') && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? '3. പാട്ട് വരികൾ എഴുതാം (Lyrics & Chord Sheet Pad)'
                  : '3. Songwriting Lyrics Pad (Verse, Chorus & Verse 2)'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'പല്ലവി, അനുപല്ലവി, ചരണം എന്നിവയായി വരികൾ എഴുതാം. പ്ലേ ചെയ്യുമ്പോൾ ബന്ധപ്പെട്ട ഭാഗം ഹൈലൈറ്റ് ആകും.'
                  : 'Write lyrics by section with optional [Chord] tags; active sections highlight during playback.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleReciteLyrics()}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isReciting
                  ? 'bg-rose-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              {isReciting ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />}
              <span>{isReciting ? (isMl ? 'നിർത്തൂ' : 'Stop Voice') : isMl ? 'വരികൾ വായിച്ചു കേൾക്കൂ' : 'Recite Lyrics'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {(
              [
                {
                  key: 'verse1',
                  matchTag: 'Pallavi / Verse 1',
                  titleMl: 'പല്ലവി / Verse 1',
                  titleEn: 'Pallavi / Verse 1',
                  placeholderMl: 'പല്ലവി വരികൾ ഇവിടെ എഴുതൂ...',
                  placeholderEn: 'Write Verse 1 / Pallavi lyrics...',
                },
                {
                  key: 'chorus',
                  matchTag: 'Anupallavi / Chorus',
                  titleMl: 'അനുപല്ലവി / Chorus',
                  titleEn: 'Anupallavi / Chorus',
                  placeholderMl: 'അനുപല്ലവി / കോറസ് വരികൾ എഴുതൂ...',
                  placeholderEn: 'Write Chorus / Anupallavi lyrics...',
                },
                {
                  key: 'verse2',
                  matchTag: 'Charanam / Verse 2',
                  titleMl: 'ചരണം / Verse 2',
                  titleEn: 'Charanam / Verse 2',
                  placeholderMl: 'ചരണം വരികൾ ഇവിടെ എഴുതൂ...',
                  placeholderEn: 'Write Verse 2 / Charanam lyrics...',
                },
              ] as const
            ).map((sec) => {
              const isHighlighted = isPlaying && activePlayingBar?.section === sec.matchTag;
              return (
                <div
                  key={sec.key}
                  className={`flex flex-col rounded-xl border p-3.5 transition-all ${
                    isHighlighted
                      ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/30 dark:border-emerald-400 dark:bg-emerald-950/30'
                      : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                      {isMl ? sec.titleMl : sec.titleEn}
                    </span>
                    <div className="flex items-center gap-1">
                      {Array.from(new Set(project.bars.map((b) => b.chord)))
                        .slice(0, 4)
                        .map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() =>
                              updateProject((prev) => ({
                                ...prev,
                                lyrics: {
                                  ...prev.lyrics,
                                  [sec.key]: `${prev.lyrics[sec.key]}${prev.lyrics[sec.key].endsWith('\n') || !prev.lyrics[sec.key] ? '' : ' '}[${ch}] `,
                                },
                              }))
                            }
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono-data text-[10px] font-bold text-slate-700 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            +{ch}
                          </button>
                        ))}
                    </div>
                  </div>
                  <textarea
                    rows={5}
                    value={project.lyrics[sec.key]}
                    onChange={(e) =>
                      updateProject((prev) => ({
                        ...prev,
                        lyrics: {...prev.lyrics, [sec.key]: e.target.value},
                      }))
                    }
                    placeholder={isMl ? sec.placeholderMl : sec.placeholderEn}
                    className="w-full flex-1 resize-y rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
