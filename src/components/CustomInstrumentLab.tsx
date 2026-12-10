import React, {useEffect, useRef, useState} from 'react';
import {
  BookOpen,
  Drum,
  Loader2,
  Music2,
  Play,
  Sliders,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  KEYBOARD_NOTES,
  SCALES_AND_RAGAS,
  findNoteById,
  getNoteInfoFromMidi,
  type ScaleDefinition,
  type VideoFrameStep,
  type VideoInstrumentKind,
} from '../data/musicTheory';
import type {CustomInstrumentProfile} from '../data/customInstruments';
import {audioEngine} from '../utils/audioEngine';
import {speakVoiceCoach, stopVoiceCoach} from '../utils/voiceCoach';
import {InteractiveVideoPlayer} from './InteractiveVideoPlayer';
import {NotationStaffView} from './NotationStaffView';
import {PianoKeyboard} from './PianoKeyboard';
import {YouTubeVideoSection} from './YouTubeVideoSection';

interface CustomInstrumentLabProps {
  profile: CustomInstrumentProfile;
  langCode: string;
  showVideoClass: boolean;
  onRemove: (id: string) => void;
}

export const CustomInstrumentLab: React.FC<CustomInstrumentLabProps> = ({
  profile,
  langCode,
  showVideoClass,
  onRemove,
}) => {
  const isMl = langCode === 'ml';
  const [selectedScale, setSelectedScale] = useState<ScaleDefinition>(
    () => SCALES_AND_RAGAS.find((s) => s.id === profile.recommendedScaleIds[0]) ?? SCALES_AND_RAGAS[0]
  );
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [voiceLoading, setVoiceLoading] = useState(false);

  // Rhythm & Tala Player state
  const [selectedRhythmIdx, setSelectedRhythmIdx] = useState(0);
  const [rhythmBpm, setRhythmBpm] = useState<number>(profile.rhythmPatterns[0]?.bpm ?? 90);
  const [isRhythmPlaying, setIsRhythmPlaying] = useState(false);
  const [activeBeatIdx, setActiveBeatIdx] = useState(-1);
  const rhythmIntervalRef = useRef<number | null>(null);
  const beatStepRef = useRef(0);

  // Chords Progression state
  const [isChordLooping, setIsChordLooping] = useState(false);
  const [activeChordIdx, setActiveChordIdx] = useState(-1);
  const chordTimersRef = useRef<number[]>([]);

  useEffect(() => {
    setSelectedScale(
      SCALES_AND_RAGAS.find((s) => s.id === profile.recommendedScaleIds[0]) ?? SCALES_AND_RAGAS[0]
    );
    setSelectedRhythmIdx(0);
    setRhythmBpm(profile.rhythmPatterns[0]?.bpm ?? 90);
    setIsRhythmPlaying(false);
    setIsChordLooping(false);
    setActiveBeatIdx(-1);
    setActiveChordIdx(-1);
  }, [profile.id]);

  useEffect(() => {
    return () => {
      if (rhythmIntervalRef.current) window.clearInterval(rhythmIntervalRef.current);
      chordTimersRef.current.forEach((t) => window.clearTimeout(t));
      stopVoiceCoach();
    };
  }, []);

  const activeRhythm = profile.rhythmPatterns[selectedRhythmIdx] ?? profile.rhythmPatterns[0];

  useEffect(() => {
    if (!isRhythmPlaying || !activeRhythm || activeRhythm.syllables.length === 0) {
      if (rhythmIntervalRef.current) {
        window.clearInterval(rhythmIntervalRef.current);
        rhythmIntervalRef.current = null;
      }
      setActiveBeatIdx(-1);
      beatStepRef.current = 0;
      return;
    }

    const stepMs = (60 / rhythmBpm / 2) * 1000;
    const tick = () => {
      const len = activeRhythm.syllables.length;
      const idx = beatStepRef.current % len;
      setActiveBeatIdx(idx);
      const syl = activeRhythm.syllables[idx];
      if (syl && syl !== '·' && syl !== '-') {
        const pad = activeRhythm.beatPadTypes[idx % activeRhythm.beatPadTypes.length] ?? 'tabla-dayan';
        audioEngine.playDrumHit(pad);
      }
      beatStepRef.current += 1;
    };

    tick();
    rhythmIntervalRef.current = window.setInterval(tick, stepMs);
    return () => {
      if (rhythmIntervalRef.current) window.clearInterval(rhythmIntervalRef.current);
    };
  }, [isRhythmPlaying, rhythmBpm, activeRhythm]);

  const playChordNotes = (notes: string[]) => {
    notes.forEach((nId, i) => {
      const found = findNoteById(nId);
      if (found) {
        window.setTimeout(() => {
          audioEngine.playNote(found.freq, profile.timbre, 1.0);
        }, i * 32);
      }
    });
  };

  const toggleChordLoop = () => {
    if (isChordLooping) {
      chordTimersRef.current.forEach((t) => window.clearTimeout(t));
      chordTimersRef.current = [];
      setIsChordLooping(false);
      setActiveChordIdx(-1);
      return;
    }
    if (profile.chords.length === 0) return;
    setIsChordLooping(true);
    profile.chords.forEach((ch, idx) => {
      const t = window.setTimeout(() => {
        setActiveChordIdx(idx);
        playChordNotes(ch.notes);
        if (idx === profile.chords.length - 1) {
          const endT = window.setTimeout(() => {
            setIsChordLooping(false);
            setActiveChordIdx(-1);
          }, 1250);
          chordTimersRef.current.push(endT);
        }
      }, idx * 1350);
      chordTimersRef.current.push(t);
    });
  };

  const playSelectedScale = () => {
    selectedScale.semitones.forEach((semi, idx) => {
      window.setTimeout(() => {
        const n = KEYBOARD_NOTES[semi];
        if (n) {
          audioEngine.playNote(n.freq, profile.timbre, 0.48);
          setActiveNoteId(n.id);
        }
        if (idx === selectedScale.semitones.length - 1) {
          window.setTimeout(() => setActiveNoteId(null), 500);
        }
      }, idx * 360);
    });
  };

  const handleVoiceIntro = async () => {
    setVoiceLoading(true);
    try {
      const script = isMl
        ? `${profile.voiceIntroMl} ${profile.howToUseMl.join('. ')}`
        : `${profile.voiceIntroEn} ${profile.howToUseEn.join('. ')}`;
      await speakVoiceCoach(script, langCode, 'Clear music guru guiding instrument technique');
    } finally {
      setVoiceLoading(false);
    }
  };

  const mapToVideoInstrument = (): VideoInstrumentKind => {
    if (profile.category === 'percussion-rhythm') return 'drums';
    if (profile.category === 'strings-fretted') return 'guitar';
    if (profile.timbre === 'flute') return 'flute';
    if (profile.timbre === 'violin') return 'violin';
    return 'keyboard';
  };

  const videoSteps: VideoFrameStep[] =
    profile.category === 'percussion-rhythm' && activeRhythm
      ? activeRhythm.syllables.map((syl, i) => ({
          drumPad:
            (activeRhythm.beatPadTypes[i % activeRhythm.beatPadTypes.length] as VideoFrameStep['drumPad']) ||
            'tabla-dayan',
          labelMl: `ബീറ്റ് ${i + 1}: ${syl} (${activeRhythm.nameMl})`,
          labelEn: `Beat ${i + 1}: ${syl} (${activeRhythm.nameEn})`,
          subLabel: `Beat ${i + 1} · ${syl}`,
          durationMs: 600,
        }))
      : selectedScale.semitones.map((semi, i) => {
          const n = KEYBOARD_NOTES[semi] ?? KEYBOARD_NOTES[0];
          return {
            noteId: n.id,
            guitarPos: profile.category === 'strings-fretted' ? {stringIdx: (i % 4) + 1, fret: semi % 6} : undefined,
            labelMl: `${profile.nameMl} — ${n.id} (${n.swara} / ${n.swaraMl})`,
            labelEn: `${profile.name} — ${n.id} · ${n.swaraFull}`,
            subLabel: `${n.id} · ${n.swara} · ${n.swaraMl}`,
            durationMs: 680,
          };
        });

  const isPercussion = profile.category === 'percussion-rhythm';

  return (
    <div className="space-y-6">
      {/* 1. Built-in Interactive Video Class */}
      {showVideoClass && (
        <InteractiveVideoPlayer
          instrument={mapToVideoInstrument()}
          titleMl={`${profile.nameMl} — പ്രാക്റ്റിക്കൽ വീഡിയോ ക്ലാസ്`}
          titleEn={`${profile.name} — Built-In Practical Video Class`}
          voiceIntroMl={profile.voiceIntroMl}
          voiceIntroEn={profile.voiceIntroEn}
          steps={videoSteps}
          langCode={langCode}
        />
      )}

      {/* 2. Overview, Voice Teacher, Tuning & How to Use */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
              {isPercussion
                ? isMl
                  ? 'താളവാദ്യം (Percussion & Rhythm Auto-Generated)'
                  : 'Percussion & Tala Studio (Auto-Generated)'
                : profile.category === 'strings-fretted'
                  ? isMl
                    ? 'കമ്പി വാദ്യം — സ്കെയിൽസ്, കോർഡുകൾ & ട്യൂണിംഗ്'
                    : 'Fretted String Studio — Scales, Chords & Tuning'
                  : isMl
                    ? 'സ്വര വാദ്യം — ഫുൾ സ്കെയിൽസ്, കോർഡുകൾ & നോട്ടേഷൻ'
                    : 'Melodic Instrument Studio — Full Scales, Chords & Notation'}
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {isMl ? profile.nameMl : profile.name}
            </h3>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isMl ? profile.summaryMl : profile.summaryEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={voiceLoading}
              onClick={() => void handleVoiceIntro()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
            >
              {voiceLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{isMl ? 'വോയിസ് ഗൈഡ് കേൾക്കൂ' : 'Hear Teacher Voice'}</span>
            </button>

            <button
              type="button"
              onClick={() => onRemove(profile.id)}
              aria-label={`Remove ${profile.name}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-red-500 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isMl ? 'നീക്കം ചെയ്യൂ' : 'Remove'}</span>
            </button>
          </div>
        </div>

        {/* Tuning + How to Use Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70 space-y-3 lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
              <Sliders className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <span>{isMl ? profile.tuningTitleMl : profile.tuningTitleEn}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {profile.tuningNotes.map((tn, idx) => {
                const found = findNoteById(tn.noteId) ?? getNoteInfoFromMidi(60);
                return (
                  <button
                    key={`${tn.label}-${idx}`}
                    type="button"
                    onClick={() => audioEngine.playNote(found.freq, profile.timbre, 1.1)}
                    className="flex min-h-[54px] items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-amber-600 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{tn.label}</div>
                      <div className="font-mono-data text-[11px] text-amber-800 dark:text-amber-300">
                        {found.id} · {found.swaraMl}
                      </div>
                    </div>
                    <Volume2 className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70 space-y-2.5 lg:col-span-7">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {isMl ? 'എങ്ങനെ പിടിക്കണം & ഉപയോഗിക്കണം (How to Hold & Use)' : 'How to Hold, Tune & Play'}
            </div>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {(isMl ? profile.howToUseMl : profile.howToUseEn).map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono-data font-bold text-amber-700 dark:text-amber-300">0{i + 1}.</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. RHYTHM / TALA SECTION (Auto-Prioritized first if Percussion, also shown for strumming!) */}
      {isPercussion && activeRhythm && (
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Drum className="h-5 w-5 text-amber-700 dark:text-amber-400" />
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {isMl
                    ? `${profile.nameMl} — താളങ്ങളും സൊൽക്കെട്ടുകളും (Tala & Rhythm Practice)`
                    : `${profile.name} — Tala, Rhythm & Groove Studio`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isMl
                    ? 'ഓരോ അക്ഷരത്തിലും തൊട്ട് താളം കേൾക്കുകയോ BPM നിയന്ത്രിച്ച് ലൈവ് ബീറ്റ് പ്ലേ ചെയ്യുകയോ ചെയ്യാം'
                    : 'Tap individual beat syllables or play the full cycle at your target BPM'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">BPM:</span>
                <input
                  type="range"
                  min={50}
                  max={160}
                  value={rhythmBpm}
                  onChange={(e) => setRhythmBpm(Number(e.target.value))}
                  className="w-24 accent-amber-700"
                />
                <span className="font-mono-data font-bold text-slate-900 dark:text-slate-100">{rhythmBpm}</span>
              </div>

              <button
                type="button"
                onClick={() => setIsRhythmPlaying((v) => !v)}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                  isRhythmPlaying ? 'bg-slate-900 dark:bg-slate-700' : 'bg-amber-700 hover:bg-amber-800'
                }`}
              >
                {isRhythmPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isRhythmPlaying ? (isMl ? 'നിർത്തൂ' : 'Stop Tala') : isMl ? 'താളം പ്ലേ ചെയ്യൂ' : 'Play Tala Loop'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {profile.rhythmPatterns.map((rp, idx) => (
              <button
                key={rp.nameEn}
                type="button"
                onClick={() => {
                  setSelectedRhythmIdx(idx);
                  setRhythmBpm(rp.bpm);
                }}
                className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedRhythmIdx === idx
                    ? 'border-amber-700 bg-amber-700 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {isMl ? rp.nameMl : rp.nameEn}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
            {activeRhythm.syllables.map((syl, idx) => {
              const pad = activeRhythm.beatPadTypes[idx % activeRhythm.beatPadTypes.length] ?? 'tabla-dayan';
              const active = activeBeatIdx === idx;
              return (
                <button
                  key={`${syl}-${idx}`}
                  type="button"
                  onPointerDown={() => audioEngine.playDrumHit(pad)}
                  className={`flex min-h-[70px] flex-col items-center justify-center rounded-xl border p-2 transition-transform active:scale-95 ${
                    active
                      ? 'border-amber-500 bg-amber-600 text-white scale-105'
                      : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  <span className="font-mono-data text-[10px] opacity-70">Beat {idx + 1}</span>
                  <span className="mt-1 text-sm font-bold">{syl}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. FULL SCALES + CHORDS SECTION */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Music2 className="h-5 w-5 text-amber-700 dark:text-amber-400" />
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? `${profile.nameMl} — ഫുൾ സ്കെയിലുകളും നോട്ടേഷനും`
                  : `${profile.name} — Full Scales, Staff Notation & Alphabets`}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'ഏത് സ്കെയിലും തിരഞ്ഞെടുത്ത് സ്റ്റാഫ് നോട്ടേഷനും അക്ഷരങ്ങളും സ്വരങ്ങളും പ്ലേ ചെയ്ത് പഠിക്കൂ'
                  : 'Explore all scales on this instrument with live Staff Notation, Alphabets, and Malayalam Swaras'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select scale for instrument"
              value={selectedScale.id}
              onChange={(e) => {
                const found = SCALES_AND_RAGAS.find((s) => s.id === e.target.value);
                if (found) setSelectedScale(found);
              }}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {SCALES_AND_RAGAS.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  [{sc.tradition}] {sc.name} · {sc.carnaticName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={playSelectedScale}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{isMl ? 'സ്കെയിൽ കേൾക്കൂ' : 'Hear Scale'}</span>
            </button>
          </div>
        </div>

        <NotationStaffView
          items={selectedScale.semitones.map((semi) => ({
            noteId: KEYBOARD_NOTES[semi]?.id ?? 'C4',
          }))}
          timbre={profile.timbre}
          activeNoteId={activeNoteId}
          langCode={langCode}
          title={`${selectedScale.name} (${selectedScale.carnaticName}) — ${profile.name}`}
          onNoteClick={(n) => setActiveNoteId(n.id)}
        />

        <PianoKeyboard
          notation="dual"
          timbre={profile.timbre}
          highlightedSemitones={selectedScale.semitones}
          activeNoteId={activeNoteId}
        />

        {/* Chords & Intervals Sub-panel */}
        {profile.chords.length > 0 && (
          <div className="border-t border-slate-100 pt-5 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? `${profile.nameMl} — പ്രധാന കോർഡുകളും ഹാർമണിയും (Chords)`
                  : `${profile.name} — Essential Chords & Harmonic Shapes`}
              </h4>
              <button
                type="button"
                onClick={toggleChordLoop}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600"
              >
                {isChordLooping ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isChordLooping ? (isMl ? 'നിർത്തൂ' : 'Stop Loop') : isMl ? 'കോർഡുകൾ പ്ലേ ചെയ്യൂ' : 'Play Chord Loop'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {profile.chords.map((ch, idx) => (
                <button
                  key={ch.name}
                  type="button"
                  onClick={() => playChordNotes(ch.notes)}
                  className={`min-h-[82px] rounded-xl border p-3.5 text-left transition-colors ${
                    activeChordIdx === idx
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  <div className="text-sm font-bold">{ch.name}</div>
                  <div className="font-mono-data text-[11px] opacity-80">{ch.notes.join(' · ')}</div>
                  <div className="mt-1 text-[11px] opacity-90">{isMl ? ch.tipMl : ch.tipEn}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Non-Percussion Instruments ALSO get their Strumming / Groove Rhythm section */}
      {!isPercussion && activeRhythm && (
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Drum className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? `${profile.nameMl} — താളവും സ്ട്രമ്മിംഗും (Rhythm & Strumming Groove)`
                  : `${profile.name} — Strumming & Tala Timing`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsRhythmPlaying((v) => !v)}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${
                isRhythmPlaying ? 'bg-slate-900 dark:bg-slate-700' : 'bg-amber-700 hover:bg-amber-800'
              }`}
            >
              {isRhythmPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isRhythmPlaying ? 'Stop' : isMl ? 'താളം കേൾക്കൂ' : 'Play Beat Guide'}</span>
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {activeRhythm.syllables.map((syl, idx) => (
              <div
                key={`${syl}-${idx}`}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border p-2 text-center ${
                  activeBeatIdx === idx
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <span className="text-xs font-bold">{syl}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. STEP-BY-STEP LEARNING SYLLABUS */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-800">
          <BookOpen className="h-5 w-5 text-amber-700 dark:text-amber-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {isMl ? `${profile.nameMl} — എങ്ങനെ ക്രമത്തിൽ പഠിക്കാം?` : `How to Learn ${profile.name} Step by Step`}
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {(isMl ? profile.howToLearnMl : profile.howToLearnEn).map((step, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70 space-y-1.5"
            >
              <div className="font-mono-data text-xs font-bold text-amber-700 dark:text-amber-300">STAGE 0{i + 1}</div>
              <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">{step}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. YOUTUBE TUTORIALS AUTO-LINKED TO THE ADDED INSTRUMENT */}
      <YouTubeVideoSection
        query={`${profile.name} ${isPercussion ? 'tala rhythm beginner lesson' : 'scales chords beginner lesson'} ${isMl ? 'malayalam OR english' : 'tutorial'}`}
        titleMl={`${profile.nameMl} — YouTube പഠന വീഡിയോകൾ`}
        titleEn={`${profile.name} — YouTube Learning Videos`}
        langCode={langCode}
        quickQueries={[
          {
            label: isMl ? 'തുടക്കക്കാർക്കുള്ള ക്ലാസ്' : 'Beginner Basics',
            query: `how to play ${profile.name} beginner tutorial ${isMl ? 'malayalam OR english' : ''}`,
          },
          isPercussion
            ? {
                label: isMl ? 'താളം & സൊൽക്കെട്ട്' : 'Tala & Beats',
                query: `${profile.name} rhythm patterns tala lesson tutorial`,
              }
            : {
                label: isMl ? 'സ്കെയിലുകളും കോർഡുകളും' : 'Scales & Chords',
                query: `${profile.name} scales chords tutorial lesson`,
              },
        ]}
      />
    </div>
  );
};
