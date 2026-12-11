import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Disc3,
  ExternalLink,
  Globe,
  Guitar,
  HelpCircle,
  Layers,
  Loader2,
  Mic,
  Music,
  Play,
  Search,
  Sparkles,
  Volume2,
  X,
  Youtube,
} from 'lucide-react';
import {FAMOUS_MUSICIANS} from '../data/famousMusicians';
import {
  DAW_GUIDES,
  GUITAR_CHORDS,
  KEYBOARD_NOTES,
  REPERTOIRE_LIBRARY,
  SCALES_AND_RAGAS,
} from '../data/musicTheory';
import {audioEngine} from '../utils/audioEngine';
import {speakVoiceCoach} from '../utils/voiceCoach';
import type {AppTabId} from './OrderedCurriculumView';

interface GlobalSearchModalProps {
  isOpen: boolean;
  initialQuery?: string;
  langCode: string;
  targetLanguageName?: string;
  onClose: () => void;
  onNavigate: (tab: AppTabId, subSection?: string, searchPayload?: string) => void;
  onAskDoubt: (topic: string) => void;
}

interface SearchResultItem {
  id: string;
  categoryMl: string;
  categoryEn: string;
  titleMl: string;
  titleEn: string;
  subtitleMl: string;
  subtitleEn: string;
  kind: 'tool' | 'musician' | 'song' | 'scale' | 'chord' | 'instrument' | 'daw';
  audioAction?: () => void;
  openAction: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  initialQuery = '',
  langCode,
  targetLanguageName,
  onClose,
  onNavigate,
  onAskDoubt,
}) => {
  const isMl = langCode === 'ml';
  const effectiveLanguage = targetLanguageName || (isMl ? 'Malayalam' : 'English');
  const [query, setQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState<'all' | 'musician' | 'song' | 'scale' | 'tool' | 'instrument'>('all');
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState('');
  const [webKnowledge, setWebKnowledge] = useState<{
    query: string;
    answerText: string;
    sources: Array<{title: string; uri: string}>;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialQuery) setQuery(initialQuery);
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen, initialQuery]);

  const searchAllSourcesWeb = async () => {
    const clean = query.trim();
    if (!clean) return;
    setWebLoading(true);
    setWebError('');
    try {
      const resp = await fetch('/api/music/knowledge', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          query: clean,
          language: effectiveLanguage,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not fetch from web sources.');
      }
      setWebKnowledge({
        query: clean,
        answerText: String(data.answerText || ''),
        sources: Array.isArray(data.sources) ? data.sources : [],
      });
    } catch (err) {
      setWebError(
        err instanceof Error
          ? err.message
          : isMl
            ? 'എല്ലാ സോഴ്‌സിൽ നിന്നും വിവരങ്ങൾ ലഭ്യമായില്ല.'
            : 'Could not retrieve external music sources.'
      );
    } finally {
      setWebLoading(false);
    }
  };

  // Unified Search Index across the entire SwaraLoka Studio
  const allItems = useMemo<SearchResultItem[]>(() => {
    const list: SearchResultItem[] = [
      // Core Studio Tools
      {
        id: 'tool-piano-guitar-jam',
        categoryMl: 'വാദ്യങ്ങൾ (Playable Studio)',
        categoryEn: 'Playable Studio',
        titleMl: 'പിയാനോ & ഗിറ്റാർ വായിക്കാം (Chords · Root · Carnatic & Western)',
        titleEn: 'Playable Piano & Guitar Studio (Chords, Root, Carnatic/Western)',
        subtitleMl: 'കർണാടക സ്വരങ്ങളിലോ വെസ്റ്റേൺ നോട്സിലോ റൂട്ട്, കോർഡുകൾ, ഗിറ്റാർ & പിയാനോ',
        subtitleEn: 'Play Piano keys, 6 Guitar strings & 12 frets with Chords & Root Shruti',
        kind: 'instrument',
        openAction: () => {
          onClose();
          onNavigate('instruments', 'piano-guitar');
        },
      },
      {
        id: 'tool-song-analyzer',
        categoryMl: 'ടൂൾ (Live Analyzer)',
        categoryEn: 'Live Tool',
        titleMl: 'ലൈവ് പാട്ട് & ഇൻസ്ട്രുമെന്റ് കോർഡ്സ് (All Positions)',
        titleEn: 'Live Song & Instrument -> Chords, Raga, Beat & Positions',
        subtitleMl: 'പാടിയാലോ വായിച്ചാലോ കോർഡ്സ്, രാഗം, താളം & 4 വാദ്യ പൊസിഷനുകൾ',
        subtitleEn: 'Detect Chords, Scale, Raga, BPM & Guitar/Piano/Violin/Flute maps',
        kind: 'tool',
        openAction: () => {
          onClose();
          onNavigate('tuner', 'song-analyzer');
        },
      },
      {
        id: 'tool-musicians',
        categoryMl: 'ടൂൾ (Directory)',
        categoryEn: 'Directory',
        titleMl: 'പ്രശസ്ത പാട്ടുകാരും സംഗീതജ്ഞരും & പാട്ടുകളുടെ ലിസ്റ്റ്',
        titleEn: 'Famous Singers, Musicians & Curated Song Lists',
        subtitleMl: 'യേശുദാസ്, ചിത്ര, റഹ്മാൻ, ഇളയരാജ & ഏത് ഗായകനും',
        subtitleEn: 'Biographies, Ragas, Chords & Worldwide Artist Search',
        kind: 'tool',
        openAction: () => {
          onClose();
          onNavigate('studio', 'musicians');
        },
      },
      {
        id: 'tool-composer',
        categoryMl: 'ടൂൾ (Composer)',
        categoryEn: 'Studio Tool',
        titleMl: 'മ്യൂസിക് കമ്പോസർ, കോർഡ് അറേഞ്ചർ & ലിറിക്സ്',
        titleEn: 'Song Composer, Chord Arranger & Lyrics Pad',
        subtitleMl: 'സ്വന്തം പാട്ട് കമ്പോസ് ചെയ്യാനും കോർഡ്സ് ചേർക്കാനും',
        subtitleEn: 'Create melodies, chord progressions & lyric verses',
        kind: 'tool',
        openAction: () => {
          onClose();
          onNavigate('studio', 'composer');
        },
      },
      {
        id: 'tool-karaoke',
        categoryMl: 'ടൂൾ (Karaoke)',
        categoryEn: 'Studio Tool',
        titleMl: 'കരോക്കെ, വോക്കൽ/ഇൻസ്ട്രുമെന്റ് സ്പ്ലിറ്റർ & ലിറിക്സ്',
        titleEn: 'Karaoke Studio, Stem Splitter & Synced Lyrics',
        subtitleMl: 'YouTube പാട്ടുകളുടെ വോക്കലും മ്യൂസിക്കും വേർതിരിച്ച് പാടാം',
        subtitleEn: 'Isolate vocals/backing tracks & practice with synced lyrics',
        kind: 'tool',
        openAction: () => {
          onClose();
          onNavigate('studio', 'karaoke');
        },
      },
      {
        id: 'tool-tuner',
        categoryMl: 'ടൂൾ (Tuner)',
        categoryEn: 'Studio Tool',
        titleMl: 'Yousician ലൈവ് മൾട്ടി-ഇൻസ്ട്രുമെന്റ് ട്യൂണർ',
        titleEn: 'Yousician Hands-Free Live Instrument Tuner',
        subtitleMl: 'ഗിറ്റാർ, വയലിൻ, യുകുലേലെ, ബാസ്, ഫ്ലൂട്ട് ട്യൂണിംഗ്',
        subtitleEn: 'Auto string-lock tuner for Guitar, Violin, Ukulele & Flute',
        kind: 'tool',
        openAction: () => {
          onClose();
          onNavigate('tuner', 'tuner');
        },
      },
      {
        id: 'tool-chord-ai',
        categoryMl: 'ടൂൾ (Chord AI)',
        categoryEn: 'Studio Tool',
        titleMl: 'Chord AI (YouTube + Live Mic Chords)',
        titleEn: 'Chord AI Song Practice & Live Diagram',
        subtitleMl: 'പാട്ടിനൊപ്പം ലൈവ് ഗിറ്റാർ കോർഡ് ഡയഗ്രം കാണാം',
        subtitleEn: 'Synced YouTube chord timelines + mic chord recognition',
        kind: 'tool',
        openAction: () => {
          onClose();
          onNavigate('tuner', 'chord-ai');
        },
      },
      {
        id: 'tool-vocal-scale',
        categoryMl: 'ടൂൾ (Scale Finder)',
        categoryEn: 'Studio Tool',
        titleMl: 'വോയിസ് പാടി Scale & രാഗം കണ്ടെത്തൂ',
        titleEn: 'Vocal Scale & Raga Finder',
        subtitleMl: 'ശബ്ദം റെക്കോർഡ് ചെയ്ത് രാഗവും സ്കെയിലും അറിയാം',
        subtitleEn: 'Sing live to match your pitch histogram with scales & ragas',
        kind: 'tool',
        openAction: () => {
          onClose();
          onNavigate('tuner', 'vocal-scale');
        },
      },
      {
        id: 'tool-tempo',
        categoryMl: 'ടൂൾ (Tempo)',
        categoryEn: 'Studio Tool',
        titleMl: 'താളം & Tempo (BPM) അനലൈസർ',
        titleEn: 'Beat Tempo (BPM) & Tala Analyzer',
        subtitleMl: 'കൈകൊട്ടിയോ ടാപ്പ് ചെയ്തോ BPM അളക്കാം',
        subtitleEn: 'Measure clap or tap tempo with Adi/4-4 tala cues',
        kind: 'tool',
        openAction: () => {
          onClose();
          onNavigate('tuner', 'tempo');
        },
      },
      {
        id: 'tool-voice',
        categoryMl: 'ടൂൾ (AI Tutor)',
        categoryEn: 'AI Lessons',
        titleMl: 'വോയിസ് & വീഡിയോ AI സംഗീത ട്യൂട്ടർ',
        titleEn: 'Voice & Video AI Music Tutor',
        subtitleMl: 'ഏത് സംശയവും പാട്ട് വരികളും പഠിപ്പിക്കുന്ന AI ക്ലാസ്',
        subtitleEn: 'Generate custom voice/video music lessons & lyric breakdowns',
        kind: 'tool',
        openAction: () => {
          onClose();
          onNavigate('voice');
        },
      },
      // Instruments
      ...[
        {id: 'guitar', ml: 'ഗിറ്റാർ (Guitar Chords & Strumming)', en: 'Guitar Chords & Strumming Lab', subMl: 'കോർഡ് ചാർട്ടുകൾ, ഫ്രെറ്റ്ബോർഡ്, വീഡിയോ', subEn: 'Chord library, fretboard & strumming trainer'},
        {id: 'keyboard', ml: 'കീബോർഡ് & പിയാനോ', en: 'Piano & Keyboard Lab', subMl: 'വെള്ള & കറുപ്പ് കട്ടകളും സ്റ്റാഫ് നോട്ടേഷനും', subEn: 'Dual notation keys, arpeggios & staff view'},
        {id: 'violin', ml: 'വയലിൻ (കർണാടക & വെസ്റ്റേൺ)', en: 'Violin (Carnatic & Western)', subMl: 'പ-സ-പ-സ, G-D-A-E വിരൽ പൊസിഷൻ', subEn: 'Fingerboard positions & bowing patterns'},
        {id: 'flute', ml: 'ഓടക്കുഴൽ (6-Hole Flute / Venu)', en: 'Flute / Venu / Bansuri 6-Hole Lab', subMl: '6 സുഷിരങ്ങളും സ-രി-ഗ-മ ഫിംഗറിംഗും', subEn: 'Visual 6-hole fingering for every Swara'},
        {id: 'drums', ml: 'ഡ്രംസ് & തബല പാഡുകൾ', en: 'Drums & Tabla Rhythm Lab', subMl: '8 പാഡുകളും 16-സ്റ്റെപ്പ് സീക്വൻസറും', subEn: 'Interactive drum kit, tabla & beat sequencer'},
        {id: 'vocal', ml: 'വോക്കൽ / ശബ്ദ പരിശീലനം', en: 'Vocal Training & Akara Sadhana', subMl: 'ശ്രുതി, സരളി വരിശ, ഗമക ക്ലാസ്', subEn: 'Breathing, Sarali Varisai & voice coaching'},
      ].map((inst) => ({
        id: `inst-${inst.id}`,
        categoryMl: 'വാദ്യം (Instrument)',
        categoryEn: 'Instrument',
        titleMl: inst.ml,
        titleEn: inst.en,
        subtitleMl: inst.subMl,
        subtitleEn: inst.subEn,
        kind: 'instrument' as const,
        openAction: () => {
          onClose();
          onNavigate('instruments', inst.id);
        },
      })),
    ];

    // Add DAW Softwares
    DAW_GUIDES.forEach((daw) => {
      list.push({
        id: `daw-${daw.id}`,
        categoryMl: 'DAW സോഫ്റ്റ്‌വെയർ',
        categoryEn: 'DAW Software',
        titleMl: `${daw.name} (${daw.platform})`,
        titleEn: `${daw.name} (${daw.platform})`,
        subtitleMl: daw.bestForMl,
        subtitleEn: daw.bestFor,
        kind: 'daw',
        openAction: () => {
          onClose();
          onNavigate('instruments', 'daw');
        },
      });
    });

    // Add Famous Singers & Musicians + their Hit Songs
    FAMOUS_MUSICIANS.forEach((artist) => {
      list.push({
        id: `artist-${artist.id}`,
        categoryMl: 'പാട്ടുകാരൻ / സംഗീതജ്ഞൻ',
        categoryEn: 'Singer / Musician',
        titleMl: `${artist.localName} (${artist.name})`,
        titleEn: artist.name,
        subtitleMl: `${artist.roleOrInstrument} · ${artist.signatureRagasOrScales.slice(0, 2).join(', ')}`,
        subtitleEn: `${artist.roleOrInstrument} · ${artist.signatureRagasOrScales.slice(0, 2).join(', ')}`,
        kind: 'musician',
        openAction: () => {
          onClose();
          onNavigate('studio', 'musicians', artist.name);
        },
      });

      artist.notableSongs.forEach((song, idx) => {
        list.push({
          id: `artist-song-${artist.id}-${idx}`,
          categoryMl: `പാട്ട് · ${artist.name}`,
          categoryEn: `Song · ${artist.name}`,
          titleMl: song.title,
          titleEn: song.title,
          subtitleMl: `${song.filmOrAlbum} (${song.year}) · ${song.ragaOrScale} · Chords: ${song.keyChords.join(', ')}`,
          subtitleEn: `${song.filmOrAlbum} (${song.year}) · ${song.ragaOrScale} · Chords: ${song.keyChords.join(', ')}`,
          kind: 'song',
          audioAction: () => {
            const first = GUITAR_CHORDS.find((c) => c.id.toLowerCase() === (song.keyChords[0] || '').toLowerCase());
            if (first) audioEngine.playChord(first.freqs, 'piano');
          },
          openAction: () => {
            onClose();
            onNavigate('studio', 'musicians', artist.name);
          },
        });
      });
    });

    // Add Classical & Western Repertoire Songs
    REPERTOIRE_LIBRARY.forEach((piece) => {
      list.push({
        id: `rep-${piece.id}`,
        categoryMl: `${piece.tradition} കൃതി / പാട്ട്`,
        categoryEn: `${piece.tradition} Song`,
        titleMl: `${piece.titleMl}`,
        titleEn: piece.title,
        subtitleMl: `${piece.ragaOrKey} · ${piece.talaOrMeter}`,
        subtitleEn: `${piece.ragaOrKey} · ${piece.talaOrMeter}`,
        kind: 'song',
        audioAction: () => {
          piece.steps.slice(0, 5).forEach((st, i) => {
            const found = KEYBOARD_NOTES.find((n) => n.id === st.note);
            if (found) {
              window.setTimeout(() => audioEngine.playNote(found.freq, 'piano', 0.4), i * 320);
            }
          });
        },
        openAction: () => {
          onClose();
          onNavigate('studio', 'repertoire');
        },
      });
    });

    // Add Scales & Ragas
    SCALES_AND_RAGAS.forEach((scale) => {
      list.push({
        id: `scale-${scale.id}`,
        categoryMl: `രാഗം / സ്കെയിൽ (${scale.tradition})`,
        categoryEn: `Raga / Scale (${scale.tradition})`,
        titleMl: `${scale.carnaticName} / ${scale.hindustaniName} (${scale.name})`,
        titleEn: `${scale.name} · ${scale.carnaticName} (${scale.hindustaniName})`,
        subtitleMl: `സ്വരങ്ങൾ: ${scale.arohanamSwaras.join(' ')} · ${scale.mood}`,
        subtitleEn: `Swaras: ${scale.arohanamSwaras.join(' ')} · ${scale.mood}`,
        kind: 'scale',
        audioAction: () => {
          scale.semitones.forEach((semi, idx) => {
            const note = KEYBOARD_NOTES[semi];
            if (note) {
              window.setTimeout(() => audioEngine.playNote(note.freq, 'piano', 0.35), idx * 240);
            }
          });
        },
        openAction: () => {
          onClose();
          onNavigate('studio', 'workbench');
        },
      });
    });

    // Add Guitar Chords
    GUITAR_CHORDS.forEach((chord) => {
      list.push({
        id: `chord-${chord.id}`,
        categoryMl: 'ഗിറ്റാർ കോർഡ് (Chord)',
        categoryEn: 'Guitar Chord',
        titleMl: `${chord.id} (${chord.name})`,
        titleEn: `${chord.id} (${chord.name})`,
        subtitleMl: `Notes: ${chord.notes.join(' · ')} · Frets: ${chord.frets.map((f) => (f < 0 ? 'X' : f)).join('-')}`,
        subtitleEn: `Notes: ${chord.notes.join(' · ')} · Frets: ${chord.frets.map((f) => (f < 0 ? 'X' : f)).join('-')}`,
        kind: 'chord',
        audioAction: () => audioEngine.playChord(chord.freqs, 'guitar'),
        openAction: () => {
          onClose();
          onNavigate('instruments', 'guitar');
        },
      });
    });

    return list;
  }, [onClose, onNavigate]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems
      .filter((item) => {
        if (activeCategory !== 'all') {
          if (activeCategory === 'instrument' && item.kind !== 'instrument' && item.kind !== 'daw' && item.kind !== 'chord') {
            return false;
          }
          if (activeCategory === 'song' && item.kind !== 'song') return false;
          if (activeCategory === 'musician' && item.kind !== 'musician') return false;
          if (activeCategory === 'scale' && item.kind !== 'scale') return false;
          if (activeCategory === 'tool' && item.kind !== 'tool') return false;
        }
        if (!q) return true;
        return (
          item.titleMl.toLowerCase().includes(q) ||
          item.titleEn.toLowerCase().includes(q) ||
          item.subtitleMl.toLowerCase().includes(q) ||
          item.subtitleEn.toLowerCase().includes(q) ||
          item.categoryMl.toLowerCase().includes(q) ||
          item.categoryEn.toLowerCase().includes(q)
        );
      })
      .slice(0, 24);
  }, [allItems, query, activeCategory]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global music search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 p-3 pt-10 backdrop-blur-sm sm:p-6 sm:pt-16"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <Search className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (webKnowledge) setWebKnowledge(null);
              if (webError) setWebError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim() && filteredResults.length === 0) {
                e.preventDefault();
                void searchAllSourcesWeb();
              }
            }}
            placeholder={
              isMl
                ? 'പാട്ട്, ഗായകൻ, രാഗം, കോർഡ്, വാദ്യം, DAW തിരയൂ (ഉദാ: Yesudas, Mohanam, Am, Logic)...'
                : 'Search songs, singers, ragas, chords, instruments, DAW, tools...'
            }
            className="w-full bg-transparent py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setWebKnowledge(null);
                setWebError('');
              }}
              aria-label="Clear search"
              className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isMl ? 'മായ്ക്കൂ' : 'Clear'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
          {(
            [
              {id: 'all', ml: 'എല്ലാം', en: 'All'},
              {id: 'musician', ml: 'പാട്ടുകാർ', en: 'Singers'},
              {id: 'song', ml: 'പാട്ടുകൾ', en: 'Songs'},
              {id: 'scale', ml: 'രാഗങ്ങൾ & സ്കെയിൽ', en: 'Ragas & Scales'},
              {id: 'instrument', ml: 'വാദ്യം, കോർഡ് & DAW', en: 'Instruments & Chords'},
              {id: 'tool', ml: 'സ്റ്റുഡിയോ ടൂളുകൾ', en: 'Studio Tools'},
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                activeCategory === cat.id
                  ? 'bg-amber-700 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {isMl ? cat.ml : cat.en}
            </button>
          ))}
        </div>

        {/* Results Feed */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
          {filteredResults.map((item) => {
            const Icon =
              item.kind === 'musician'
                ? Disc3
                : item.kind === 'song'
                  ? Music
                  : item.kind === 'scale'
                    ? Sparkles
                    : item.kind === 'daw'
                      ? Layers
                      : item.kind === 'chord' || item.kind === 'instrument'
                        ? Guitar
                        : Mic;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-amber-500 hover:bg-amber-50/30 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-amber-500"
              >
                <button
                  type="button"
                  onClick={item.openAction}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-[10.5px] font-bold text-amber-800 dark:text-amber-300">
                      {isMl ? item.categoryMl : item.categoryEn}
                    </div>
                    <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {isMl ? item.titleMl : item.titleEn}
                    </div>
                    <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {isMl ? item.subtitleMl : item.subtitleEn}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.audioAction && (
                    <button
                      type="button"
                      onClick={item.audioAction}
                      aria-label="Play audio preview"
                      className="flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Play className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={item.openAction}
                    aria-label="Open item"
                    className="flex min-h-[36px] items-center gap-1 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                  >
                    <span className="hidden sm:inline">{isMl ? 'തുറക്കൂ' : 'Open'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {filteredResults.length === 0 && !webKnowledge && !webLoading && (
            <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              {isMl
                ? `"${query}" എന്നതിനായുള്ള നേരിട്ടുള്ള ഫലം ലിസ്റ്റിൽ കണ്ടില്ല — താഴെയുള്ള "എല്ലാ സോഴ്‌സിൽ നിന്നും തിരയൂ" ബട്ടൺ അമർത്തൂ:`
                : `No exact local match for "${query}" — click "Search All Web Sources" below:`}
            </div>
          )}

          {/* Grounded All-Source Music Encyclopedia Card */}
          {webLoading && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs font-semibold text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>
                {isMl
                  ? `എല്ലാ സംഗീത സോഴ്‌സുകളിൽ നിന്നും "${query.trim()}" വിവരങ്ങൾ (${effectiveLanguage}) ശേഖരിക്കുന്നു...`
                  : `Gathering verified music details from web sources in ${effectiveLanguage}...`}
              </span>
            </div>
          )}

          {webError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              {webError}
            </div>
          )}

          {webKnowledge && (
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/50 p-4 space-y-3 dark:border-amber-800 dark:bg-amber-950/25">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/70 pb-2 dark:border-amber-800/70">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isMl
                      ? `എല്ലാ സോഴ്‌സുകളിൽ നിന്നുള്ള വിവരങ്ങൾ (${effectiveLanguage})`
                      : `All-Source Music Answer (${effectiveLanguage})`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void speakVoiceCoach(
                      webKnowledge.answerText.slice(0, 700),
                      langCode,
                      `Clear music encyclopedia narration in ${effectiveLanguage}`
                    ).catch(() => {})
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-800"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{isMl ? 'കേൾക്കൂ' : 'Listen'}</span>
                </button>
              </div>

              <div className="whitespace-pre-line text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                {webKnowledge.answerText}
              </div>

              {webKnowledge.sources.length > 0 && (
                <div className="space-y-1.5 border-t border-amber-200/70 pt-2.5 dark:border-amber-800/70">
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {isMl ? 'ഉറവിടങ്ങൾ (Music Sources):' : 'Cited Sources:'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {webKnowledge.sources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-[260px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:border-amber-500 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-300"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate">{src.title || src.uri}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Always-Available Deep Search Actions when typing a custom query */}
        {query.trim().length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {isMl ? 'കൂടുതൽ തിരയാൻ:' : 'All Sources:'}
            </span>
            <button
              type="button"
              onClick={() => void searchAllSourcesWeb()}
              disabled={webLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>
                {isMl
                  ? `"${query.trim()}" — എല്ലാ സോഴ്‌സിൽ നിന്നും നേടൂ`
                  : `Search All Sources (${effectiveLanguage})`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                const q = query.trim();
                onClose();
                onNavigate('studio', 'musicians', q);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isMl ? 'ഗായകനെ തേടൂ' : 'Find Artist'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const q = query.trim();
                onClose();
                onAskDoubt(q);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <HelpCircle className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
              <span>{isMl ? 'AI ട്യൂട്ടറോട് ചോദിക്കൂ' : 'Ask Music AI'}</span>
            </button>
            <a
              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                `${query.trim()} song chords karaoke tutorial`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Youtube className="h-3.5 w-3.5 text-rose-600" />
              <span>YouTube</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
