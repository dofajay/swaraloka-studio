import React, {useEffect, useRef, useState} from 'react';
import {CheckCircle2, Headphones, Play, RotateCcw, Square, Timer, XCircle} from 'lucide-react';
import type {UiStrings} from '../data/languages';
import {GUITAR_CHORDS, KEYBOARD_NOTES, SCALES_AND_RAGAS, TALA_PRESETS, type GuitarChord, type MusicNote} from '../data/musicTheory';
import {audioEngine} from '../utils/audioEngine';

interface EarRhythmViewProps {
  strings: UiStrings;
  externalBpm?: number;
}

interface EarStats {
  streak: number;
  bestStreak: number;
  correct: number;
  total: number;
}

const STORAGE_KEY = 'swaraloka_ear_stats_v1';

export const EarRhythmView: React.FC<EarRhythmViewProps> = ({strings, externalBpm}) => {
  const [bpm, setBpm] = useState(externalBpm ?? 90);
  const [selectedTalaId, setSelectedTalaId] = useState(TALA_PRESETS[2].id);
  const [isMetronomeOn, setIsMetronomeOn] = useState(false);

  useEffect(() => {
    if (typeof externalBpm === 'number' && externalBpm >= 40 && externalBpm <= 220) {
      setBpm(externalBpm);
    }
  }, [externalBpm]);
  const [currentBeat, setCurrentBeat] = useState<number>(-1);
  const tapTimesRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);
  const beatIndexRef = useRef<number>(0);

  const selectedTala = TALA_PRESETS.find((t) => t.id === selectedTalaId) ?? TALA_PRESETS[0];

  useEffect(() => {
    if (!isMetronomeOn) {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setCurrentBeat(-1);
      beatIndexRef.current = 0;
      return;
    }

    const msPerBeat = (60 / bpm) * 1000;
    const tick = () => {
      const idx = beatIndexRef.current % selectedTala.beats;
      const isAccent = selectedTala.accents.includes(idx);
      audioEngine.playMetronomeClick(isAccent);
      setCurrentBeat(idx);
      beatIndexRef.current += 1;
    };

    tick();
    intervalRef.current = window.setInterval(tick, msPerBeat);

    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isMetronomeOn, bpm, selectedTala]);

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    tapTimesRef.current = recent;

    if (recent.length >= 2) {
      const diffs = recent.slice(1).map((t, i) => t - recent[i]);
      const avgMs = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const calculated = Math.round(60000 / avgMs);
      setBpm(Math.min(220, Math.max(40, calculated)));
    }
  };

  const [quizMode, setQuizMode] = useState<'notes' | 'chords'>('notes');
  const [quizScaleId, setQuizScaleId] = useState(SCALES_AND_RAGAS[0].id);
  const quizScale = SCALES_AND_RAGAS.find((s) => s.id === quizScaleId) ?? SCALES_AND_RAGAS[0];

  const poolNotes: MusicNote[] = quizScale.semitones
    .filter((s) => s < 12)
    .map((s) => KEYBOARD_NOTES[s])
    .filter(Boolean);

  const [targetNote, setTargetNote] = useState<MusicNote>(() => poolNotes[2] ?? KEYBOARD_NOTES[0]);
  const [targetChord, setTargetChord] = useState<GuitarChord>(() => GUITAR_CHORDS[0]);
  const [guessResult, setGuessResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [lastGuessedId, setLastGuessedId] = useState<string | null>(null);

  const [stats, setStats] = useState<EarStats>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as EarStats;
    } catch {
      // ignore
    }
    return {streak: 0, bestStreak: 0, correct: 0, total: 0};
  });

  const saveStats = (next: EarStats) => {
    setStats(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const nextQuestion = () => {
    setGuessResult('idle');
    setLastGuessedId(null);
    if (quizMode === 'chords') {
      const quizPool = GUITAR_CHORDS.slice(0, 8);
      const pick = quizPool[Math.floor(Math.random() * quizPool.length)] ?? quizPool[0];
      setTargetChord(pick);
      audioEngine.strumGuitarChord(pick.freqs);
      return;
    }
    const pick = poolNotes[Math.floor(Math.random() * poolNotes.length)] ?? KEYBOARD_NOTES[0];
    setTargetNote(pick);
    audioEngine.playNote(KEYBOARD_NOTES[0].freq, 'vocal', 0.45);
    window.setTimeout(() => {
      audioEngine.playNote(pick.freq, 'piano', 0.75);
    }, 520);
  };

  const replayMystery = () => {
    if (quizMode === 'chords') {
      audioEngine.strumGuitarChord(targetChord.freqs);
      return;
    }
    audioEngine.playNote(KEYBOARD_NOTES[0].freq, 'vocal', 0.4);
    window.setTimeout(() => {
      audioEngine.playNote(targetNote.freq, 'piano', 0.75);
    }, 480);
  };

  const submitGuess = (note: MusicNote) => {
    audioEngine.playNote(note.freq, 'piano', 0.55);
    if (guessResult !== 'idle') return;
    setLastGuessedId(note.id);

    const isRight = note.id === targetNote.id;
    setGuessResult(isRight ? 'correct' : 'wrong');

    const nextStreak = isRight ? stats.streak + 1 : 0;
    saveStats({
      streak: nextStreak,
      bestStreak: Math.max(stats.bestStreak, nextStreak),
      correct: stats.correct + (isRight ? 1 : 0),
      total: stats.total + 1,
    });
  };

  const submitChordGuess = (chord: GuitarChord) => {
    audioEngine.strumGuitarChord(chord.freqs);
    if (guessResult !== 'idle') return;
    setLastGuessedId(chord.id);

    const isRight = chord.id === targetChord.id;
    setGuessResult(isRight ? 'correct' : 'wrong');

    const nextStreak = isRight ? stats.streak + 1 : 0;
    saveStats({
      streak: nextStreak,
      bestStreak: Math.max(stats.bestStreak, nextStreak),
      correct: stats.correct + (isRight ? 1 : 0),
      total: stats.total + 1,
    });
  };

  const accuracyPct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Metronome & Tala Trainer */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-6 lg:col-span-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Timer className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{strings.metronomeTitle}</h2>
          </div>
          <span className="font-mono-data text-lg font-bold text-amber-800 dark:text-amber-300">{bpm} BPM</span>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <label htmlFor="bpm-slider">Tempo (BPM)</label>
              <span className="font-mono-data text-slate-900 dark:text-slate-100">{bpm} beats/min</span>
            </div>
            <input
              id="bpm-slider"
              type="range"
              min={40}
              max={220}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-amber-700"
            />
          </div>

          <div>
            <label htmlFor="tala-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Time Signature / Tala
            </label>
            <select
              id="tala-select"
              value={selectedTalaId}
              onChange={(e) => setSelectedTalaId(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {TALA_PRESETS.map((tala) => (
                <option key={tala.id} value={tala.id}>
                  {tala.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
            {Array.from({length: selectedTala.beats}, (_, idx) => {
              const isCurrent = currentBeat === idx;
              const isAccent = selectedTala.accents.includes(idx);
              return (
                <div
                  key={idx}
                  className={`flex h-12 flex-col items-center justify-center rounded-xl border font-mono-data text-sm font-bold transition-transform duration-100 ${
                    isCurrent
                      ? isAccent
                        ? 'scale-105 border-amber-700 bg-amber-700 text-white'
                        : 'scale-105 border-slate-900 bg-slate-900 text-white dark:border-amber-400 dark:bg-slate-700'
                      : isAccent
                        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span>{idx + 1}</span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsMetronomeOn((v) => !v)}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors ${
                isMetronomeOn ? 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700' : 'bg-amber-700 hover:bg-amber-800'
              }`}
            >
              {isMetronomeOn ? (
                <>
                  <Square className="h-4 w-4" aria-hidden="true" />
                  <span>{strings.stopBeat}</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{strings.startBeat}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleTapTempo}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              {strings.tapTempo}
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Ear Training Quiz */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-6 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Headphones className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{strings.earQuizTitle}</h2>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span>
              {strings.streakLabel}:{' '}
              <strong className="font-mono-data text-slate-900 dark:text-slate-100">{stats.streak}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {strings.accuracyLabel}:{' '}
              <strong className="font-mono-data text-slate-900 dark:text-slate-100">{accuracyPct}%</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setQuizMode('notes');
                setGuessResult('idle');
              }}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold ${
                quizMode === 'notes'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Swaras &amp; Notes
            </button>
            <button
              type="button"
              onClick={() => {
                setQuizMode('chords');
                setGuessResult('idle');
              }}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold ${
                quizMode === 'chords'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Song Chords Ear Quiz
            </button>
          </div>
        </div>

        {quizMode === 'notes' && (
          <div>
            <label htmlFor="quiz-scale-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Practice Scale / Raga Pool
            </label>
            <select
              id="quiz-scale-select"
              value={quizScaleId}
              onChange={(e) => {
                setQuizScaleId(e.target.value);
                setGuessResult('idle');
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {SCALES_AND_RAGAS.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.tradition}] {s.carnaticName} · {s.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={replayMystery}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>
              {quizMode === 'chords' ? 'Play Mystery Chord' : `${strings.playMysteryNote} (Sa → ?)`}
            </span>
          </button>

          <button
            type="button"
            onClick={nextQuestion}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Next Challenge</span>
          </button>
        </div>

        {quizMode === 'notes' ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {poolNotes.map((note) => {
              const isTarget = note.id === targetNote.id;
              const isPicked = note.id === lastGuessedId;
              let btnStyle =
                'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700';
              if (guessResult !== 'idle') {
                if (isTarget) {
                  btnStyle =
                    'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/70 dark:text-emerald-200';
                } else if (isPicked && !isTarget) {
                  btnStyle =
                    'border-red-500 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950/70 dark:text-red-200';
                }
              }
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => submitGuess(note)}
                  className={`min-h-[56px] rounded-xl border p-3 text-left transition-colors ${btnStyle}`}
                >
                  <div className="text-sm font-bold">
                    {note.swara} · {note.swaraMl}
                  </div>
                  <div className="font-mono-data text-xs opacity-75">
                    {note.western} · {note.solfege}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {GUITAR_CHORDS.slice(0, 8).map((chord) => {
              const isTarget = chord.id === targetChord.id;
              const isPicked = chord.id === lastGuessedId;
              let btnStyle =
                'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700';
              if (guessResult !== 'idle') {
                if (isTarget) {
                  btnStyle =
                    'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/70 dark:text-emerald-200';
                } else if (isPicked && !isTarget) {
                  btnStyle =
                    'border-red-500 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950/70 dark:text-red-200';
                }
              }
              return (
                <button
                  key={chord.id}
                  type="button"
                  onClick={() => submitChordGuess(chord)}
                  className={`min-h-[56px] rounded-xl border p-3 text-left transition-colors ${btnStyle}`}
                >
                  <div className="text-sm font-bold">{chord.name}</div>
                  <div className="font-mono-data text-xs opacity-75">{chord.notes.slice(0, 3).join(' · ')}</div>
                </button>
              );
            })}
          </div>
        )}

        {guessResult !== 'idle' && (
          <div
            role="status"
            className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-medium ${
              guessResult === 'correct'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200'
            }`}
          >
            {guessResult === 'correct' ? (
              <>
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                <span>
                  {quizMode === 'chords'
                    ? `Correct! ${targetChord.name}`
                    : `Correct! ${targetNote.swaraFull} (${targetNote.western} / ${targetNote.swara}).`}
                </span>
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
                <span>
                  {quizMode === 'chords'
                    ? `That chord was ${targetChord.name}.`
                    : `That note was ${targetNote.swaraFull} (${targetNote.western} / ${targetNote.swara}).`}
                </span>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
