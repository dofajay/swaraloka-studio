import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Drum,
  Guitar,
  Mic,
  MicOff,
  Music,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {CustomInstrumentProfile} from '../data/customInstruments';
import type {UiStrings} from '../data/languages';
import {
  GUITAR_CHORDS,
  KEYBOARD_NOTES,
  SCALES_AND_RAGAS,
  TUNING_PRESETS,
  findGuitarChordOrTriad,
  findNoteById,
  type ScaleDefinition,
} from '../data/musicTheory';
import {
  audioEngine,
  detectPitchAutocorrelation,
  freqToNoteDetails,
} from '../utils/audioEngine';
import {
  computeMedianBpmFromOnsets,
  identifyVocalScaleFromHistogram,
  type VocalScaleMatch,
} from '../utils/musicAnalysis';
import {speakVoiceCoach} from '../utils/voiceCoach';
import {ChordAiStudio} from './ChordAiStudio';
import {EarRhythmView} from './EarRhythmView';
import {LiveSongAnalyzer} from './LiveSongAnalyzer';
import {YouTubeVideoSection} from './YouTubeVideoSection';

interface TunerAndEarViewProps {
  strings: UiStrings;
  langCode: string;
  targetLanguageName?: string;
  requestedSubSection?: string;
  requestSeq?: number;
}

type ToolFilterTab = 'all' | 'song-analyzer' | 'tuner' | 'vocal-scale' | 'tempo' | 'chord-ai' | 'practice';
type ActiveMicMode = 'none' | 'tuner' | 'vocal-scale' | 'tempo';

interface SongChordProgression {
  id: string;
  titleMl: string;
  titleEn: string;
  feelMl: string;
  feelEn: string;
  bpm: number;
  chords: string[];
}

const CUSTOM_INST_STORAGE_KEY = 'swaraloka_custom_instruments_v1';
const NOTE_CLASS_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const SONG_CHORD_PROGRESSIONS: SongChordProgression[] = [
  {
    id: 'pop-film',
    titleMl: '1. മലയാളം ഫിലിം / പോപ്പ് 4-കോർഡ് പ്രോഗ്രഷൻ',
    titleEn: '1. Classic Film & Pop Anthem (I - V - vi - IV)',
    feelMl: 'C Major · സ-പ-ധ-മ അടിസ്ഥാനത്തിൽ നൂറുകണക്കിന് പാട്ടുകൾ വായിക്കാം',
    feelEn: 'C Major · Bright, uplifting progression used across film & pop melodies',
    bpm: 92,
    chords: ['C', 'G', 'Am', 'F'],
  },
  {
    id: 'minor-ballad',
    titleMl: '2. മെലഡി / സൂഫി ബാലഡ് പ്രോഗ്രഷൻ (Minor)',
    titleEn: '2. Soulful Melody & Sufi Ballad (vi - IV - I - V)',
    feelMl: 'A Minor · വൈകാരികവും മനോഹരവുമായ പാട്ടുകൾക്കുള്ള കോർഡ് നിര',
    feelEn: 'A Minor · Expressive, emotional minor progression',
    bpm: 84,
    chords: ['Am', 'F', 'C', 'G'],
  },
  {
    id: 'acoustic-folk',
    titleMl: '3. അക്കൗസ്റ്റിക് ഫോക്ക് & കൺട്രി ഗിറ്റാർ (G - D - Em - C)',
    titleEn: '3. Acoustic Folk & Campfire Guitar (I - V - vi - IV in G)',
    feelMl: 'G Major · ഗിറ്റാറിൽ വായിക്കാൻ ഏറ്റവും സുഖമുള്ള കോർഡ് കൂട്ടുകെട്ട്',
    feelEn: 'G Major · Warm acoustic ring with open G and D shapes',
    bpm: 96,
    chords: ['G', 'D', 'Em', 'C'],
  },
  {
    id: 'devotional-groove',
    titleMl: '4. ലളിതഗാനം / കീർത്തന അകമ്പടി (C - F - G - C)',
    titleEn: '4. Classical & Devotional Accompaniment (I - IV - V - I)',
    feelMl: 'C Major · ശുദ്ധ മേജർ സ്കെയിലിലുള്ള ലളിതഗാനങ്ങൾക്ക് അനുയോജ്യം',
    feelEn: 'C Major · Grounded, traditional 3-chord major cadence',
    bpm: 88,
    chords: ['C', 'F', 'G', 'C'],
  },
];

export const TunerAndEarView: React.FC<TunerAndEarViewProps> = ({
  strings,
  langCode,
  targetLanguageName,
  requestedSubSection,
  requestSeq,
}) => {
  const isMl = langCode === 'ml';
  const effectiveLanguage = targetLanguageName || (isMl ? 'Malayalam' : 'English');
  const [toolFilter, setToolFilter] = useState<ToolFilterTab>('all');

  useEffect(() => {
    if (
      requestedSubSection === 'song-analyzer' ||
      requestedSubSection === 'tuner' ||
      requestedSubSection === 'vocal-scale' ||
      requestedSubSection === 'tempo' ||
      requestedSubSection === 'chord-ai' ||
      requestedSubSection === 'practice'
    ) {
      setToolFilter(requestedSubSection);
    } else if (requestSeq) {
      setToolFilter('all');
    }
  }, [requestedSubSection, requestSeq]);

  // Dynamic Custom Instruments merged into Tuner Presets
  const allTuningPresets = useMemo<
    Array<{
      id: string;
      instrument: string;
      titleMl: string;
      titleEn: string;
      strings: {label: string; note: string; freq: number}[];
    }>
  >(() => {
    const base: Array<{
      id: string;
      instrument: string;
      titleMl: string;
      titleEn: string;
      strings: {label: string; note: string; freq: number}[];
    }> = TUNING_PRESETS.map((p) => ({...p}));
    try {
      const raw = localStorage.getItem(CUSTOM_INST_STORAGE_KEY);
      if (raw) {
        const customList = JSON.parse(raw) as CustomInstrumentProfile[];
        customList.forEach((ci) => {
          if (Array.isArray(ci.tuningNotes) && ci.tuningNotes.length > 0) {
            base.push({
              id: `custom-${ci.id}`,
              instrument: ci.name,
              titleMl: `${ci.nameMl} — ${ci.tuningTitleMl}`,
              titleEn: `${ci.name} — ${ci.tuningTitleEn}`,
              strings: ci.tuningNotes.map((tn) => {
                const found = findNoteById(tn.noteId);
                return {
                  label: tn.label,
                  note: tn.noteId,
                  freq: found?.freq ?? 261.63,
                };
              }),
            });
          }
        });
      }
    } catch {
      // ignore storage read errors
    }
    return base;
  }, []);

  // Shared Mic controller (ensures clean single mic stream across Tuner / Vocal Scale / Tempo)
  const [activeMicMode, setActiveMicMode] = useState<ActiveMicMode>('none');
  const [micError, setMicError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  // 1. Yousician-Style Hands-Free Multi-Instrument Tuner State
  const [selectedPresetId, setSelectedPresetId] = useState<string>(TUNING_PRESETS[0].id);
  const [manualStringLabel, setManualStringLabel] = useState<string | null>(null);
  const [autoStringLock, setAutoStringLock] = useState(true);
  const [voiceFeedbackOn, setVoiceFeedbackOn] = useState(true);
  const [tunedStrings, setTunedStrings] = useState<string[]>([]);
  const [detectedPitch, setDetectedPitch] = useState<{
    noteId: string;
    swara: string;
    cents: number;
    freq: number;
  } | null>(null);
  const [autoMatchedStringLabel, setAutoMatchedStringLabel] = useState<string | null>(null);

  const inTuneHoldFramesRef = useRef(0);
  const lastLockChimeAtRef = useRef(0);
  const tunedStringsRef = useRef<string[]>([]);
  tunedStringsRef.current = tunedStrings;

  // 2. Vocal Scale Detector State
  const [vocalHistogram, setVocalHistogram] = useState<number[]>(() => Array(12).fill(0));
  const [sungNoteTrail, setSungNoteTrail] = useState<string[]>([]);
  const [dominantPitchClass, setDominantPitchClass] = useState<number | null>(null);
  const [liveSungNote, setLiveSungNote] = useState<{noteId: string; swara: string; freq: number} | null>(
    null
  );
  const vocalStableRef = useRef<{noteId: string; frames: number}>({noteId: '', frames: 0});

  // 3. Beat / Rhythm Tempo Calculator State
  const [liveBeatFlash, setLiveBeatFlash] = useState(false);
  const [detectedTempoResult, setDetectedTempoResult] = useState<{
    bpm: number;
    feelMl: string;
    feelEn: string;
    beatsCount: number;
  } | null>(null);
  const [tapTempoResult, setTapTempoResult] = useState<{
    bpm: number;
    feelMl: string;
    feelEn: string;
    taps: number;
  } | null>(null);
  const [syncedMetronomeBpm, setSyncedMetronomeBpm] = useState<number | undefined>(undefined);
  const onsetTimestampsRef = useRef<number[]>([]);
  const tapTimestampsRef = useRef<number[]>([]);
  const rollingEnergyRef = useRef(0.02);
  const lastOnsetTimeRef = useRef(0);

  // 4. Live Scale Tracking State
  const [trackScale, setTrackScale] = useState<ScaleDefinition>(SCALES_AND_RAGAS[0]);
  const [trackedHits, setTrackedHits] = useState<boolean[]>(() =>
    SCALES_AND_RAGAS[0].semitones.map(() => false)
  );
  const [trackerCursor, setTrackerCursor] = useState<number>(0);

  // 5. Quick Song Chords State
  const [selectedSongId, setSelectedSongId] = useState(SONG_CHORD_PROGRESSIONS[0].id);
  const [isChordLooping, setIsChordLooping] = useState(false);
  const [activeChordSlot, setActiveChordSlot] = useState<number>(-1);
  const chordIntervalRef = useRef<number | null>(null);
  const chordSlotRef = useRef(0);

  const activePreset =
    allTuningPresets.find((p) => p.id === selectedPresetId) ?? allTuningPresets[0];
  const activePresetRef = useRef(activePreset);
  activePresetRef.current = activePreset;

  const manualStringRef = useRef(manualStringLabel);
  manualStringRef.current = manualStringLabel;
  const autoStringLockRef = useRef(autoStringLock);
  autoStringLockRef.current = autoStringLock;
  const voiceFeedbackRef = useRef(voiceFeedbackOn);
  voiceFeedbackRef.current = voiceFeedbackOn;

  const trackScaleRef = useRef(trackScale);
  trackScaleRef.current = trackScale;
  const trackerCursorRef = useRef(trackerCursor);
  trackerCursorRef.current = trackerCursor;

  const activeSongProg =
    SONG_CHORD_PROGRESSIONS.find((p) => p.id === selectedSongId) ?? SONG_CHORD_PROGRESSIONS[0];

  const stopAnyMic = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setActiveMicMode('none');
  }, []);

  useEffect(() => {
    return () => {
      stopAnyMic();
      if (chordIntervalRef.current) window.clearInterval(chordIntervalRef.current);
    };
  }, [stopAnyMic]);

  useEffect(() => {
    setTrackedHits(trackScale.semitones.map(() => false));
    setTrackerCursor(0);
  }, [trackScale]);

  useEffect(() => {
    if (!isChordLooping) {
      if (chordIntervalRef.current) {
        window.clearInterval(chordIntervalRef.current);
        chordIntervalRef.current = null;
      }
      setActiveChordSlot(-1);
      chordSlotRef.current = 0;
      return;
    }

    const prog = SONG_CHORD_PROGRESSIONS.find((p) => p.id === selectedSongId) ?? SONG_CHORD_PROGRESSIONS[0];
    const barMs = (60 / prog.bpm) * 2000;

    const triggerChord = () => {
      const slot = chordSlotRef.current % prog.chords.length;
      setActiveChordSlot(slot);
      const chordId = prog.chords[slot];
      const chord = findGuitarChordOrTriad(chordId);
      audioEngine.strumGuitarChord(chord.freqs);
      chordSlotRef.current += 1;
    };

    triggerChord();
    chordIntervalRef.current = window.setInterval(triggerChord, barMs);
    return () => {
      if (chordIntervalRef.current) window.clearInterval(chordIntervalRef.current);
    };
  }, [isChordLooping, selectedSongId]);

  const checkLiveScaleHit = useCallback((detectedWestern: string) => {
    const scale = trackScaleRef.current;
    const cursor = trackerCursorRef.current;
    const targetSemitone = scale.semitones[cursor];
    if (targetSemitone === undefined) return;
    const expectedNote = KEYBOARD_NOTES[targetSemitone];
    if (!expectedNote) return;

    const cleanDetected = detectedWestern.replace(/[0-9]/g, '');
    if (cleanDetected === expectedNote.western) {
      setTrackedHits((prev) => prev.map((hit, i) => (i === cursor ? true : hit)));
      if (cursor + 1 < scale.semitones.length) {
        setTrackerCursor(cursor + 1);
      }
    }
  }, []);

  const startMicForMode = async (mode: Exclude<ActiveMicMode, 'none'>) => {
    setMicError(null);
    stopAnyMic();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: mode === 'tempo',
        },
      });
      streamRef.current = stream;

      const ctx = audioEngine.getContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      source.connect(analyser);

      const buf = new Float32Array(analyser.fftSize);
      setActiveMicMode(mode);

      if (mode === 'tempo') {
        onsetTimestampsRef.current = [];
        rollingEnergyRef.current = 0.02;
        lastOnsetTimeRef.current = 0;
      }

      const loop = () => {
        analyser.getFloatTimeDomainData(buf);

        if (mode === 'tempo') {
          let sumSq = 0;
          for (let i = 0; i < buf.length; i++) {
            sumSq += buf[i] * buf[i];
          }
          const rms = Math.sqrt(sumSq / buf.length);
          const now = performance.now();
          const threshold = Math.max(0.038, rollingEnergyRef.current * 1.9);

          if (rms > threshold && now - lastOnsetTimeRef.current > 220) {
            lastOnsetTimeRef.current = now;
            setLiveBeatFlash(true);
            window.setTimeout(() => setLiveBeatFlash(false), 120);

            const recent = onsetTimestampsRef.current.filter((t) => now - t < 12000);
            recent.push(now);
            onsetTimestampsRef.current = recent;

            const bpmStats = computeMedianBpmFromOnsets(recent);
            if (bpmStats) {
              setDetectedTempoResult({
                ...bpmStats,
                beatsCount: recent.length,
              });
            } else {
              setDetectedTempoResult({
                bpm: 0,
                feelMl: `ബീറ്റ് പിടിച്ചെടുത്തു (${recent.length}/3)... തുടരൂ`,
                feelEn: `Capturing beats (${recent.length}/3)... keep clapping or drumming`,
                beatsCount: recent.length,
              });
            }
          }
          // Smooth rolling baseline energy slowly
          rollingEnergyRef.current = rollingEnergyRef.current * 0.92 + rms * 0.08;
        } else {
          const freq = detectPitchAutocorrelation(buf, ctx.sampleRate);
          if (freq) {
            const details = freqToNoteDetails(freq);
            if (mode === 'tuner') {
              setDetectedPitch(details);
              checkLiveScaleHit(details.noteId);

              const preset = activePresetRef.current;
              let targetStr: {label: string; note: string; freq: number} | null = null;
              if (manualStringRef.current) {
                targetStr = preset.strings.find((s) => s.label === manualStringRef.current) ?? null;
              } else if (autoStringLockRef.current && preset.id !== 'flute-chromatic') {
                // Find closest string by pitch cents
                let bestDist = Infinity;
                for (const s of preset.strings) {
                  const dist = Math.abs(1200 * Math.log2(freq / s.freq));
                  if (dist < bestDist) {
                    bestDist = dist;
                    targetStr = s;
                  }
                }
                if (targetStr && bestDist <= 450) {
                  setAutoMatchedStringLabel(targetStr.label);
                } else {
                  targetStr = null;
                }
              }

              const cents = targetStr
                ? Math.round(1200 * Math.log2(freq / targetStr.freq))
                : details.cents;

              if (Math.abs(cents) <= 6) {
                inTuneHoldFramesRef.current += 1;
                if (inTuneHoldFramesRef.current >= 16) {
                  const now = Date.now();
                  if (now - lastLockChimeAtRef.current > 1800) {
                    lastLockChimeAtRef.current = now;
                    audioEngine.playInTuneChime();
                    if (voiceFeedbackRef.current) {
                      void speakVoiceCoach(
                        isMl ? 'കൃത്യം! ഇൻ ട്യൂൺ' : 'In tune',
                        langCode,
                        'Brief crisp tuner confirmation'
                      ).catch(() => {});
                    }
                  }
                  if (targetStr && !tunedStringsRef.current.includes(targetStr.label)) {
                    setTunedStrings((prev) =>
                      prev.includes(targetStr!.label) ? prev : [...prev, targetStr!.label]
                    );
                  }
                  inTuneHoldFramesRef.current = 0;
                }
              } else {
                inTuneHoldFramesRef.current = 0;
              }
            } else if (mode === 'vocal-scale') {
              setLiveSungNote({noteId: details.noteId, swara: details.swara, freq: details.freq});
              if (vocalStableRef.current.noteId === details.noteId) {
                vocalStableRef.current.frames += 1;
              } else {
                vocalStableRef.current = {noteId: details.noteId, frames: 1};
              }

              // Record pitch once sustained >= 4 frames (~65ms) to filter vibrato/breath glitches
              if (vocalStableRef.current.frames === 4 || vocalStableRef.current.frames % 12 === 0) {
                const cleanPcName = details.noteId.replace(/[0-9-]/g, '');
                const pcIdx = NOTE_CLASS_NAMES.indexOf(cleanPcName);
                if (pcIdx !== -1) {
                  setVocalHistogram((prev) => {
                    const next = [...prev];
                    next[pcIdx] += 1;
                    return next;
                  });
                  setDominantPitchClass((prevDominant) => prevDominant ?? pcIdx);
                }
                if (vocalStableRef.current.frames === 4) {
                  setSungNoteTrail((prev) => {
                    if (prev[prev.length - 1] === details.noteId) return prev;
                    return [...prev.slice(-11), details.noteId];
                  });
                }
              }
            }
          }
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      loop();
    } catch (err) {
      setMicError(
        err instanceof Error
          ? err.message
          : 'Microphone permission is required for live audio detection.'
      );
      stopAnyMic();
    }
  };

  // Compute Tuner Display Math
  const resolvedTargetLabel = manualStringLabel ?? (autoStringLock ? autoMatchedStringLabel : null);
  const resolvedTargetString =
    activePreset.strings.find((s) => s.label === resolvedTargetLabel) ?? null;

  let displayCents = detectedPitch?.cents ?? 0;
  if (detectedPitch && resolvedTargetString && activePreset.id !== 'flute-chromatic') {
    displayCents = Math.round(1200 * Math.log2(detectedPitch.freq / resolvedTargetString.freq));
  }
  const clampedCents = Math.max(-50, Math.min(50, displayCents));
  const isInTune = detectedPitch !== null && Math.abs(displayCents) <= 6;

  // Compute Vocal Scale Matches
  const vocalScaleMatches: VocalScaleMatch[] = useMemo(
    () => identifyVocalScaleFromHistogram(vocalHistogram, dominantPitchClass),
    [vocalHistogram, dominantPitchClass]
  );

  // Manual Tap Tempo Handler
  const handleManualTapTempo = () => {
    const now = performance.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 4000);
    recent.push(now);
    tapTimestampsRef.current = recent;

    const result = computeMedianBpmFromOnsets(recent);
    if (result) {
      setTapTempoResult({...result, taps: recent.length});
    } else {
      setTapTempoResult({
        bpm: 0,
        feelMl: `തുടർന്ന് ടാപ്പ് ചെയ്യൂ (${recent.length}/3)...`,
        feelEn: `Keep tapping (${recent.length}/3)...`,
        taps: recent.length,
      });
    }
  };

  const scaleCompletedCount = trackedHits.filter(Boolean).length;

  // Needle angle for Yousician arc gauge (-65deg to +65deg)
  const needleAngleDeg = (clampedCents / 50) * 65;

  const showSection = (tab: Exclude<ToolFilterTab, 'all'>) =>
    toolFilter === 'all' || toolFilter === tab;

  return (
    <div className="space-y-8">
      {/* QUICK TOOL NAVIGATION STRIP */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-3 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
        {(
          [
            {id: 'all', labelMl: 'എല്ലാം (All Tools)', labelEn: 'All Studio Tools'},
            {id: 'song-analyzer', labelMl: '00. ലൈവ് പാട്ട് & കോർഡ്സ്', labelEn: '00. Live Song & Chords'},
            {id: 'tuner', labelMl: '01. Yousician ട്യൂണർ', labelEn: '01. Yousician Tuner'},
            {id: 'vocal-scale', labelMl: '02. വോയിസ് Scale കണ്ടെത്തൂ', labelEn: '02. Vocal Scale Finder'},
            {id: 'tempo', labelMl: '03. താളം Tempo (BPM)', labelEn: '03. Beat Tempo Analyzer'},
            {id: 'chord-ai', labelMl: '04. Chord AI (YouTube)', labelEn: '04. Chord AI (YouTube)'},
            {id: 'practice', labelMl: '05. സ്കെയിൽ & മെട്രോനോം', labelEn: '05. Scales & Metronome'},
          ] as {id: ToolFilterTab; labelMl: string; labelEn: string}[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setToolFilter(tab.id)}
            className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              toolFilter === tab.id
                ? 'border-amber-700 bg-amber-700 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {isMl ? tab.labelMl : tab.labelEn}
          </button>
        ))}
      </div>

      {micError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
        >
          {micError}
        </div>
      )}

      {/* 00. LIVE SONG / INSTRUMENT CHORDS, RAGA, TALA & ALL INSTRUMENT POSITIONS */}
      {showSection('song-analyzer') && (
        <LiveSongAnalyzer langCode={langCode} targetLanguageName={effectiveLanguage} />
      )}

      {/* 1. YOUSICIAN-STYLE HANDS-FREE MULTI-INSTRUMENT TUNER */}
      {showSection('tuner') && (
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-700 text-white shrink-0">
                <Guitar className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {isMl
                    ? 'Yousician-സ്റ്റൈൽ ലൈവ് ഇൻസ്ട്രുമെന്റ് ട്യൂണർ (എല്ലാ വാദ്യങ്ങൾക്കും)'
                    : 'Yousician-Style Hands-Free Multi-Instrument Tuner'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isMl
                    ? 'കയ്യിലുള്ള ഗിറ്റാർ, യുകുലേലെ, ബാസ്, വയലിൻ, ഫ്ലൂട്ട് എന്നിവ വായിച്ചു കേൾപ്പിക്കൂ — കമ്പി തനിയെ ലോക്ക് ചെയ്ത് മുറുക്കണോ അയയ്ക്കണോ എന്ന് പറഞ്ഞുതരും'
                    : 'Play any instrument string or note live — hands-free auto string-lock shows Tighten/Loosen arrows and chimes when tuned'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVoiceFeedbackOn((v) => !v)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  voiceFeedbackOn
                    ? 'border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200'
                    : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {voiceFeedbackOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>{isMl ? 'ട്യൂൺ വോയിസ്' : 'Voice Lock'}</span>
              </button>

              <button
                type="button"
                onClick={
                  activeMicMode === 'tuner' ? stopAnyMic : () => void startMicForMode('tuner')
                }
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
                  activeMicMode === 'tuner'
                    ? 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700'
                    : 'bg-amber-700 hover:bg-amber-800'
                }`}
              >
                {activeMicMode === 'tuner' ? (
                  <>
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                    <span>{isMl ? 'ട്യൂണർ മൈക്ക് നിർത്തൂ' : 'Stop Tuner Mic'}</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>{isMl ? 'ഹാൻഡ്സ്-ഫ്രീ ട്യൂണർ തുടങ്ങൂ' : 'Start Hands-Free Tuner'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Instrument Presets Bar */}
          <div className="flex flex-wrap gap-2">
            {allTuningPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSelectedPresetId(preset.id);
                  setManualStringLabel(null);
                  setAutoMatchedStringLabel(null);
                  setTunedStrings([]);
                }}
                className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedPresetId === preset.id
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-amber-500 dark:bg-amber-600'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {preset.instrument}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Yousician Arc Gauge & Big Directional Guidance */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800/70 space-y-4 lg:col-span-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {resolvedTargetString
                      ? isMl
                        ? `ലോക്ക് ചെയ്ത കമ്പി: ${resolvedTargetString.label}`
                        : `Locked String: ${resolvedTargetString.label}`
                      : activePreset.id === 'flute-chromatic'
                        ? isMl
                          ? 'ഓട്ടോ ക്രോമാറ്റിക് നോട്ട്'
                          : 'Universal Chromatic Note'
                        : isMl
                          ? 'കമ്പി വായിക്കൂ — ഓട്ടോ ലോക്ക് ആകും'
                          : 'Pluck any string to auto-lock'}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className="font-display text-4xl font-bold text-slate-950 dark:text-white">
                      {detectedPitch ? detectedPitch.noteId : resolvedTargetString?.note ?? '--'}
                    </span>
                    <span className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                      {detectedPitch ? `Swara ${detectedPitch.swara}` : ''}
                    </span>
                  </div>
                </div>

                <div className="text-right font-mono-data">
                  <div className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {detectedPitch ? `${detectedPitch.freq} Hz` : '0.0 Hz'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {detectedPitch
                      ? `${displayCents > 0 ? `+${displayCents}` : displayCents} cents`
                      : activeMicMode === 'tuner'
                        ? isMl
                          ? 'ശബ്ദം കേൾക്കുന്നു...'
                          : 'Listening...'
                        : isMl
                          ? 'മൈക്ക് ഓഫ്'
                          : 'Mic Off'}
                  </div>
                </div>
              </div>

              {/* Yousician Semi-Circular Arc Needle Gauge */}
              <div className="flex flex-col items-center justify-center py-1">
                <svg viewBox="0 0 220 120" className="h-32 w-60 text-slate-700 dark:text-slate-300">
                  {/* Outer flat -> sharp track */}
                  <path
                    d="M 24 105 A 86 86 0 0 1 196 105"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={0.18}
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  {/* Center In-Tune Green Sweet Spot */}
                  <path
                    d="M 97 20 A 86 86 0 0 1 123 20"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="13"
                    strokeLinecap="round"
                  />
                  {/* Center Tick */}
                  <line x1="110" y1="10" x2="110" y2="30" stroke="#10b981" strokeWidth="3" />
                  {/* Dynamic Needle */}
                  <g transform={`rotate(${detectedPitch ? needleAngleDeg : 0} 110 105)`}>
                    <line
                      x1="110"
                      y1="105"
                      x2="110"
                      y2="25"
                      stroke={isInTune ? '#10b981' : '#d97706'}
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <circle cx="110" cy="105" r="7" fill={isInTune ? '#10b981' : '#0f172a'} />
                  </g>
                  <text x="18" y="118" className="fill-slate-500 text-[10px] font-bold">
                    FLAT (-50)
                  </text>
                  <text x="102" y="118" className="fill-emerald-600 text-[10px] font-bold">
                    0
                  </text>
                  <text x="155" y="118" className="fill-slate-500 text-[10px] font-bold">
                    SHARP (+50)
                  </text>
                </svg>
              </div>

              {/* Big Directional Guidance Banner */}
              <div
                className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold ${
                  !detectedPitch
                    ? 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    : isInTune
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : displayCents < 0
                        ? 'border-amber-400 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200'
                        : 'border-sky-400 bg-sky-100 text-sky-950 dark:border-sky-700 dark:bg-sky-950/70 dark:text-sky-200'
                }`}
              >
                {!detectedPitch ? (
                  <span>
                    {isMl ? 'കമ്പി മീട്ടുകയോ നോട്ട് വായിക്കുകയോ ചെയ്യൂ' : 'Pluck a string or play a note'}
                  </span>
                ) : isInTune ? (
                  <>
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    <span>{isMl ? 'കൃത്യം! IN TUNE ✓' : 'IN TUNE ✓ Hold steady!'}</span>
                  </>
                ) : displayCents < 0 ? (
                  <>
                    <ArrowUp className="h-5 w-5" aria-hidden="true" />
                    <span>
                      {isMl
                        ? `കമ്പി മുറുക്കുക / Tighten Peg (${Math.abs(displayCents)}¢ താഴെ)`
                        : `TIGHTEN PEG / TUNE UP (${Math.abs(displayCents)}¢ flat)`}
                    </span>
                  </>
                ) : (
                  <>
                    <ArrowDown className="h-5 w-5" aria-hidden="true" />
                    <span>
                      {isMl
                        ? `കമ്പി അയയ്ക്കുക / Loosen Peg (+${displayCents}¢ മുകളിൽ)`
                        : `LOOSEN PEG / TUNE DOWN (+${displayCents}¢ sharp)`}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAutoStringLock(true);
                    setManualStringLabel(null);
                  }}
                  className={`font-semibold underline ${
                    autoStringLock && !manualStringLabel
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {manualStringLabel
                    ? isMl
                      ? 'ഓട്ടോ സ്ട്രിംഗ് ലോക്കിലേക്ക് മാറുക'
                      : 'Switch back to Auto String-Lock'
                    : isMl
                      ? 'ഹാൻഡ്സ്-ഫ്രീ ഓട്ടോ സ്ട്രിംഗ് ലോക്ക് സജീവമാണ്'
                      : 'Hands-Free Auto String-Lock Active'}
                </button>

                {tunedStrings.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTunedStrings([])}
                    className="text-slate-500 underline hover:text-slate-800 dark:text-slate-400"
                  >
                    {isMl ? 'റീസെറ്റ് (✓)' : 'Reset ✓'}
                  </button>
                )}
              </div>
            </div>

            {/* Right: Yousician Visual Tuning Pegs & Reference Tone Grid */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {isMl ? activePreset.titleMl : activePreset.titleEn}
                </div>
                <span className="font-mono-data text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {tunedStrings.length} / {activePreset.strings.length}{' '}
                  {isMl ? 'ട്യൂൺ ചെയ്തു ✓' : 'Tuned ✓'}
                </span>
              </div>

              {/* Visual Tuning Headstock Peg Layout */}
              <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white dark:border-slate-700 dark:bg-slate-950 space-y-3">
                <div className="text-[11px] font-semibold text-amber-300">
                  {isMl
                    ? 'കമ്പികൾ (Tap ചെയ്ത് റഫറൻസ് ശബ്ദം കേൾക്കാം അല്ലെങ്കിൽ നേരിട്ട് വായിക്കാം):'
                    : 'Interactive Instrument Pegs (Tap peg to hear pitch & manual lock, or just pluck live):'}
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {activePreset.strings.map((s) => {
                    const isLocked = resolvedTargetLabel === s.label;
                    const isDone = tunedStrings.includes(s.label);
                    return (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => {
                          setManualStringLabel(s.label);
                          audioEngine.playNote(
                            s.freq,
                            activePreset.instrument.includes('Violin') ||
                              activePreset.instrument.includes('Mandolin')
                              ? 'violin'
                              : activePreset.instrument.includes('Flute')
                                ? 'flute'
                                : 'guitar',
                            1.5
                          );
                        }}
                        className={`flex min-h-[68px] items-center justify-between rounded-xl border p-3 text-left transition-all ${
                          isDone
                            ? 'border-emerald-500 bg-emerald-900/50 text-emerald-100'
                            : isLocked
                              ? 'border-amber-400 bg-amber-600/30 text-white ring-2 ring-amber-400/60'
                              : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-amber-400'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-bold">
                            <span>{s.label}</span>
                            {isDone && (
                              <CheckCircle2
                                className="h-4 w-4 text-emerald-400 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="mt-0.5 font-mono-data text-xs text-slate-300">
                            {s.note} · {s.freq} Hz
                          </div>
                        </div>
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-700/80 text-amber-300 shrink-0">
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. LIVE VOCAL SCALE & RAGA AUTO-DETECTOR + TEMPO / BEAT CALCULATOR */}
      {(showSection('vocal-scale') || showSection('tempo')) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Vocal Scale Detector */}
          {showSection('vocal-scale') && (
            <section
              className={`rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5 ${
                toolFilter === 'vocal-scale' ? 'lg:col-span-12' : 'lg:col-span-6'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-700 text-white shrink-0">
                    <Music className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {isMl
                        ? 'വോയിസ് Scale & രാഗം ഡിറ്റക്ടർ (Vocal Scale Finder)'
                        : 'Live Vocal Scale & Raga Finder'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isMl
                        ? 'നിങ്ങൾ പാടുമ്പോൾ അത് ഏത് സ്കെയിൽ / രാഗം ആണെന്നും ചേരുന്ന കോർഡുകൾ ഏതെന്നും തത്സമയം കണ്ടുപിടിക്കും'
                        : 'Sing 4–6 notes or a phrase into the mic — detects your singing key, scale/raga, and matching chords'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVocalHistogram(Array(12).fill(0));
                      setSungNoteTrail([]);
                      setDominantPitchClass(null);
                      setLiveSungNote(null);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isMl ? 'പുതുക്കൂ' : 'Clear'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={
                      activeMicMode === 'vocal-scale'
                        ? stopAnyMic
                        : () => void startMicForMode('vocal-scale')
                    }
                    className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors ${
                      activeMicMode === 'vocal-scale'
                        ? 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700'
                        : 'bg-amber-700 hover:bg-amber-800'
                    }`}
                  >
                    {activeMicMode === 'vocal-scale' ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" />
                        <span>{isMl ? 'നിർത്തൂ' : 'Stop'}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" />
                        <span>{isMl ? 'പാടി നോക്കൂ' : 'Listen Voice'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Live Sung Pitch & Note Trail */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/70">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isMl ? 'ഇപ്പോൾ പാടിയ സ്വരം:' : 'Live Sung Pitch:'}
                  </div>
                  <div className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    {liveSungNote
                      ? `${liveSungNote.noteId} (${liveSungNote.swara}) · ${liveSungNote.freq} Hz`
                      : activeMicMode === 'vocal-scale'
                        ? isMl
                          ? 'പാടൂ...'
                          : 'Sing a phrase...'
                        : '--'}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {sungNoteTrail.length === 0 ? (
                    <span className="text-xs text-slate-400">
                      {isMl ? 'സ്വരങ്ങൾ ഇവിടെ തെളിയും' : 'Sung notes appear here'}
                    </span>
                  ) : (
                    sungNoteTrail.map((n, idx) => (
                      <span
                        key={`${n}-${idx}`}
                        className="rounded-md bg-amber-100 px-2 py-0.5 font-mono-data text-[11px] font-bold text-amber-900 dark:bg-amber-950/80 dark:text-amber-200"
                      >
                        {n}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Top Scale Matches */}
              {vocalScaleMatches.length > 0 ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-4 dark:border-emerald-800 dark:bg-emerald-950/40 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        <span>{isMl ? 'ഏറ്റവും സാധ്യതയുള്ള Scale / രാഗം:' : 'Top Detected Scale / Raga:'}</span>
                      </span>
                      <span className="font-mono-data text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        {vocalScaleMatches[0].confidence}% Match
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-lg font-bold text-slate-950 dark:text-white">
                          {isMl ? vocalScaleMatches[0].scaleNameMl : vocalScaleMatches[0].scaleNameEn}
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          {isMl ? 'റൂട്ട് നോട്ട് (Root / ആധാര ശ്രുതി):' : 'Root Note (Shruti):'}{' '}
                          <span className="font-mono-data">{vocalScaleMatches[0].root}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const top = vocalScaleMatches[0];
                          const msg = isMl
                            ? `റൂട്ട് നോട്ട് ${top.root} ആണ്. സ്കെയിൽ ${top.scaleNameMl}. ചേരുന്ന കോർഡുകൾ ${top.compatibleChords.join(', ')}.`
                            : `Root note is ${top.root}. Detected scale is ${top.scaleNameEn}. Matching chords are ${top.compatibleChords.join(', ')}.`;
                          void speakVoiceCoach(
                            msg,
                            langCode,
                            `Clear music coach speaking in ${effectiveLanguage}`
                          ).catch(() => {});
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>{isMl ? 'റൂട്ട് കേൾക്കൂ' : 'Speak Root'}</span>
                      </button>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      <strong>{isMl ? 'സ്വരങ്ങൾ:' : 'Scale Notes:'}</strong>{' '}
                      <span className="font-mono-data">{vocalScaleMatches[0].notes.join(' · ')}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {isMl ? 'ചേരുന്ന കോർഡുകൾ:' : 'Matching Chords:'}
                      </span>
                      {vocalScaleMatches[0].compatibleChords.map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => audioEngine.strumGuitarChord(findGuitarChordOrTriad(ch).freqs)}
                          className="rounded-lg border border-emerald-400 bg-white px-2.5 py-1 font-mono-data text-xs font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-200"
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>

                  {vocalScaleMatches.slice(1).length > 0 && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {vocalScaleMatches.slice(1).map((alt) => (
                        <div
                          key={alt.scaleNameEn}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                        >
                          <div className="flex justify-between font-bold text-slate-800 dark:text-slate-200">
                            <span>{alt.root} Scale</span>
                            <span className="font-mono-data text-amber-700 dark:text-amber-300">
                              {alt.confidence}%
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                            {isMl ? alt.scaleNameMl : alt.scaleNameEn}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-400">
                  {isMl
                    ? '"പാടി നോക്കൂ" ബട്ടൺ അമർത്തി സ-രി-ഗ-മ എന്നോ ഇഷ്ടമുള്ള പാട്ടിന്റെ വരികളോ പാടുക. കുറഞ്ഞത് 4 സ്വരങ്ങൾ കേട്ടാൽ ഉടൻ കൃത്യമായ സ്കെയിലും കോർഡുകളും പറഞ്ഞുതരും.'
                    : 'Click "Listen Voice" and sing a phrase or scale notes — after 4+ notes, the closest Western/Carnatic/Hindustani scale and matching guitar chords appear here.'}
                </div>
              )}
            </section>
          )}

          {/* Live Beat / Rhythm Tempo Calculator */}
          {showSection('tempo') && (
            <section
              className={`rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5 ${
                toolFilter === 'tempo' ? 'lg:col-span-12' : 'lg:col-span-6'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-amber-700 shrink-0">
                    <Drum className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {isMl
                        ? 'താളം Tempo & BPM കാൽക്കുലേറ്റർ (Beat Analyzer)'
                        : 'Live Tala / Beat Tempo & BPM Analyzer'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isMl
                        ? 'കൈകൊട്ടുകയോ താളം പിടിക്കുകയോ തബല/ഡ്രംസ് വായിക്കുകയോ ചെയ്താൽ ടെമ്പോ (BPM) അളന്നു തരും'
                        : 'Clap, drum, or tap a rhythm — measures exact BPM from live mic beats or touch taps'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={
                    activeMicMode === 'tempo' ? stopAnyMic : () => void startMicForMode('tempo')
                  }
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors ${
                    activeMicMode === 'tempo'
                      ? 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700'
                      : 'bg-amber-700 hover:bg-amber-800'
                  }`}
                >
                  {activeMicMode === 'tempo' ? (
                    <>
                      <MicOff className="h-3.5 w-3.5" />
                      <span>{isMl ? 'മൈക്ക് നിർത്തൂ' : 'Stop Beat Mic'}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" />
                      <span>{isMl ? 'ലൈവ് താളം അളക്കൂ' : 'Listen Live Beat'}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Live Mic Beat Box */}
                <div
                  className={`rounded-xl border p-4 transition-colors space-y-2.5 ${
                    liveBeatFlash
                      ? 'border-amber-600 bg-amber-100 dark:border-amber-400 dark:bg-amber-950/70'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span>{isMl ? 'മൈക്ക് താളം (Mic Claps/Drums)' : 'Live Mic Beat BPM'}</span>
                    <Timer
                      className={`h-4 w-4 ${liveBeatFlash ? 'text-amber-700 scale-125' : 'text-slate-400'}`}
                    />
                  </div>
                  <div className="font-display text-4xl font-bold text-slate-950 dark:text-white">
                    {detectedTempoResult && detectedTempoResult.bpm > 0
                      ? `${detectedTempoResult.bpm} BPM`
                      : '-- BPM'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    {detectedTempoResult
                      ? isMl
                        ? detectedTempoResult.feelMl
                        : detectedTempoResult.feelEn
                      : isMl
                        ? 'ലൈവ് മൈക്ക് ഓൺ ചെയ്ത് കൈകൊട്ടൂ'
                        : 'Start Beat Mic and clap steadily'}
                  </div>
                  {detectedTempoResult && detectedTempoResult.bpm > 0 && (
                    <button
                      type="button"
                      onClick={() => setSyncedMetronomeBpm(detectedTempoResult.bpm)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-700"
                    >
                      <span>{isMl ? 'മെട്രോനോമിലേക്ക് മാറ്റൂ' : 'Sync to Metronome'}</span>
                    </button>
                  )}
                </div>

                {/* Manual Tap Pad Box */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/70 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span>{isMl ? 'കൈകൊണ്ട് തട്ടി അളക്കാം (Tap Pad)' : 'Tap Tempo Pad'}</span>
                    {tapTempoResult && (
                      <button
                        type="button"
                        onClick={() => {
                          tapTimestampsRef.current = [];
                          setTapTempoResult(null);
                        }}
                        className="text-[11px] underline text-slate-500"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="font-display text-4xl font-bold text-amber-800 dark:text-amber-300">
                    {tapTempoResult && tapTempoResult.bpm > 0
                      ? `${tapTempoResult.bpm} BPM`
                      : '-- BPM'}
                  </div>

                  <button
                    type="button"
                    onClick={handleManualTapTempo}
                    className="w-full min-h-[48px] rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-bold text-white active:scale-95 hover:bg-amber-800 transition-transform"
                  >
                    {isMl ? 'താളം ഇവിടെ തട്ടുക (TAP BEAT)' : 'TAP BEAT HERE'}
                  </button>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                    <span>
                      {tapTempoResult
                        ? isMl
                          ? tapTempoResult.feelMl
                          : tapTempoResult.feelEn
                        : isMl
                          ? 'പാട്ടിനൊപ്പം 4 തവണ തട്ടൂ'
                          : 'Tap 4+ times with the song'}
                    </span>
                    {tapTempoResult && tapTempoResult.bpm > 0 && (
                      <button
                        type="button"
                        onClick={() => setSyncedMetronomeBpm(tapTempoResult.bpm)}
                        className="font-semibold text-amber-700 underline dark:text-amber-300 shrink-0"
                      >
                        {isMl ? 'മെട്രോനോം സെറ്റ് ചെയ്യൂ' : 'Apply BPM'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* 3. CHORD AI — YOUTUBE SONG CHORD PLAYER & REAL-TIME CHORD DETECTOR */}
      {showSection('chord-ai') && <ChordAiStudio langCode={langCode} />}

      {/* 4. LIVE SCALE TRACKING, SONG CHORDS, METRONOME & EAR TRAINING */}
      {showSection('practice') && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Activity className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {isMl
                      ? 'ലൈവ് സ്കെയിൽ ട്രാക്കിംഗ് (Live Scale & Raga Tracking)'
                      : 'Live Scale & Raga Pitch Tracker'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isMl
                      ? 'മുകളിലെ ട്യൂണർ മൈക്ക് ഓൺ ആക്കി ഗിറ്റാർ/വയലിൻ/ഫ്ലൂട്ട് വായിക്കുകയോ പാടുകയോ ചെയ്യൂ — ഓരോ സ്വരവും തത്സമയം ട്രാക്ക് ചെയ്യപ്പെടും'
                      : 'Enable Hands-Free Tuner Mic above and sing or play each note in order — SwaraLoka tracks your scale accuracy step by step'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Scale to track"
                  value={trackScale.id}
                  onChange={(e) => {
                    const found = SCALES_AND_RAGAS.find((s) => s.id === e.target.value);
                    if (found) setTrackScale(found);
                  }}
                  className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {SCALES_AND_RAGAS.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      [{sc.tradition}] {sc.name} ({sc.carnaticName})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setTrackedHits(trackScale.semitones.map(() => false));
                    setTrackerCursor(0);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isMl ? 'റീസെറ്റ്' : 'Reset Track'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 dark:text-slate-300">
                {isMl ? 'അടുത്തതായി പാടേണ്ട / വായിക്കേണ്ട സ്വരം:' : 'Next Target Note:'}{' '}
                <strong className="font-mono-data text-amber-800 dark:text-amber-300">
                  {KEYBOARD_NOTES[trackScale.semitones[trackerCursor]]?.western ?? 'Done'} (
                  {KEYBOARD_NOTES[trackScale.semitones[trackerCursor]]?.swaraMl ?? '✓'})
                </strong>
              </span>
              <span className="font-mono-data font-bold text-slate-900 dark:text-slate-100">
                {scaleCompletedCount} / {trackScale.semitones.length} {isMl ? 'പൂർത്തിയായി' : 'Tracked'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {trackScale.semitones.map((semi, idx) => {
                const note = KEYBOARD_NOTES[semi] ?? KEYBOARD_NOTES[0];
                const isHit = trackedHits[idx];
                const isTarget = idx === trackerCursor && !isHit;
                return (
                  <button
                    key={`${semi}-${idx}`}
                    type="button"
                    onClick={() => {
                      audioEngine.playNote(note.freq, 'piano', 0.6);
                      checkLiveScaleHit(note.id);
                    }}
                    className={`flex min-h-[68px] flex-col items-center justify-center rounded-xl border p-2 text-center transition-colors ${
                      isHit
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : isTarget
                          ? 'border-amber-600 bg-amber-50 text-slate-950 dark:border-amber-400 dark:bg-amber-950/60 dark:text-amber-100'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <span className="font-mono-data text-sm font-bold">{note.western}</span>
                    <span className="text-xs font-semibold">
                      {note.swara} · {note.swaraMl}
                    </span>
                    <span className="mt-0.5 text-[10px]">
                      {isHit ? '✓ Hit' : isTarget ? 'Target' : 'Wait'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Guitar className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {isMl
                      ? 'ക്വിക്ക് സോങ് കോർഡ് ലൂപ്പ് (Quick Chord Loops)'
                      : 'Quick Song Chord Progression Loops'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isMl
                      ? 'പാട്ടുകൾക്ക് ഒപ്പം വായിക്കാനുള്ള പ്രശസ്ത 4-ബാർ കോർഡ് നിരകൾ തത്സമയം കേട്ടു പഠിക്കൂ'
                      : 'Practice strumming along with classic 4-bar chord progressions'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsChordLooping((v) => !v)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
                  isChordLooping
                    ? 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700'
                    : 'bg-amber-700 hover:bg-amber-800'
                }`}
              >
                {isChordLooping ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>
                  {isChordLooping
                    ? isMl
                      ? 'നിർത്തൂ'
                      : 'Stop Song Chords'
                    : isMl
                      ? 'കോർഡ് ലൂപ്പ് പ്ലേ ചെയ്യൂ'
                      : 'Play Song Progression'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SONG_CHORD_PROGRESSIONS.map((prog) => (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => setSelectedSongId(prog.id)}
                  className={`min-h-[82px] rounded-xl border p-3.5 text-left transition-colors ${
                    selectedSongId === prog.id
                      ? 'border-amber-700 bg-amber-50 text-slate-950 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-100'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="font-mono-data text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    {prog.chords.join('  →  ')} · {prog.bpm} BPM
                  </div>
                  <div className="mt-1 text-xs font-bold leading-snug">
                    {isMl ? prog.titleMl : prog.titleEn}
                  </div>
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70 space-y-3">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {isMl ? activeSongProg.feelMl : activeSongProg.feelEn}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {activeSongProg.chords.map((cId, idx) => {
                  const chord =
                    GUITAR_CHORDS.find((c) => c.id === cId) ?? findGuitarChordOrTriad(cId);
                  const isActive = activeChordSlot === idx;
                  return (
                    <button
                      key={`${cId}-${idx}`}
                      type="button"
                      onClick={() => audioEngine.strumGuitarChord(chord.freqs)}
                      className={`min-h-[76px] rounded-xl border p-3 text-left transition-colors ${
                        isActive
                          ? 'border-amber-600 bg-amber-600 text-white'
                          : 'border-slate-200 bg-white text-slate-900 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <div className="text-[11px] opacity-75">Bar {idx + 1}</div>
                      <div className="text-lg font-bold">{chord.name}</div>
                      <div className="font-mono-data text-[11px] opacity-80">
                        {chord.notes.join(' · ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <EarRhythmView strings={strings} externalBpm={syncedMetronomeBpm} />
        </>
      )}

      {/* 5. YOUTUBE LEARNING VIDEOS */}
      {toolFilter === 'all' && (
        <YouTubeVideoSection
          query={
            isMl
              ? 'guitar tuning ear training chords malayalam OR english tutorial'
              : 'guitar tuning ear training song chords scale practice tutorial'
          }
          titleMl="ട്യൂണിംഗ്, ഇയർ ട്രെയിനിംഗ്, സോങ് കോർഡ്സ് & സ്കെയിൽ — YouTube വീഡിയോകൾ"
          titleEn="Guitar Tuning, Ear Training, Song Chords & Scale Tracking — YouTube Videos"
          langCode={langCode}
          quickQueries={[
            {
              label: isMl ? 'ഗിറ്റാർ & വയലിൻ ട്യൂണിംഗ്' : 'Guitar & Violin Tuning',
              query: `how to tune guitar violin ${isMl ? 'malayalam OR english' : 'for beginners'} tutorial`,
            },
            {
              label: isMl ? 'ഇയർ ട്രെയിനിംഗ് (Ear Training)' : 'Ear Training',
              query: 'music ear training swaras intervals beginners tutorial',
            },
            {
              label: isMl ? 'സോങ് കോർഡ്സ് (Song Chords)' : 'Song Chords',
              query: `guitar piano 4 chord songs beginner ${isMl ? 'malayalam' : 'tutorial'}`,
            },
            {
              label: isMl ? 'സ്കെയിൽ & ഫ്രെറ്റ്ബോർഡ്' : 'Scales & Fretboard',
              query: `guitar scale practice fretboard tracking ${trackScale.name} tutorial`,
            },
          ]}
        />
      )}
    </div>
  );
};
