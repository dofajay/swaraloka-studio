import React, {useEffect, useRef, useState} from 'react';
import {Eye, Keyboard, Loader2, Play, Sliders, Square, Volume2} from 'lucide-react';
import cubaseImg from '../assets/images/daw_cubase_pro_1796851510198.jpg';
import flStudioImg from '../assets/images/daw_fl_studio_1796851510755.jpg';
import logicProImg from '../assets/images/daw_logic_pro_1796851509966.jpg';
import proToolsImg from '../assets/images/daw_pro_tools_1796851511284.jpg';
import studioOneImg from '../assets/images/daw_studio_one_1796851511217.jpg';
import {DAW_GUIDES, type DawGuide, type VideoFrameStep} from '../data/musicTheory';
import {audioEngine} from '../utils/audioEngine';
import {speakVoiceCoach} from '../utils/voiceCoach';
import {InteractiveVideoPlayer} from './InteractiveVideoPlayer';
import {YouTubeVideoSection} from './YouTubeVideoSection';

interface DawStudioViewProps {
  langCode: string;
}

interface StemState {
  id: 'vocal' | 'guitar' | 'drums' | 'bass';
  label: string;
  volume: number;
  muted: boolean;
  solo: boolean;
}

interface DawHotspot {
  id: number;
  xPct: number;
  yPct: number;
  labelMl: string;
  labelEn: string;
  descMl: string;
  descEn: string;
}

interface DawVisualProfile {
  image: string;
  alt: string;
  hotspots: DawHotspot[];
}

const DAW_VISUAL_PROFILES: Record<DawGuide['id'], DawVisualProfile> = {
  logic: {
    image: logicProImg,
    alt: 'Logic Pro workspace with Transport Bar, Channel Inspector, Multi-track Waveforms, and Mixer Console',
    hotspots: [
      {
        id: 1,
        xPct: 48,
        yPct: 4,
        labelMl: '1. ട്രാൻസ്‌പോർട്ട് & ടെമ്പോ ബാർ (Transport & LCD)',
        labelEn: '1. Top Transport Bar & BPM Display',
        descMl: 'Record (R), Play/Stop (Space), Cycle Loop (C), Tempo (BPM), Metronome എന്നിവ ഇവിടെ നിന്ന് നിയന്ത്രിക്കാം.',
        descEn: 'Control Record (R), Play (Space), Cycle Loop (C), Tempo BPM, and Click Metronome from the top LCD bar.',
      },
      {
        id: 2,
        xPct: 7,
        yPct: 38,
        labelMl: '2. ഇൻസ്‌പെക്ടർ & ചാനൽ സ്ട്രിപ്പ് (Inspector)',
        labelEn: '2. Track Inspector & Audio FX Slots',
        descMl: 'തിരഞ്ഞെടുത്ത ട്രാക്കിൽ Compressor, Channel EQ, Space Designer Reverb എന്നിവ ഇവിടെയാണ് ചേർക്കുന്നത്.',
        descEn: 'Insert Compressor, Channel EQ, and Space Designer Reverb directly onto your selected vocal or guitar track.',
      },
      {
        id: 3,
        xPct: 52,
        yPct: 32,
        labelMl: '3. ഓഡിയോ & MIDI ട്രാക്ക് ലെയ്ൻ (Arrange Area)',
        labelEn: '3. Audio Waveform & MIDI Track Area',
        descMl: 'നീല നിറത്തിൽ വോക്കൽ വേവ്ഫോമുകളും പച്ച നിറത്തിൽ ഡ്രം/കീബോർഡ് MIDI നോട്ടുകളും കാണാം. Cmd+T ഉപയോഗിച്ച് ക്ലിപ്പുകൾ കട്ട് ചെയ്യാം.',
        descEn: 'Blue tracks show live vocal waveforms while green regions show MIDI patterns. Split cleanly with Cmd+T.',
      },
      {
        id: 4,
        xPct: 38,
        yPct: 78,
        labelMl: '4. ലൈവ് മിക്സർ ഫേഡറുകൾ (Mixer Console - X)',
        labelEn: '4. Multi-Track Mixer Faders & Pan',
        descMl: 'ഓരോ വാദ്യത്തിന്റെയും വോളിയം, Pan (Left/Right), Solo (S), Mute (M) എന്നിവ ഇവിടെ ബാലൻസ് ചെയ്യാം.',
        descEn: 'Balance track levels, stereo Pan, Solo (S), and Mute (M) across all vocals, instruments, and buses.',
      },
      {
        id: 5,
        xPct: 91,
        yPct: 78,
        labelMl: '5. റിവേർബ് ബസ് & മാസ്റ്റർ ഔട്ട് (Master Out)',
        labelEn: '5. Reverb Aux Bus & Stereo Master Output',
        descMl: 'മുഴുവൻ പാട്ടിന്റെയും ക്ലിപ്പിംഗ് പരിശോധിക്കാനും ഫൈനൽ ബൗൺസ് (Cmd+B) എടുക്കാനും വലതുവശത്തെ Master ഫേഡർ നോക്കുക.',
        descEn: 'Watch the Master Stereo meter for zero red clipping before bouncing your final 24-bit WAV mix.',
      },
    ],
  },
  'studio-one': {
    image: studioOneImg,
    alt: 'Studio One interface with Global Chord Track, Colored Audio Stems, Pitch Editor, and Browser',
    hotspots: [
      {
        id: 1,
        xPct: 36,
        yPct: 9,
        labelMl: '1. ഗ്ലോബൽ കോർഡ് ട്രാക്ക് (Global Chord Track)',
        labelEn: '1. Global Chord Track (Cmaj7 · Am · G7)',
        descMl: 'പാട്ടിന്റെ കോർഡുകൾ മുകളിൽ സെറ്റ് ചെയ്താൽ ബാക്കി കീബോർഡ്/ബാസ് ട്രാക്കുകൾ ഓട്ടോമാറ്റിക്കായി അതിനനുസരിച്ച് മാറും.',
        descEn: 'Drop song chords into the top Chord Track to guide basslines, keys, and harmonic edits automatically.',
      },
      {
        id: 2,
        xPct: 36,
        yPct: 30,
        labelMl: '2. കളർ-കോഡഡ് ഓഡിയോ സ്റ്റെമ്മുകൾ',
        labelEn: '2. Color-Coded Drum, Bass, Guitar & Vocal Tracks',
        descMl: 'ഡ്രംസ്, ബാസ്, ഗിറ്റാർ, കീബോർഡ്, വോക്കൽ എന്നിവ ഓരോന്നും വ്യക്തമായ നിറങ്ങളിൽ കണ്ട് എഡിറ്റ് ചെയ്യാം.',
        descEn: 'Organize Drums, Bass, Guitars, Keys, and Vocals cleanly with instant range splitting and crossfades.',
      },
      {
        id: 3,
        xPct: 38,
        yPct: 55,
        labelMl: '3. മെലൊഡൈൻ പിച്ച് എഡിറ്റർ (Ctrl/Cmd + M)',
        labelEn: '3. Integrated ARA Melodyne Pitch Lane',
        descMl: 'ശ്രുതി അല്പം മാറിയ വോക്കൽ നോട്ടുകൾ കൃത്യമായി പിയാനോ ഗ്രിഡിൽ വലിച്ചു നേരെയാക്കാം.',
        descEn: 'Correct vocal pitch blobs visually right on the piano roll grid without leaving your arrange screen.',
      },
      {
        id: 4,
        xPct: 90,
        yPct: 34,
        labelMl: '4. ഡ്രാഗ്-ആൻഡ്-ഡ്രോപ്പ് ബ്രൗസർ (Browser)',
        labelEn: '4. Right-Hand Drag-and-Drop Instrument Browser',
        descMl: 'ഇഷ്ടമുള്ള വിർച്വൽ വാദ്യങ്ങളോ ഇഫക്റ്റുകളോ (Reverb, EQ) ഇവിടെ നിന്ന് നേരിട്ട് ട്രാക്കിലേക്ക് വലിച്ചിടാം.',
        descEn: 'Drag synths, samplers, loops, and FX plugins straight onto any track or console channel.',
      },
      {
        id: 5,
        xPct: 24,
        yPct: 82,
        labelMl: '5. കൺസോൾ മിക്സർ (Console F3)',
        labelEn: '5. Console Fader & Insert Rack (F3)',
        descMl: 'F3 അമർത്തി എല്ലാ ചാനലുകളുടെയും Inserts, Sends, ഫേഡറുകൾ എന്നിവ ഒന്നിച്ച് നിയന്ത്രിക്കാം.',
        descEn: 'Open Console view (F3) to dial in inserts, reverb sends, and fader automation across your mix.',
      },
    ],
  },
  cubase: {
    image: cubaseImg,
    alt: 'Cubase Pro screen showing Orchestral Strings, VariAudio Vocal Editor, Chord Pads, and MixConsole EQ',
    hotspots: [
      {
        id: 1,
        xPct: 48,
        yPct: 18,
        labelMl: '1. ഓർക്കസ്ട്രൽ സ്ട്രിംഗ് & MIDI ട്രാക്കുകൾ',
        labelEn: '1. Orchestral String & Multi-Track Lanes',
        descMl: 'സിനിമാ സംഗീതത്തിനായി വയലിൻ, ഫ്ലൂട്ട്, പെർക്കഷൻ എന്നിവ ലെയറുകളായി ക്രമീകരിക്കാം.',
        descEn: 'Layer solo strings, brass, flute, and Indian percussion across multi-track arrangement folders.',
      },
      {
        id: 2,
        xPct: 47,
        yPct: 52,
        labelMl: '2. VariAudio വോക്കൽ പിച്ച് കർവ്',
        labelEn: '2. VariAudio Vocal Pitch Curve Editor',
        descMl: 'കർണാടക/സൂഫി ഗമകങ്ങൾ നഷ്ടപ്പെടാതെ വോക്കലിലെ സ്വരസ്ഥായി കൃത്യമായി ക്രമീകരിക്കാൻ ഈ വിൻഡോ സഹായിക്കും.',
        descEn: 'Shape vocal pitch center and vibrato curves accurately while preserving delicate classical gamakas.',
      },
      {
        id: 3,
        xPct: 28,
        yPct: 84,
        labelMl: '3. ക്യൂബേസ് കോർഡ് പാഡുകൾ (Chord Pads)',
        labelEn: '3. Interactive Chord Pads Panel',
        descMl: 'കീബോർഡിലെ ഒറ്റ കീ അമർത്തി C Maj, F Maj, G7, Am കോർഡുകൾ തത്സമയം പ്ലേ ചെയ്യാനും റെക്കോർഡ് ചെയ്യാനും സാധിക്കും.',
        descEn: 'Trigger full multi-note voicings from a single MIDI key or mouse click to compose harmonies fast.',
      },
      {
        id: 4,
        xPct: 76,
        yPct: 73,
        labelMl: '4. ചാനൽ EQ & സ്പെക്ട്രം അനലൈസർ',
        labelEn: '4. Channel Settings EQ & Frequency Analyzer',
        descMl: 'വോക്കലിലെയും വാദ്യങ്ങളിലെയും അനാവശ്യ ലോ ഫ്രീക്വൻസി കട്ട് ചെയ്ത് ശബ്ദം തെളിച്ചമുള്ളതാക്കാം.',
        descEn: 'Carve muddy 90–200Hz lows and add 3–5kHz air with the real-time FFT Channel EQ curve.',
      },
      {
        id: 5,
        xPct: 6,
        yPct: 40,
        labelMl: '5. ഇൻസ്പെക്ടർ & ASIO റൂട്ടിംഗ്',
        labelEn: '5. Left Track Inspector & Audio Routing',
        descMl: 'മൈക്ക് ഇൻപുട്ട് (F4 Audio Connections), MIDI Expression Map എന്നിവ ഇടതുവശത്തു നിന്ന് തിരഞ്ഞെടുക്കാം.',
        descEn: 'Assign mono mic inputs, MIDI Expression Maps, and track volume/pan from the Inspector column.',
      },
    ],
  },
  'fl-studio': {
    image: flStudioImg,
    alt: 'FL Studio screen with Channel Rack 16-Step Sequencer, Piano Roll, Playlist, and Parametric EQ 2',
    hotspots: [
      {
        id: 1,
        xPct: 26,
        yPct: 16,
        labelMl: '1. ചാനൽ റാക്ക് 16-സ്റ്റെപ്പ് സീക്വൻസർ (F6)',
        labelEn: '1. Channel Rack 16-Step Beat Sequencer (F6)',
        descMl: 'Kick, Snare, Hi-Hat ബട്ടണുകളിൽ ക്ലിക്ക് ചെയ്ത് സെക്കൻഡുകൾക്കുള്ളിൽ താളവും ഡ്രം ബീറ്റും നിർമ്മിക്കാം.',
        descEn: 'Tap colored step buttons across 16 steps to program Kick, Snare, Hi-Hat, and percussion loops instantly.',
      },
      {
        id: 2,
        xPct: 30,
        yPct: 48,
        labelMl: '2. പിയാനോ റോൾ & സ്കെയിൽ ഹൈലൈറ്റിംഗ് (F7)',
        labelEn: '2. Piano Roll MIDI Melody Grid (F7)',
        descMl: 'F7 അമർത്തി മെലഡിയും കോർഡുകളും വരയ്ക്കാം. Scale Highlighting ഓൺ ചെയ്താൽ രാഗം/സ്കെയിൽ തെറ്റില്ല.',
        descEn: 'Draw chords and melodies with ghost notes and Scale Highlighting so every note stays in key.',
      },
      {
        id: 3,
        xPct: 80,
        yPct: 32,
        labelMl: '3. പ്ലേലിസ്റ്റ് അറേഞ്ച്മെന്റ് (F5)',
        labelEn: '3. Song Playlist Arrangement Window (F5)',
        descMl: 'Pattern 1, 2, വോക്കൽ ക്ലിപ്പുകൾ എന്നിവ Intro, Pallavi, Chorus എന്നിങ്ങനെ ടൈംലൈനിൽ നിരത്തുന്ന ഇടം.',
        descEn: 'Arrange drum patterns, synth hooks, and recorded vocals along the full song timeline.',
      },
      {
        id: 4,
        xPct: 26,
        yPct: 84,
        labelMl: '4. മിക്സർ ഇൻസേർട്ട് ട്രാക്കുകൾ (F9)',
        labelEn: '4. Mixer Rack & Channel Routing (F9)',
        descMl: 'Ctrl+L അമർത്തി ഓരോ വാദ്യത്തെയും Mixer ചാനലുകളിലേക്ക് ബന്ധിപ്പിച്ച് വോളിയം നിയന്ത്രിക്കാം.',
        descEn: 'Route every generator to a dedicated Mixer Insert (Ctrl+L) to balance levels and pan.',
      },
      {
        id: 5,
        xPct: 71,
        yPct: 83,
        labelMl: '5. Fruity Parametric EQ 2',
        labelEn: '5. Parametric EQ 2 Spectrum Curve',
        descMl: 'ശബ്ദത്തിലെ ബാസ്, മിഡ്, ട്രെബിൾ ഫ്രീക്വൻസികൾ കാഴ്ചയിലൂടെ കണ്ട് വൃത്തിയായി ക്രമീകരിക്കാം.',
        descEn: 'Visualize live frequency energy and shape crisp vocals, punchy drums, and clean bass.',
      },
    ],
  },
  'pro-tools': {
    image: proToolsImg,
    alt: 'Pro Tools Edit Window with Red Record-Armed Vocal Waveform and Mix Window with Aux Reverb Bus',
    hotspots: [
      {
        id: 1,
        xPct: 24,
        yPct: 7,
        labelMl: '1. സ്മാർട്ട് ടൂൾ (F6 + F7 + F8)',
        labelEn: '1. Smart Tool Bar (Trim / Selector / Grabber)',
        descMl: 'ക്ലിപ്പുകൾ കട്ട് ചെയ്യാനും (B), നീളവും ഫെയ്ഡും (F) മാറ്റാനും ഒരൊറ്റ Smart Tool മതി.',
        descEn: 'Combine Trim, Selector, and Grabber tools to edit, split (B), and crossfade (F) audio clips fast.',
      },
      {
        id: 2,
        xPct: 31,
        yPct: 42,
        labelMl: '2. എഡിറ്റ് വിൻഡോ & വോക്കൽ വേവ്ഫോം',
        labelEn: '2. Edit Window Red-Armed Vocal Waveform',
        descMl: 'പ്രൊഫഷണൽ സ്റ്റുഡിയോകളിൽ വോക്കൽ പഞ്ച് റെക്കോർഡിംഗും ഡബ്ബിംഗും കൃത്യമായി കാണുന്ന പ്രധാന സ്ക്രീൻ.',
        descEn: 'Monitor crisp vocal waveform peaks during QuickPunch studio recording and Elastic Audio timing fixes.',
      },
      {
        id: 3,
        xPct: 72,
        yPct: 40,
        labelMl: '3. ഓക്സ് സെൻഡ് റിവേർബ് ബസ് (Aux Send)',
        labelEn: '3. Aux Send & Reverb Bus Routing',
        descMl: 'എല്ലാ വോക്കൽ ട്രാക്കുകൾക്കും ഒരേ Stereo Aux Reverb Send നൽകി സ്റ്റുഡിയോ ഫീൽ സൃഷ്ടിക്കാം.',
        descEn: 'Send multiple vocals or guitars to a shared Aux Reverb bus for cohesive studio depth.',
      },
      {
        id: 4,
        xPct: 75,
        yPct: 76,
        labelMl: '4. ഹാർഡ്‌വെയർ-സ്റ്റൈൽ മിക്സ് വിൻഡോ (Ctrl/Cmd+=)',
        labelEn: '4. Studio Mix Window Channel Faders',
        descMl: 'ഓരോ ചാനലിന്റെയും ഇൻപുട്ട്, ഔട്ട്പുട്ട്, Solo/Mute, ഫേഡർ ലെവലുകൾ ഇവിടെ കൃത്യമായി ബാലൻസ് ചെയ്യാം.',
        descEn: 'Dial in vocal-to-instrument balance, stereo panning, and group bus levels with hardware-style faders.',
      },
      {
        id: 5,
        xPct: 95,
        yPct: 50,
        labelMl: '5. മാസ്റ്റർ ഫേഡർ & ബൗൺസ് (Cmd+Alt+B)',
        labelEn: '5. Master Fader & Final Mix Bounce',
        descMl: 'ഫൈനൽ സ്റ്റെംസ് അല്ലെങ്കിൽ 24-bit WAV എക്സ്പോർട്ട് എടുക്കുന്നതിന് മുമ്പ് Master മീറ്റർ ഇവിടെ പരിശോധിക്കാം.',
        descEn: 'Check master headroom before exporting final radio-ready WAV/MP3 mixes with Cmd+Alt+B.',
      },
    ],
  },
};

const INITIAL_STEMS: StemState[] = [
  {id: 'vocal', label: 'Vocal / Lead Synth', volume: 82, muted: false, solo: false},
  {id: 'guitar', label: 'Guitar / Keys Chords', volume: 74, muted: false, solo: false},
  {id: 'drums', label: 'Drums & Percussion', volume: 85, muted: false, solo: false},
  {id: 'bass', label: 'Bass / Tanpura', volume: 70, muted: false, solo: false},
];

export const DawStudioView: React.FC<DawStudioViewProps> = ({langCode}) => {
  const isMl = langCode === 'ml';
  const [selectedDawId, setSelectedDawId] = useState<DawGuide['id']>('logic');
  const [chapterIdx, setChapterIdx] = useState<number>(0);
  const [selectedHotspotId, setSelectedHotspotId] = useState<number>(1);

  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);

  // Live Multi-track DAW Mixer sandbox
  const [isMixerPlaying, setIsMixerPlaying] = useState(false);
  const [mixerStep, setMixerStep] = useState<number>(-1);
  const [stems, setStems] = useState<StemState[]>(INITIAL_STEMS);
  const [masterTone, setMasterTone] = useState<number>(100);

  const mixerIntervalRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const stemsRef = useRef(stems);
  const toneRef = useRef(masterTone);

  stemsRef.current = stems;
  toneRef.current = masterTone;

  const activeDaw = DAW_GUIDES.find((d) => d.id === selectedDawId) ?? DAW_GUIDES[0];
  const activeChapter = activeDaw.chapters[chapterIdx] ?? activeDaw.chapters[0];
  const visualProfile = DAW_VISUAL_PROFILES[activeDaw.id];
  const activeHotspot =
    visualProfile.hotspots.find((h) => h.id === selectedHotspotId) ?? visualProfile.hotspots[0];

  useEffect(() => {
    return () => {
      if (mixerIntervalRef.current) window.clearInterval(mixerIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isMixerPlaying) {
      if (mixerIntervalRef.current) {
        window.clearInterval(mixerIntervalRef.current);
        mixerIntervalRef.current = null;
      }
      setMixerStep(-1);
      stepRef.current = 0;
      return;
    }

    const playTick = () => {
      const s = stepRef.current % 8;
      setMixerStep(s);
      const currentStems = stemsRef.current;
      const anySolo = currentStems.some((st) => st.solo);

      const isActive = (id: StemState['id']) => {
        const st = currentStems.find((item) => item.id === id);
        if (!st || st.muted || st.volume === 0) return false;
        if (anySolo && !st.solo) return false;
        return true;
      };

      if (isActive('vocal') && [0, 2, 4, 6].includes(s)) {
        const leadFreqs = [523.25, 587.33, 659.25, 783.99];
        const f = leadFreqs[Math.floor(s / 2) % leadFreqs.length];
        audioEngine.playNote(f, 'vocal', 0.35);
      }

      if (isActive('guitar') && (s === 0 || s === 4)) {
        const chord = s === 0 ? [261.63, 329.63, 392.0] : [220.0, 261.63, 329.63];
        audioEngine.strumGuitarChord(chord);
      }

      if (isActive('drums')) {
        if (s === 0 || s === 4) audioEngine.playDrumHit('kick');
        if (s === 2 || s === 6) audioEngine.playDrumHit('snare');
        if (toneRef.current > 40) audioEngine.playDrumHit('hihat');
      }

      if (isActive('bass') && [0, 3, 5].includes(s)) {
        const bassFreq = s === 0 ? 130.81 : 196.0;
        audioEngine.playNote(bassFreq, 'harmonium', 0.3);
      }

      stepRef.current += 1;
    };

    playTick();
    mixerIntervalRef.current = window.setInterval(playTick, 280);
    return () => {
      if (mixerIntervalRef.current) window.clearInterval(mixerIntervalRef.current);
    };
  }, [isMixerPlaying]);

  const handleNarrateText = async (text: string) => {
    setVoiceLoading(true);
    setVoiceStatus(null);
    try {
      await speakVoiceCoach(text, langCode, 'Clear audio engineer instructor');
      setVoiceStatus(isMl ? 'വോയിസ് ക്ലാസ് പ്ലേ ചെയ്യുന്നു...' : 'Playing instructor voice narration...');
    } catch (err) {
      setVoiceStatus(err instanceof Error ? err.message : 'Voice generation failed.');
    } finally {
      setVoiceLoading(false);
    }
  };

  const updateStem = (id: StemState['id'], patch: Partial<StemState>) => {
    setStems((prev) => prev.map((st) => (st.id === id ? {...st, ...patch} : st)));
  };

  const dawVideoSteps: VideoFrameStep[] = [
    {
      drumPad: 'kick',
      labelMl: `${activeDaw.name} — ${activeChapter.titleMl}`,
      labelEn: `${activeDaw.name} — ${activeChapter.title}`,
      subLabel: `Bar 1 · Setup (${activeChapter.activeTracks.join(', ')})`,
      durationMs: 900,
    },
    {
      chordId: 'C',
      labelMl: activeChapter.practicalStepsMl.slice(0, 72),
      labelEn: activeChapter.practicalStepsEn.slice(0, 72),
      subLabel: 'Bar 2 · Chord & MIDI Routing (C · E · G)',
      durationMs: 950,
    },
    {
      noteId: 'E4',
      labelMl: isMl ? 'വോക്കൽ / ലീഡ് ട്രാക്ക് EQ & ട്യൂണിംഗ്' : 'Vocal / Lead Tracking & Pitch Polish',
      labelEn: 'Vocal / Lead Tracking & Pitch Polish',
      subLabel: 'Bar 3 · Vocal EQ / Tune (E4 · G3)',
      durationMs: 900,
    },
    {
      drumPad: 'snare',
      labelMl: isMl ? 'റിഥം & ബസ് കംപ്രഷൻ ചെക്ക്' : 'Drum Bus Compression & Loudness Check',
      labelEn: 'Drum Bus Compression & Loudness Check',
      subLabel: 'Bar 4 · Bus Mix & Master Bounce',
      durationMs: 950,
    },
  ];

  return (
    <div className="space-y-6">
      {/* DAW Selector Header */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {isMl
                ? 'മ്യൂസിക് പ്രൊഡക്ഷൻ സോഫ്റ്റ്‌വെയർ പഠനം (ചിത്രങ്ങളും പ്രാക്റ്റിക്കൽ വീഡിയോകളും)'
                : 'DAW Music Production Visual & Practical Studio'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Logic Pro · Studio One · Cubase · FL Studio · Pro Tools
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {DAW_GUIDES.map((daw) => (
            <button
              key={daw.id}
              type="button"
              onClick={() => {
                setSelectedDawId(daw.id);
                setChapterIdx(0);
                setSelectedHotspotId(1);
                setVoiceStatus(null);
              }}
              className={`min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                selectedDawId === daw.id
                  ? 'border-amber-700 bg-amber-700 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {daw.name}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-slate-100">{activeDaw.name}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>{activeDaw.platform}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>{isMl ? activeDaw.bestForMl : activeDaw.bestFor}</span>
        </div>
      </section>

      {/* INTERACTIVE LABELED VISUAL SCREENSHOT TOUR */}
      <section className="rounded-2xl border border-amber-200 bg-white/95 p-6 backdrop-blur-sm dark:border-amber-900/60 dark:bg-slate-900/90 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Eye className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? `${activeDaw.name} സ്ക്രീൻ ചിത്രത്തിലൂടെ പഠിക്കാം (Interactive Interface Map)`
                  : `${activeDaw.name} Visual Interface Map — Click Numbers to Inspect`}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'ചിത്രത്തിലെ 1 മുതൽ 5 വരെയുള്ള നമ്പറുകളിൽ ക്ലിക്ക് ചെയ്താൽ ആ ഭാഗം എങ്ങനെ ഉപയോഗിക്കാമെന്ന് കാണാം'
                  : 'Tap any numbered marker (1–5) directly on the studio screenshot to learn every panel and tool'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={voiceLoading}
            onClick={() =>
              void handleNarrateText(
                isMl
                  ? `${activeDaw.name} ${activeHotspot.labelMl}. ${activeHotspot.descMl}`
                  : `${activeDaw.name} ${activeHotspot.labelEn}. ${activeHotspot.descEn}`
              )
            }
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? 'ഈ ഭാഗം ശബ്ദത്തിൽ കേൾക്കൂ' : 'Explain Highlighted Area'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive Screenshot + Numbered Pin Overlays */}
          <div className="lg:col-span-8 space-y-3">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-950 shadow-md dark:border-slate-700">
              <img
                src={visualProfile.image}
                alt={visualProfile.alt}
                className="h-full w-full object-cover"
              />
              {visualProfile.hotspots.map((spot) => {
                const isSelected = spot.id === selectedHotspotId;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    aria-label={isMl ? spot.labelMl : spot.labelEn}
                    onClick={() => setSelectedHotspotId(spot.id)}
                    style={{left: `${spot.xPct}%`, top: `${spot.yPct}%`}}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border-2 font-mono-data text-xs font-extrabold shadow-lg transition-transform ${
                      isSelected
                        ? 'scale-125 border-white bg-amber-600 text-white ring-4 ring-amber-400/50'
                        : 'border-white bg-slate-900/90 text-amber-300 hover:scale-110 hover:bg-amber-700 hover:text-white'
                    }`}
                  >
                    {spot.id}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/40 space-y-1">
              <div className="text-sm font-bold text-slate-950 dark:text-amber-100">
                {isMl ? activeHotspot.labelMl : activeHotspot.labelEn}
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {isMl ? activeHotspot.descMl : activeHotspot.descEn}
              </p>
            </div>
          </div>

          {/* Step-by-Step Screen Legend Cards */}
          <div className="space-y-2 lg:col-span-4">
            {visualProfile.hotspots.map((spot) => {
              const isSelected = spot.id === selectedHotspotId;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setSelectedHotspotId(spot.id)}
                  className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-amber-600 bg-amber-50 text-slate-950 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-100'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-data text-xs font-bold ${
                      isSelected
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {spot.id}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-snug">
                      {isMl ? spot.labelMl.replace(/^\d+\.\s*/, '') : spot.labelEn.replace(/^\d+\.\s*/, '')}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[11px] opacity-80">
                      {isMl ? spot.descMl : spot.descEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Built-in Video Player + Chapters & Shortcuts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <InteractiveVideoPlayer
            instrument="daw"
            dawName={activeDaw.name}
            titleMl={activeChapter.titleMl}
            titleEn={activeChapter.title}
            voiceIntroMl={`${activeDaw.name} — ${activeChapter.titleMl}. ${activeChapter.practicalStepsMl}`}
            voiceIntroEn={`${activeDaw.name} — ${activeChapter.title}. ${activeChapter.practicalStepsEn}`}
            steps={dawVideoSteps}
            langCode={langCode}
          />

          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-3">
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">{activeChapter.practicalStepsMl}</p>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{activeChapter.practicalStepsEn}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={voiceLoading}
                onClick={() =>
                  void handleNarrateText(
                    isMl
                      ? `${activeDaw.name} — ${activeChapter.titleMl}. ${activeChapter.practicalStepsMl}`
                      : `${activeDaw.name} — ${activeChapter.title}. ${activeChapter.practicalStepsEn}`
                  )
                }
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                {voiceLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isMl ? 'വോയിസ് വിശദീകരണം കേൾക്കൂ' : 'Hear Voice Explanation'}</span>
              </button>
              {voiceStatus && <span className="text-xs font-medium text-amber-800 dark:text-amber-300">{voiceStatus}</span>}
            </div>
          </div>
        </div>

        {/* Chapters & Keyboard Shortcuts */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isMl ? 'പാഠ്യഭാഗങ്ങൾ (Video Chapters)' : 'Practical Chapters'}
            </h3>
            <div className="space-y-2">
              {activeDaw.chapters.map((chap, idx) => (
                <button
                  key={chap.title}
                  type="button"
                  onClick={() => {
                    setChapterIdx(idx);
                    setVoiceStatus(null);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    chapterIdx === idx
                      ? 'border-amber-700 bg-amber-50 text-slate-950 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-100'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-semibold">
                    {isMl ? chap.titleMl : chap.title}
                  </span>
                  <span className="font-mono-data text-[11px] opacity-70">{chap.durationLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-3">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {activeDaw.name} Essential Shortcuts
              </h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeDaw.shortcuts.map((sc) => (
                <div key={sc.action} className="flex items-center justify-between py-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{sc.action}</span>
                  <kbd className="font-mono-data rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300">
                    {sc.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Live Multi-Track DAW Mixing Practice Console */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isMl
                  ? 'ലൈവ് DAW മിക്സിംഗ് പ്രാക്ടീസ് കൺസോൾ (Mute / Solo / Faders)'
                  : 'Live Multi-Track DAW Mixing Practice Console'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isMl
                  ? 'ഓരോ ട്രാക്കും Mute/Solo ചെയ്ത് പ്രായോഗികമായി മിക്സിംഗ് പരിശീലിക്കൂ'
                  : 'Practice Mute, Solo, Track Faders, and Master Brightness live across 4 audio stems'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="master-tone" className="font-semibold text-slate-700 dark:text-slate-300">
                Master Air / EQ:
              </label>
              <input
                id="master-tone"
                type="range"
                min={0}
                max={100}
                value={masterTone}
                onChange={(e) => setMasterTone(Number(e.target.value))}
                className="w-24 accent-amber-700"
              />
              <span className="font-mono-data font-bold text-slate-900 dark:text-slate-100">{masterTone}%</span>
            </div>

            <button
              type="button"
              onClick={() => setIsMixerPlaying((v) => !v)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                isMixerPlaying ? 'bg-slate-900 dark:bg-slate-700' : 'bg-amber-700 hover:bg-amber-800'
              }`}
            >
              {isMixerPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isMixerPlaying ? 'Stop Mix' : 'Play Multi-Track'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stems.map((stem) => (
            <div
              key={stem.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{stem.label}</span>
                <span
                  className={`text-[10px] font-mono-data font-semibold ${
                    isMixerPlaying && !stem.muted && mixerStep >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                  }`}
                >
                  {isMixerPlaying && !stem.muted && mixerStep >= 0 ? 'ACTIVE' : 'READY'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateStem(stem.id, {muted: !stem.muted})}
                  className={`min-h-[34px] flex-1 rounded-lg border text-xs font-bold ${
                    stem.muted
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  M
                </button>
                <button
                  type="button"
                  onClick={() => updateStem(stem.id, {solo: !stem.solo})}
                  className={`min-h-[34px] flex-1 rounded-lg border text-xs font-bold ${
                    stem.solo
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  S
                </button>
              </div>

              <div>
                <div className="flex justify-between font-mono-data text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Fader</span>
                  <span>{stem.volume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={stem.volume}
                  aria-label={`${stem.label} volume`}
                  onChange={(e) => updateStem(stem.id, {volume: Number(e.target.value)})}
                  className="mt-1 h-2 w-full cursor-pointer accent-amber-700"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* VISUAL DAW PRODUCTION THEORY DIAGRAMS */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-5">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {isMl
              ? 'മ്യൂസിക് പ്രൊഡക്ഷൻ തിയറിയും വിഷ്വൽ ഡയഗ്രമുകളും (Visual Diagrams)'
              : 'Essential DAW Production Theory & Signal Diagrams'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isMl
              ? 'Logic Pro, Studio One, Cubase, FL Studio, Pro Tools എന്നിവയിലെല്ലാം ഒരേ അടിസ്ഥാന ശാസ്ത്രമാണ് ഉപയോഗിക്കുന്നത്'
              : 'Visual signal flow & audio graphs shared across Logic Pro, Studio One, Cubase, FL Studio, and Pro Tools'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* 1. Gain Staging Visual Meter */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70 space-y-2.5">
            <svg viewBox="0 0 180 64" className="h-16 w-full rounded-lg bg-slate-900 p-2" role="img" aria-label="Gain staging meter diagram">
              <rect x="8" y="18" width="110" height="16" rx="3" fill="#10b981" />
              <rect x="120" y="18" width="28" height="16" rx="3" fill="#f59e0b" />
              <rect x="150" y="18" width="22" height="16" rx="3" fill="#ef4444" />
              <line x1="118" y1="8" x2="118" y2="44" stroke="#ffffff" strokeWidth="2" strokeDasharray="3 2" />
              <text x="12" y="54" className="fill-emerald-400 text-[9px] font-bold">-18dB Sweet Spot</text>
              <text x="142" y="54" className="fill-red-400 text-[9px] font-bold">0dB Clip</text>
            </svg>
            <div className="font-mono-data text-xs font-bold text-amber-700 dark:text-amber-300">01 · GAIN STAGING</div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">-18 dBFS to -12 dBFS Peak</h4>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isMl
                ? 'മൈക്ക്/ഗിറ്റാർ റെക്കോർഡ് ചെയ്യുമ്പോൾ മീറ്റർ ചുവപ്പിൽ (0 dB) തട്ടാതെ പച്ച/മഞ്ഞ ഭാഗത്ത് (-12 dB-ന് താഴെ) നിലനിർത്തുക.'
                : 'Keep raw recording peaks in the green -18 to -12 dBFS zone so plugins never hit digital red clipping.'}
            </p>
          </div>

          {/* 2. EQ Spectrum Visual Curve */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70 space-y-2.5">
            <svg viewBox="0 0 180 64" className="h-16 w-full rounded-lg bg-slate-900 p-2" role="img" aria-label="EQ curve diagram">
              <line x1="8" y1="34" x2="172" y2="34" stroke="#475569" strokeWidth="1" />
              <path
                d="M 10 56 Q 32 56 44 34 L 90 36 Q 124 14 152 24 L 172 26"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="126" cy="21" r="4" fill="#fbbf24" />
              <text x="10" y="54" className="fill-sky-300 text-[9px] font-bold">HPF 90Hz</text>
              <text x="104" y="14" className="fill-amber-300 text-[9px] font-bold">+3dB @ 4kHz</text>
            </svg>
            <div className="font-mono-data text-xs font-bold text-amber-700 dark:text-amber-300">02 · EQ SPECTRUM</div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">HPF 90Hz · Clarity 3-5kHz</h4>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isMl
                ? 'വോക്കലിലും ഗിറ്റാറിലും 90Hz-ന് താഴെ High-Pass Filter നൽകി കട്ട് ചെയ്യുക. തെളിച്ചത്തിന് 4kHz അല്പം ഉയർത്താം.'
                : 'Cut sub rumble below 90Hz with a High-Pass Filter and boost +2–3dB around 3–5kHz for crisp vocal clarity.'}
            </p>
          </div>

          {/* 3. Compression Threshold Curve */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70 space-y-2.5">
            <svg viewBox="0 0 180 64" className="h-16 w-full rounded-lg bg-slate-900 p-2" role="img" aria-label="Compressor ratio curve diagram">
              <line x1="16" y1="52" x2="164" y2="12" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 3" />
              <path d="M 16 52 L 92 31 L 164 22" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
              <circle cx="92" cy="31" r="4" fill="#10b981" />
              <text x="72" y="54" className="fill-emerald-300 text-[9px] font-bold">Threshold · 3:1 Ratio</text>
            </svg>
            <div className="font-mono-data text-xs font-bold text-amber-700 dark:text-amber-300">03 · COMPRESSION</div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">Ratio 3:1 · 3–5 dB GR</h4>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isMl
                ? 'ഉയർന്നതും താഴ്ന്നതുമായ വോക്കൽ ഭാഗങ്ങൾ ഒരേ നിലയിൽ പിടിക്കാൻ 3:1 റേഷ്യോയും 10ms അറ്റാക്കും നൽകുക.'
                : 'Smooth loud vocal peaks and bring quiet phrases forward using a 3:1 ratio and 3–5 dB gain reduction.'}
            </p>
          </div>

          {/* 4. Mastering & Signal Flow Diagram */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70 space-y-2.5">
            <svg viewBox="0 0 180 64" className="h-16 w-full rounded-lg bg-slate-900 p-2" role="img" aria-label="Mastering signal chain diagram">
              <rect x="8" y="16" width="38" height="24" rx="4" fill="#1e293b" stroke="#64748b" />
              <text x="27" y="31" textAnchor="middle" className="fill-white text-[9px] font-bold">EQ</text>
              <line x1="46" y1="28" x2="64" y2="28" stroke="#f59e0b" strokeWidth="2" />
              <rect x="64" y="16" width="46" height="24" rx="4" fill="#1e293b" stroke="#64748b" />
              <text x="87" y="31" textAnchor="middle" className="fill-white text-[9px] font-bold">COMP</text>
              <line x1="110" y1="28" x2="126" y2="28" stroke="#f59e0b" strokeWidth="2" />
              <rect x="126" y="16" width="46" height="24" rx="4" fill="#b45309" />
              <text x="149" y="31" textAnchor="middle" className="fill-white text-[9px] font-bold">LIMITER</text>
              <text x="18" y="55" className="fill-amber-300 text-[9px] font-bold">-14 LUFS · -1.0 dBTP</text>
            </svg>
            <div className="font-mono-data text-xs font-bold text-amber-700 dark:text-amber-300">04 · MASTERING</div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">-14 LUFS · -1.0 dBTP Ceiling</h4>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isMl
                ? 'EQ -> Glue Compressor -> Limiter (-1.0 dB Ceiling) എന്ന ക്രമത്തിൽ മാസ്റ്റർ ചെയ്ത് 24-bit WAV ആയി സേവ് ചെയ്യാം.'
                : 'Chain Mastering EQ -> Glue Compressor -> Brickwall Limiter (-1.0 dBTP) targeting -14 LUFS loudness.'}
            </p>
          </div>
        </div>
      </section>

      {/* YouTube DAW Video Tutorials */}
      <YouTubeVideoSection
        query={`${activeDaw.name} beginner tutorial ${isMl ? 'malayalam OR english' : 'complete guide'}`}
        titleMl={`${activeDaw.name} — YouTube പ്രാക്റ്റിക്കൽ ട്യൂട്ടോറിയൽ വീഡിയോകൾ`}
        titleEn={`${activeDaw.name} — YouTube Tutorial Videos`}
        langCode={langCode}
        quickQueries={[
          {
            label: isMl ? 'മലയാളം / അടിസ്ഥാനം' : 'Beginner Basics',
            query: `${activeDaw.name} beginner tutorial ${isMl ? 'malayalam' : 'basics'}`,
          },
          {
            label: isMl ? 'ഈ പാഠഭാഗം (Chapter)' : 'Current Chapter',
            query: `${activeDaw.name} ${activeChapter.title.replace(/^\d+\.\s*/, '')} tutorial`,
          },
          {
            label: isMl ? 'വോക്കൽ മിക്സിംഗ് & EQ' : 'Vocal Mixing & EQ',
            query: `${activeDaw.name} vocal mixing EQ compression tutorial`,
          },
          {
            label: isMl ? 'ബീറ്റും മാസ്റ്ററിംഗും' : 'Beats & Mastering',
            query: `${activeDaw.name} music production mastering tutorial`,
          },
        ]}
      />
    </div>
  );
};
