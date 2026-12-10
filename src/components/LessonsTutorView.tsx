import React, {useEffect, useRef, useState} from 'react';
import {
  BookOpen,
  Film,
  Languages,
  Loader2,
  MessageSquare,
  Mic,
  Play,
  Square,
  Video,
  Volume2,
} from 'lucide-react';
import type {UiStrings} from '../data/languages';
import {findNoteById, type VideoInstrumentKind} from '../data/musicTheory';
import {audioEngine, type InstrumentTimbre} from '../utils/audioEngine';
import {speakVoiceCoach, stopVoiceCoach} from '../utils/voiceCoach';
import {InteractiveVideoPlayer} from './InteractiveVideoPlayer';
import {NotationStaffView} from './NotationStaffView';
import {PianoKeyboard} from './PianoKeyboard';
import {YouTubeVideoSection} from './YouTubeVideoSection';

interface PlayableStep {
  note: string;
  swara: string;
  durationMs: number;
  cue?: string;
}

interface GeneratedLesson {
  title: string;
  summary: string;
  voiceScript?: string;
  keyConcepts: {heading: string; explanation: string; tip: string}[];
  playableSequence: PlayableStep[];
  practiceGoal: string;
}

interface TutorResponse {
  answer: string;
  exerciseTitle?: string;
  suggestedNotes?: PlayableStep[];
}

interface LyricsBreakdown {
  detectedLanguage: string;
  lines: {
    originalLine: string;
    phoneticGuide: string;
    meaningInTargetLanguage: string;
    singingExpression: string;
  }[];
  rhythmNote: string;
}

interface LessonsTutorViewProps {
  strings: UiStrings;
  targetLanguageName: string;
  langCode: string;
}

const SAMPLE_TOPICS = [
  'Sarali Varisai & Vocal Warmup',
  'Sufi Qawwali & Maqam Hijaz Melody',
  'Guitar 4-Chord Rhythm & Strumming',
  'Bansuri Flute Breathing & Sa-Re-Ga',
  'Carnatic Violin Bowing Basics',
];

export const LessonsTutorView: React.FC<LessonsTutorViewProps> = ({
  strings,
  targetLanguageName,
  langCode,
}) => {
  const isMl = langCode === 'ml';
  const [tradition, setTradition] = useState('Carnatic, Hindustani, Sufi & Western');
  const [instrumentFocus, setInstrumentFocus] = useState('Vocal & Keyboard');
  const [level, setLevel] = useState('Beginner');
  const [topic, setTopic] = useState(SAMPLE_TOPICS[0]);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [lesson, setLesson] = useState<GeneratedLesson | null>(null);

  // Voice TTS state
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceAudioUrl, setVoiceAudioUrl] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Animated Video-style sequence state
  const [activeStepIdx, setActiveStepIdx] = useState<number>(-1);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isPlayingSeq, setIsPlayingSeq] = useState(false);
  const timersRef = useRef<number[]>([]);

  // Self-Practice Video & Audio Recorder state
  const [recordMode, setRecordMode] = useState<'video' | 'audio'>('video');
  const [isRecording, setIsRecording] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recStreamRef = useRef<MediaStream | null>(null);
  const recChunksRef = useRef<Blob[]>([]);

  // Lyrics & Tutor state
  const [lyricsInput, setLyricsInput] = useState('');
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [lyricsError, setLyricsError] = useState<string | null>(null);
  const [lyricsData, setLyricsData] = useState<LyricsBreakdown | null>(null);

  const [questionInput, setQuestionInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [tutorData, setTutorData] = useState<TutorResponse | null>(null);
  const [imgError, setImgError] = useState(false);

  const stopSequence = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setIsPlayingSeq(false);
    setActiveNoteId(null);
    setActiveStepIdx(-1);
  };

  useEffect(() => {
    return () => {
      stopSequence();
      stopVoiceCoach();
      if (recStreamRef.current) {
        recStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (voiceAudioUrl) URL.revokeObjectURL(voiceAudioUrl);
    };
  }, []);

  const mapInstrumentToTimbre = (): InstrumentTimbre => {
    const low = instrumentFocus.toLowerCase();
    if (low.includes('flute')) return 'flute';
    if (low.includes('violin')) return 'violin';
    if (low.includes('guitar')) return 'guitar';
    if (low.includes('vocal')) return 'vocal';
    return 'piano';
  };

  const playSequence = (steps: PlayableStep[]) => {
    if (isPlayingSeq) {
      stopSequence();
      return;
    }
    if (!steps || steps.length === 0) return;

    const timbre = mapInstrumentToTimbre();
    setIsPlayingSeq(true);
    let elapsed = 0;
    steps.forEach((step, idx) => {
      const duration = Math.min(Math.max(step.durationMs || 520, 280), 1100);
      const t = window.setTimeout(() => {
        setActiveStepIdx(idx);
        const noteObj = findNoteById(step.note);
        if (noteObj) {
          audioEngine.playNote(noteObj.freq, timbre, duration / 1000);
          setActiveNoteId(noteObj.id);
        }
        if (idx === steps.length - 1) {
          const endTimer = window.setTimeout(() => {
            setIsPlayingSeq(false);
            setActiveNoteId(null);
            setActiveStepIdx(-1);
          }, duration);
          timersRef.current.push(endTimer);
        }
      }, elapsed);
      timersRef.current.push(t);
      elapsed += duration;
    });
  };

  const handleGenerateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setLessonLoading(true);
    setLessonError(null);
    setVoiceAudioUrl(null);
    setVoiceError(null);
    stopSequence();

    try {
      const res = await fetch('/api/music/lesson', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          language: targetLanguageName,
          tradition,
          instrument: instrumentFocus,
          level,
          topic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate lesson.');
      }
      setLesson(data as GeneratedLesson);
    } catch (err) {
      setLessonError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLessonLoading(false);
    }
  };

  const handleSpeakText = async (textToSpeak: string) => {
    if (!textToSpeak.trim()) return;
    setVoiceLoading(true);
    setVoiceError(null);
    try {
      const result = await speakVoiceCoach(
        textToSpeak,
        langCode,
        `Warm, clear music instructor speaking in ${targetLanguageName}`
      );
      if (result.audioUrl) {
        setVoiceAudioUrl(result.audioUrl);
        window.setTimeout(() => {
          void audioPlayerRef.current?.play();
        }, 60);
      }
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'Could not synthesize voice.');
    } finally {
      setVoiceLoading(false);
    }
  };

  const startSelfRecording = async () => {
    setRecordError(null);
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: recordMode === 'video',
      });
      recStreamRef.current = stream;
      if (liveVideoRef.current && recordMode === 'video') {
        liveVideoRef.current.srcObject = stream;
      }

      recChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const mime = recordMode === 'video' ? 'video/webm' : 'audio/webm';
        const blob = new Blob(recChunksRef.current, {type: mime});
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        recStreamRef.current = null;
      };

      recorder.start();
      setIsRecording(true);
    } catch (err) {
      setRecordError(
        err instanceof Error ? err.message : 'Camera or microphone access is required to record practice.'
      );
    }
  };

  const stopSelfRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleAnalyzeLyrics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lyricsInput.trim()) return;
    setLyricsLoading(true);
    setLyricsError(null);

    try {
      const res = await fetch('/api/music/translate-lyrics', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          lyrics: lyricsInput,
          targetLanguage: targetLanguageName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not analyze lyrics.');
      }
      setLyricsData(data as LyricsBreakdown);
    } catch (err) {
      setLyricsError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLyricsLoading(false);
    }
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim()) return;
    setTutorLoading(true);
    setTutorError(null);

    try {
      const res = await fetch('/api/music/tutor', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          language: targetLanguageName,
          tradition,
          question: questionInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach tutor.');
      }
      setTutorData(data as TutorResponse);
    } catch (err) {
      setTutorError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setTutorLoading(false);
    }
  };

  const currentStep = activeStepIdx >= 0 ? lesson?.playableSequence?.[activeStepIdx] : null;

  return (
    <div className="space-y-8">
      {/* Section 1: Voice & Animated Video AI Lesson Generator */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{strings.lessonBuilderTitle}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active Language: <span className="font-semibold text-slate-900 dark:text-slate-100">{targetLanguageName}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>Theory + Practical + Voice Narration + Animated Video Walkthrough</span>
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleGenerateLesson} className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <label htmlFor="lesson-tradition" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tradition
            </label>
            <select
              id="lesson-tradition"
              value={tradition}
              onChange={(e) => setTradition(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Carnatic, Hindustani, Sufi & Western">All Traditions</option>
              <option value="Carnatic Classical">Carnatic (കർണാടക)</option>
              <option value="Hindustani Classical">Hindustani (ഹിന്ദുസ്ഥാനി)</option>
              <option value="Sufi Qawwali & Maqam">Sufi Music (സൂഫി)</option>
              <option value="Western Theory & Pop">Western (വെസ്റ്റേൺ)</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="lesson-instrument" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Instrument
            </label>
            <select
              id="lesson-instrument"
              value={instrumentFocus}
              onChange={(e) => setInstrumentFocus(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Vocal & Keyboard">Vocal &amp; Keyboard</option>
              <option value="Guitar">Guitar</option>
              <option value="Violin">Violin</option>
              <option value="Flute / Bansuri">Flute / Bansuri</option>
              <option value="Drums & Tabla Rhythm">Drums &amp; Tabla</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="lesson-level" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {strings.lessonLevelLabel}
            </label>
            <select
              id="lesson-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="lesson-topic" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {strings.lessonTopicLabel}
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="lesson-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={lessonLoading}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {lessonLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{strings.generateLesson}</span>
              </button>
            </div>
          </div>
        </form>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_TOPICS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTopic(item)}
              className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                topic === item
                  ? 'border-amber-700 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {lessonError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
            {lessonError}
          </div>
        )}

        {lesson && (
          <div className="space-y-6 border-t border-slate-100 pt-6 dark:border-slate-800">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{lesson.title}</h3>
                <p className="max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">{lesson.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={voiceLoading}
                  onClick={() =>
                    void handleSpeakText(lesson.voiceScript || `${lesson.title}. ${lesson.summary} ${lesson.practiceGoal}`)
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-700 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200 whitespace-nowrap shrink-0"
                >
                  {voiceLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isMl ? 'വോയിസ് കേൾക്കൂ (Listen)' : 'Listen Voice Guide'}</span>
                </button>

                {lesson.playableSequence?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => playSequence(lesson.playableSequence)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500 whitespace-nowrap shrink-0"
                  >
                    {isPlayingSeq ? (
                      <>
                        <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{strings.stopScale}</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? 'വീഡിയോ ഡെമോ പ്ലേ ചെയ്യൂ' : 'Play Video Walkthrough'}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {voiceError && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
                {voiceError}
              </div>
            )}

            {voiceAudioUrl && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-800 dark:bg-amber-950/40">
                <audio ref={audioPlayerRef} controls src={voiceAudioUrl} className="w-full h-10" />
              </div>
            )}

            {lesson.keyConcepts?.length > 0 && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {lesson.keyConcepts.map((c, idx) => (
                  <div key={idx} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70 space-y-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{c.heading}</h4>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{c.explanation}</p>
                    <p className="text-xs font-medium text-amber-800 dark:text-amber-300">{c.tip}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Interactive Built-In Canvas Video Lesson + Staff Notation */}
            {lesson.playableSequence?.length > 0 && (
              <div className="space-y-4">
                <InteractiveVideoPlayer
                  instrument={
                    (instrumentFocus.toLowerCase().includes('guitar')
                      ? 'guitar'
                      : instrumentFocus.toLowerCase().includes('violin')
                        ? 'violin'
                        : instrumentFocus.toLowerCase().includes('flute')
                          ? 'flute'
                          : instrumentFocus.toLowerCase().includes('drum')
                            ? 'drums'
                            : 'vocal') as VideoInstrumentKind
                  }
                  titleMl={lesson.title}
                  titleEn={lesson.title}
                  voiceIntroMl={lesson.voiceScript || lesson.summary}
                  voiceIntroEn={lesson.voiceScript || lesson.summary}
                  langCode={langCode}
                  steps={lesson.playableSequence.map((s) => ({
                    noteId: s.note,
                    labelMl: `${s.swara} (${s.note}) — ${s.cue || ''}`,
                    labelEn: `${s.swara} (${s.note}) — ${s.cue || ''}`,
                    subLabel: `${s.note} · ${s.swara}`,
                    durationMs: s.durationMs || 650,
                  }))}
                />

                <NotationStaffView
                  items={lesson.playableSequence.map((s) => ({
                    noteId: s.note,
                    customLabel: s.swara,
                  }))}
                  timbre={mapInstrumentToTimbre()}
                  activeIdx={activeStepIdx}
                  langCode={langCode}
                />

                <div className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-white space-y-4 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                      <Film className="h-4 w-4" aria-hidden="true" />
                      <span>Note Timeline · {instrumentFocus}</span>
                    </div>
                    <div className="font-mono-data text-xs text-slate-400">
                      {currentStep
                        ? `Now Playing: ${currentStep.swara} (${currentStep.note}) — ${currentStep.cue || ''}`
                        : 'Tap any note below to hear it individually'}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                    {lesson.playableSequence.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          const found = findNoteById(s.note);
                          if (found) audioEngine.playNote(found.freq, mapInstrumentToTimbre(), 0.55);
                        }}
                        className={`min-h-[48px] rounded-lg border px-2 py-1.5 text-center transition-colors ${
                          activeStepIdx === idx
                            ? 'border-amber-400 bg-amber-600 text-white'
                            : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="text-xs font-bold">{s.swara}</div>
                        <div className="font-mono-data text-[10px] opacity-75">{s.note}</div>
                      </button>
                    ))}
                  </div>

                  <PianoKeyboard
                    notation="dual"
                    timbre={mapInstrumentToTimbre()}
                    activeNoteId={activeNoteId}
                  />
                </div>
              </div>
            )}

            {lesson.practiceGoal && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-slate-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-slate-100">
                <span className="font-semibold text-amber-900 dark:text-amber-300">Practice Goal: </span>
                {lesson.practiceGoal}
              </div>
            )}

            <YouTubeVideoSection
              compact
              query={`${instrumentFocus} ${topic} ${tradition.split(',')[0]} ${isMl ? 'malayalam OR english' : ''} tutorial`}
              titleMl={`${topic} — അനുബന്ധ YouTube വീഡിയോ ക്ലാസുകൾ`}
              titleEn={`${topic} — Matching YouTube Video Lessons`}
              langCode={langCode}
            />
          </div>
        )}
      </section>

      {!lesson && (
        <YouTubeVideoSection
          query={`${instrumentFocus} ${topic} ${isMl ? 'malayalam OR english tutorial' : 'tutorial lesson'}`}
          titleMl={`${instrumentFocus}: ${topic} — YouTube ട്യൂട്ടോറിയൽ വീഡിയോകൾ`}
          titleEn={`${instrumentFocus}: ${topic} — YouTube Video Classes`}
          langCode={langCode}
          quickQueries={[
            {
              label: isMl ? 'മലയാളം ക്ലാസ്' : 'Vocal & Carnatic',
              query: `carnatic vocal sarali varisai ${isMl ? 'malayalam' : 'tutorial'}`,
            },
            {
              label: 'Sufi / Hindustani',
              query: 'sufi singing qawwali raga yaman lesson tutorial',
            },
            {
              label: 'Guitar & Keyboard',
              query: `guitar keyboard chords scales ${isMl ? 'malayalam' : 'beginner tutorial'}`,
            },
            {
              label: 'Flute & Violin',
              query: `bansuri flute carnatic violin beginner ${isMl ? 'malayalam' : 'tutorial'}`,
            },
          ]}
        />
      )}

      {/* Section 2: Self-Practice Video & Voice Recorder */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Video className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isMl ? 'സ്വന്തം പ്രാക്ടീസ് വീഡിയോ & വോയിസ് റെക്കോർഡർ' : 'Practice Video & Voice Self-Recorder'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'നിങ്ങൾ പാടുന്നതോ ഗിറ്റാർ/വയലിൻ/ഫ്ലൂട്ട് വായിക്കുന്നതോ റെക്കോർഡ് ചെയ്ത് തിരികെ കേട്ടുനോക്കൂ'
                  : 'Record your vocal or instrument practice directly in your browser and play it back to review pitch and posture'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setRecordMode('video')}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold ${
                  recordMode === 'video'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Video + Voice
              </button>
              <button
                type="button"
                onClick={() => setRecordMode('audio')}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold ${
                  recordMode === 'audio'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Voice Only
              </button>
            </div>

            <button
              type="button"
              onClick={isRecording ? stopSelfRecording : () => void startSelfRecording()}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-slate-900 hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isMl ? 'റെക്കോർഡിംഗ് നിർത്തൂ' : 'Stop Recording'}</span>
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isMl ? 'റെക്കോർഡ് ചെയ്യൂ' : 'Start Recording'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {recordError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
            {recordError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {isRecording && recordMode === 'video' && (
            <video
              ref={liveVideoRef}
              autoPlay
              muted
              playsInline
              className="aspect-video w-full rounded-xl border border-slate-200 bg-slate-950 object-cover dark:border-slate-700"
            />
          )}
          {recordedUrl && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span>Recorded Practice Clip</span>
                <a
                  href={recordedUrl}
                  download={recordMode === 'video' ? 'practice-clip.webm' : 'practice-voice.webm'}
                  className="text-amber-700 underline dark:text-amber-300"
                >
                  Download
                </a>
              </div>
              {recordMode === 'video' ? (
                <video controls src={recordedUrl} className="aspect-video w-full rounded-lg bg-black" />
              ) : (
                <audio controls src={recordedUrl} className="w-full" />
              )}
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Song Lyrics Coach & Ask Tutor Split */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5 lg:col-span-7">
          <div className="flex items-center gap-3">
            <Languages className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{strings.lyricsCoachTitle}</h2>
          </div>

          <form onSubmit={handleAnalyzeLyrics} className="space-y-3">
            <textarea
              rows={3}
              value={lyricsInput}
              onChange={(e) => setLyricsInput(e.target.value)}
              placeholder={strings.lyricsPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={lyricsLoading || !lyricsInput.trim()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-amber-600 dark:hover:bg-amber-500"
            >
              {lyricsLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{strings.analyzeLyrics}</span>
            </button>
          </form>

          {lyricsError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
              {lyricsError}
            </div>
          )}

          {lyricsData && (
            <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Detected: <span className="font-semibold text-slate-900 dark:text-slate-100">{lyricsData.detectedLanguage}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{lyricsData.rhythmNote}</span>
              </div>
              <div className="space-y-3">
                {lyricsData.lines?.map((line, i) => (
                  <div key={i} className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/70 space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{line.originalLine}</p>
                    <p className="font-mono-data text-xs text-amber-800 dark:text-amber-300">{line.phoneticGuide}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{line.meaningInTargetLanguage}</p>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{line.singingExpression}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
            {!imgError ? (
              <img
                src="/src/assets/images/instrument_craft_detail_1796849123844.jpg"
                alt="Piano keys, acoustic strings, and handwritten musical sheet notation"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-44 w-full object-cover"
              />
            ) : (
              <div className="flex h-44 items-center justify-center bg-slate-800 text-sm text-slate-200">
                Multilingual Music Notation
              </div>
            )}
          </div>

          <div className="flex-1 rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{strings.tutorTitle}</h2>
            </div>

            <form onSubmit={handleAskTutor} className="space-y-3">
              <textarea
                rows={3}
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder={strings.tutorPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={tutorLoading || !questionInput.trim()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {tutorLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{strings.askTutor}</span>
              </button>
            </form>

            {tutorError && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
                {tutorError}
              </div>
            )}

            {tutorData && (
              <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">{tutorData.answer}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={voiceLoading}
                    onClick={() => void handleSpeakText(tutorData.answer)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-amber-700 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-500 dark:text-amber-300 dark:hover:bg-amber-950/50"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isMl ? 'ഉത്തരം വോയിസായി കേൾക്കൂ' : 'Hear Answer'}</span>
                  </button>
                  {tutorData.suggestedNotes && tutorData.suggestedNotes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => playSequence(tutorData.suggestedNotes ?? [])}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{tutorData.exerciseTitle || strings.playExercise}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
