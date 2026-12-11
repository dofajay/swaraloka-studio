import React, {useEffect, useRef, useState} from 'react';
import {ArrowRight, Film, ListOrdered, Moon, Play, Square, Sun, Volume2, VolumeX} from 'lucide-react';
import heroStudioImg from '../assets/images/hero_music_studio_1796849122732.jpg';
import {SUPPORTED_LANGUAGES, type UiStrings} from '../data/languages';
import {KEYBOARD_NOTES, SCALES_AND_RAGAS, type ScaleDefinition} from '../data/musicTheory';
import {audioEngine, type InstrumentTimbre} from '../utils/audioEngine';
import {InteractiveVideoPlayer} from './InteractiveVideoPlayer';
import {KaraokeSplitterStudio} from './KaraokeSplitterStudio';
import {MusiciansDirectory} from './MusiciansDirectory';
import {NotationStaffView} from './NotationStaffView';
import type {AppTabId} from './OrderedCurriculumView';
import {PianoKeyboard, type NotationMode} from './PianoKeyboard';
import {RepertoirePanel} from './RepertoirePanel';
import {SongComposerStudio} from './SongComposerStudio';
import {YouTubeVideoSection} from './YouTubeVideoSection';

type StudioSectionTab = 'all' | 'workbench' | 'repertoire' | 'karaoke' | 'composer' | 'musicians' | 'videos';

interface StudioStageProps {
  strings: UiStrings;
  langCode: string;
  customLanguage: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onLangChange: (code: string) => void;
  onCustomLanguageChange: (val: string) => void;
  onNavigate: (tab: AppTabId, subSection?: string) => void;
  requestedSubSection?: string;
  searchPayload?: string;
  requestSeq?: number;
}

const TIMBRES: {id: InstrumentTimbre; label: string}[] = [
  {id: 'piano', label: 'Piano'},
  {id: 'harmonium', label: 'Harmonium'},
  {id: 'veena', label: 'Veena'},
  {id: 'flute', label: 'Flute'},
  {id: 'violin', label: 'Violin'},
  {id: 'vocal', label: 'Vocal Sine'},
];

const DRONE_ROOTS = [
  {label: 'C (1 Kattai)', freq: 261.63},
  {label: 'C# (1.5)', freq: 277.18},
  {label: 'D (2)', freq: 293.66},
  {label: 'E (3)', freq: 329.63},
  {label: 'F (4)', freq: 349.23},
  {label: 'G (5)', freq: 392.0},
  {label: 'A (6)', freq: 440.0},
];

type TraditionFilter = 'All' | 'Carnatic' | 'Hindustani' | 'Sufi' | 'Western';

export const StudioStage: React.FC<StudioStageProps> = ({
  strings,
  langCode,
  customLanguage,
  isDark,
  onToggleTheme,
  onLangChange,
  onCustomLanguageChange,
  onNavigate,
  requestedSubSection,
  searchPayload,
  requestSeq,
}) => {
  const [studioView, setStudioView] = useState<StudioSectionTab>('all');
  const [notation, setNotation] = useState<NotationMode>('dual');
  const [timbre, setTimbre] = useState<InstrumentTimbre>('piano');
  const [traditionFilter, setTraditionFilter] = useState<TraditionFilter>('All');
  const [selectedScale, setSelectedScale] = useState<ScaleDefinition>(SCALES_AND_RAGAS[0]);
  const [droneActive, setDroneActive] = useState(false);
  const [droneRootFreq, setDroneRootFreq] = useState(261.63);
  const [isPlayingScale, setIsPlayingScale] = useState(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [showScaleVideo, setShowScaleVideo] = useState(false);
  const [imgError, setImgError] = useState(false);
  const playbackTimerRef = useRef<number[]>([]);

  useEffect(() => {
    if (
      requestedSubSection === 'workbench' ||
      requestedSubSection === 'repertoire' ||
      requestedSubSection === 'karaoke' ||
      requestedSubSection === 'composer' ||
      requestedSubSection === 'musicians' ||
      requestedSubSection === 'videos'
    ) {
      setStudioView(requestedSubSection);
    } else if (requestSeq) {
      setStudioView('all');
    }
  }, [requestedSubSection, requestSeq]);

  const filteredScales =
    traditionFilter === 'All'
      ? SCALES_AND_RAGAS
      : SCALES_AND_RAGAS.filter((s) => s.tradition === traditionFilter);

  const clearPlayback = () => {
    playbackTimerRef.current.forEach((id) => window.clearTimeout(id));
    playbackTimerRef.current = [];
    setIsPlayingScale(false);
    setActiveNoteId(null);
  };

  useEffect(() => {
    return () => {
      clearPlayback();
      audioEngine.stopDrone();
    };
  }, []);

  const toggleDrone = () => {
    if (droneActive) {
      audioEngine.stopDrone();
      setDroneActive(false);
    } else {
      audioEngine.startDrone(droneRootFreq);
      setDroneActive(true);
    }
  };

  const handleDroneRootChange = (freq: number) => {
    setDroneRootFreq(freq);
    if (droneActive) {
      audioEngine.startDrone(freq);
    }
  };

  const playSelectedScale = () => {
    if (isPlayingScale) {
      clearPlayback();
      return;
    }
    setIsPlayingScale(true);
    const asc = selectedScale.semitones;
    const desc = [...selectedScale.semitones].reverse().slice(1);
    const fullPattern = [...asc, ...desc];

    fullPattern.forEach((semitone, idx) => {
      const timerId = window.setTimeout(() => {
        const note = KEYBOARD_NOTES[semitone];
        if (note) {
          audioEngine.playNote(note.freq, timbre, 0.48);
          setActiveNoteId(note.id);
        }
        if (idx === fullPattern.length - 1) {
          const endId = window.setTimeout(() => {
            setIsPlayingScale(false);
            setActiveNoteId(null);
          }, 450);
          playbackTimerRef.current.push(endId);
        }
      }, idx * 420);
      playbackTimerRef.current.push(timerId);
    });
  };

  const isMl = langCode === 'ml';
  const effectiveLanguage =
    customLanguage.trim() ||
    SUPPORTED_LANGUAGES.find((l) => l.code === langCode)?.name ||
    (isMl ? 'Malayalam' : 'English');
  const showStudioPart = (sec: Exclude<StudioSectionTab, 'all'>) =>
    studioView === 'all' || studioView === sec;

  return (
    <div className="space-y-6">
      {/* ORDERED STUDIO SUB-NAVIGATION BAR */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
        {(
          [
            {id: 'all', labelMl: 'എല്ലാം (All Studio)', labelEn: 'All Studio'},
            {id: 'workbench', labelMl: '01. കീബോർഡ്, സ്കെയിൽ & തംബുരു', labelEn: '01. Keyboard & Scales'},
            {id: 'repertoire', labelMl: '02. കീർത്തനങ്ങൾ & പാട്ടുകൾ (പാടാം)', labelEn: '02. Keerthanams & Songs'},
            {id: 'karaoke', labelMl: '03. കരോക്കെ, സ്പ്ലിറ്റർ & ലിറിക്സ്', labelEn: '03. Karaoke, Splitter & Lyrics'},
            {id: 'composer', labelMl: '04. കമ്പോസർ, കോർഡ്സ് & ലിറിക്സ്', labelEn: '04. Composer, Chords & Lyrics'},
            {id: 'musicians', labelMl: '05. പ്രശസ്ത പാട്ടുകാർ & ഗാനങ്ങൾ', labelEn: '05. Famous Singers & Musicians'},
            {id: 'videos', labelMl: '06. YouTube ക്ലാസ്സുകൾ', labelEn: '06. YouTube Classes'},
          ] as {id: StudioSectionTab; labelMl: string; labelEn: string}[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStudioView(tab.id)}
            className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              studioView === tab.id
                ? 'bg-amber-700 text-white'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {isMl ? tab.labelMl : tab.labelEn}
          </button>
        ))}
      </div>

      {/* Hero Stage Split (shown on All Studio view) */}
      {studioView === 'all' && (
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-8 lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Carnatic</span>
                <span aria-hidden="true">·</span>
                <span>Hindustani</span>
                <span aria-hidden="true">·</span>
                <span>Sufi</span>
                <span aria-hidden="true">·</span>
                <span>Western</span>
              </div>

              {/* Clean Light / Dark Theme Switcher */}
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => isDark && onToggleTheme()}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    !isDark
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => !isDark && onToggleTheme()}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    isDark
                      ? 'bg-slate-950 text-amber-300 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl lg:text-[2.5rem] lg:leading-[1.15]">
              {strings.heroTitle}
            </h1>

            <p className="max-w-2xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              {strings.heroSubtitle}
            </p>
          </div>

          <div className="mt-6 space-y-5 border-t border-slate-100 pt-5 dark:border-slate-800">
            {/* Primary Malayalam + English Quick Switch + Full Language Selector */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="studio-lang-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {strings.languageLabel}
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onLangChange('ml');
                      onCustomLanguageChange('');
                    }}
                    className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      langCode === 'ml' && !customLanguage
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    മലയാളം
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLangChange('en');
                      onCustomLanguageChange('');
                    }}
                    className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      langCode === 'en' && !customLanguage
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  id="studio-lang-select"
                  value={langCode}
                  onChange={(e) => onLangChange(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.name})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={customLanguage}
                  onChange={(e) => onCustomLanguageChange(e.target.value)}
                  placeholder={strings.customLangPlaceholder}
                  aria-label={strings.customLangPlaceholder}
                  className="min-h-[44px] flex-1 min-w-[200px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-800 whitespace-nowrap shrink-0"
              >
                <ListOrdered className="h-4 w-4" aria-hidden="true" />
                <span>{strings.openRoadmap}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('voice')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <span>{strings.openLessons}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="relative min-h-[240px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800 lg:col-span-5">
          {!imgError ? (
            <img
              src={heroStudioImg}
              alt="Acoustic piano, classical tanpura, and brass metronome inside a sunlit music practice studio"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950 p-6 text-center text-white">
              <span className="font-display text-2xl font-semibold">SwaraLoka Studio</span>
              <span className="mt-1 text-xs text-amber-200">Acoustic &amp; Classical Practice Room</span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <p className="text-xs font-medium text-amber-200">
              Malayalam &amp; English Primary · Vocal, Guitar, Drums, Flute, Violin
            </p>
            <p className="mt-0.5 text-sm font-semibold">
              Carnatic · Hindustani · Sufi · Western
            </p>
          </div>
        </div>
      </section>
      )}

      {/* Interactive Synthesizer & Swara Workbench */}
      {showStudioPart('workbench') && (
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{strings.instrumentLabel}</span>
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {TIMBRES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimbre(t.id)}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    timbre === t.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{strings.notationLabel}</span>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {(
                [
                  {id: 'dual', label: strings.notationDual},
                  {id: 'swara', label: strings.notationSwara},
                  {id: 'western', label: strings.notationWestern},
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setNotation(mode.id)}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    notation === mode.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tanpura Drone + Scale Controls */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/70 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              {droneActive ? (
                <Volume2 className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              ) : (
                <VolumeX className="h-5 w-5 text-slate-400" aria-hidden="true" />
              )}
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{strings.tanpuraDrone}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Sa - Pa Continuous Shruti</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Tanpura pitch root"
                value={droneRootFreq}
                onChange={(e) => handleDroneRootChange(Number(e.target.value))}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {DRONE_ROOTS.map((r) => (
                  <option key={r.label} value={r.freq}>
                    {r.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={toggleDrone}
                className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  droneActive
                    ? 'bg-amber-700 text-white hover:bg-amber-800'
                    : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500'
                }`}
              >
                {droneActive ? strings.droneOn : strings.droneOff}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/70 lg:col-span-7">
            <div className="flex-1 min-w-[200px] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="scale-select" className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {strings.scaleExplorer}
                </label>
                <div className="flex flex-wrap gap-1">
                  {(['All', 'Carnatic', 'Hindustani', 'Sufi', 'Western'] as const).map((trad) => (
                    <button
                      key={trad}
                      type="button"
                      onClick={() => {
                        setTraditionFilter(trad);
                        const match =
                          trad === 'All'
                            ? SCALES_AND_RAGAS[0]
                            : SCALES_AND_RAGAS.find((s) => s.tradition === trad);
                        if (match) setSelectedScale(match);
                      }}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                        traditionFilter === trad
                          ? 'bg-slate-900 text-white dark:bg-amber-600'
                          : 'bg-white text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {trad}
                    </button>
                  ))}
                </div>
              </div>
              <select
                id="scale-select"
                value={selectedScale.id}
                onChange={(e) => {
                  const found = SCALES_AND_RAGAS.find((s) => s.id === e.target.value);
                  if (found) setSelectedScale(found);
                }}
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {filteredScales.map((scale) => (
                  <option key={scale.id} value={scale.id}>
                    [{scale.tradition}] {scale.carnaticName} · {scale.sufiName || scale.hindustaniName}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={playSelectedScale}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500 whitespace-nowrap shrink-0"
            >
              {isPlayingScale ? (
                <>
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{strings.stopScale}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{strings.playScale}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Scale Arohanam Metadata Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">{selectedScale.carnaticName}</span>
            <span className="mx-2" aria-hidden="true">/</span>
            <span>{selectedScale.hindustaniName}</span>
            {selectedScale.sufiName && (
              <>
                <span className="mx-2" aria-hidden="true">/</span>
                <span>{selectedScale.sufiName}</span>
              </>
            )}
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{selectedScale.mood}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono-data font-medium text-amber-800 dark:text-amber-300">
              {selectedScale.semitones.map((s) => KEYBOARD_NOTES[s]?.western ?? '').join(' ')} ({selectedScale.arohanamSwaras.join(' ')})
            </span>
            <button
              type="button"
              onClick={() => setShowScaleVideo((v) => !v)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                showScaleVideo
                  ? 'border-amber-600 bg-amber-600 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{langCode === 'ml' ? 'സ്കെയിൽ വീഡിയോ ക്ലാസ്' : 'Scale Video Class'}</span>
            </button>
          </div>
        </div>

        {showScaleVideo && (
          <InteractiveVideoPlayer
            instrument={timbre === 'vocal' ? 'vocal' : 'keyboard'}
            titleMl={`${selectedScale.carnaticName} (${selectedScale.name}) — വീഡിയോ ക്ലാസ്`}
            titleEn={`${selectedScale.name} (${selectedScale.carnaticName}) — Video Class`}
            voiceIntroMl={`${selectedScale.carnaticName} സ്കെയിൽ നോട്ടുകൾ വായിക്കുന്നതും പാടുന്നതും ഈ വീഡിയോയിൽ ശ്രദ്ധിക്കൂ.`}
            voiceIntroEn={`Watch and listen to every note of the ${selectedScale.name} / ${selectedScale.carnaticName} scale.`}
            langCode={langCode}
            steps={selectedScale.semitones.map((semi, i) => {
              const n = KEYBOARD_NOTES[semi] ?? KEYBOARD_NOTES[0];
              return {
                noteId: n.id,
                labelMl: `സ്വരം ${i + 1}: ${n.id} (${n.swara} / ${n.swaraMl})`,
                labelEn: `Note ${i + 1}: ${n.id} · ${n.swaraFull} (${n.swara})`,
                subLabel: `${n.id} · ${n.swara} · ${n.swaraMl}`,
                durationMs: 700,
              };
            })}
          />
        )}

        <NotationStaffView
          items={selectedScale.semitones.map((semi) => ({
            noteId: KEYBOARD_NOTES[semi]?.id ?? 'C4',
          }))}
          timbre={timbre}
          activeNoteId={activeNoteId}
          langCode={langCode}
          title={
            langCode === 'ml'
              ? `${selectedScale.carnaticName} — സ്റ്റാഫ് നോട്ടേഷനും അക്ഷരങ്ങളും (Alphabet + Swara)`
              : `${selectedScale.name} — Musical Staff Notation + Alphabets + Swaras`
          }
          onNoteClick={(n) => setActiveNoteId(n.id)}
        />

        <PianoKeyboard
          notation={notation}
          timbre={timbre}
          highlightedSemitones={selectedScale.semitones}
          activeNoteId={activeNoteId}
        />
      </section>
      )}

      {showStudioPart('videos') && (
      <YouTubeVideoSection
        query={`${selectedScale.carnaticName} ${selectedScale.name} ${langCode === 'ml' ? 'malayalam music lesson tutorial' : 'music scale raga tutorial'}`}
        titleMl={`${selectedScale.carnaticName} / ${selectedScale.name} — YouTube പഠന വീഡിയോകൾ`}
        titleEn={`${selectedScale.name} (${selectedScale.carnaticName}) — YouTube Video Classes`}
        langCode={langCode}
        quickQueries={[
          {
            label: langCode === 'ml' ? 'മലയാളം ക്ലാസ്' : 'Scale & Raga Guide',
            query: `${selectedScale.carnaticName} raga ${langCode === 'ml' ? 'malayalam' : 'lesson tutorial'}`,
          },
          {
            label: 'Sufi / Hindustani',
            query: `${selectedScale.sufiName || selectedScale.hindustaniName} singing keyboard tutorial`,
          },
          {
            label: 'Piano & Guitar Notes',
            query: `${selectedScale.name} piano guitar scale tutorial`,
          },
        ]}
      />
      )}

      {showStudioPart('repertoire') && (
      <RepertoirePanel
        langCode={langCode}
        timbre={timbre}
        onHighlightNote={(noteId) => setActiveNoteId(noteId)}
      />
      )}

      {showStudioPart('karaoke') && (
      <KaraokeSplitterStudio langCode={langCode} />
      )}

      {showStudioPart('composer') && (
      <SongComposerStudio langCode={langCode} />
      )}

      {showStudioPart('musicians') && (
      <MusiciansDirectory
        langCode={langCode}
        targetLanguageName={effectiveLanguage}
        initialQuery={searchPayload}
        searchSeq={requestSeq}
      />
      )}
    </div>
  );
};
