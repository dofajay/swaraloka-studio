import React, {useEffect, useRef, useState} from 'react';
import {
  Clock,
  Compass,
  Download,
  Flame,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import {findGuitarChordOrTriad} from '../data/musicTheory';
import {audioEngine} from '../utils/audioEngine';

interface MusicEssentialsSuiteProps {
  langCode: string;
}

interface KeyFamilyDef {
  key: string;
  relMinor: string;
  signature: string;
  familyChords: string[];
  carnaticNote: string;
}

const CIRCLE_OF_FIFTHS_KEYS: KeyFamilyDef[] = [
  {key: 'C', relMinor: 'Am', signature: '0 ♯ / ♭', familyChords: ['C', 'Dm', 'Em', 'F', 'G', 'Am'], carnaticNote: '1 Kattai (White 1)'},
  {key: 'G', relMinor: 'Em', signature: '1 ♯ (F#)', familyChords: ['G', 'Am', 'Bm', 'C', 'D', 'Em'], carnaticNote: '5 Kattai (White 5)'},
  {key: 'D', relMinor: 'Bm', signature: '2 ♯ (F#,C#)', familyChords: ['D', 'Em', 'F#m', 'G', 'A', 'Bm'], carnaticNote: '2 Kattai (White 2)'},
  {key: 'A', relMinor: 'F#m', signature: '3 ♯', familyChords: ['A', 'Bm', 'C#m', 'D', 'E', 'F#m'], carnaticNote: '6 Kattai (White 6)'},
  {key: 'E', relMinor: 'C#m', signature: '4 ♯', familyChords: ['E', 'F#m', 'G#m', 'A', 'B', 'C#m'], carnaticNote: '3 Kattai (White 3)'},
  {key: 'B', relMinor: 'G#m', signature: '5 ♯', familyChords: ['B', 'C#m', 'D#m', 'E', 'F#', 'G#m'], carnaticNote: '7 Kattai (White 7)'},
  {key: 'F#', relMinor: 'D#m', signature: '6 ♯', familyChords: ['F#', 'G#m', 'A#m', 'B', 'C#', 'D#m'], carnaticNote: '4.5 Kattai (Black 3)'},
  {key: 'Db', relMinor: 'Bbm', signature: '5 ♭', familyChords: ['Db', 'Ebm', 'Fm', 'Gb', 'Ab', 'Bbm'], carnaticNote: '1.5 Kattai (Black 1)'},
  {key: 'Ab', relMinor: 'Fm', signature: '4 ♭', familyChords: ['Ab', 'Bbm', 'Cm', 'Db', 'Eb', 'Fm'], carnaticNote: '5.5 Kattai (Black 4)'},
  {key: 'Eb', relMinor: 'Cm', signature: '3 ♭', familyChords: ['Eb', 'Fm', 'Gm', 'Ab', 'Bb', 'Cm'], carnaticNote: '2.5 Kattai (Black 2)'},
  {key: 'Bb', relMinor: 'Gm', signature: '2 ♭ (Bb,Eb)', familyChords: ['Bb', 'Cm', 'Dm', 'Eb', 'F', 'Gm'], carnaticNote: '6.5 Kattai (Black 5)'},
  {key: 'F', relMinor: 'Dm', signature: '1 ♭ (Bb)', familyChords: ['F', 'Gm', 'Am', 'Bb', 'C', 'Dm'], carnaticNote: '4 Kattai (White 4)'},
];

const TRADITION_BRIDGE_ROWS = [
  {western: 'Ionian (Major)', carnatic: 'Shankarabharanam (29)', hindustani: 'Bilawal', moodMl: 'ശുദ്ധം, സന്തോഷം'},
  {western: 'Lydian', carnatic: 'Mechakalyani (65)', hindustani: 'Yaman / Kalyan', moodMl: 'ഭക്തി, സായാഹ്ന ശോഭ'},
  {western: 'Dorian', carnatic: 'Kharaharapriya (22)', hindustani: 'Kafi', moodMl: 'ഗൗരവം, ഗസൽ ഭാവം'},
  {western: 'Mixolydian', carnatic: 'Harikambhoji (28)', hindustani: 'Khamaj', moodMl: 'സൂഫി ഖവാലി, ലളിതം'},
  {western: 'Aeolian (Natural Minor)', carnatic: 'Natabhairavi (20)', hindustani: 'Asavari', moodMl: 'വിരഹം, മെലഡി'},
  {western: 'Double Harmonic (Hijaz)', carnatic: 'Mayamalavagowla (15)', hindustani: 'Bhairav', moodMl: 'പ്രഭാത ഭക്തി, സൂഫി'},
];

const PRACTICE_LOG_KEY = 'swaraloka_daily_riyaz_v1';

interface PracticeLogState {
  lastDate: string;
  todaySeconds: number;
  streakDays: number;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const MusicEssentialsSuite: React.FC<MusicEssentialsSuiteProps> = ({langCode}) => {
  const isMl = langCode === 'ml';
  const [selectedKeyIdx, setSelectedKeyIdx] = useState(0);

  // Daily Riyaz Timer & Streak
  const [practiceLog, setPracticeLog] = useState<PracticeLogState>(() => {
    const today = getTodayIso();
    try {
      const raw = localStorage.getItem(PRACTICE_LOG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PracticeLogState;
        if (parsed.lastDate === today) return parsed;
        return {
          lastDate: today,
          todaySeconds: 0,
          streakDays: parsed.todaySeconds >= 60 ? parsed.streakDays + 1 : parsed.streakDays,
        };
      }
    } catch {
      // ignore
    }
    return {lastDate: today, todaySeconds: 0, streakDays: 1};
  });
  const [timerRunning, setTimerRunning] = useState(false);

  // Quick Self-Practice Audio Recorder
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recStreamRef = useRef<MediaStream | null>(null);
  const recChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(PRACTICE_LOG_KEY, JSON.stringify(practiceLog));
    } catch {
      // ignore
    }
  }, [practiceLog]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setPracticeLog((prev) => ({
        ...prev,
        lastDate: getTodayIso(),
        todaySeconds: prev.todaySeconds + 1,
      }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (recStreamRef.current) {
        recStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (recordedUrl) {
        URL.revokeObjectURL(recordedUrl);
      }
    };
  }, [recordedUrl]);

  const startSelfRecording = async () => {
    setRecordError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      recStreamRef.current = stream;
      recChunksRef.current = [];

      const mr = new MediaRecorder(stream);
      recorderRef.current = mr;

      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(recChunksRef.current, {type: mr.mimeType || 'audio/webm'});
        const nextUrl = URL.createObjectURL(blob);
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
        stream.getTracks().forEach((t) => t.stop());
        recStreamRef.current = null;
      };

      mr.start();
      setRecordSeconds(0);
      setIsRecording(true);
    } catch (err) {
      setRecordError(
        err instanceof Error ? err.message : 'Microphone permission required for recording.'
      );
    }
  };

  const stopSelfRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const activeKey = CIRCLE_OF_FIFTHS_KEYS[selectedKeyIdx];
  const mins = Math.floor(practiceLog.todaySeconds / 60);
  const secs = practiceLog.todaySeconds % 60;
  const dailyGoalPct = Math.min(100, Math.round((practiceLog.todaySeconds / 900) * 100));

  return (
    <div className="space-y-6">
      {/* Row 1: Daily Practice Timer + Self-Practice Audio Recorder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Daily Riyaz / Practice Tracker */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Clock className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {isMl ? 'ദിവസേന പ്രാക്ടീസ് (Riyaz) ടൈമറും ലക്ഷ്യവും' : 'Daily Riyaz Practice Timer & Streak'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isMl ? 'ദിവസവും 15 മിനിറ്റ് സാധകം ചെയ്യാൻ ടൈമർ ഓൺ ആക്കൂ' : 'Track your daily 15-minute music practice habit'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 font-mono-data text-xs font-bold text-amber-800 dark:text-amber-300">
              <Flame className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>{practiceLog.streakDays}d Streak</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-mono-data text-3xl font-bold text-slate-950 dark:text-white">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isMl ? `ഇന്നത്തെ ലക്ഷ്യം: 15:00 (${dailyGoalPct}%)` : `Daily Goal: 15:00 (${dailyGoalPct}%)`}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((v) => !v)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                  timerRunning ? 'bg-slate-900 dark:bg-slate-700' : 'bg-amber-700 hover:bg-amber-800'
                }`}
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{timerRunning ? (isMl ? 'നിർത്തൂ' : 'Pause') : isMl ? 'സാധകം തുടങ്ങൂ' : 'Start Timer'}</span>
              </button>

              <button
                type="button"
                aria-label="Reset today's practice timer"
                onClick={() => {
                  setTimerRunning(false);
                  setPracticeLog((prev) => ({...prev, todaySeconds: 0}));
                }}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-amber-600 transition-all duration-300"
              style={{width: `${dailyGoalPct}%`}}
            />
          </div>
        </section>

        {/* Self-Practice Audio Recorder */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Mic className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {isMl ? 'വോയ്‌സ് / വാദ്യം റെക്കോർഡ് & റീപ്ലേ സ്റ്റുഡിയോ' : 'Self-Practice Voice & Instrument Recorder'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isMl
                    ? 'സ്വന്തം പാട്ടോ ഗിറ്റാറോ റെക്കോർഡ് ചെയ്ത് ഉടൻ തിരിച്ചു കേട്ട് തെറ്റുകൾ തിരുത്താം'
                    : 'Record your own singing or playing and listen back immediately to spot pitch or timing gaps'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={isRecording ? stopSelfRecording : () => void startSelfRecording()}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-700 hover:bg-amber-800'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  <span>{isMl ? `നിർത്തൂ (${recordSeconds}s)` : `Stop (${recordSeconds}s)`}</span>
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" />
                  <span>{isMl ? 'റെക്കോർഡ് തുടങ്ങൂ' : 'Record Practice'}</span>
                </>
              )}
            </button>
          </div>

          {recordError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {recordError}
            </div>
          )}

          {recordedUrl ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/70">
              <audio controls src={recordedUrl} className="h-9 flex-1 min-w-[180px]" />
              <a
                href={recordedUrl}
                download={`swaraloka-practice-${recordSeconds}s.webm`}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isMl ? 'സേവ്' : 'Save'}</span>
              </a>
              <button
                type="button"
                aria-label="Delete recording"
                onClick={() => {
                  URL.revokeObjectURL(recordedUrl);
                  setRecordedUrl(null);
                }}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-300 bg-white text-red-600 hover:bg-red-50 dark:border-slate-700 dark:bg-slate-900"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              {isMl
                ? 'റെക്കോർഡ് ചെയ്യുമ്പോൾ നിങ്ങളുടെ ശബ്ദം കൃത്യമായി ഇവിടെ കേൾക്കാനും ഫോണിലേക്ക് ഡൗൺലോഡ് ചെയ്യാനും കഴിയും.'
                : 'Press "Record Practice" to capture a phrase — play back instantly or save the clip to your device.'}
            </div>
          )}
        </section>
      </div>

      {/* Row 2: Interactive Circle of Fifths + Carnatic/Hindustani/Western Mode Bridge */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Circle of Fifths Explorer */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4 lg:col-span-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <Compass className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? 'സർക്കിൾ ഓഫ് ഫിഫ്ത്സ് (ഏത് കീയ്ക്കും ചേരുന്ന കോർഡുകൾ)'
                  : 'Circle of Fifths & Family Chords Explorer'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'ഏത് Key തിരഞ്ഞെടുത്താലും അതിന്റെ റിലേറ്റീവ് മൈനറും 6 പ്രധാന കോർഡുകളും കേൾക്കാം'
                  : 'Pick any musical key to see its Kattai pitch, Relative Minor, and clickable 6 family chords'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {CIRCLE_OF_FIFTHS_KEYS.map((item, idx) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedKeyIdx(idx)}
                className={`min-h-[42px] rounded-xl border px-2 py-1.5 text-center transition-colors ${
                  idx === selectedKeyIdx
                    ? 'border-amber-700 bg-amber-700 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="font-mono-data text-sm font-bold">{item.key}</div>
                <div className="text-[10px] opacity-80">{item.relMinor}</div>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-950 dark:text-amber-100">
                {activeKey.key} Major · Relative Minor: {activeKey.relMinor}
              </span>
              <span className="font-mono-data text-slate-600 dark:text-slate-300">
                {activeKey.signature} · {activeKey.carnaticNote}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {activeKey.familyChords.map((ch, idx) => {
                const numerals = ['I', 'ii', 'iii', 'IV', 'V', 'vi'];
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => audioEngine.strumGuitarChord(findGuitarChordOrTriad(ch).freqs)}
                    className="flex flex-col items-center justify-center rounded-lg border border-amber-300 bg-white py-2 text-center hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                  >
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">{numerals[idx]}</span>
                    <span className="font-mono-data text-xs font-bold text-slate-900 dark:text-slate-100">
                      {ch}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Carnatic ↔ Hindustani ↔ Western Bridge Table */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4 lg:col-span-6">
          <div className="border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {isMl
                ? 'കർണാടക ↔ ഹിന്ദുസ്ഥാനി ↔ വെസ്റ്റേൺ രാഗ താരതമ്യം'
                : 'Carnatic ↔ Hindustani ↔ Western Modes Bridge'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isMl
                ? 'ഒരേ സ്വരസ്ഥാനങ്ങളുള്ള 3 സംഗീത ശൈലികളിലെ രാഗങ്ങളുടെയും സ്കെയിലുകളുടെയും പേരുകൾ'
                : 'Instant cross-reference between Western modes, Carnatic Melakarta, and Hindustani Thaats'}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2 pr-2">Western</th>
                  <th className="pb-2 pr-2">Carnatic</th>
                  <th className="pb-2 pr-2">Hindustani</th>
                  <th className="pb-2">{isMl ? 'ഭാവം' : 'Mood'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {TRADITION_BRIDGE_ROWS.map((row) => (
                  <tr key={row.western} className="text-slate-800 dark:text-slate-200">
                    <td className="py-2 pr-2 font-semibold">{row.western}</td>
                    <td className="py-2 pr-2 font-medium text-amber-800 dark:text-amber-300">{row.carnatic}</td>
                    <td className="py-2 pr-2">{row.hindustani}</td>
                    <td className="py-2 text-[11px] text-slate-500 dark:text-slate-400">{row.moodMl}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
