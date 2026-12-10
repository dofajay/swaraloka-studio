import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AudioLines,
  ChevronRight,
  Guitar,
  Loader2,
  Mic,
  MicOff,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Volume2,
  Youtube,
} from 'lucide-react';
import {
  findGuitarChordOrTriad,
  transposeChordName,
  type GuitarChord,
} from '../data/musicTheory';
import {
  audioEngine,
  detectChordFromSpectrum,
  type DetectedLiveChord,
} from '../utils/audioEngine';
import type {YouTubeVideoItem} from './YouTubeVideoSection';

interface ChordAiStudioProps {
  langCode: string;
}

interface TimedChordBlock {
  startSec: number;
  endSec: number;
  chord: string;
  sectionMl: string;
  sectionEn: string;
  lyricHint: string;
}

interface SongChordSheet {
  songTitle: string;
  key: string;
  scaleOrRaga: string;
  bpm: number;
  capoFret: number;
  strummingPattern: string;
  tipMl: string;
  tipEn: string;
  chordsSummary: string[];
  timeline: TimedChordBlock[];
}

interface YTPlayerInstance {
  getCurrentTime?: () => number;
  getDuration?: () => number;
  getPlayerState?: () => number;
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  destroy?: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: () => void;
            onStateChange?: (e: {data: number}) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const SAMPLE_SONG_QUERIES = [
  {
    id: 'ml-acoustic',
    labelMl: 'മലയാളം അക്കൗസ്റ്റിക്',
    labelEn: 'Malayalam Acoustic Hit',
    query: 'Malayalam acoustic guitar chords song official video',
  },
  {
    id: 'sufi-qawwali',
    labelMl: 'സൂഫി ഖവാലി',
    labelEn: 'Sufi Qawwali Chords',
    query: 'Kun Faya Kun OR Afreen Afreen coke studio',
  },
  {
    id: 'hindi-guitar',
    labelMl: 'ഹിന്ദി ഗിറ്റാർ ഹിറ്റ്',
    labelEn: 'Hindi Guitar Chords',
    query: 'Tum Hi Ho OR Kesariya acoustic guitar song',
  },
  {
    id: 'english-4chord',
    labelMl: 'ഇംഗ്ലീഷ് 4-കോർഡ്',
    labelEn: 'English 4-Chord Classic',
    query: 'Perfect Ed Sheeran OR Let It Be Beatles official audio',
  },
];

const CHORD_SHEET_CACHE_PREFIX = 'swaraloka_chordsheet_v1_';

function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace(/^\//, '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (url.hostname.includes('youtube.com')) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const parts = url.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (embedIdx !== -1 && parts[embedIdx + 1]) {
        const id = parts[embedIdx + 1].slice(0, 11);
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
    }
  } catch {
    // not a URL; treat as search query
  }
  return null;
}

function formatTimeSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function buildOfflineFallbackSheet(songTitle: string): SongChordSheet {
  const baseProgression = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'];
  const timeline: TimedChordBlock[] = [];
  for (let i = 0; i < 20; i++) {
    const startSec = i * 10;
    const endSec = startSec + 10;
    const chord = baseProgression[i % baseProgression.length];
    timeline.push({
      startSec,
      endSec,
      chord,
      sectionMl: i < 2 ? 'ആമുഖം' : i % 4 >= 2 ? 'അനുപല്ലവി / കോറസ്' : 'പല്ലവി / വേർസ്',
      sectionEn: i < 2 ? 'Intro' : i % 4 >= 2 ? 'Chorus' : 'Verse',
      lyricHint: `Strum ${chord} smoothly on beat 1`,
    });
  }
  return {
    songTitle,
    key: 'C Major',
    scaleOrRaga: 'Shankarabharanam / Bilawal',
    bpm: 92,
    capoFret: 0,
    strummingPattern: 'D - D U - U D U',
    tipMl:
      'ഇന്റർനെറ്റ് താൽക്കാലികമായി സ്ലോ ആണെങ്കിൽ Mic Chord AI ഓൺ ചെയ്ത് പാട്ട് സ്പീക്കറിൽ കേൾപ്പിച്ചാൽ ലൈവ് കോർഡുകൾ പിടിച്ചെടുക്കും.',
    tipEn:
      'Practice along with the chord cards below, or turn on Acoustic Mic Chord AI to detect chords directly from live speakers.',
    chordsSummary: ['C', 'G', 'Am', 'F'],
    timeline,
  };
}

let ytApiLoadPromise: Promise<void> | null = null;
function ensureYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiLoadPromise) return ytApiLoadPromise;

  ytApiLoadPromise = new Promise<void>((resolve) => {
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      resolve();
    };
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
    window.setTimeout(() => resolve(), 3500);
  });

  return ytApiLoadPromise;
}

const ChordDiagramSvg: React.FC<{chord: GuitarChord}> = ({chord}) => {
  const positiveFrets = chord.frets.filter((f) => f > 0);
  const maxFret = positiveFrets.length > 0 ? Math.max(...positiveFrets) : 3;
  const minFret = positiveFrets.length > 0 ? Math.min(...positiveFrets) : 1;
  const baseFret = maxFret > 4 ? minFret : 1;

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 130 120"
        className="h-28 w-32 text-slate-800 dark:text-slate-100"
        role="img"
        aria-label={`${chord.name} guitar chord diagram`}
      >
        {baseFret > 1 && (
          <text x="4" y="42" className="fill-amber-700 text-[10px] font-bold dark:fill-amber-400">
            {baseFret}fr
          </text>
        )}

        {/* Top nut or fret line */}
        <line
          x1="22"
          y1="22"
          x2="112"
          y2="22"
          stroke="currentColor"
          strokeWidth={baseFret === 1 ? 4 : 1.5}
          strokeLinecap="round"
        />

        {/* Horizontal frets */}
        {[1, 2, 3, 4].map((fretIdx) => (
          <line
            key={`f-${fretIdx}`}
            x1="22"
            y1={22 + fretIdx * 20}
            x2="112"
            y2={22 + fretIdx * 20}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeWidth={1.2}
          />
        ))}

        {/* Vertical strings + X/O markers + finger dots */}
        {chord.frets.map((fret, strIdx) => {
          const x = 22 + strIdx * 18;
          const relFret = fret > 0 ? fret - baseFret + 1 : fret;
          return (
            <g key={`s-${strIdx}`}>
              <line
                x1={x}
                y1="22"
                x2={x}
                y2="102"
                stroke="currentColor"
                strokeOpacity={0.5}
                strokeWidth={1 + (5 - strIdx) * 0.16}
              />
              {fret === -1 && (
                <text
                  x={x}
                  y="14"
                  textAnchor="middle"
                  className="fill-slate-500 text-[11px] font-bold dark:fill-slate-400"
                >
                  X
                </text>
              )}
              {fret === 0 && (
                <circle
                  cx={x}
                  cy="10"
                  r="4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              )}
              {fret > 0 && relFret >= 1 && relFret <= 4 && (
                <g>
                  <circle
                    cx={x}
                    cy={22 + (relFret - 0.5) * 20}
                    r="7"
                    className="fill-amber-600 dark:fill-amber-500"
                  />
                  <text
                    x={x}
                    y={22 + (relFret - 0.5) * 20 + 3.5}
                    textAnchor="middle"
                    className="fill-white text-[9px] font-bold"
                  >
                    {chord.fingers[strIdx] || '•'}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* String names */}
        {['E', 'A', 'D', 'G', 'B', 'e'].map((name, idx) => (
          <text
            key={name}
            x={22 + idx * 18}
            y="116"
            textAnchor="middle"
            className="fill-slate-500 text-[9px] font-semibold dark:fill-slate-400"
          >
            {name}
          </text>
        ))}
      </svg>
    </div>
  );
};

export const ChordAiStudio: React.FC<ChordAiStudioProps> = ({langCode}) => {
  const isMl = langCode === 'ml';
  const [searchInput, setSearchInput] = useState('');
  const [videos, setVideos] = useState<YouTubeVideoItem[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<YouTubeVideoItem | null>(null);
  const [searchingVideos, setSearchingVideos] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [chordSheet, setChordSheet] = useState<SongChordSheet | null>(null);
  const [loadingChords, setLoadingChords] = useState(false);
  const [transposeSemitones, setTransposeSemitones] = useState(0);

  // Playback synchronization state
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [ytApiReady, setYtApiReady] = useState(false);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const playerPlayingRef = useRef(false);

  // Live Speaker / Acoustic Mic Chord AI Detector state
  const [micChordActive, setMicChordActive] = useState(false);
  const [micChordError, setMicChordError] = useState<string | null>(null);
  const [liveMicChord, setLiveMicChord] = useState<DetectedLiveChord | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);
  const stableChordWindowRef = useRef<{name: string; count: number}>({name: '', count: 0});

  const loadSongChordSheet = useCallback(
    async (video: YouTubeVideoItem, bypassCache = false) => {
      const cacheKey = `${CHORD_SHEET_CACHE_PREFIX}${video.videoId}`;
      if (!bypassCache) {
        try {
          const cached = localStorage.getItem(cacheKey);
          if (cached) {
            setChordSheet(JSON.parse(cached) as SongChordSheet);
            return;
          }
        } catch {
          // ignore cache error
        }
      }

      setLoadingChords(true);
      try {
        const res = await fetch('/api/music/song-chords', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            videoTitle: video.title,
            channel: video.channel,
            language: isMl ? 'Malayalam' : 'English',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not extract chord sheet.');
        }
        const sheet = data as SongChordSheet;
        setChordSheet(sheet);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(sheet));
        } catch {
          // ignore quota
        }
      } catch {
        setChordSheet(buildOfflineFallbackSheet(video.title));
      } finally {
        setLoadingChords(false);
      }
    },
    [isMl]
  );

  const runSongSearch = useCallback(
    async (rawQuery: string) => {
      const clean = rawQuery.trim();
      if (!clean) return;
      setSearchError(null);

      // Check if user pasted a direct YouTube URL or Video ID
      const directId = extractYouTubeVideoId(clean);
      if (directId) {
        const directVideo: YouTubeVideoItem = {
          videoId: directId,
          title: `YouTube Track (${directId})`,
          channel: 'Direct YouTube Link',
          duration: 'Live Track',
          thumbnail: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
        };
        setVideos([directVideo]);
        setSelectedVideo(directVideo);
        setCurrentTimeSec(0);
        setTransposeSemitones(0);
        void loadSongChordSheet(directVideo);
        return;
      }

      setSearchingVideos(true);
      try {
        const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'YouTube search failed.');
        }
        const items = (data.items || []) as YouTubeVideoItem[];
        setVideos(items);
        if (items.length > 0) {
          setSelectedVideo(items[0]);
          setCurrentTimeSec(0);
          setTransposeSemitones(0);
          void loadSongChordSheet(items[0]);
        } else {
          setSearchError(
            isMl
              ? 'പാട്ട് കണ്ടെത്താനായില്ല — പാട്ടിന്റെ പേരോ YouTube ലിങ്കോ നൽകി വീണ്ടും ശ്രമിക്കൂ.'
              : 'No matching YouTube videos found. Try another song title or paste a YouTube link.'
          );
        }
      } catch (err) {
        setSearchError(
          err instanceof Error
            ? err.message
            : isMl
              ? 'യൂട്യൂബ് തിരച്ചിൽ പരാജയപ്പെട്ടു.'
              : 'Failed to search YouTube songs.'
        );
      } finally {
        setSearchingVideos(false);
      }
    },
    [isMl, loadSongChordSheet]
  );

  // Initial sample song load
  useEffect(() => {
    void runSongSearch(SAMPLE_SONG_QUERIES[0].query);
  }, [runSongSearch]);

  // Initialize / switch YouTube IFrame API player whenever selectedVideo changes
  useEffect(() => {
    if (!selectedVideo || !playerContainerRef.current) return;
    let cancelled = false;
    let pollId: number | null = null;

    const mountPlayer = async () => {
      await ensureYouTubeIframeApi();
      if (cancelled || !playerContainerRef.current) return;

      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore cleanup
        }
        ytPlayerRef.current = null;
      }

      // Fresh mount target div inside container
      playerContainerRef.current.innerHTML = '<div id="swaraloka-yt-chord-mount"></div>';
      const mountEl = playerContainerRef.current.querySelector('#swaraloka-yt-chord-mount') as HTMLElement | null;
      if (!mountEl || !window.YT?.Player) {
        setYtApiReady(false);
        return;
      }

      try {
        const player = new window.YT.Player(mountEl, {
          videoId: selectedVideo.videoId,
          playerVars: {
            autoplay: 0,
            modestbranding: 1,
            rel: 0,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (!cancelled) setYtApiReady(true);
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const playingState = window.YT?.PlayerState?.PLAYING ?? 1;
              const nowPlaying = ev.data === playingState;
              playerPlayingRef.current = nowPlaying;
              setIsPlaying(nowPlaying);
            },
          },
        });
        ytPlayerRef.current = player;

        pollId = window.setInterval(() => {
          if (cancelled || !ytPlayerRef.current?.getCurrentTime) return;
          const t = ytPlayerRef.current.getCurrentTime();
          if (typeof t === 'number' && !Number.isNaN(t)) {
            setCurrentTimeSec(t);
          }
        }, 200);
      } catch {
        setYtApiReady(false);
      }
    };

    void mountPlayer();

    return () => {
      cancelled = true;
      if (pollId) window.clearInterval(pollId);
    };
  }, [selectedVideo]);

  // Fallback manual timer clock if user presses manual Play Sync or IFrame postMessage is throttled
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      if (playerPlayingRef.current && ytPlayerRef.current?.getCurrentTime) {
        // IFrame API poller handles time
        return;
      }
      setCurrentTimeSec((prev) => prev + 0.25);
    }, 250);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  // Stop acoustic mic on unmount
  const stopMicChordDetector = useCallback(() => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setMicChordActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopMicChordDetector();
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
      }
    };
  }, [stopMicChordDetector]);

  const startMicChordDetector = async () => {
    setMicChordError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true,
        },
      });
      micStreamRef.current = stream;

      const ctx = audioEngine.getContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      const freqBins = new Uint8Array(analyser.frequencyBinCount);
      setMicChordActive(true);

      const scanChords = () => {
        analyser.getByteFrequencyData(freqBins);
        const chord = detectChordFromSpectrum(freqBins, ctx.sampleRate, analyser.fftSize);
        if (chord) {
          if (stableChordWindowRef.current.name === chord.chordName) {
            stableChordWindowRef.current.count += 1;
          } else {
            stableChordWindowRef.current = {name: chord.chordName, count: 1};
          }
          if (stableChordWindowRef.current.count >= 3) {
            setLiveMicChord(chord);
          }
        }
        micRafRef.current = requestAnimationFrame(scanChords);
      };

      scanChords();
    } catch (err) {
      setMicChordError(
        err instanceof Error
          ? err.message
          : 'Microphone access is required for real-time speaker/guitar Chord AI listening.'
      );
      stopMicChordDetector();
    }
  };

  const timeline = chordSheet?.timeline ?? [];
  const activeSlotIndex = useMemo(() => {
    if (timeline.length === 0) return -1;
    const found = timeline.findIndex(
      (b) => currentTimeSec >= b.startSec && currentTimeSec < b.endSec
    );
    if (found !== -1) return found;
    if (currentTimeSec >= timeline[timeline.length - 1].endSec) {
      return timeline.length - 1;
    }
    return 0;
  }, [timeline, currentTimeSec]);

  const activeBlock = activeSlotIndex >= 0 ? timeline[activeSlotIndex] : null;
  const nextBlock =
    activeSlotIndex >= 0 && activeSlotIndex + 1 < timeline.length
      ? timeline[activeSlotIndex + 1]
      : null;

  const activeChordDisplay = activeBlock
    ? transposeChordName(activeBlock.chord, transposeSemitones)
    : 'C';
  const nextChordDisplay = nextBlock
    ? transposeChordName(nextBlock.chord, transposeSemitones)
    : null;

  const activeGuitarChord = useMemo(
    () => findGuitarChordOrTriad(activeChordDisplay),
    [activeChordDisplay]
  );

  const liveMicDiagram = useMemo(
    () => (liveMicChord ? findGuitarChordOrTriad(liveMicChord.chordName) : null),
    [liveMicChord]
  );

  const handleSeekToBlock = (block: TimedChordBlock) => {
    setCurrentTimeSec(block.startSec);
    if (ytPlayerRef.current?.seekTo) {
      ytPlayerRef.current.seekTo(block.startSec, true);
      ytPlayerRef.current.playVideo?.();
    }
    const transposed = transposeChordName(block.chord, transposeSemitones);
    const diagram = findGuitarChordOrTriad(transposed);
    audioEngine.strumGuitarChord(diagram.freqs);
  };

  const handleToggleManualPlay = () => {
    if (isPlaying) {
      ytPlayerRef.current?.pauseVideo?.();
      playerPlayingRef.current = false;
      setIsPlaying(false);
    } else {
      ytPlayerRef.current?.playVideo?.();
      setIsPlaying(true);
    }
  };

  return (
    <section className="rounded-2xl border border-amber-200 bg-white/95 p-6 backdrop-blur-sm dark:border-amber-900/60 dark:bg-slate-900/90 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-700 text-white shrink-0">
            <Guitar className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {isMl
                ? 'Chord AI — YouTube പാട്ട് ലൈവ് കോർഡ്സ് സ്റ്റുഡിയോ'
                : 'Chord AI — YouTube Song Live Chords & Play-Along'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isMl
                ? 'ഏത് YouTube പാട്ടും തിരയുകയോ ലിങ്ക് പേസ്റ്റ് ചെയ്യുകയോ ചെയ്യൂ — വീഡിയോയ്ക്ക് താഴെ ലൈവ് കോർഡുകളും ഗിറ്റാർ ഡയഗ്രമും കണ്ട് ഒപ്പം വായിക്കാം'
                : 'Search any YouTube song or paste a link — watch live synchronized chords and fretboard diagrams below as the song plays'}
            </p>
          </div>
        </div>

        {/* Acoustic Mic Chord AI Toggle */}
        <button
          type="button"
          onClick={micChordActive ? stopMicChordDetector : () => void startMicChordDetector()}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
            micChordActive
              ? 'bg-emerald-700 hover:bg-emerald-800'
              : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600'
          }`}
        >
          {micChordActive ? (
            <>
              <MicOff className="h-4 w-4" aria-hidden="true" />
              <span>{isMl ? 'Mic Chord AI നിർത്തൂ' : 'Stop Acoustic Chord AI'}</span>
            </>
          ) : (
            <>
              <AudioLines className="h-4 w-4" aria-hidden="true" />
              <span>{isMl ? 'ലൈവ് മൈക്ക് Chord AI (സ്പീക്കർ കേൾപ്പിക്കൂ)' : 'Live Mic Chord AI (Listen to Song)'}</span>
            </>
          )}
        </button>
      </div>

      {/* Live Speaker / Acoustic Mic Chord AI Panel */}
      {(micChordActive || micChordError) && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30 space-y-3">
          {micChordError ? (
            <div role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">
              {micChordError}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <Mic className="h-4 w-4 animate-pulse" aria-hidden="true" />
                  <span>
                    {isMl
                      ? 'ലൈവ് ഓഡിയോയിൽ നിന്ന് കോർഡുകൾ പിടിച്ചെടുക്കുന്നു...'
                      : 'Listening live via microphone for chords...'}
                  </span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-4xl font-bold text-slate-900 dark:text-white">
                    {liveMicChord ? liveMicChord.chordName : '—'}
                  </span>
                  <span className="font-mono-data text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    {liveMicChord
                      ? `${liveMicChord.quality} · ${liveMicChord.notes.join(' · ')} (${liveMicChord.confidence}%)`
                      : isMl
                        ? 'പാട്ട് സ്പീക്കറിൽ വയ്ക്കുകയോ ഗിറ്റാർ വായിക്കുകയോ ചെയ്യൂ'
                        : 'Play a song near your mic or strum a chord'}
                  </span>
                </div>
              </div>

              {liveMicDiagram && (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-white px-3 py-2 dark:border-emerald-800 dark:bg-slate-900">
                  <ChordDiagramSvg chord={liveMicDiagram} />
                  <button
                    type="button"
                    onClick={() => audioEngine.strumGuitarChord(liveMicDiagram.freqs)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isMl ? 'കേൾക്കൂ' : 'Hear'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Search Form + Sample Song Presets */}
      <div className="space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSongSearch(searchInput);
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[240px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                isMl
                  ? 'പാട്ടിന്റെ പേര് തിരയുക അല്ലെങ്കിൽ YouTube ലിങ്ക് പേസ്റ്റ് ചെയ്യുക...'
                  : 'Search any song name OR paste a YouTube URL / Video ID...'
              }
              aria-label="Search YouTube song or paste URL"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={searchingVideos}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {searchingVideos ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Youtube className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isMl ? 'പാട്ട് ലോഡ് ചെയ്യൂ' : 'Load Song & Chords'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {isMl ? 'പ്രശസ്ത ഗാനങ്ങൾ:' : 'Quick Song Presets:'}
          </span>
          {SAMPLE_SONG_QUERIES.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setSearchInput(preset.query);
                void runSongSearch(preset.query);
              }}
              className="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {isMl ? preset.labelMl : preset.labelEn}
            </button>
          ))}
        </div>
      </div>

      {searchError && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          {searchError}
        </div>
      )}

      {/* Video Player + Matching Results List */}
      {selectedVideo && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: YouTube Player & Live Synced Chord Card */}
          <div className="space-y-4 lg:col-span-8">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-800">
              <div ref={playerContainerRef} className="h-full w-full" />
              {!ytApiReady && (
                <iframe
                  key={`fallback-${selectedVideo.videoId}`}
                  src={`https://www.youtube-nocookie.com/embed/${selectedVideo.videoId}?rel=0&modestbranding=1`}
                  title={selectedVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              )}
            </div>

            {/* Playback Sync Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/80">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleManualPlay}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>
                    {isPlaying
                      ? isMl
                        ? 'സിങ്ക് പോസ്'
                        : 'Pause Sync'
                      : isMl
                        ? 'കോർഡ് സിങ്ക് പ്ലേ'
                        : 'Play Chord Sync'}
                  </span>
                </button>
                <span className="font-mono-data text-xs font-bold text-slate-900 dark:text-slate-100">
                  {formatTimeSec(currentTimeSec)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {isMl ? 'സ്കെയിൽ മാറ്റൂ (Transpose):' : 'Transpose:'}
                </span>
                <button
                  type="button"
                  aria-label="Transpose down 1 semitone"
                  onClick={() => setTransposeSemitones((t) => Math.max(-6, t - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[36px] text-center font-mono-data text-xs font-bold text-amber-800 dark:text-amber-300">
                  {transposeSemitones > 0 ? `+${transposeSemitones}` : transposeSemitones}
                </span>
                <button
                  type="button"
                  aria-label="Transpose up 1 semitone"
                  onClick={() => setTransposeSemitones((t) => Math.min(6, t + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* LIVE SYNCHRONIZED CHORD HUD RIGHT BELOW THE VIDEO */}
            {loadingChords ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-6 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
                <span>
                  {isMl
                    ? 'ഈ പാട്ടിന്റെ ലൈവ് കോർഡുകളും താളവും വിശകലനം ചെയ്യുന്നു...'
                    : 'Analyzing song key, tempo, and timed chord progression...'}
                </span>
              </div>
            ) : (
              chordSheet && (
                <div className="space-y-4">
                  {/* Current + Next Chord + Guitar Fretboard Diagram */}
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/40 sm:grid-cols-12">
                    <div className="flex flex-col justify-between space-y-3 sm:col-span-7">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                          {activeBlock
                            ? isMl
                              ? activeBlock.sectionMl
                              : activeBlock.sectionEn
                            : isMl
                              ? 'ഇപ്പോൾ വായിക്കേണ്ട കോർഡ്'
                              : 'Current Live Chord'}
                        </span>
                        <span className="font-mono-data text-[11px] text-slate-600 dark:text-slate-300">
                          {chordSheet.key} · {chordSheet.bpm} BPM · Capo {chordSheet.capoFret}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-5">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                            {isMl ? 'ഇപ്പോൾ' : 'NOW'}
                          </div>
                          <div className="font-display text-5xl font-bold text-slate-950 dark:text-white">
                            {activeChordDisplay}
                          </div>
                        </div>

                        {nextChordDisplay && (
                          <div className="flex items-center gap-2 border-l border-amber-200 pl-4 dark:border-amber-800">
                            <ChevronRight className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                {isMl ? 'അടുത്തത്' : 'NEXT'}
                              </div>
                              <div className="font-display text-2xl font-bold text-slate-700 dark:text-slate-200">
                                {nextChordDisplay}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                        <div>
                          <strong>{isMl ? 'സ്ട്രമ്മിംഗ് (Strum):' : 'Strumming:'}</strong>{' '}
                          <span className="font-mono-data">{chordSheet.strummingPattern}</span>
                        </div>
                        {activeBlock?.lyricHint && (
                          <div className="text-[11px] text-slate-600 dark:text-slate-400">
                            {activeBlock.lyricHint}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => audioEngine.strumGuitarChord(activeGuitarChord.freqs)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-700"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isMl ? 'ഈ കോർഡ് കേൾക്കൂ' : 'Strum Chord'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void loadSongChordSheet(selectedVideo, true)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isMl ? 'കോർഡുകൾ പുതുക്കൂ' : 'Refresh Chords'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center rounded-xl border border-amber-200 bg-white p-3 dark:border-amber-800 dark:bg-slate-900 sm:col-span-5">
                      <ChordDiagramSvg chord={activeGuitarChord} />
                      <div className="mt-1 font-mono-data text-[11px] text-slate-500 dark:text-slate-400">
                        {activeGuitarChord.notes.join(' · ')}
                      </div>
                    </div>
                  </div>

                  {/* Song Chords Summary Palette */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/70">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {isMl ? 'പാട്ടിലെ പ്രധാന കോർഡുകൾ:' : 'Song Chords:'}
                      </span>
                      {chordSheet.chordsSummary.map((cName) => {
                        const tName = transposeChordName(cName, transposeSemitones);
                        const diagram = findGuitarChordOrTriad(tName);
                        return (
                          <button
                            key={cName}
                            type="button"
                            onClick={() => audioEngine.strumGuitarChord(diagram.freqs)}
                            className={`rounded-lg border px-2.5 py-1 font-mono-data text-xs font-bold transition-colors ${
                              tName === activeChordDisplay
                                ? 'border-amber-700 bg-amber-700 text-white'
                                : 'border-slate-300 bg-white text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {tName}
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {chordSheet.scaleOrRaga}
                    </span>
                  </div>

                  {/* Interactive Scrollable Timed Chord Strip */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {isMl
                          ? 'ടൈംലൈൻ കോർഡുകൾ (ഏത് സമയത്തും ക്ലിക്ക് ചെയ്ത് പ്രാക്ടീസ് ചെയ്യാം):'
                          : 'Synced Chord Timeline (Click any bar to jump & practice):'}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isMl ? chordSheet.tipMl : chordSheet.tipEn}
                      </span>
                    </div>

                    <div className="grid max-h-[260px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                      {timeline.map((block, idx) => {
                        const isActive = idx === activeSlotIndex;
                        const labelChord = transposeChordName(block.chord, transposeSemitones);
                        return (
                          <button
                            key={`${block.startSec}-${idx}`}
                            type="button"
                            onClick={() => handleSeekToBlock(block)}
                            className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors ${
                              isActive
                                ? 'border-amber-700 bg-amber-700 text-white shadow-sm'
                                : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-amber-500 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-100'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between text-[10px] opacity-80">
                              <span className="font-mono-data">{formatTimeSec(block.startSec)}</span>
                              <span className="truncate max-w-[90px]">
                                {isMl ? block.sectionMl : block.sectionEn}
                              </span>
                            </div>
                            <div className="mt-1 font-display text-lg font-bold">{labelChord}</div>
                            <div className="mt-0.5 line-clamp-1 text-[10px] opacity-80">
                              {block.lyricHint}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )
            )}
          </div>

          {/* Right: Matching YouTube Song Picker */}
          <div className="space-y-2.5 lg:col-span-4 max-h-[640px] overflow-y-auto pr-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Music className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <span>
                {isMl
                  ? `തിരഞ്ഞെടുക്കാവുന്ന YouTube ഗാനങ്ങൾ (${videos.length})`
                  : `Matching YouTube Songs (${videos.length})`}
              </span>
            </div>

            {videos.map((v) => {
              const selected = v.videoId === selectedVideo.videoId;
              return (
                <button
                  key={v.videoId}
                  type="button"
                  onClick={() => {
                    setSelectedVideo(v);
                    setCurrentTimeSec(0);
                    setTransposeSemitones(0);
                    void loadSongChordSheet(v);
                  }}
                  className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                    selected
                      ? 'border-amber-600 bg-amber-50/90 dark:border-amber-500 dark:bg-amber-950/50'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 font-mono-data text-[9px] font-semibold text-white">
                      {v.duration}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="line-clamp-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                      {v.title}
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {v.channel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
