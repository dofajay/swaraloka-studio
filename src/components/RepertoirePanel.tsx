import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  BookMarked,
  ListMusic,
  Loader2,
  Mic,
  Play,
  Radio,
  Repeat,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {REPERTOIRE_LIBRARY, findNoteById, type RepertoirePiece, type VideoFrameStep} from '../data/musicTheory';
import {audioEngine, type InstrumentTimbre} from '../utils/audioEngine';
import {speakVoiceCoach, stopVoiceCoach} from '../utils/voiceCoach';
import {InteractiveVideoPlayer} from './InteractiveVideoPlayer';
import {NotationStaffView} from './NotationStaffView';
import {YouTubeVideoSection} from './YouTubeVideoSection';

interface RepertoirePanelProps {
  langCode: string;
  timbre: InstrumentTimbre;
  onHighlightNote?: (noteId: string | null) => void;
}

type FilterTradition = 'All' | 'Carnatic' | 'Hindustani' | 'Sufi' | 'Western';

export const RepertoirePanel: React.FC<RepertoirePanelProps> = ({
  langCode,
  timbre,
  onHighlightNote,
}) => {
  const isMl = langCode === 'ml';
  const [filter, setFilter] = useState<FilterTradition>('All');
  const [selectedPiece, setSelectedPiece] = useState<RepertoirePiece>(REPERTOIRE_LIBRARY[0]);
  const [speed, setSpeed] = useState<number>(1);
  const [useVocalTone, setUseVocalTone] = useState<boolean>(true);
  const [withTanpuraDrone, setWithTanpuraDrone] = useState<boolean>(true);
  const [withTalaBeat, setWithTalaBeat] = useState<boolean>(true);
  const [loopSingle, setLoopSingle] = useState<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPlaylistActive, setIsPlaylistActive] = useState(false);
  const [isVoiceReciting, setIsVoiceReciting] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(-1);

  const timersRef = useRef<number[]>([]);
  const playbackRunIdRef = useRef(0);

  const filtered =
    filter === 'All'
      ? REPERTOIRE_LIBRARY
      : REPERTOIRE_LIBRARY.filter((p) => p.tradition === filter);

  const stopPlayback = useCallback(() => {
    playbackRunIdRef.current += 1;
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    audioEngine.stopDrone();
    stopVoiceCoach();
    setIsPlaying(false);
    setIsPlaylistActive(false);
    setIsVoiceReciting(false);
    setActiveStepIdx(-1);
    onHighlightNote?.(null);
  }, [onHighlightNote]);

  useEffect(() => {
    return () => {
      playbackRunIdRef.current += 1;
      timersRef.current.forEach((t) => window.clearTimeout(t));
      audioEngine.stopDrone();
      stopVoiceCoach();
    };
  }, []);

  const schedulePiecePlayback = useCallback(
    (piece: RepertoirePiece, continuePlaylist: boolean, listSource: RepertoirePiece[]) => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
      const runId = ++playbackRunIdRef.current;

      setSelectedPiece(piece);
      setIsPlaying(true);
      setIsPlaylistActive(continuePlaylist);

      if (withTanpuraDrone && piece.tradition !== 'Western') {
        audioEngine.startDrone(261.63);
      } else {
        audioEngine.stopDrone();
      }

      const activeTimbre: InstrumentTimbre = useVocalTone ? 'vocal' : timbre;
      let elapsed = 0;

      piece.steps.forEach((step, idx) => {
        const dur = Math.round(step.durationMs / speed);
        const t = window.setTimeout(() => {
          if (playbackRunIdRef.current !== runId) return;
          setActiveStepIdx(idx);

          if (withTalaBeat && idx % 2 === 0) {
            audioEngine.playMetronomeClick(idx % 4 === 0);
          }

          const noteObj = findNoteById(step.note);
          if (noteObj) {
            audioEngine.playNote(noteObj.freq, activeTimbre, Math.max(0.38, dur / 1000));
            onHighlightNote?.(noteObj.id);
          }

          if (idx === piece.steps.length - 1) {
            const endT = window.setTimeout(() => {
              if (playbackRunIdRef.current !== runId) return;

              if (continuePlaylist) {
                const curIdx = listSource.findIndex((p) => p.id === piece.id);
                const nextIdx = curIdx >= 0 ? (curIdx + 1) % listSource.length : 0;
                schedulePiecePlayback(listSource[nextIdx], true, listSource);
                return;
              }

              if (loopSingle) {
                schedulePiecePlayback(piece, false, listSource);
                return;
              }

              audioEngine.stopDrone();
              setIsPlaying(false);
              setActiveStepIdx(-1);
              onHighlightNote?.(null);
            }, dur + 240);
            timersRef.current.push(endT);
          }
        }, elapsed);
        timersRef.current.push(t);
        elapsed += dur;
      });
    },
    [loopSingle, onHighlightNote, speed, timbre, useVocalTone, withTalaBeat, withTanpuraDrone]
  );

  const handleListenSelected = () => {
    if (isPlaying && !isPlaylistActive) {
      stopPlayback();
      return;
    }
    schedulePiecePlayback(selectedPiece, false, filtered);
  };

  const handleListenAllPlaylist = () => {
    if (isPlaylistActive) {
      stopPlayback();
      return;
    }
    const startItem = filtered.find((p) => p.id === selectedPiece.id) ?? filtered[0];
    if (startItem) {
      schedulePiecePlayback(startItem, true, filtered);
    }
  };

  const handleListenVoiceRecitation = async (piece: RepertoirePiece) => {
    if (isVoiceReciting) {
      stopVoiceCoach();
      setIsVoiceReciting(false);
      return;
    }
    stopPlayback();
    setSelectedPiece(piece);
    setIsVoiceReciting(true);
    try {
      const syllablesText = piece.steps.map((s) => `${s.swara} (${s.syllable})`).join(', ');
      const script = isMl
        ? `${piece.titleMl}. രാഗം: ${piece.ragaOrKey}. താളം: ${piece.talaOrMeter}. ${piece.notesSummaryMl}. സ്വരങ്ങളും വരികളും ശ്രദ്ധിച്ചു കേൾക്കൂ: ${syllablesText}`
        : `${piece.title}. Key and Raga: ${piece.ragaOrKey}. Meter: ${piece.talaOrMeter}. ${piece.notesSummaryEn}. Listen to the phrase and syllables: ${syllablesText}`;

      await speakVoiceCoach(
        script,
        langCode,
        'Warm expressive classical music guru reciting keerthanam lyrics and swaras clearly'
      );
    } catch {
      // Fallback to melody playback cleanly if speech engine is silent
      schedulePiecePlayback(piece, false, filtered);
    } finally {
      window.setTimeout(() => setIsVoiceReciting(false), 600);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <BookMarked className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {isMl
                ? 'കർണാടക, ഹിന്ദുസ്ഥാനി, സൂഫി കീർത്തനങ്ങളും പാട്ടുകളും'
                : 'Carnatic, Hindustani, Sufi Keerthanams & Song Player'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isMl
                ? 'ഏത് കീർത്തനവും പാട്ടും വോക്കൽ സ്വരത്തിലോ തംബുരു/താളത്തോടൊപ്പമോ വാക്കുകളോടൊപ്പമോ നേരിട്ട് കേട്ടു പഠിക്കൂ'
                : 'Listen to any keerthanam or song with Vocal Voice, Tanpura Shruti drone, Tala beats, or full voice recitation'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleListenAllPlaylist}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
              isPlaylistActive
                ? 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700'
                : 'bg-emerald-700 hover:bg-emerald-800'
            }`}
          >
            {isPlaylistActive ? (
              <>
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMl ? 'പ്ലേലിസ്റ്റ് നിർത്തൂ' : 'Stop Playlist'}</span>
              </>
            ) : (
              <>
                <ListMusic className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isMl
                    ? `എല്ലാം തുടർച്ചയായി കേൾക്കൂ (${filtered.length})`
                    : `Listen All Songs (${filtered.length})`}
                </span>
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(['All', 'Carnatic', 'Hindustani', 'Sufi', 'Western'] as const).map((trad) => (
              <button
                key={trad}
                type="button"
                onClick={() => {
                  setFilter(trad);
                  const first =
                    trad === 'All'
                      ? REPERTOIRE_LIBRARY[0]
                      : REPERTOIRE_LIBRARY.find((p) => p.tradition === trad);
                  if (first) {
                    stopPlayback();
                    setSelectedPiece(first);
                  }
                }}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filter === trad
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {trad}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Composition Picker Grid with Instant Direct Listen Button */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((piece) => {
          const active = piece.id === selectedPiece.id;
          const playingThis = active && isPlaying;
          return (
            <div
              key={piece.id}
              className={`flex min-h-[104px] flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                active
                  ? 'border-amber-700 bg-amber-50/90 text-slate-950 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-100'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  setSelectedPiece(piece);
                }}
                className="text-left"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                  <span>
                    {piece.tradition} · {piece.talaOrMeter}
                  </span>
                  {playingThis && (
                    <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-600 dark:text-emerald-400" />
                  )}
                </div>
                <div className="mt-1 text-sm font-bold leading-snug">
                  {isMl ? piece.titleMl : piece.title}
                </div>
              </button>

              <div className="mt-2.5 flex items-center gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70">
                <button
                  type="button"
                  onClick={() => {
                    if (playingThis) {
                      stopPlayback();
                    } else {
                      schedulePiecePlayback(piece, false, filtered);
                    }
                  }}
                  className={`inline-flex min-h-[32px] flex-1 items-center justify-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                    playingThis
                      ? 'bg-slate-900 text-white dark:bg-amber-600'
                      : 'bg-white text-slate-800 border border-slate-300 hover:border-amber-600 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100'
                  }`}
                >
                  {playingThis ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  <span>{playingThis ? (isMl ? 'നിർത്തൂ' : 'Stop') : isMl ? 'കേൾക്കൂ' : 'Listen'}</span>
                </button>

                <button
                  type="button"
                  title={isMl ? 'വരികൾ ശബ്ദത്തിൽ കേൾക്കൂ' : 'Speak lyrics & swaras'}
                  onClick={() => void handleListenVoiceRecitation(piece)}
                  className="inline-flex min-h-[32px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:border-amber-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Mic className="h-3 w-3 text-amber-700 dark:text-amber-400" />
                  <span>{isMl ? 'വരികൾ' : 'Voice'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Piece Audio Controls + Live Playback Strip */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/70 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>{selectedPiece.tradition}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{selectedPiece.ragaOrKey}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{selectedPiece.talaOrMeter}</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {isMl ? selectedPiece.titleMl : selectedPiece.title}
            </h3>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isMl ? selectedPiece.notesSummaryMl : selectedPiece.notesSummaryEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Speed Selector */}
            <div className="flex items-center gap-1 rounded-lg bg-white p-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-900">
              {[0.75, 1, 1.25].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`min-h-[32px] rounded px-2.5 text-xs font-mono-data font-semibold ${
                    speed === s
                      ? 'bg-slate-900 text-white dark:bg-amber-600'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleListenVoiceRecitation(selectedPiece)}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isVoiceReciting
                  ? 'border-amber-700 bg-amber-100 text-amber-950 dark:border-amber-500 dark:bg-amber-950/70 dark:text-amber-200'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              {isVoiceReciting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-700" />
              ) : (
                <Mic className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              )}
              <span>
                {isVoiceReciting
                  ? isMl
                    ? 'നിർത്തൂ'
                    : 'Stop Voice'
                  : isMl
                    ? 'വരികൾ വോയിസിൽ കേൾക്കൂ'
                    : 'Listen Lyrics (Voice)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleListenSelected}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
            >
              {isPlaying && !isPlaylistActive ? (
                <>
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isMl ? 'നിർത്തൂ' : 'Stop Audio'}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isMl ? 'കീർത്തനം / പാട്ട് കേൾക്കൂ' : 'Listen Composition'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Accompaniment Sound Options (Vocal Voice, Tanpura Drone, Tala Beat, Loop) */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
            {isMl ? 'കേൾക്കേണ്ട രീതി:' : 'Sound Layers:'}
          </span>

          <button
            type="button"
            onClick={() => setUseVocalTone((v) => !v)}
            className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              useVocalTone
                ? 'border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {useVocalTone
              ? isMl
                ? '🎤 വോക്കൽ സ്വരം (Vocal)'
                : '🎤 Vocal Voice'
              : isMl
                ? `🎹 വാദ്യം (${timbre})`
                : `🎹 Instrument (${timbre})`}
          </button>

          <button
            type="button"
            onClick={() => setWithTanpuraDrone((v) => !v)}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              withTanpuraDrone
                ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {withTanpuraDrone ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
            <span>{isMl ? 'തംബുരു ശ്രുതി (Drone)' : 'Tanpura Drone'}</span>
          </button>

          <button
            type="button"
            onClick={() => setWithTalaBeat((v) => !v)}
            className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              withTalaBeat
                ? 'border-slate-900 bg-slate-900 text-white dark:border-amber-500 dark:bg-amber-600'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {isMl ? '🥁 താളം (Tala Beat)' : '🥁 Tala Click'}
          </button>

          <button
            type="button"
            onClick={() => setLoopSingle((v) => !v)}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              loopSingle
                ? 'border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Repeat className="h-3 w-3" />
            <span>{isMl ? 'ആവർത്തിക്കൂ (Loop)' : 'Loop'}</span>
          </button>
        </div>

        {/* Note-by-Note Interactive Swara + Western + Lyrics Bar */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 md:grid-cols-9">
          {selectedPiece.steps.map((step, idx) => {
            const active = activeStepIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  const found = findNoteById(step.note);
                  if (found) {
                    audioEngine.playNote(found.freq, useVocalTone ? 'vocal' : timbre, 0.55);
                    onHighlightNote?.(found.id);
                  }
                }}
                className={`flex min-h-[64px] flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-colors ${
                  active
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-amber-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                }`}
              >
                <span className="text-xs font-bold">{step.swara}</span>
                <span className="font-mono-data text-[10px] opacity-75">{step.note}</span>
                <span className="mt-0.5 truncate max-w-full text-[10px] opacity-90">{step.syllable}</span>
              </button>
            );
          })}
        </div>

        {/* Built-in Non-YouTube Singing Performance Video (Offline & APK Ready) */}
        <InteractiveVideoPlayer
          instrument="vocal"
          titleMl={`${selectedPiece.titleMl} — ഇൻബിൽറ്റ് വോക്കൽ & സ്വര വീഡിയോ`}
          titleEn={`${selectedPiece.title} — Built-In Singing Performance Video`}
          voiceIntroMl={`${selectedPiece.titleMl}. ${selectedPiece.notesSummaryMl}`}
          voiceIntroEn={`${selectedPiece.title}. ${selectedPiece.notesSummaryEn}`}
          steps={selectedPiece.steps.map(
            (st): VideoFrameStep => ({
              noteId: st.note,
              labelMl: `${st.syllable} — സ്വരം ${st.swara}`,
              labelEn: `${st.syllable} — Note ${st.note} (${st.swara})`,
              subLabel: `${st.note} · ${st.swara} · ${selectedPiece.ragaOrKey.split('·')[0].trim()}`,
              durationMs: st.durationMs,
            })
          )}
          langCode={langCode}
        />

        {/* Staff Notation + Alphabets + Swaras */}
        <NotationStaffView
          items={selectedPiece.steps.map((s) => ({noteId: s.note, customLabel: s.swara}))}
          timbre={useVocalTone ? 'vocal' : timbre}
          activeIdx={activeStepIdx}
          langCode={langCode}
          title={
            isMl
              ? `${selectedPiece.titleMl} — സ്റ്റാഫ് നോട്ടേഷനും അക്ഷരങ്ങളും`
              : `${selectedPiece.title} — Staff Notation & Alphabets`
          }
          onNoteClick={(n) => onHighlightNote?.(n.id)}
        />

        <YouTubeVideoSection
          compact
          query={`${selectedPiece.title} ${selectedPiece.tradition} singing performance vocal ${isMl ? 'malayalam OR concert' : 'classical rendition'}`}
          titleMl={`${selectedPiece.titleMl} — YouTube കീർത്തന ആലാപന & പഠന വീഡിയോകൾ`}
          titleEn={`${selectedPiece.title} — YouTube Singing Performances & Tutorials`}
          langCode={langCode}
          quickQueries={[
            {
              label: isMl ? 'പാടുന്ന വീഡിയോ (Full Singing)' : 'Full Singing Performance',
              query: `${selectedPiece.title} ${selectedPiece.tradition} vocal concert singing`,
            },
            {
              label: isMl ? 'വോക്കൽ പഠന ക്ലാസ്' : 'Vocal Lesson',
              query: `${selectedPiece.title} vocal singing tutorial lesson`,
            },
            {
              label: isMl ? 'കീബോർഡ് / ഗിറ്റാർ നോട്സ്' : 'Keyboard & Guitar Notes',
              query: `${selectedPiece.title} piano guitar notes tutorial`,
            },
            {
              label: isMl ? 'ശ്രുതി & കരോക്കെ' : 'Shruti & Karaoke',
              query: `${selectedPiece.title} karaoke OR tanpura shruti practice`,
            },
          ]}
        />
      </div>
    </section>
  );
};
