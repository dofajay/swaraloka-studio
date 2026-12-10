import React, {useRef, useState} from 'react';
import {HelpCircle, Loader2, Play, Send, Volume2, X} from 'lucide-react';
import {findNoteById} from '../data/musicTheory';
import {audioEngine} from '../utils/audioEngine';
import {speakVoiceCoach} from '../utils/voiceCoach';

interface DoubtStep {
  note: string;
  swara: string;
  durationMs: number;
}

interface DoubtEntry {
  question: string;
  answer: string;
  exerciseTitle?: string;
  suggestedNotes?: DoubtStep[];
}

interface DoubtDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  langCode: string;
  targetLanguageName: string;
  initialContextTopic?: string;
}

const QUICK_DOUBTS_ML = [
  'രാഗം മോഹനവും ശങ്കരാഭരണവും തമ്മിലുള്ള വ്യത്യാസം എന്താണ്?',
  'ഗിറ്റാറിൽ F Major ബാർ കോർഡ് എളുപ്പത്തിൽ എങ്ങനെ പിടിക്കാം?',
  'പാടുമ്പോൾ ശ്വാസം (Breath Control) എങ്ങനെ നിയന്ത്രിക്കാം?',
  'FL Studio അല്ലെങ്കിൽ Logic Pro-യിൽ വോക്കൽ എങ്ങനെ മിക്സ് ചെയ്യാം?',
];

const QUICK_DOUBTS_EN = [
  'What is the difference between Raga Mohanam and Shankarabharanam?',
  'How do I tune a Carnatic Violin vs a Western Violin?',
  'How can I practice breath control for singing?',
  'How do I set buffer size and record vocals in Logic Pro / FL Studio?',
];

export const DoubtDrawer: React.FC<DoubtDrawerProps> = ({
  isOpen,
  onClose,
  langCode,
  targetLanguageName,
  initialContextTopic,
}) => {
  const isMl = langCode === 'ml';
  const [tradition, setTradition] = useState(initialContextTopic || 'All Music Traditions & Instruments');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<DoubtEntry[]>([]);
  const [voiceLoadingIdx, setVoiceLoadingIdx] = useState<number | null>(null);
  const [voiceAudioUrl, setVoiceAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  if (!isOpen) return null;

  const submitDoubt = async (qText: string) => {
    const clean = qText.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/music/tutor', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          language: targetLanguageName,
          tradition: initialContextTopic || tradition,
          question: clean,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not resolve doubt.');

      setHistory((prev) => [
        {
          question: clean,
          answer: data.answer as string,
          exerciseTitle: data.exerciseTitle as string | undefined,
          suggestedNotes: data.suggestedNotes as DoubtStep[] | undefined,
        },
        ...prev,
      ]);
      setQuestion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const playNotes = (notes: DoubtStep[]) => {
    let elapsed = 0;
    notes.forEach((step) => {
      const dur = Math.min(Math.max(step.durationMs || 460, 280), 900);
      window.setTimeout(() => {
        const found = findNoteById(step.note);
        if (found) audioEngine.playNote(found.freq, 'piano', dur / 1000);
      }, elapsed);
      elapsed += dur;
    });
  };

  const speakAnswer = async (text: string, idx: number) => {
    setVoiceLoadingIdx(idx);
    try {
      const result = await speakVoiceCoach(
        text,
        langCode,
        `Helpful, clear music teacher answering in ${targetLanguageName}`
      );
      if (result.audioUrl) {
        setVoiceAudioUrl(result.audioUrl);
        window.setTimeout(() => void audioRef.current?.play(), 60);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice playback error.');
    } finally {
      setVoiceLoadingIdx(null);
    }
  };

  const quickList = isMl ? QUICK_DOUBTS_ML : QUICK_DOUBTS_EN;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doubt-drawer-title"
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <h2 id="doubt-drawer-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isMl ? 'സംശയം ചോദിക്കൂ (Ask Any Music Doubt)' : 'Ask Any Music Doubt'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {targetLanguageName} · Carnatic, Hindustani, Sufi, Western, Instruments &amp; DAW
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close doubt drawer"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="space-y-2">
            <label htmlFor="doubt-context" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isMl ? 'വിഷയം തിരഞ്ഞെടുക്കുക' : 'Topic Context'}
            </label>
            <select
              id="doubt-context"
              value={tradition}
              onChange={(e) => setTradition(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="All Music Traditions & Instruments">All Traditions &amp; Instruments</option>
              <option value="Carnatic & Hindustani Classical">Carnatic &amp; Hindustani</option>
              <option value="Sufi Qawwali & Maqam">Sufi Music</option>
              <option value="Guitar, Violin, Flute & Drums">Guitar, Violin, Flute &amp; Drums</option>
              <option value="Logic Pro, Studio One, Cubase, FL Studio, Pro Tools">
                DAW Software (Logic / FL / Cubase / Studio One / Pro Tools)
              </option>
            </select>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitDoubt(question);
            }}
            className="space-y-3"
          >
            <textarea
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                isMl
                  ? 'നിങ്ങളുടെ സംശയം ഇവിടെ മലയാളത്തിലോ ഇംഗ്ലീഷിലോ ടൈപ്പ് ചെയ്യൂ...'
                  : 'Type your doubt here in any language...'
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>{isMl ? 'സംശയം ചോദിക്കൂ' : 'Get Instant Answer'}</span>
            </button>
          </form>

          {/* Quick Doubt Prompts */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isMl ? 'സാധാരണ സംശയങ്ങൾ (Quick Questions)' : 'Quick Sample Questions'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {quickList.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void submitDoubt(q)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
              {error}
            </div>
          )}

          {voiceAudioUrl && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
              <audio ref={audioRef} controls src={voiceAudioUrl} className="w-full h-10" />
            </div>
          )}

          {/* Answer History */}
          <div className="space-y-4">
            {history.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/70 space-y-3"
              >
                <div className="text-xs font-bold text-amber-800 dark:text-amber-300">{item.question}</div>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
                  {item.answer}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={voiceLoadingIdx === idx}
                    onClick={() => void speakAnswer(item.answer, idx)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-700 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-500 dark:text-amber-300"
                  >
                    {voiceLoadingIdx === idx ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    <span>{isMl ? 'കേൾക്കൂ' : 'Listen'}</span>
                  </button>
                  {item.suggestedNotes && item.suggestedNotes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => playNotes(item.suggestedNotes ?? [])}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{item.exerciseTitle || (isMl ? 'നോട്സ് കേൾക്കൂ' : 'Play Notes')}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
