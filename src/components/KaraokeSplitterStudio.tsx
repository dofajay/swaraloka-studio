import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AudioLines,
  Download,
  FileAudio,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  Scissors,
  Search,
  Sparkles,
  Square,
  Upload,
  Volume2,
  Youtube,
} from 'lucide-react';
import {
  audioBufferToWavBlob,
  createDemoStereoSongBuffer,
  decodeAudioFileToBuffer,
  encodeVocalClipBase64,
  splitSongIntoStems,
  type SplitStemsResult,
} from '../utils/stemSplitter';
import {speakVoiceCoach, stopVoiceCoach} from '../utils/voiceCoach';
import type {YouTubeVideoItem} from './YouTubeVideoSection';

interface KaraokeSplitterStudioProps {
  langCode: string;
}

type StudioSubMode = 'youtube' | 'splitter' | 'lyrics';

interface LyricLineItem {
  startSec: number;
  endSec: number;
  section: string;
  originalLine: string;
  phoneticGuide: string;
  vocalCue: string;
}

interface SongLyricsResult {
  songTitle: string;
  artistOrComposer: string;
  originalLanguage: string;
  keyOrRaga: string;
  bpm: number;
  singAlongTip: string;
  lines: LyricLineItem[];
}

interface YTKaraokePlayer {
  getCurrentTime?: () => number;
  getDuration?: () => number;
  getPlayerState?: () => number;
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  destroy?: () => void;
}

const KARAOKE_PRESETS = [
  {
    id: 'ml',
    labelMl: 'മലയാളം കരോക്കെ',
    labelEn: 'Malayalam Karaoke',
    query: 'Malayalam evergreen song karaoke with lyrics',
  },
  {
    id: 'hindi',
    labelMl: 'ഹിന്ദി കരോക്കെ',
    labelEn: 'Hindi Karaoke',
    query: 'Bollywood acoustic hit song karaoke with lyrics',
  },
  {
    id: 'tamil',
    labelMl: 'തമിഴ് കരോക്കെ',
    labelEn: 'Tamil Karaoke',
    query: 'Tamil melody song karaoke with lyrics',
  },
  {
    id: 'sufi',
    labelMl: 'സൂഫി / ഗസൽ കരോക്കെ',
    labelEn: 'Sufi / Ghazal Karaoke',
    query: 'Sufi qawwali ghazal karaoke track with lyrics',
  },
  {
    id: 'english',
    labelMl: 'ഇംഗ്ലീഷ് കരോക്കെ',
    labelEn: 'English Karaoke',
    query: 'English acoustic pop song karaoke with lyrics',
  },
  {
    id: 'devotional',
    labelMl: 'കീർത്തനം / ഭക്തി കരോക്കെ',
    labelEn: 'Keerthanam / Devotional',
    query: 'Harivarasanam OR Aigiri Nandini karaoke with lyrics',
  },
];

const QUICK_LYRIC_SONGS = [
  'Harivarasanam',
  'Vatapi Ganapatim',
  'Kudajadriyil Kudikollum',
  'Oru Pushpam Mathramen',
  'Tum Hi Ho',
  'Kun Faya Kun',
  'Perfect Ed Sheeran',
];

function formatTimeSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function cleanSongNameFromFile(fileName: string): string {
  return fileName
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/\[.*?\]|\(.*?\)/g, ' ')
    .replace(/[_-]+/g, ' ')
    .replace(/\b(official|audio|video|lyrics|karaoke|320kbps|128kbps|hq|hd)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace(/^\//, '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (url.hostname.includes('youtube.com')) {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (idx !== -1 && parts[idx + 1]) {
        const id = parts[idx + 1].slice(0, 11);
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
    }
  } catch {
    // plain search query
  }
  return null;
}

export const KaraokeSplitterStudio: React.FC<KaraokeSplitterStudioProps> = ({langCode}) => {
  const isMl = langCode === 'ml';
  const [subMode, setSubMode] = useState<StudioSubMode>('youtube');

  // Shared Song Lyrics State
  const [lyricsData, setLyricsData] = useState<SongLyricsResult | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [lyricsError, setLyricsError] = useState<string | null>(null);
  const [showPhonetics, setShowPhonetics] = useState(true);
  const [customLyricsOpen, setCustomLyricsOpen] = useState(false);
  const [customLyricsText, setCustomLyricsText] = useState('');
  const [isRecitingLyrics, setIsRecitingLyrics] = useState(false);

  // -------------------------------------------------------
  // MODE A: YOUTUBE KARAOKE + SYNCED LYRICS
  // -------------------------------------------------------
  const [ytSearchInput, setYtSearchInput] = useState('');
  const [appendKaraokeWord, setAppendKaraokeWord] = useState(true);
  const [ytResults, setYtResults] = useState<YouTubeVideoItem[]>([]);
  const [ytSearching, setYtSearching] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState('');
  const [ytPlaying, setYtPlaying] = useState(false);
  const [ytCurrentSec, setYtCurrentSec] = useState(0);
  const [ytDurationSec, setYtDurationSec] = useState(210);

  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTKaraokePlayer | null>(null);

  // -------------------------------------------------------
  // MODE B: IN-BROWSER STEM SPLITTER (VOCAL vs INSTRUMENT)
  // -------------------------------------------------------
  const [songFileName, setSongFileName] = useState<string>('');
  const [isSplitting, setIsSplitting] = useState(false);
  const [splitError, setSplitError] = useState<string | null>(null);
  const [stems, setStems] = useState<SplitStemsResult | null>(null);
  const [vocalGainPct, setVocalGainPct] = useState(0); // default karaoke mode when split!
  const [instGainPct, setInstGainPct] = useState(115);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isSplitPlaying, setIsSplitPlaying] = useState(false);
  const [splitCurrentSec, setSplitCurrentSec] = useState(0);
  const [transcribingAudio, setTranscribingAudio] = useState(false);

  // Mic Karaoke Sing-Along Monitor
  const [micSingOn, setMicSingOn] = useState(false);
  const [micEchoOn, setMicEchoOn] = useState(true);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);

  // Web Audio Dual-Stem Playback Refs
  const splitCtxRef = useRef<AudioContext | null>(null);
  const instSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const vocalSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const instGainNodeRef = useRef<GainNode | null>(null);
  const vocalGainNodeRef = useRef<GainNode | null>(null);
  const splitOffsetRef = useRef<number>(0);
  const splitStartedAtRef = useRef<number>(0);
  const splitRafRef = useRef<number | null>(null);

  // -------------------------------------------------------
  // MODE C: UNIVERSAL LYRICS SEARCH
  // -------------------------------------------------------
  const [lyricsQueryInput, setLyricsQueryInput] = useState('');

  // Fetch Lyrics Helper
  const fetchLyricsForTitle = useCallback(
    async (title: string, durationSec = 220) => {
      const clean = title.trim();
      if (!clean) return;
      setLyricsLoading(true);
      setLyricsError(null);
      try {
        const res = await fetch('/api/music/lyrics', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            songTitle: clean,
            language: isMl ? 'Malayalam' : 'English',
            durationSec,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not load lyrics');
        }
        setLyricsData(data as SongLyricsResult);
      } catch (err) {
        setLyricsError(
          err instanceof Error
            ? err.message
            : isMl
              ? 'ലിറിക്സ് ലോഡ് ചെയ്യുന്നതിൽ തടസ്സമുണ്ടായി.'
              : 'Could not fetch lyrics right now.'
        );
      } finally {
        setLyricsLoading(false);
      }
    },
    [isMl]
  );

  // YouTube Karaoke Search
  const runYouTubeKaraokeSearch = useCallback(
    async (rawQuery: string, forceNoAppend = false) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) return;

      const directId = extractYouTubeVideoId(trimmed);
      if (directId) {
        setActiveVideoId(directId);
        const label = trimmed.startsWith('http') ? 'YouTube Karaoke Track' : trimmed;
        setActiveVideoTitle(label);
        setYtCurrentSec(0);
        void fetchLyricsForTitle(label, 220);
        return;
      }

      const finalQuery =
        !forceNoAppend && appendKaraokeWord && !/karaoke|instrumental|minus one/i.test(trimmed)
          ? `${trimmed} karaoke with lyrics`
          : trimmed;

      setYtSearching(true);
      setYtError(null);
      try {
        const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(finalQuery)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Search failed');
        const items = (data.items || []) as YouTubeVideoItem[];
        setYtResults(items);
        if (items.length > 0) {
          setActiveVideoId(items[0].videoId);
          setActiveVideoTitle(items[0].title);
          setYtCurrentSec(0);
          void fetchLyricsForTitle(items[0].title, 220);
        }
      } catch (err) {
        setYtError(
          err instanceof Error
            ? err.message
            : isMl
              ? 'YouTube കരോക്കെ തിരയാൻ ഇന്റർനെറ്റ് ആവശ്യമാണ്.'
              : 'Internet connection required to search YouTube karaoke.'
        );
      } finally {
        setYtSearching(false);
      }
    },
    [appendKaraokeWord, fetchLyricsForTitle, isMl]
  );

  // Initial Karaoke Search Load
  useEffect(() => {
    void runYouTubeKaraokeSearch(KARAOKE_PRESETS[0].query, true);
  }, []);

  // YouTube IFrame API Integration
  useEffect(() => {
    if (!activeVideoId || subMode !== 'youtube') return;
    let cancelled = false;

    const mountPlayer = () => {
      if (cancelled || !ytHostRef.current || !window.YT?.Player) return;
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      ytHostRef.current.innerHTML = '';
      const targetDiv = document.createElement('div');
      targetDiv.className = 'w-full h-full';
      ytHostRef.current.appendChild(targetDiv);

      ytPlayerRef.current = new window.YT.Player(targetDiv, {
        videoId: activeVideoId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onReady: () => {
            const dur = ytPlayerRef.current?.getDuration?.();
            if (typeof dur === 'number' && dur > 0) {
              setYtDurationSec(dur);
            }
          },
          onStateChange: (e: {data: number}) => {
            const playingState = window.YT?.PlayerState?.PLAYING ?? 1;
            setYtPlaying(e.data === playingState);
            const dur = ytPlayerRef.current?.getDuration?.();
            if (typeof dur === 'number' && dur > 0) {
              setYtDurationSec(dur);
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      mountPlayer();
    } else {
      const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.appendChild(script);
      }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        mountPlayer();
      };
    }

    return () => {
      cancelled = true;
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
      setYtPlaying(false);
    };
  }, [activeVideoId, subMode]);

  // Poll YouTube Current Time for Synced Lyrics
  useEffect(() => {
    if (!ytPlaying || subMode !== 'youtube') return;
    const id = window.setInterval(() => {
      const t = ytPlayerRef.current?.getCurrentTime?.();
      if (typeof t === 'number' && !Number.isNaN(t)) {
        setYtCurrentSec(t);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [ytPlaying, subMode]);

  // -------------------------------------------------------
  // DUAL-STEM PLAYER HELPERS
  // -------------------------------------------------------
  const stopSplitPlayback = useCallback((resetOffset = false) => {
    if (splitRafRef.current) {
      cancelAnimationFrame(splitRafRef.current);
      splitRafRef.current = null;
    }
    try {
      instSrcRef.current?.stop();
    } catch {
      // ignore
    }
    try {
      vocalSrcRef.current?.stop();
    } catch {
      // ignore
    }
    instSrcRef.current = null;
    vocalSrcRef.current = null;

    if (resetOffset) {
      splitOffsetRef.current = 0;
      setSplitCurrentSec(0);
    }
    setIsSplitPlaying(false);
  }, []);

  const stopMicMonitor = useCallback(() => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current = null;
    }
    if (micCtxRef.current) {
      void micCtxRef.current.close().catch(() => {});
      micCtxRef.current = null;
    }
    setMicSingOn(false);
  }, []);

  useEffect(() => {
    return () => {
      stopSplitPlayback(true);
      stopMicMonitor();
      stopVoiceCoach();
      if (splitCtxRef.current) {
        void splitCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopMicMonitor, stopSplitPlayback]);

  // Update Stem Gains Live
  useEffect(() => {
    if (instGainNodeRef.current) {
      instGainNodeRef.current.gain.value = instGainPct / 100;
    }
  }, [instGainPct]);

  useEffect(() => {
    if (vocalGainNodeRef.current) {
      vocalGainNodeRef.current.gain.value = vocalGainPct / 100;
    }
  }, [vocalGainPct]);

  useEffect(() => {
    if (instSrcRef.current) instSrcRef.current.playbackRate.value = playbackSpeed;
    if (vocalSrcRef.current) vocalSrcRef.current.playbackRate.value = playbackSpeed;
  }, [playbackSpeed]);

  const startSplitPlaybackAt = useCallback(
    async (offsetSec: number) => {
      if (!stems) return;
      stopSplitPlayback(false);

      const Ctx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!splitCtxRef.current || splitCtxRef.current.state === 'closed') {
        splitCtxRef.current = new Ctx();
      }
      const ctx = splitCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const instSrc = ctx.createBufferSource();
      const vocalSrc = ctx.createBufferSource();
      instSrc.buffer = stems.instrumental;
      vocalSrc.buffer = stems.vocal;
      instSrc.playbackRate.value = playbackSpeed;
      vocalSrc.playbackRate.value = playbackSpeed;

      const instGain = ctx.createGain();
      const vocalGain = ctx.createGain();
      instGain.gain.value = instGainPct / 100;
      vocalGain.gain.value = vocalGainPct / 100;

      instSrc.connect(instGain);
      vocalSrc.connect(vocalGain);
      instGain.connect(ctx.destination);
      vocalGain.connect(ctx.destination);

      const clampedOffset = Math.max(0, Math.min(stems.original.duration - 0.1, offsetSec));
      splitOffsetRef.current = clampedOffset;
      splitStartedAtRef.current = ctx.currentTime;

      instSrcRef.current = instSrc;
      vocalSrcRef.current = vocalSrc;
      instGainNodeRef.current = instGain;
      vocalGainNodeRef.current = vocalGain;

      instSrc.start(0, clampedOffset);
      vocalSrc.start(0, clampedOffset);
      setIsSplitPlaying(true);

      const tick = () => {
        if (!splitCtxRef.current) return;
        const elapsed = (splitCtxRef.current.currentTime - splitStartedAtRef.current) * playbackSpeed;
        const pos = splitOffsetRef.current + elapsed;
        if (pos >= stems.original.duration) {
          stopSplitPlayback(true);
          return;
        }
        setSplitCurrentSec(pos);
        splitRafRef.current = requestAnimationFrame(tick);
      };
      splitRafRef.current = requestAnimationFrame(tick);
    },
    [instGainPct, playbackSpeed, stems, stopSplitPlayback, vocalGainPct]
  );

  const toggleSplitPlayPause = () => {
    if (!stems) return;
    if (isSplitPlaying) {
      if (splitCtxRef.current) {
        const elapsed = (splitCtxRef.current.currentTime - splitStartedAtRef.current) * playbackSpeed;
        splitOffsetRef.current = Math.min(stems.original.duration, splitOffsetRef.current + elapsed);
        setSplitCurrentSec(splitOffsetRef.current);
      }
      stopSplitPlayback(false);
    } else {
      void startSplitPlaybackAt(splitCurrentSec);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopSplitPlayback(true);
    setIsSplitting(true);
    setSplitError(null);
    setSongFileName(file.name);

    try {
      const decoded = await decodeAudioFileToBuffer(file);
      const split = await splitSongIntoStems(decoded);
      setStems(split);
      // Default to Karaoke mode (Instrument 115%, Vocal 0%) so user hears instrument split immediately
      setVocalGainPct(0);
      setInstGainPct(115);

      const guessedTitle = cleanSongNameFromFile(file.name);
      if (guessedTitle.length >= 3) {
        void fetchLyricsForTitle(guessedTitle, Math.round(decoded.duration));
      }
    } catch (err) {
      setSplitError(
        err instanceof Error
          ? err.message
          : isMl
            ? 'ഈ ഓഡിയോ ഫയൽ ഡീകോഡ് ചെയ്യാൻ സാധിച്ചില്ല (MP3, WAV, M4A ഫയൽ നൽകൂ).'
            : 'Could not decode this audio file. Please try MP3, WAV, M4A, or OGG.'
      );
    } finally {
      setIsSplitting(false);
    }
  };

  const handleLoadDemoSong = async () => {
    stopSplitPlayback(true);
    setIsSplitting(true);
    setSplitError(null);
    setSongFileName('SwaraLoka Demo Track (C - G - Am - F Stereo)');
    try {
      const demoBuf = await createDemoStereoSongBuffer();
      const split = await splitSongIntoStems(demoBuf);
      setStems(split);
      setVocalGainPct(100);
      setInstGainPct(100);
      setLyricsData({
        songTitle: 'SwaraLoka Stereo Vocal & Instrument Demo',
        artistOrComposer: 'SwaraLoka Studio Synth',
        originalLanguage: isMl ? 'Malayalam / Swara' : 'Swara Solfege',
        keyOrRaga: 'C Major (Shankarabharanam)',
        bpm: 120,
        singAlongTip: isMl
          ? 'താഴെ "Karaoke (Instrument Only)" അല്ലെങ്കിൽ "Vocal Only" ബട്ടണുകളിൽ ക്ലിക്ക് ചെയ്ത് മാറ്റം കേട്ടുനോക്കൂ!'
          : 'Switch between Original, Karaoke (Instrument Only), and Vocal Only while playing to hear the real-time stem separation!',
        lines: [
          {startSec: 0, endSec: 4, section: 'Bar 1 (C Major)', originalLine: 'സ  രി  ഗ  സ   ·   Sa Ri Ga Sa', phoneticGuide: 'C5 - D5 - E5 - C5', vocalCue: 'Center vocal melody + wide stereo chords'},
          {startSec: 4, endSec: 8, section: 'Bar 2 (G Major)', originalLine: 'രി  ഗ  രി  നി   ·   Ri Ga Ri Ni', phoneticGuide: 'D5 - E5 - D5 - B4', vocalCue: 'Toggle Karaoke to mute center vocal'},
          {startSec: 8, endSec: 12, section: 'Bar 3 (A Minor)', originalLine: 'സ  രി  ഗ  ധ   ·   Sa Ri Ga Dha', phoneticGuide: 'C5 - D5 - E5 - A4', vocalCue: 'Toggle Vocal Only to isolate voice'},
          {startSec: 12, endSec: 16, section: 'Bar 4 (F Major)', originalLine: 'ധ  സ  രി  സ   ·   Dha Sa Ri Sa', phoneticGuide: 'A4 - C5 - D5 - C5', vocalCue: 'Download separate WAV stems anytime'},
        ],
      });
    } catch {
      setSplitError(isMl ? 'ഡെമോ ട്രാക്ക് തയ്യാറാക്കാൻ സാധിച്ചില്ല.' : 'Could not prepare demo song.');
    } finally {
      setIsSplitting(false);
    }
  };

  const handleTranscribeUploadedVocal = async () => {
    if (!stems) return;
    setTranscribingAudio(true);
    setLyricsError(null);
    try {
      const base64Wav = await encodeVocalClipBase64(stems.vocal, 38);
      const res = await fetch('/api/music/transcribe-lyrics', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          audioBase64: base64Wav,
          mimeType: 'audio/wav',
          language: isMl ? 'Malayalam' : 'English',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Transcription failed');
      const lines = (data.lines || []) as LyricLineItem[];
      setLyricsData({
        songTitle: cleanSongNameFromFile(songFileName) || 'Uploaded Song Lyrics',
        artistOrComposer: isMl ? 'പാട്ടിൽ നിന്ന് വേർതിരിച്ച വരികൾ' : 'Extracted from Vocal Stem',
        originalLanguage: isMl ? 'Malayalam / Multi' : 'Detected Audio',
        keyOrRaga: 'Auto Audio Track',
        bpm: 96,
        singAlongTip: isMl
          ? 'അപ്‌ലോഡ് ചെയ്ത പാട്ടിന്റെ വോക്കൽ ഭാഗം കേട്ട് തയ്യാറാക്കിയ വരികൾ.'
          : 'Lyrics transcribed directly from your isolated vocal stem.',
        lines: lines.length > 0
          ? lines
          : [
              {
                startSec: 0,
                endSec: 10,
                section: 'Vocal Transcript',
                originalLine: data.transcript || (isMl ? 'വരികൾ വ്യക്തമായില്ല — മുകളിൽ പേര് നൽകി തിരയാം' : 'Could not detect clear words — try searching by song title.'),
                phoneticGuide: '',
                vocalCue: '',
              },
            ],
      });
    } catch (err) {
      setLyricsError(
        err instanceof Error
          ? err.message
          : isMl
            ? 'ഓഡിയോയിൽ നിന്ന് വരികൾ എടുക്കാൻ സാധിച്ചില്ല.'
            : 'Could not transcribe audio clip.'
      );
    } finally {
      setTranscribingAudio(false);
    }
  };

  const toggleMicSingAlong = async () => {
    if (micSingOn) {
      stopMicMonitor();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      const Ctx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      const ctx = new Ctx();
      if (ctx.state === 'suspended') await ctx.resume();

      const src = ctx.createMediaStreamSource(stream);
      const dryGain = ctx.createGain();
      dryGain.gain.value = 0.85;
      src.connect(dryGain);
      dryGain.connect(ctx.destination);

      if (micEchoOn) {
        const delay = ctx.createDelay();
        delay.delayTime.value = 0.22;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.28;
        const wet = ctx.createGain();
        wet.gain.value = 0.35;
        src.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(wet);
        wet.connect(ctx.destination);
      }

      micStreamRef.current = stream;
      micCtxRef.current = ctx;
      setMicSingOn(true);
    } catch {
      setSplitError(
        isMl
          ? 'കരോക്കെ പാടാൻ മൈക്രോഫോൺ അനുമതി ആവശ്യമാണ് (ഹെഡ്ഫോൺ ഉപയോഗിക്കൂ).'
          : 'Microphone permission is required for sing-along monitor (use headphones).'
      );
    }
  };

  const downloadSplitWav = (kind: 'instrumental' | 'vocal') => {
    if (!stems) return;
    const targetBuffer = kind === 'instrumental' ? stems.instrumental : stems.vocal;
    const blob = audioBufferToWavBlob(targetBuffer);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const baseName = (cleanSongNameFromFile(songFileName) || 'swaraloka_song')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_');
    a.href = url;
    a.download = `${baseName}_${kind === 'instrumental' ? 'karaoke_instrumental' : 'vocal_stem'}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleApplyCustomLyrics = () => {
    const rawLines = customLyricsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (rawLines.length === 0) return;

    const totalSec =
      subMode === 'splitter' && stems
        ? stems.original.duration
        : ytDurationSec > 30
          ? ytDurationSec
          : rawLines.length * 8;
    const step = Math.max(3, totalSec / rawLines.length);

    setLyricsData({
      songTitle: activeVideoTitle || cleanSongNameFromFile(songFileName) || 'Custom Sing-Along Lyrics',
      artistOrComposer: isMl ? 'സ്വന്തം ലിറിക്സ് (Synced)' : 'Custom Synced Lyrics',
      originalLanguage: isMl ? 'Malayalam / Custom' : 'Custom',
      keyOrRaga: lyricsData?.keyOrRaga || 'Custom Key',
      bpm: lyricsData?.bpm || 92,
      singAlongTip: isMl
        ? 'വരികളിൽ തൊട്ടാൽ പാട്ട് ആ ഭാഗത്തേക്ക് നേരിട്ട് പോകും!'
        : 'Tap any lyric line to jump straight to that moment in the song.',
      lines: rawLines.map((line, i) => ({
        startSec: Math.round(i * step),
        endSec: Math.round((i + 1) * step),
        section: `Line ${i + 1}`,
        originalLine: line,
        phoneticGuide: '',
        vocalCue: '',
      })),
    });
    setCustomLyricsOpen(false);
  };

  const handleReciteLyrics = async () => {
    if (!lyricsData || lyricsData.lines.length === 0) return;
    if (isRecitingLyrics) {
      stopVoiceCoach();
      setIsRecitingLyrics(false);
      return;
    }
    setIsRecitingLyrics(true);
    try {
      const sample = lyricsData.lines
        .slice(0, 8)
        .map((l) => l.originalLine)
        .join('. ');
      await speakVoiceCoach(
        `${lyricsData.songTitle}. ${sample}`,
        langCode,
        'Expressive vocal coach reading song lyrics clearly with rhythmic flow'
      );
    } catch {
      // ignore fallback
    } finally {
      setIsRecitingLyrics(false);
    }
  };

  // Determine Active Highlighted Lyric Line Index
  const activeTimeSec = subMode === 'splitter' ? splitCurrentSec : ytCurrentSec;
  const activeLyricIdx = useMemo(() => {
    if (!lyricsData?.lines?.length) return -1;
    const idx = lyricsData.lines.findIndex(
      (l) => activeTimeSec >= l.startSec && activeTimeSec < l.endSec
    );
    if (idx !== -1) return idx;
    if (activeTimeSec >= lyricsData.lines[lyricsData.lines.length - 1].endSec) {
      return lyricsData.lines.length - 1;
    }
    return 0;
  }, [activeTimeSec, lyricsData]);

  const handleSeekFromLyric = (sec: number) => {
    if (subMode === 'youtube') {
      ytPlayerRef.current?.seekTo?.(sec, true);
      ytPlayerRef.current?.playVideo?.();
      setYtCurrentSec(sec);
    } else if (subMode === 'splitter' && stems) {
      void startSplitPlaybackAt(sec);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-700 text-white shrink-0">
            <Scissors className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {isMl
                ? 'കരോക്കെ, വോക്കൽ/ഇൻസ്ട്രുമെന്റ് സ്പ്ലിറ്റർ & ലിറിക്സ് സ്റ്റുഡിയോ'
                : 'Karaoke, Vocal/Instrument Splitter & Universal Lyrics Studio'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isMl
                ? 'YouTube കരോക്കെ + ബ്രൗസർ MP3 വോക്കൽ/ഇൻസ്ട്രുമെന്റ് വേർതിരിക്കൽ + എല്ലാ പാട്ടുകളുടെയും വരികൾ'
                : 'YouTube Karaoke with synced lyrics, in-browser Vocal vs Instrument stem splitter, and lyrics for any song'}
            </p>
          </div>
        </div>

        {/* 3 Mode Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              {id: 'youtube', icon: Youtube, labelMl: '01. YouTube കരോക്കെ', labelEn: '01. YouTube Karaoke'},
              {id: 'splitter', icon: AudioLines, labelMl: '02. Vocal / Instrument സ്പ്ലിറ്റർ', labelEn: '02. Stem Splitter'},
              {id: 'lyrics', icon: Music, labelMl: '03. എല്ലാ പാട്ട് ലിറിക്സ്', labelEn: '03. All Song Lyrics'},
            ] as {id: StudioSubMode; icon: typeof Music; labelMl: string; labelEn: string}[]
          ).map((m) => {
            const Icon = m.icon;
            const active = subMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSubMode(m.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-700 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMl ? m.labelMl : m.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ======================================================= */}
      {/* MODE 1: YOUTUBE KARAOKE + SYNCED LYRICS                 */}
      {/* ======================================================= */}
      {subMode === 'youtube' && (
        <div className="space-y-5">
          {/* Search & Presets */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-800/60">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runYouTubeKaraokeSearch(ytSearchInput);
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={ytSearchInput}
                onChange={(e) => setYtSearchInput(e.target.value)}
                placeholder={
                  isMl
                    ? 'പാട്ടിന്റെ പേര് അല്ലെങ്കിൽ YouTube ലിങ്ക് നൽകൂ (ഉദാ: Harivarasanam, Kudajadriyil, Tum Hi Ho)...'
                    : 'Type any song name or paste YouTube karaoke link...'
                }
                aria-label="Search YouTube Karaoke"
                className="min-h-[44px] flex-1 min-w-[230px] rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={appendKaraokeWord}
                  onChange={(e) => setAppendKaraokeWord(e.target.checked)}
                  className="h-4 w-4 accent-amber-700"
                />
                <span>{isMl ? 'കരോക്കെ ചേർത്ത് തിരയൂ' : '+ Karaoke'}</span>
              </label>
              <button
                type="submit"
                disabled={ytSearching || !ytSearchInput.trim()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {ytSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                <span>{isMl ? 'കരോക്കെ തിരയൂ' : 'Find Karaoke'}</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {KARAOKE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => void runYouTubeKaraokeSearch(p.query, true)}
                  className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:border-red-500 hover:text-red-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {isMl ? p.labelMl : p.labelEn}
                </button>
              ))}
            </div>
          </div>

          {ytError && (
            <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              {ytError}
            </div>
          )}

          {/* Player + Result Picker */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-black dark:border-slate-800">
                {activeVideoId ? (
                  <div ref={ytHostRef} className="h-full w-full" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    {isMl ? 'പാട്ട് തിരയൂ...' : 'Search a karaoke song above...'}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/70">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                    {activeVideoTitle || 'Karaoke Track'}
                  </div>
                  <div className="font-mono-data text-[11px] text-slate-500 dark:text-slate-400">
                    {formatTimeSec(ytCurrentSec)} / {formatTimeSec(ytDurationSec)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void fetchLyricsForTitle(activeVideoTitle, ytDurationSec)}
                    disabled={lyricsLoading || !activeVideoTitle}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                  >
                    {lyricsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    <span>{isMl ? 'ലിറിക്സ് എടുക്കൂ' : 'Sync Lyrics'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Karaoke Results List */}
            <div className="space-y-2 lg:col-span-5 max-h-[340px] overflow-y-auto pr-1">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {isMl ? `YouTube കരോക്കെ ട്രാക്കുകൾ (${ytResults.length})` : `YouTube Karaoke Tracks (${ytResults.length})`}
              </div>
              {ytResults.map((item) => {
                const selected = item.videoId === activeVideoId;
                return (
                  <button
                    key={item.videoId}
                    type="button"
                    onClick={() => {
                      setActiveVideoId(item.videoId);
                      setActiveVideoTitle(item.title);
                      setYtCurrentSec(0);
                      void fetchLyricsForTitle(item.title, 220);
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                      selected
                        ? 'border-red-600 bg-red-50/80 dark:border-red-500 dark:bg-red-950/40'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70'
                    }`}
                  >
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-14 w-24 shrink-0 rounded-lg object-cover bg-slate-900"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.channel} · {item.duration}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODE 2: IN-BROWSER STEM SPLITTER (VOCAL / INSTRUMENT)   */}
      {/* ======================================================= */}
      {subMode === 'splitter' && (
        <div className="space-y-5">
          {/* Upload / Demo Dropzone */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-dashed border-amber-400/70 bg-amber-50/40 p-5 dark:border-amber-700/60 dark:bg-amber-950/20">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                <FileAudio className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>
                  {isMl
                    ? 'ഏതെങ്കിലും പാട്ട് (MP3 / WAV / M4A) അപ്‌ലോഡ് ചെയ്യൂ — Vocal & Instrument സ്പ്ലിറ്റ് ചെയ്യാം'
                    : 'Upload Any Song (MP3 / WAV / M4A) — Split Into Vocal & Instrument Stems'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isMl
                  ? 'കരോക്കെ (പാട്ടുകാരന്റെ ശബ്ദം നീക്കി ഇൻസ്ട്രുമെന്റ് മാത്രം), വോക്കൽ മാത്രം, മിക്സ്, ഡൗൺലോഡ് എല്ലാം ബ്രൗസറിൽ തന്നെ നടക്കും.'
                  : 'Runs directly in your browser: isolate Instrumental Karaoke, isolate Lead Vocals, adjust stem volumes, and export WAV files.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 whitespace-nowrap shrink-0">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{isMl ? 'പാട്ട് തിരഞ്ഞെടുക്കൂ (Upload)' : 'Upload Song File'}</span>
                <input
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac"
                  onChange={(e) => void handleFileUpload(e)}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => void handleLoadDemoSong()}
                disabled={isSplitting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Sparkles className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>{isMl ? 'ഡെമോ പാട്ട് പരീക്ഷിക്കൂ' : 'Try Built-In Demo Song'}</span>
              </button>
            </div>
          </div>

          {splitError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
              {splitError}
            </div>
          )}

          {isSplitting && (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-8 text-sm font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
              <Loader2 className="h-5 w-5 animate-spin text-amber-700 dark:text-amber-400" />
              <span>
                {isMl
                  ? 'പാട്ടിൽ നിന്ന് വോക്കലും ഇൻസ്ട്രുമെന്റും വേർതിരിക്കുന്നു...'
                  : 'Separating Vocal & Instrument stems in browser...'}
              </span>
            </div>
          )}

          {stems && !isSplitting && (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/90 p-5 dark:border-slate-800 dark:bg-slate-800/60">
              {/* Track Title & Transport */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                    {songFileName}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {stems.isMonoSource
                      ? isMl
                        ? 'മോണോ ഓഡിയോ — ഫോർമന്റ് ഫിൽട്ടർ വഴി വേർതിരിച്ചു'
                        : 'Mono track — Formant Vocal Attenuation mode'
                      : isMl
                        ? `സ്റ്റീരിയോ വേർതിരിക്കൽ (${stems.stereoWidthScore}% Stereo Width) — Bass & Rhythm സുരക്ഷിതം`
                        : `Stereo Mid-Side Split (${stems.stereoWidthScore}% Stereo Width) with Bass Preservation`}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleSplitPlayPause}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-700 px-5 py-2 text-xs font-bold text-white hover:bg-amber-800"
                  >
                    {isSplitPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>{isSplitPlaying ? (isMl ? 'നിർത്തൂ' : 'Pause') : (isMl ? 'പ്ലേ ചെയ്യൂ' : 'Play Split Mix')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => stopSplitPlayback(true)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>{isMl ? 'റീസെറ്റ്' : 'Stop'}</span>
                  </button>

                  <select
                    aria-label="Playback speed"
                    value={playbackSpeed}
                    onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value={0.75}>0.75x (Slow)</option>
                    <option value={0.9}>0.9x</option>
                    <option value={1}>1.0x (Normal)</option>
                    <option value={1.15}>1.15x</option>
                    <option value={1.25}>1.25x</option>
                  </select>
                </div>
              </div>

              {/* Seek Scrubber */}
              <div className="space-y-1.5">
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, stems.original.duration)}
                  step={0.1}
                  value={splitCurrentSec}
                  onChange={(e) => {
                    const nextSec = Number(e.target.value);
                    setSplitCurrentSec(nextSec);
                    splitOffsetRef.current = nextSec;
                    if (isSplitPlaying) {
                      void startSplitPlaybackAt(nextSec);
                    }
                  }}
                  aria-label="Song playback position"
                  className="w-full accent-amber-700"
                />
                <div className="flex justify-between font-mono-data text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{formatTimeSec(splitCurrentSec)}</span>
                  <span>{formatTimeSec(stems.original.duration)}</span>
                </div>
              </div>

              {/* 3 Instant Stem Presets */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVocalGainPct(0);
                    setInstGainPct(115);
                  }}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                    vocalGainPct === 0 && instGainPct > 50
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-slate-300 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                  }`}
                >
                  {isMl ? 'കരോക്കെ (Instrument മാത്രം)' : 'Karaoke (Instrument Only)'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setVocalGainPct(120);
                    setInstGainPct(0);
                  }}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                    instGainPct === 0 && vocalGainPct > 50
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-slate-300 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                  }`}
                >
                  {isMl ? 'വോക്കൽ മാത്രം (Voice Only)' : 'Vocal Only (Acapella)'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setVocalGainPct(100);
                    setInstGainPct(100);
                  }}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                    vocalGainPct >= 90 && instGainPct >= 90
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-slate-300 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                  }`}
                >
                  {isMl ? 'മുഴുവൻ പാട്ട് (Original Mix)' : 'Full Mix (Vocal + Inst)'}
                </button>
              </div>

              {/* Dual Independent Stem Channels + Live Waveforms */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Instrument / Karaoke Channel */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {isMl ? 'ഇൻസ്ട്രുമെന്റ് ട്രാക്ക് (Karaoke)' : 'Instrument / Karaoke Stem'}
                    </span>
                    <span className="font-mono-data text-xs font-bold text-amber-800 dark:text-amber-300">
                      {instGainPct}%
                    </span>
                  </div>

                  {/* Waveform */}
                  <div className="flex h-12 items-end gap-[2px] rounded-lg bg-slate-50 p-1.5 dark:bg-slate-950">
                    {stems.instrumentalPeaks.map((pk, idx) => {
                      const progressRatio = stems.original.duration
                        ? splitCurrentSec / stems.original.duration
                        : 0;
                      const played = idx / stems.instrumentalPeaks.length <= progressRatio;
                      return (
                        <div
                          key={idx}
                          className={`flex-1 rounded-sm transition-colors ${
                            played ? 'bg-amber-600' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                          style={{height: `${Math.max(10, Math.round(pk * 100))}%`}}
                        />
                      );
                    })}
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={150}
                    value={instGainPct}
                    onChange={(e) => setInstGainPct(Number(e.target.value))}
                    aria-label="Instrument volume"
                    className="w-full accent-amber-700"
                  />

                  <button
                    type="button"
                    onClick={() => downloadSplitWav('instrumental')}
                    className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isMl ? 'Karaoke (Instrument) ഡൗൺലോഡ് (.wav)' : 'Download Karaoke (.wav)'}</span>
                  </button>
                </div>

                {/* Vocal Channel */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {isMl ? 'വോക്കൽ ട്രാക്ക് (Singer Voice)' : 'Lead Vocal Stem'}
                    </span>
                    <span className="font-mono-data text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      {vocalGainPct}%
                    </span>
                  </div>

                  {/* Waveform */}
                  <div className="flex h-12 items-end gap-[2px] rounded-lg bg-slate-50 p-1.5 dark:bg-slate-950">
                    {stems.vocalPeaks.map((pk, idx) => {
                      const progressRatio = stems.original.duration
                        ? splitCurrentSec / stems.original.duration
                        : 0;
                      const played = idx / stems.vocalPeaks.length <= progressRatio;
                      return (
                        <div
                          key={idx}
                          className={`flex-1 rounded-sm transition-colors ${
                            played ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                          style={{height: `${Math.max(10, Math.round(pk * 100))}%`}}
                        />
                      );
                    })}
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={150}
                    value={vocalGainPct}
                    onChange={(e) => setVocalGainPct(Number(e.target.value))}
                    aria-label="Vocal volume"
                    className="w-full accent-emerald-600"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => downloadSplitWav('vocal')}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? 'Vocal ഡൗൺലോഡ് (.wav)' : 'Download Vocal (.wav)'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={transcribingAudio}
                      onClick={() => void handleTranscribeUploadedVocal()}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {transcribingAudio ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span>{isMl ? 'പാട്ടിൽ നിന്ന് ലിറിക്സ് എടുക്കൂ' : 'Extract Lyrics from Audio'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sing-Along Mic Monitor */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center gap-2.5">
                  <Headphones className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {isMl ? 'ലൈവ് കരോക്കെ മൈക്ക് (ഹെഡ്ഫോണിൽ പാടി കേൾക്കാം)' : 'Live Karaoke Mic Monitor (With Echo)'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isMl
                        ? 'ഹെഡ്ഫോൺ വെച്ച് മൈക്ക് ഓൺ ചെയ്താൽ നിങ്ങളുടെ ശബ്ദം എക്കോയോടൊപ്പം കേട്ട് പാടാം'
                        : 'Use headphones and turn on mic monitor to hear your voice live with studio echo'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={micEchoOn}
                      onChange={(e) => setMicEchoOn(e.target.checked)}
                      className="h-4 w-4 accent-amber-700"
                    />
                    <span>{isMl ? 'സ്റ്റുഡിയോ എക്കോ' : 'Studio Echo'}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => void toggleMicSingAlong()}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold text-white ${
                      micSingOn ? 'bg-red-600 hover:bg-red-700' : 'bg-slate-900 hover:bg-slate-800 dark:bg-amber-600'
                    }`}
                  >
                    {micSingOn ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    <span>{micSingOn ? (isMl ? 'മൈക്ക് നിർത്തൂ' : 'Stop Mic') : (isMl ? 'കരോക്കെ മൈക്ക് ഓൺ' : 'Enable Sing Mic')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* MODE 3: UNIVERSAL SONG LYRICS FINDER                    */}
      {/* ======================================================= */}
      {subMode === 'lyrics' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-800/60">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchLyricsForTitle(lyricsQueryInput);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={lyricsQueryInput}
              onChange={(e) => setLyricsQueryInput(e.target.value)}
              placeholder={
                isMl
                  ? 'ഏത് പാട്ടിന്റെയും പേര് ടൈപ്പ് ചെയ്യൂ (മലയാളം, തമിഴ്, ഹിന്ദി, ഇംഗ്ലീഷ്, കീർത്തനം)...'
                  : 'Enter any song title (Malayalam, Hindi, Tamil, Sufi, Keerthanam, English)...'
              }
              aria-label="Search song lyrics"
              className="min-h-[44px] flex-1 min-w-[230px] rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={lyricsLoading || !lyricsQueryInput.trim()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-700 px-5 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50"
            >
              {lyricsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span>{isMl ? 'ലിറിക്സ് കാണൂ' : 'Get Lyrics'}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isMl ? 'വേഗത്തിൽ:' : 'Quick Picks:'}
            </span>
            {QUICK_LYRIC_SONGS.map((song) => (
              <button
                key={song}
                type="button"
                onClick={() => {
                  setLyricsQueryInput(song);
                  void fetchLyricsForTitle(song);
                }}
                className="min-h-[32px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-amber-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {song}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* SHARED SYNCED SING-ALONG LYRICS DISPLAY                 */}
      {/* ======================================================= */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-700">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {lyricsData
                ? `${lyricsData.songTitle} — ${isMl ? 'പാട്ടിന്റെ വരികൾ (Sing-Along Lyrics)' : 'Sing-Along Lyrics'}`
                : isMl
                  ? 'പാട്ടിന്റെ വരികൾ (Synced Lyrics Panel)'
                  : 'Synced Sing-Along Lyrics Panel'}
            </h3>
            {lyricsData && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {lyricsData.artistOrComposer} · {lyricsData.originalLanguage} · {lyricsData.keyOrRaga} · {lyricsData.bpm} BPM
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPhonetics((v) => !v)}
              className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-semibold ${
                showPhonetics
                  ? 'border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              {isMl ? 'ഉച്ചാരണം (Phonetics)' : 'Phonetics'}
            </button>

            <button
              type="button"
              onClick={() => setCustomLyricsOpen((v) => !v)}
              className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {isMl ? 'സ്വന്തം ലിറിക്സ് പേസ്റ്റ് ചെയ്യൂ' : 'Paste Custom Lyrics'}
            </button>

            {lyricsData && (
              <button
                type="button"
                onClick={() => void handleReciteLyrics()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isRecitingLyrics ? (isMl ? 'നിർത്തൂ' : 'Stop Voice') : (isMl ? 'വരികൾ വായിച്ചു കേൾക്കൂ' : 'Hear Lyrics')}</span>
              </button>
            )}
          </div>
        </div>

        {customLyricsOpen && (
          <div className="space-y-2.5 rounded-xl border border-amber-300 bg-white p-4 dark:border-amber-700/60 dark:bg-slate-900">
            <label htmlFor="custom-karaoke-lyrics" className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {isMl
                ? 'ഏത് പാട്ടിന്റെയും വരികൾ ഇവിടെ പേസ്റ്റ് ചെയ്യൂ — ഓട്ടോമാറ്റിക്കായി പാട്ടിനൊപ്പം സിങ്ക് ആകും:'
                : 'Paste full lyrics below to turn them into clickable synced Karaoke lines:'}
            </label>
            <textarea
              id="custom-karaoke-lyrics"
              rows={5}
              value={customLyricsText}
              onChange={(e) => setCustomLyricsText(e.target.value)}
              placeholder={isMl ? 'ഓരോ വരിയും പുതിയ ലൈനിൽ നൽകൂ...' : 'Paste one line per row...'}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCustomLyricsOpen(false)}
                className="min-h-[38px] rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                {isMl ? 'റദ്ദാക്കൂ' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleApplyCustomLyrics}
                className="min-h-[38px] rounded-lg bg-amber-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-800"
              >
                {isMl ? 'കരോക്കെയിൽ സിങ്ക് ചെയ്യൂ' : 'Sync to Karaoke'}
              </button>
            </div>
          </div>
        )}

        {lyricsError && (
          <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            {lyricsError}
          </div>
        )}

        {lyricsLoading ? (
          <div className="flex h-36 items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
            <span>{isMl ? 'പാട്ടിന്റെ വരികളും ഉച്ചാരണവും തയ്യാറാക്കുന്നു...' : 'Preparing sing-along lyrics...'}</span>
          </div>
        ) : lyricsData && lyricsData.lines.length > 0 ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
              {lyricsData.singAlongTip}
            </div>

            <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
              {lyricsData.lines.map((line, idx) => {
                const active = idx === activeLyricIdx;
                return (
                  <button
                    key={`${line.startSec}-${idx}`}
                    type="button"
                    onClick={() => handleSeekFromLyric(line.startSec)}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-amber-700 bg-amber-700 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono-data text-[10px] font-bold ${
                            active ? 'text-amber-200' : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {formatTimeSec(line.startSec)} · {line.section}
                        </span>
                      </div>
                      <div className="text-sm font-bold leading-snug sm:text-base">
                        {line.originalLine}
                      </div>
                      {showPhonetics && line.phoneticGuide && (
                        <div className={`text-xs ${active ? 'text-amber-100' : 'text-slate-500 dark:text-slate-400'}`}>
                          {line.phoneticGuide}
                        </div>
                      )}
                      {line.vocalCue && (
                        <div className={`text-[11px] ${active ? 'text-amber-200' : 'text-emerald-700 dark:text-emerald-400'}`}>
                          {line.vocalCue}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {subMode === 'lyrics' && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubMode('youtube');
                    setYtSearchInput(lyricsData.songTitle);
                    void runYouTubeKaraokeSearch(lyricsData.songTitle);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                >
                  <Youtube className="h-4 w-4" aria-hidden="true" />
                  <span>{isMl ? 'ഈ പാട്ടിന്റെ YouTube കരോക്കെ തുറക്കൂ' : 'Open YouTube Karaoke for This Song'}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            {isMl
              ? 'മുകളിൽ ഏതെങ്കിലും പാട്ട് തിരഞ്ഞെടുത്താൽ ഉടൻ വരികൾ ഇവിടെ തെളിഞ്ഞുവരും.'
              : 'Pick or search any song above to view synchronized sing-along lyrics here.'}
          </div>
        )}
      </div>
    </section>
  );
};
