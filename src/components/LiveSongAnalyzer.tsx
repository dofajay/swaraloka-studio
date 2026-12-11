import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  Drum,
  FileAudio,
  Guitar,
  Loader2,
  Mic,
  MicOff,
  Music,
  Piano,
  Play,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  FLUTE_FINGERINGS,
  KEYBOARD_NOTES,
  findGuitarChordOrTriad,
  findNoteById,
  type GuitarChord,
} from '../data/musicTheory';
import {
  audioEngine,
  detectChordFromSpectrum,
  detectPitchAutocorrelation,
  freqToNoteDetails,
  type DetectedLiveChord,
} from '../utils/audioEngine';
import {
  computeMedianBpmFromOnsets,
  identifyVocalScaleFromHistogram,
  type VocalScaleMatch,
} from '../utils/musicAnalysis';
import {speakVoiceCoach} from '../utils/voiceCoach';

interface LiveSongAnalyzerProps {
  langCode: string;
  targetLanguageName?: string;
}

const NOTE_CLASS_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SWARA_MAP_BY_PC = ['S', 'R1', 'R2', 'G2', 'G3', 'M1', 'M2', 'P', 'D1', 'D2', 'N2', 'N3'];
const KATTAI_BY_PC: Record<string, {kattai: string; freq: number}> = {
  C: {kattai: '1 Kattai (സ)', freq: 261.63},
  'C#': {kattai: '1.5 Kattai', freq: 277.18},
  D: {kattai: '2 Kattai', freq: 293.66},
  'D#': {kattai: '2.5 Kattai', freq: 311.13},
  E: {kattai: '3 Kattai', freq: 329.63},
  F: {kattai: '4 Kattai', freq: 349.23},
  'F#': {kattai: '4.5 Kattai', freq: 369.99},
  G: {kattai: '5 Kattai', freq: 392.0},
  'G#': {kattai: '5.5 Kattai', freq: 415.3},
  A: {kattai: '6 Kattai', freq: 440.0},
  'A#': {kattai: '6.5 Kattai', freq: 466.16},
  B: {kattai: '7 Kattai', freq: 493.88},
};

const MINI_PIANO_NOTES = KEYBOARD_NOTES.slice(0, 17); // C4..E5

interface AiSongDeepAnalysis {
  summary: string;
  refinedRagaOrScale: string;
  recommendedChords: string[];
  capoTip: string;
  strummingPattern: string;
  instrumentPositionsNote: string;
}

interface ViolinNotePosition {
  stringLabel: string;
  finger: string;
  noteName: string;
}

function getViolinPositionsForPitchClasses(
  pitchClasses: number[],
  tuningMode: 'western' | 'carnatic'
): ViolinNotePosition[] {
  // Western: G3(7), D4(2), A4(9), E5(4) | Carnatic (1 Kattai): Pa G3(7), Sa C4(0), Pa G4(7), Sa C5(0)
  const strings =
    tuningMode === 'western'
      ? [
          {label: '4th (G)', openMidi: 55},
          {label: '3rd (D)', openMidi: 62},
          {label: '2nd (A)', openMidi: 69},
          {label: '1st (E)', openMidi: 76},
        ]
      : [
          {label: '4th (Mandra Pa · G3)', openMidi: 55},
          {label: '3rd (Madhya Sa · C4)', openMidi: 60},
          {label: '2nd (Madhya Pa · G4)', openMidi: 67},
          {label: '1st (Tara Sa · C5)', openMidi: 72},
        ];

  const fingerLabels = ['Open (0)', '1st Finger', '2nd Finger', '3rd Finger', '4th Finger'];
  const matches: ViolinNotePosition[] = [];

  for (const s of strings) {
    let foundOnString = false;
    for (let semitone = 0; semitone <= 6; semitone++) {
      const midi = s.openMidi + semitone;
      const pc = ((midi % 12) + 12) % 12;
      if (pitchClasses.includes(pc)) {
        const fingerIdx = semitone === 0 ? 0 : semitone <= 2 ? 1 : semitone <= 4 ? 2 : semitone <= 5 ? 3 : 4;
        const swara = SWARA_MAP_BY_PC[pc];
        matches.push({
          stringLabel: s.label,
          finger: `${fingerLabels[fingerIdx]} (+${semitone} semi)`,
          noteName: `${NOTE_CLASS_NAMES[pc]} (${swara})`,
        });
        foundOnString = true;
        break;
      }
    }
    if (!foundOnString) {
      matches.push({
        stringLabel: s.label,
        finger: 'Mute / Skip',
        noteName: '-',
      });
    }
  }
  return matches;
}

const ChordFretboardSvg: React.FC<{chord: GuitarChord}> = ({chord}) => {
  const stringX = [26, 48, 70, 92, 114, 136];
  const frets = chord.frets;
  const positiveFrets = frets.filter((f) => f > 0);
  const minPos = positiveFrets.length > 0 ? Math.min(...positiveFrets) : 1;
  const maxPos = positiveFrets.length > 0 ? Math.max(...positiveFrets) : 4;
  const startFret = maxPos > 4 ? minPos : 1;

  return (
    <svg viewBox="0 0 166 168" className="w-full max-w-[155px]" aria-label={`${chord.id} guitar chord diagram`}>
      <rect x="6" y="6" width="154" height="156" rx="10" className="fill-slate-50 dark:fill-slate-800/80" />
      <text x="83" y="21" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[12px] font-bold">
        {chord.id}
      </text>

      {startFret === 1 ? (
        <line x1="26" y1="38" x2="136" y2="38" stroke="currentColor" strokeWidth="4" className="text-slate-900 dark:text-slate-100" />
      ) : (
        <text x="12" y="54" className="fill-amber-700 dark:fill-amber-300 text-[9px] font-bold">
          {startFret}fr
        </text>
      )}

      {[1, 2, 3, 4].map((row) => (
        <line
          key={row}
          x1="26"
          y1={38 + row * 24}
          x2="136"
          y2={38 + row * 24}
          stroke="currentColor"
          strokeWidth="1.2"
          className="text-slate-300 dark:text-slate-600"
        />
      ))}

      {stringX.map((x, idx) => (
        <g key={idx}>
          <line
            x1={x}
            y1="38"
            x2={x}
            y2="134"
            stroke="currentColor"
            strokeWidth={idx < 2 ? '2' : '1.3'}
            className="text-slate-400 dark:text-slate-500"
          />
          {frets[idx] === -1 && (
            <text x={x} y="33" textAnchor="middle" className="fill-rose-600 dark:fill-rose-400 text-[10px] font-bold">
              X
            </text>
          )}
          {frets[idx] === 0 && (
            <circle cx={x} cy="30" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-emerald-600 dark:text-emerald-400" />
          )}
          {frets[idx] > 0 && (() => {
            const relFret = frets[idx] - startFret + 1;
            const cy = 38 + (relFret - 0.5) * 24;
            return (
              <g>
                <circle cx={x} cy={cy} r="7.5" className="fill-amber-700 dark:fill-amber-500" />
                <text x={x} y={cy + 3.2} textAnchor="middle" className="fill-white text-[9px] font-bold">
                  {chord.fingers[idx] === 'B' ? frets[idx] : chord.fingers[idx]}
                </text>
              </g>
            );
          })()}
        </g>
      ))}

      <text x="83" y="152" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-medium">
        {chord.notes.slice(0, 4).join(' · ')}
      </text>
    </svg>
  );
};

export const LiveSongAnalyzer: React.FC<LiveSongAnalyzerProps> = ({
  langCode,
  targetLanguageName,
}) => {
  const isMl = langCode === 'ml';
  const effectiveLanguage = targetLanguageName || (isMl ? 'Malayalam' : 'English');
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState('');
  const [inputMode, setInputMode] = useState<'sing' | 'instrument'>('sing');
  const [violinTuning, setViolinTuning] = useState<'carnatic' | 'western'>('carnatic');

  // Audio file upload & offline analysis state
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState<string | null>(null);
  const [fileAnalyzing, setFileAnalyzing] = useState(false);
  const [fileStatusMsg, setFileStatusMsg] = useState('');
  const [rootDroneOn, setRootDroneOn] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Simultaneous acoustic states
  const [liveNote, setLiveNote] = useState<{
    noteId: string;
    swara: string;
    freq: number;
    cents: number;
  } | null>(null);
  const [liveDetectedChord, setLiveDetectedChord] = useState<DetectedLiveChord | null>(null);
  const [capturedTrail, setCapturedTrail] = useState<string[]>([]);
  const [detectedChordsHistory, setDetectedChordsHistory] = useState<string[]>([]);
  const [topScale, setTopScale] = useState<VocalScaleMatch | null>(null);
  const [tempoResult, setTempoResult] = useState<{
    bpm: number;
    feelMl: string;
    feelEn: string;
  } | null>(null);
  const [selectedChordId, setSelectedChordId] = useState<string>('C');
  const [songHint, setSongHint] = useState('');

  // AI Deep Insight
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AiSongDeepAnalysis | null>(null);

  const micStreamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastSampleMsRef = useRef<number>(0);
  const lastChordUiMsRef = useRef<number>(0);
  const pitchCountsRef = useRef<number[]>(new Array(12).fill(0));
  const chordStabilityRef = useRef<{name: string; count: number}>({name: '', count: 0});
  const onsetTimestampsRef = useRef<number[]>([]);
  const prevRmsRef = useRef<number>(0);
  const lastOnsetMsRef = useRef<number>(0);

  const stopListening = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    analyserRef.current = null;
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
      audioEngine.stopDrone();
    };
  }, [stopListening]);

  useEffect(() => {
    return () => {
      if (uploadedAudioUrl) URL.revokeObjectURL(uploadedAudioUrl);
    };
  }, [uploadedAudioUrl]);

  const startUnifiedAnalyzer = async () => {
    setMicError('');
    setAiAnalysis(null);
    if (isListening) {
      stopListening();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError(
        isMl
          ? 'ഈ ബ്രൗസറിൽ മൈക്രോഫോൺ സപ്പോർട്ട് ലഭ്യമല്ല.'
          : 'Microphone capture is not supported in this browser.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      micStreamRef.current = stream;
      const ctx = audioEngine.getContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      analyserRef.current = analyser;

      pitchCountsRef.current = new Array(12).fill(0);
      onsetTimestampsRef.current = [];
      prevRmsRef.current = 0;
      lastOnsetMsRef.current = 0;
      chordStabilityRef.current = {name: '', count: 0};
      setCapturedTrail([]);
      setDetectedChordsHistory([]);
      setTopScale(null);
      setTempoResult(null);
      setLiveDetectedChord(null);
      setIsListening(true);

      const timeBuffer = new Float32Array(analyser.fftSize);
      const freqBuffer = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!analyserRef.current) return;
        const an = analyserRef.current;
        an.getFloatTimeDomainData(timeBuffer);
        an.getByteFrequencyData(freqBuffer);

        // RMS calculation for beat onset
        let sumSq = 0;
        for (let i = 0; i < timeBuffer.length; i++) {
          sumSq += timeBuffer[i] * timeBuffer[i];
        }
        const rms = Math.sqrt(sumSq / timeBuffer.length);
        const now = performance.now();

        // 1. Live Beat / Tala Onset Detection
        if (
          rms > 0.032 &&
          rms > prevRmsRef.current * 1.45 &&
          now - lastOnsetMsRef.current > 240
        ) {
          lastOnsetMsRef.current = now;
          const next = [...onsetTimestampsRef.current.slice(-16), now];
          onsetTimestampsRef.current = next;
          const bpmStats = computeMedianBpmFromOnsets(next);
          if (bpmStats) {
            setTempoResult(bpmStats);
          }
        }
        prevRmsRef.current = prevRmsRef.current * 0.8 + rms * 0.2;

        // 2. Monophonic Pitch & Vocal/Instrument Scale Identification
        const freq = detectPitchAutocorrelation(timeBuffer, ctx.sampleRate);
        if (freq) {
          const det = freqToNoteDetails(freq);
          setLiveNote(det);
          if (now - lastSampleMsRef.current > 150) {
            lastSampleMsRef.current = now;
            const bare = det.noteId.replace(/[0-9]/g, '');
            const pc = NOTE_CLASS_NAMES.indexOf(bare);
            if (pc !== -1) {
              pitchCountsRef.current[pc] += 1;
              setCapturedTrail((prev) =>
                prev[prev.length - 1] === `${bare}(${det.swara})`
                  ? prev
                  : [...prev.slice(-13), `${bare}(${det.swara})`]
              );

              const maxHits = Math.max(...pitchCountsRef.current);
              const domPc = pitchCountsRef.current.indexOf(maxHits);
              const matches = identifyVocalScaleFromHistogram(pitchCountsRef.current, domPc);
              if (matches[0]) {
                setTopScale(matches[0]);
                // If user hasn't detected a live instrument chord yet, sync active chord to the scale tonic/progression
                setSelectedChordId((curr) =>
                  chordStabilityRef.current.count >= 2 ? curr : matches[0].compatibleChords[0] || 'C'
                );
              }
            }
          }
        }

        // 3. Polyphonic Spectrum Chord Detection (Instruments OR Vocal Formant Harmony)
        if (now - lastChordUiMsRef.current > 120) {
          lastChordUiMsRef.current = now;
          const detectedChord = detectChordFromSpectrum(freqBuffer, ctx.sampleRate, an.fftSize);
          if (detectedChord) {
            if (chordStabilityRef.current.name === detectedChord.chordName) {
              chordStabilityRef.current.count += 1;
            } else {
              chordStabilityRef.current = {name: detectedChord.chordName, count: 1};
            }
            if (chordStabilityRef.current.count >= 2) {
              setLiveDetectedChord(detectedChord);
              setSelectedChordId(detectedChord.chordName);
              setDetectedChordsHistory((prev) =>
                prev[prev.length - 1] === detectedChord.chordName
                  ? prev
                  : [...prev.slice(-7), detectedChord.chordName]
              );
            }
          }
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setMicError(
        isMl
          ? 'മൈക്രോഫോൺ അനുമതി ലഭിച്ചില്ല. ബ്രൗസർ സെറ്റിംഗ്സിൽ Mic Allow ചെയ്യുക.'
          : 'Microphone access denied. Please allow microphone permissions.'
      );
      stopListening();
    }
  };

  // Auto-generated chords combining live spectrum + vocal scale harmony
  const generatedProgression = useMemo<string[]>(() => {
    if (aiAnalysis?.recommendedChords?.length) {
      return aiAnalysis.recommendedChords;
    }
    if (topScale?.compatibleChords?.length) {
      return topScale.compatibleChords;
    }
    if (detectedChordsHistory.length >= 2) {
      return detectedChordsHistory.slice(-4);
    }
    return ['C', 'G', 'Am', 'F'];
  }, [aiAnalysis, topScale, detectedChordsHistory]);

  // Active chord being inspected across ALL instruments
  const activeChordObj = useMemo(
    () => findGuitarChordOrTriad(selectedChordId),
    [selectedChordId]
  );

  // Pitch classes present in active chord (e.g. C Major -> [0, 4, 7])
  const activeChordPitchClasses = useMemo(() => {
    const cleanRoot = activeChordObj.id.replace(/(m7|maj7|m|7|sus4|dim)$/i, '');
    const normRoot =
      cleanRoot === 'Bb'
        ? 'A#'
        : cleanRoot === 'Eb'
          ? 'D#'
          : cleanRoot === 'Ab'
            ? 'G#'
            : cleanRoot === 'Db'
              ? 'C#'
              : cleanRoot === 'Gb'
                ? 'F#'
                : cleanRoot;
    const rootPc = Math.max(0, NOTE_CLASS_NAMES.indexOf(normRoot));
    const lower = activeChordObj.id.toLowerCase();
    const isMin = lower.includes('m') && !lower.includes('maj');
    const is7 = lower.includes('7') && !lower.includes('maj7');
    const intervals = isMin ? [0, 3, 7] : is7 ? [0, 4, 7, 10] : [0, 4, 7];
    return intervals.map((iv) => (rootPc + iv) % 12);
  }, [activeChordObj.id]);

  // Matching flute fingering for the active root note (or live sung swara)
  const activeFluteFingering = useMemo(() => {
    const targetPc = activeChordPitchClasses[0] ?? 0;
    const noteLetter = NOTE_CLASS_NAMES[targetPc].replace('#', '');
    return (
      FLUTE_FINGERINGS.find((f) => f.western.startsWith(noteLetter)) ?? FLUTE_FINGERINGS[0]
    );
  }, [activeChordPitchClasses]);

  const violinPositions = useMemo(
    () => getViolinPositionsForPitchClasses(activeChordPitchClasses, violinTuning),
    [activeChordPitchClasses, violinTuning]
  );

  const playActiveChordOnInstruments = (timbre: 'guitar' | 'piano' | 'violin') => {
    audioEngine.playChord(activeChordObj.freqs, timbre);
  };

  const resolvedRootNote = useMemo(() => {
    if (topScale?.root) return topScale.root;
    const raw = (liveDetectedChord?.chordName || activeChordObj.id).replace(/(m7|maj7|m|7|sus4|dim)$/i, '');
    return raw === 'Bb'
      ? 'A#'
      : raw === 'Eb'
        ? 'D#'
        : raw === 'Ab'
          ? 'G#'
          : raw === 'Db'
            ? 'C#'
            : raw === 'Gb'
              ? 'F#'
              : NOTE_CLASS_NAMES.includes(raw)
                ? raw
                : 'C';
  }, [topScale?.root, liveDetectedChord?.chordName, activeChordObj.id]);

  const rootMeta = KATTAI_BY_PC[resolvedRootNote] ?? KATTAI_BY_PC.C;

  const toggleRootDrone = () => {
    if (rootDroneOn) {
      audioEngine.stopDrone();
      setRootDroneOn(false);
    } else {
      audioEngine.startDrone(rootMeta.freq);
      setRootDroneOn(true);
    }
  };

  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopListening();
    setMicError('');
    setAiAnalysis(null);
    setFileAnalyzing(true);
    setUploadedFileName(file.name);
    setFileStatusMsg(
      isMl
        ? `"${file.name}" കേട്ട് സ്കെയിലും റൂട്ടും പരിശോധിക്കുന്നു...`
        : `Listening to "${file.name}" to detect scale, root note, and beat...`
    );

    const nextUrl = URL.createObjectURL(file);
    setUploadedAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });

    try {
      const arrayBuffer = await file.arrayBuffer();
      const ctx = audioEngine.getContext();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

      // Mix to mono channel
      const len = audioBuffer.length;
      const mono = new Float32Array(len);
      const chCount = audioBuffer.numberOfChannels;
      for (let c = 0; c < chCount; c++) {
        const data = audioBuffer.getChannelData(c);
        for (let i = 0; i < len; i++) {
          mono[i] += data[i] / chCount;
        }
      }

      const sr = audioBuffer.sampleRate;
      const winSize = 4096;
      const numWindows = Math.min(96, Math.max(16, Math.floor(len / winSize)));
      const hop = Math.max(winSize, Math.floor((len - winSize) / numWindows));

      const counts = new Array(12).fill(0);
      const cadenceCounts = new Array(12).fill(0);
      const detectedTrail: string[] = [];

      for (let w = 0; w < numWindows; w++) {
        const start = w * hop;
        if (start + winSize > len) break;
        const slice = mono.subarray(start, start + winSize);

        let sumSq = 0;
        for (let i = 0; i < winSize; i++) sumSq += slice[i] * slice[i];
        const rms = Math.sqrt(sumSq / winSize);
        if (rms < 0.012) continue;

        const freq = detectPitchAutocorrelation(slice, sr);
        if (freq) {
          const det = freqToNoteDetails(freq);
          const bare = det.noteId.replace(/[0-9]/g, '');
          const pc = NOTE_CLASS_NAMES.indexOf(bare);
          if (pc !== -1) {
            counts[pc] += 1;
            // Weight opening & closing cadence frames heavily for Root/Sa detection
            if (w < 6 || w >= numWindows - 10) {
              cadenceCounts[pc] += 2;
              counts[pc] += 1;
            }
            const tag = `${bare}(${det.swara})`;
            if (detectedTrail[detectedTrail.length - 1] !== tag) {
              detectedTrail.push(tag);
            }
          }
        }
      }

      // Estimate BPM from RMS energy peaks on first 45s
      const maxInspectSamples = Math.min(len, sr * 45);
      const hop20ms = Math.max(256, Math.floor(sr * 0.02));
      const onsetTimesMs: number[] = [];
      let rollingE = 0.02;
      let lastPeakMs = -300;
      for (let pos = 0; pos + hop20ms < maxInspectSamples; pos += hop20ms) {
        let sSq = 0;
        for (let k = 0; k < hop20ms; k++) {
          const v = mono[pos + k];
          sSq += v * v;
        }
        const rms = Math.sqrt(sSq / hop20ms);
        const curMs = (pos / sr) * 1000;
        if (rms > Math.max(0.04, rollingE * 1.65) && curMs - lastPeakMs > 240) {
          lastPeakMs = curMs;
          onsetTimesMs.push(curMs);
        }
        rollingE = rollingE * 0.9 + rms * 0.1;
      }

      const bpmStats = computeMedianBpmFromOnsets(onsetTimesMs);
      if (bpmStats) {
        setTempoResult(bpmStats);
      }

      const totalPitched = counts.reduce((s, v) => s + v, 0);
      if (totalPitched < 3) {
        setMicError(
          isMl
            ? 'ഈ ഓഡിയോയിൽ വ്യക്തമായ പിച്ചും സ്വരങ്ങളും കണ്ടെത്താനായില്ല — പാട്ടോ വാദ്യമോ ഉള്ള മറ്റൊരു ക്ലിപ്പ് പരീക്ഷിക്കൂ.'
            : 'Could not detect clear melodic pitches in this file — try an audio track with clear vocals or instruments.'
        );
        setFileStatusMsg('');
        return;
      }

      const cadenceBest = Math.max(...cadenceCounts);
      const cadencePc =
        cadenceBest > 0 ? cadenceCounts.indexOf(cadenceBest) : counts.indexOf(Math.max(...counts));

      const matches = identifyVocalScaleFromHistogram(counts, cadencePc);
      setCapturedTrail(detectedTrail.slice(-14));

      if (matches[0]) {
        const best = matches[0];
        setTopScale(best);
        const firstChord = best.compatibleChords[0] || best.root;
        setSelectedChordId(firstChord);
        setDetectedChordsHistory(best.compatibleChords);

        const kattaiInfo = KATTAI_BY_PC[best.root] ?? KATTAI_BY_PC.C;
        if (rootDroneOn) {
          audioEngine.startDrone(kattaiInfo.freq);
        }

        setFileStatusMsg(
          isMl
            ? `തിരിച്ചറിഞ്ഞു! റൂട്ട്: ${best.root} (${kattaiInfo.kattai}) · സ്കെയിൽ: ${best.scaleNameMl}`
            : `Detected! Root: ${best.root} (${kattaiInfo.kattai}) · Scale: ${best.scaleNameEn}`
        );

        const speakLine = isMl
          ? `ഈ ഓഡിയോയുടെ റൂട്ട് നോട്ട് ${best.root}, അഥവാ ${kattaiInfo.kattai} ആണ്. സ്കെയിലും രാഗവും ${best.scaleNameMl}. പ്രധാന കോർഡുകൾ ${best.compatibleChords.join(', ')}.`
          : `The root note of this audio is ${best.root} (${kattaiInfo.kattai}). The detected scale is ${best.scaleNameEn}. Compatible chords are ${best.compatibleChords.join(', ')}.`;
        void speakVoiceCoach(
          speakLine,
          langCode,
          `Clear warm music teacher explaining root note and scale in ${effectiveLanguage}`
        ).catch(() => {});
      }
    } catch {
      setMicError(
        isMl
          ? 'ഈ ഓഡിയോ ഫയൽ ഡീകോഡ് ചെയ്യാനായില്ല (MP3, WAV, M4A, OGG പിന്തുണയ്ക്കുന്നു).'
          : 'Could not decode this audio file. Please try MP3, WAV, M4A, or OGG.'
      );
      setFileStatusMsg('');
    } finally {
      setFileAnalyzing(false);
    }
  };

  const speakFullDetectionResult = () => {
    const chordLabel = liveDetectedChord?.chordName || activeChordObj.id;
    const scaleLabel = topScale
      ? isMl
        ? topScale.scaleNameMl
        : topScale.scaleNameEn
      : isMl
        ? `${resolvedRootNote} അടിസ്ഥാന സ്കെയിൽ`
        : `${resolvedRootNote} diatonic scale`;
    const bpmText = tempoResult
      ? `${tempoResult.bpm} BPM (${isMl ? tempoResult.feelMl : tempoResult.feelEn})`
      : isMl
        ? 'മധ്യമ താളം (92 BPM)'
        : 'Moderate tempo';
    const textMl = `റൂട്ട് നോട്ട് (ആധാര ശ്രുതി): ${resolvedRootNote}, ${rootMeta.kattai}. സ്കെയിലും രാഗവും: ${scaleLabel}. പ്രധാന കോർഡ്: ${chordLabel}. താളം: ${bpmText}. ശുപാർശ ചെയ്യുന്ന കോർഡ് നിര: ${generatedProgression.join(', ')}.`;
    const textEn = `Root note (Shruti) is ${resolvedRootNote} (${rootMeta.kattai}). Detected scale and raga is ${scaleLabel}. Main chord is ${chordLabel}. Tempo is ${bpmText}. Recommended chords are ${generatedProgression.join(', ')}.`;
    void speakVoiceCoach(
      isMl ? textMl : textEn,
      langCode,
      `Clear warm music teacher speaking in ${effectiveLanguage}`
    ).catch(() => {});
  };

  const runAiDeepSongCheck = async () => {
    setAiLoading(true);
    try {
      const resp = await fetch('/api/music/analyze-song', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          detectedChord: liveDetectedChord?.chordName || selectedChordId,
          detectedScale: topScale?.scaleNameEn || `${resolvedRootNote} Major`,
          detectedNotes: capturedTrail.slice(-8),
          detectedChordsHistory: detectedChordsHistory.slice(-6),
          bpm: tempoResult?.bpm || 92,
          songHint: [uploadedFileName ? `Audio file: ${uploadedFileName}` : '', songHint.trim()]
            .filter(Boolean)
            .join(' | '),
          inputMode,
          language: effectiveLanguage,
        }),
      });
      const data = (await resp.json()) as AiSongDeepAnalysis;
      if (resp.ok && data?.summary) {
        setAiAnalysis(data);
        if (data.recommendedChords?.[0]) {
          setSelectedChordId(data.recommendedChords[0]);
        }
      }
    } catch {
      // ignore
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border-2 border-amber-300 bg-white/95 p-5 shadow-sm backdrop-blur-sm dark:border-amber-800 dark:bg-slate-900/90 sm:p-6 space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>
              {isMl
                ? 'ലൈവ് & ഓഡിയോ ഫയൽ സ്കെയിൽ / റൂട്ട് / കോർഡ്സ് ഡിറ്റക്ടർ'
                : 'Audio File & Live Mic Analyzer (Root Note · Scale · Raga · Chords)'}
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
            {isMl
              ? 'പാടൂ, വായിക്കൂ, അല്ലെങ്കിൽ ഓഡിയോ അപ്‌ലോഡ് ചെയ്യൂ — റൂട്ടും സ്കെയിലും കോർഡ്സും കാണാം'
              : 'Sing, Play, or Upload Any Audio — Instant Root Note, Scale, Raga & Instrument Positions'}
          </h2>
          <p className="max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {isMl
              ? 'മൈക്ക് വഴിയോ ഫോണിലുള്ള ഓഡിയോ ഫയൽ (MP3/WAV/M4A) കേൾപ്പിച്ചോ ഏത് പാട്ടിന്റെയും റൂട്ട് നോട്ട് (ആധാര ശ്രുതി / കട്ടൈ), സ്കെയിൽ, രാഗം, താളം, കോർഡ്സ് എന്നിവ മനസ്സിലാക്കുകയും പറഞ്ഞു തരികയും ചെയ്യും.'
              : 'Use your mic or upload any audio file (MP3, WAV, M4A). SwaraLoka identifies the Root Note (Shruti / Kattai), Scale, Raga, Chords, and BPM, speaks the result aloud, and maps positions across Guitar, Piano, Violin, and Flute.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setInputMode('sing')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                inputMode === 'sing'
                  ? 'bg-white text-amber-800 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {isMl ? 'പാട്ട് പാടാൻ' : 'Singing'}
            </button>
            <button
              type="button"
              onClick={() => setInputMode('instrument')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                inputMode === 'instrument'
                  ? 'bg-white text-amber-800 shadow-sm dark:bg-slate-950 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {isMl ? 'വാദ്യം വായിക്കാൻ' : 'Instrument'}
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={(e) => void handleAudioFileUpload(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={fileAnalyzing}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {fileAnalyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isMl ? 'ഓഡിയോ ഫയൽ കേൾപ്പിക്കൂ' : 'Analyze Audio File'}</span>
          </button>

          <button
            type="button"
            onClick={() => void startUnifiedAnalyzer()}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold text-white transition-colors whitespace-nowrap shrink-0 ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-amber-700 hover:bg-amber-800'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="h-4 w-4" aria-hidden="true" />
                <span>{isMl ? 'അനലൈസർ നിർത്തുക' : 'Stop Listening'}</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>{isMl ? 'മൈക്ക് ഓൺ ചെയ്യൂ (Detect All)' : 'Start Mic Analyzer'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Uploaded Audio Player & Status */}
      {(uploadedAudioUrl || fileStatusMsg) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-900 dark:bg-amber-950/30">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-amber-950 dark:text-amber-100">
            <FileAudio className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0" />
            <span>{fileStatusMsg || uploadedFileName}</span>
          </div>
          {uploadedAudioUrl && (
            <audio controls src={uploadedAudioUrl} className="h-9 max-w-full sm:w-72" />
          )}
        </div>
      )}

      {micError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
          {micError}
        </div>
      )}

      {/* 5 Primary Detection Readout Cards (Root Note + Chord + Scale/Raga + Beat/Tala + Chords & Voice) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {/* 0. ROOT NOTE / ADHARA SHRUTI */}
        <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900 dark:bg-indigo-950/30 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
            <span>{isMl ? 'റൂട്ട് നോട്ട് (Root / ശ്രുതി)' : 'Root Note (Shruti)'}</span>
            <span className="font-mono-data">{rootMeta.freq} Hz</span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div>
              <div className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                {resolvedRootNote}
              </div>
              <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                {rootMeta.kattai}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleRootDrone}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors ${
                rootDroneOn ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-700 hover:bg-indigo-800'
              }`}
            >
              {rootDroneOn ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{rootDroneOn ? (isMl ? 'നിർത്തൂ' : 'Stop') : (isMl ? 'ശ്രുതി' : 'Drone')}</span>
            </button>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            {isMl ? 'ആധാര ശ്രുതി (Sa / Tonic)' : 'Tonic Key / Adhara Sa'}
          </div>
        </div>

        {/* 1. Active / Detected Chord */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            <span>{isMl ? 'കണ്ടെത്തിയ കോർഡ് (Chord)' : 'Detected Chord'}</span>
            {liveDetectedChord && (
              <span className="font-mono-data">{liveDetectedChord.confidence}%</span>
            )}
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              {liveDetectedChord?.chordName || activeChordObj.id}
            </span>
            <button
              type="button"
              onClick={() => playActiveChordOnInstruments('guitar')}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
            >
              <Play className="h-3 w-3" />
              <span>{isMl ? 'കേൾക്കൂ' : 'Hear'}</span>
            </button>
          </div>
          <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
            Notes: {(liveDetectedChord?.notes || activeChordObj.notes.slice(0, 3)).join(' · ')}
          </div>
        </div>

        {/* 2. Scale & Raga */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/70">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>{isMl ? 'സ്കെയിൽ & രാഗം (Raga)' : 'Scale & Raga'}</span>
            {topScale && <span className="font-mono-data text-emerald-700 dark:text-emerald-300">{topScale.confidence}%</span>}
          </div>
          <div className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
            {topScale
              ? isMl
                ? topScale.scaleNameMl
                : topScale.scaleNameEn
              : aiAnalysis?.refinedRagaOrScale || (isMl ? 'പാടുകയോ ഓഡിയോ അപ്‌ലോഡ് ചെയ്യൂ...' : 'Sing or upload audio...')}
          </div>
          <div className="mt-1.5 text-[11px] font-mono-data text-slate-500 dark:text-slate-400">
            {liveNote
              ? `${isMl ? 'ഇപ്പോഴത്തെ സ്വരം' : 'Now'}: ${liveNote.noteId} (${liveNote.swara})`
              : topScale
                ? topScale.notes.join(' · ')
                : 'S · R2 · G3 · M1 · P · D2 · N3'}
          </div>
        </div>

        {/* 3. Beat / Tala / Tempo */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/70">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Drum className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? 'താളം & വേഗത (Tala/BPM)' : 'Tala & Tempo'}</span>
          </div>
          <div className="mt-2 font-mono-data text-2xl font-bold text-slate-900 dark:text-slate-100">
            {tempoResult ? `${tempoResult.bpm} BPM` : isListening ? '... BPM' : '92 BPM'}
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-snug">
            {tempoResult
              ? isMl
                ? tempoResult.feelMl
                : tempoResult.feelEn
              : isMl
                ? 'ആദി താളം / 4/4 മധ്യമലയം'
                : 'Adi Tala / 4/4 Moderate Groove'}
          </div>
        </div>

        {/* 4. Generated Progression + Voice Readout */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/25 flex flex-col justify-between">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            {isMl ? 'ഓട്ടോ കോർഡ് നിര (Chords)' : 'Generated Chords'}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {generatedProgression.map((cName, idx) => (
              <button
                key={`${cName}-${idx}`}
                type="button"
                onClick={() => {
                  setSelectedChordId(cName);
                  const ch = findGuitarChordOrTriad(cName);
                  audioEngine.playChord(ch.freqs, 'piano');
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  selectedChordId === cName
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white text-slate-800 border border-emerald-200 hover:bg-emerald-100 dark:bg-slate-800 dark:text-slate-100 dark:border-emerald-800'
                }`}
              >
                {cName}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={speakFullDetectionResult}
            className="mt-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? 'റൂട്ടും സ്കെയിലും പറഞ്ഞു കേൾക്കൂ' : 'Speak Root & Scale'}</span>
          </button>
        </div>
      </div>

      {/* Live Sung Note Trail + Optional AI Deep Song Coach */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex flex-1 min-w-[220px] items-center gap-2">
          <Activity className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={songHint}
            onChange={(e) => setSongHint(e.target.value)}
            placeholder={
              isMl
                ? 'പാട്ടിന്റെ പേര് / വരികൾ ഉണ്ടെങ്കിൽ നൽകൂ (ഉദാ: ഹരിമുരളീരവം, തൂമഞ്ഞ്...)'
                : 'Optional song name or mood for deeper chord & raga coach...'
            }
            className="w-full min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <button
          type="button"
          onClick={() => void runAiDeepSongCheck()}
          disabled={aiLoading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500 disabled:opacity-60"
        >
          {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          <span>{isMl ? 'AI കോർഡ് & രാഗം നിർദ്ദേശം' : 'AI Chord & Raga Refinement'}</span>
        </button>
      </div>

      {capturedTrail.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-slate-500 dark:text-slate-400">
            {isMl ? 'പിടിച്ചെടുത്ത സ്വരങ്ങൾ:' : 'Captured Notes:'}
          </span>
          {capturedTrail.map((n, i) => (
            <span
              key={`${n}-${i}`}
              className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono-data text-[11px] font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {n}
            </span>
          ))}
        </div>
      )}

      {aiAnalysis && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 text-xs space-y-2 dark:border-amber-900/70 dark:bg-amber-950/20">
          <div className="font-bold text-amber-900 dark:text-amber-200">
            {aiAnalysis.refinedRagaOrScale} · {aiAnalysis.strummingPattern} ({aiAnalysis.capoTip})
          </div>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{aiAnalysis.summary}</p>
          <p className="text-slate-600 dark:text-slate-400">{aiAnalysis.instrumentPositionsNote}</p>
        </div>
      )}

      {/* ALL INSTRUMENT POSITIONS SIMULTANEOUS DASHBOARD */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Music className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <span>
              {isMl
                ? `എല്ലാ വാദ്യങ്ങളിലെയും പൊസിഷൻ — "${activeChordObj.id}" കോർഡിനും സ്കെയിലിനും`
                : `All Instrument Positions — "${activeChordObj.id}" Chord & Active Scale`}
            </span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {['C', 'G', 'Am', 'F', 'D', 'Em', 'Dm', 'A', 'E'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setSelectedChordId(c);
                  audioEngine.playChord(findGuitarChordOrTriad(c).freqs, 'guitar');
                }}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  selectedChordId === c
                    ? 'bg-amber-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* 1. GUITAR FRETBOARD POSITION */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                <Guitar className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                {isMl ? '1. ഗിറ്റാർ (Guitar Fret Position)' : '1. Guitar Fretboard Position'}
              </span>
              <button
                type="button"
                onClick={() => playActiveChordOnInstruments('guitar')}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                Strum
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <ChordFretboardSvg chord={activeChordObj} />
              <div className="flex-1 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <div className="font-bold text-slate-900 dark:text-slate-100">{activeChordObj.name}</div>
                <div>
                  {isMl ? 'ഫ്രെറ്റുകൾ (E-A-D-G-B-e):' : 'Frets (6th→1st):'}{' '}
                  <span className="font-mono-data font-bold text-amber-800 dark:text-amber-300">
                    {activeChordObj.frets.map((f) => (f < 0 ? 'X' : f)).join(' · ')}
                  </span>
                </div>
                <div>
                  {isMl ? 'വിരലുകൾ:' : 'Fingers:'}{' '}
                  <span className="font-mono-data">{activeChordObj.fingers.join(' · ')}</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {isMl ? 'നോട്ടുകൾ:' : 'Notes:'} {activeChordObj.notes.join(', ')}
                </div>
              </div>
            </div>
          </div>

          {/* 2. PIANO / KEYBOARD KEYS POSITION */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                <Piano className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                {isMl ? '2. കീബോർഡ് / പിയാനോ കട്ടകൾ' : '2. Piano / Keyboard Key Positions'}
              </span>
              <button
                type="button"
                onClick={() => playActiveChordOnInstruments('piano')}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                Play Chord
              </button>
            </div>
            <div className="grid grid-cols-9 gap-1 sm:grid-cols-10">
              {MINI_PIANO_NOTES.map((note) => {
                const pc = ((note.midi % 12) + 12) % 12;
                const isRoot = pc === activeChordPitchClasses[0];
                const isInChord = activeChordPitchClasses.includes(pc);
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      const found = findNoteById(note.id);
                      if (found) audioEngine.playNote(found.freq, 'piano', 0.6);
                    }}
                    className={`flex flex-col items-center justify-between rounded-lg border py-2 px-1 transition-all ${
                      isRoot
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                        : isInChord
                          ? 'border-amber-600 bg-amber-600 text-white shadow-sm'
                          : note.isBlack
                            ? 'border-slate-700 bg-slate-900 text-slate-200'
                            : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="text-[10px] font-bold">{note.western}</span>
                    <span className="text-[9px] opacity-85">{note.swaraMl}</span>
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {isMl
                ? 'പച്ച: പ്രധാന റൂട്ട് സ്വരം · സ്വർണ്ണം: കോർഡിൽ പിടിക്കേണ്ട കട്ടകൾ (തൊട്ട് കേൾക്കാം)'
                : 'Green: Root Note · Gold: Chord Keys to press together (tap any key to hear)'}
            </div>
          </div>

          {/* 3. VIOLIN FINGERBOARD POSITIONS */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {isMl ? '3. വയലിൻ വിരൽ പൊസിഷൻ (Strings)' : '3. Violin String & Finger Stops'}
              </span>
              <div className="flex rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setViolinTuning('carnatic')}
                  className={`rounded-md px-2 py-1 ${
                    violinTuning === 'carnatic'
                      ? 'bg-white text-amber-800 shadow-xs dark:bg-slate-900 dark:text-amber-300'
                      : 'text-slate-500'
                  }`}
                >
                  Carnatic (പ സ പ സ)
                </button>
                <button
                  type="button"
                  onClick={() => setViolinTuning('western')}
                  className={`rounded-md px-2 py-1 ${
                    violinTuning === 'western'
                      ? 'bg-white text-amber-800 shadow-xs dark:bg-slate-900 dark:text-amber-300'
                      : 'text-slate-500'
                  }`}
                >
                  Western (G D A E)
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              {violinPositions.map((pos) => (
                <div
                  key={pos.stringLabel}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {pos.stringLabel}
                  </span>
                  <span className="font-mono-data font-bold text-amber-700 dark:text-amber-300">
                    {pos.noteName}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {pos.finger}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 4. FLUTE 6-HOLE FINGERING DIAGRAM */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {isMl ? '4. ഓടക്കുഴൽ (Flute 6-Hole Fingering)' : '4. Flute 6-Hole Position'}
              </span>
              <button
                type="button"
                onClick={() => audioEngine.playNote(activeFluteFingering.freq, 'flute', 0.8)}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                Blow {activeFluteFingering.western}
              </button>
            </div>
            <div className="rounded-xl bg-amber-950/90 px-4 py-3 text-white flex items-center justify-between gap-3">
              <div className="text-xs font-bold text-amber-200 shrink-0">
                {activeFluteFingering.swara} · {activeFluteFingering.western}
              </div>
              <div className="flex items-center gap-2.5">
                {activeFluteFingering.holes.map((closed, i) => (
                  <span
                    key={i}
                    title={`Hole ${i + 1}: ${closed ? 'Closed' : 'Open'}`}
                    className={`h-5 w-5 rounded-full border-2 ${
                      closed
                        ? 'border-amber-200 bg-amber-400'
                        : 'border-amber-300/70 bg-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {isMl ? activeFluteFingering.tipMl : activeFluteFingering.tipEn}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
