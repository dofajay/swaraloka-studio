import React, {useEffect, useMemo, useState} from 'react';
import {
  Award,
  Disc3,
  Drum,
  Guitar,
  Loader2,
  Mic,
  Music,
  Piano,
  Play,
  Search,
  Sparkles,
  Volume2,
  X,
  Youtube,
} from 'lucide-react';
import musicianHeroImg from '../assets/images/musician_stage_hero_1796938348365.jpg';
import {FAMOUS_MUSICIANS, type MusicianProfile, type MusicianSongItem} from '../data/famousMusicians';
import {findGuitarChordOrTriad} from '../data/musicTheory';
import {audioEngine} from '../utils/audioEngine';
import {speakVoiceCoach} from '../utils/voiceCoach';

interface MusiciansDirectoryProps {
  langCode: string;
  targetLanguageName?: string;
  initialQuery?: string;
  searchSeq?: number;
}

type TraditionFilter =
  | 'All'
  | 'Malayalam'
  | 'Indian Classical'
  | 'Sufi & Ghazal'
  | 'Film Playback'
  | 'Western';

const PALETTE_GRADIENTS: Record<MusicianProfile['palette'], string> = {
  gold: 'from-amber-700 via-amber-800 to-slate-900',
  emerald: 'from-emerald-700 via-teal-800 to-slate-950',
  crimson: 'from-rose-700 via-rose-900 to-slate-950',
  sapphire: 'from-blue-700 via-indigo-900 to-slate-950',
  violet: 'from-violet-700 via-purple-900 to-slate-950',
};

const InstrumentCrestSvg: React.FC<{
  monogram: string;
  palette: MusicianProfile['palette'];
  badge: MusicianProfile['instrumentBadge'];
}> = ({monogram, palette, badge}) => {
  const BadgeIcon =
    badge === 'piano'
      ? Piano
      : badge === 'guitar'
        ? Guitar
        : badge === 'tabla'
          ? Drum
          : badge === 'composer'
            ? Disc3
            : badge === 'veena'
              ? Music
              : Mic;

  return (
    <div
      className={`relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br ${PALETTE_GRADIENTS[palette]} text-white shadow-md`}
    >
      {/* Subtle vinyl groove pattern */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
        <circle cx="50" cy="50" r="42" fill="none" stroke="white" strokeWidth="1" />
        <circle cx="50" cy="50" r="32" fill="none" stroke="white" strokeWidth="0.8" strokeDasharray="4 4" />
        <circle cx="50" cy="50" r="20" fill="none" stroke="white" strokeWidth="0.8" />
      </svg>
      <div className="relative flex flex-col items-center">
        <span className="font-display text-lg font-bold tracking-tight leading-none">{monogram}</span>
        <span className="mt-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/15 backdrop-blur-xs">
          <BadgeIcon className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
};

export const MusiciansDirectory: React.FC<MusiciansDirectoryProps> = ({
  langCode,
  targetLanguageName,
  initialQuery,
  searchSeq,
}) => {
  const isMl = langCode === 'ml';
  const effectiveLanguage = targetLanguageName || (isMl ? 'Malayalam' : 'English');
  const [tradition, setTradition] = useState<TraditionFilter>('All');
  const [searchQuery, setSearchQuery] = useState(initialQuery || '');
  const [customArtists, setCustomArtists] = useState<MusicianProfile[]>([]);
  const [selectedArtist, setSelectedArtist] = useState<MusicianProfile | null>(null);
  const [aiSearching, setAiSearching] = useState(false);
  const [aiError, setAiError] = useState('');
  const [playingSongTitle, setPlayingSongTitle] = useState<string | null>(null);

  const allArtists = useMemo(() => [...customArtists, ...FAMOUS_MUSICIANS], [customArtists]);

  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      setSearchQuery(initialQuery.trim());
      setTradition('All');
      const match = [...customArtists, ...FAMOUS_MUSICIANS].find(
        (a) => a.name.toLowerCase() === initialQuery.trim().toLowerCase()
      );
      if (match) {
        setSelectedArtist(match);
      }
    }
  }, [initialQuery, searchSeq]);

  const filteredArtists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allArtists.filter((artist) => {
      const matchesTrad = tradition === 'All' || artist.tradition === tradition;
      if (!matchesTrad) return false;
      if (!q) return true;
      return (
        artist.name.toLowerCase().includes(q) ||
        artist.localName.toLowerCase().includes(q) ||
        artist.roleOrInstrument.toLowerCase().includes(q) ||
        artist.signatureRagasOrScales.some((r) => r.toLowerCase().includes(q)) ||
        artist.notableSongs.some(
          (s) => s.title.toLowerCase().includes(q) || s.filmOrAlbum.toLowerCase().includes(q)
        )
      );
    });
  }, [allArtists, tradition, searchQuery]);

  const auditionSongChords = (song: MusicianSongItem) => {
    setPlayingSongTitle(song.title);
    const chords = song.keyChords.slice(0, 4);
    chords.forEach((chordName, i) => {
      window.setTimeout(() => {
        const ch = findGuitarChordOrTriad(chordName);
        audioEngine.playChord(ch.freqs, 'piano');
        if (i === chords.length - 1) {
          window.setTimeout(() => setPlayingSongTitle(null), 900);
        }
      }, i * 750);
    });
  };

  const searchAnyMusicianWithAi = async () => {
    const clean = searchQuery.trim();
    if (!clean) return;
    setAiSearching(true);
    setAiError('');
    try {
      const resp = await fetch('/api/music/musician', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          query: clean,
          language: effectiveLanguage,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not load musician profile.');
      }

      const words = String(data.name || clean)
        .split(/\s+/)
        .filter(Boolean);
      const monogram =
        words.length >= 2
          ? `${words[0][0] || ''}${words[words.length - 1][0] || ''}`.toUpperCase()
          : clean.slice(0, 3).toUpperCase();

      const profile: MusicianProfile = {
        id: data.id || `ai-${Date.now()}`,
        name: data.name || clean,
        localName: data.localName || data.name || clean,
        monogram,
        palette: 'gold',
        instrumentBadge: String(data.roleOrInstrument || '')
          .toLowerCase()
          .includes('composer')
          ? 'composer'
          : 'vocal',
        tradition:
          data.tradition === 'Malayalam' ||
          data.tradition === 'Indian Classical' ||
          data.tradition === 'Sufi & Ghazal' ||
          data.tradition === 'Western'
            ? data.tradition
            : 'Film Playback',
        roleOrInstrument: data.roleOrInstrument || 'Singer & Musician',
        era: data.era || 'Classic & Contemporary',
        region: data.region || 'India / Global',
        bioMl: data.bio || '',
        bioEn: data.bio || '',
        signatureRagasOrScales: Array.isArray(data.signatureRagasOrScales)
          ? data.signatureRagasOrScales
          : ['Mohanam', 'Kalyani'],
        awardsMl: data.awardsOrHighlight || '',
        awardsEn: data.awardsOrHighlight || '',
        notableSongs: Array.isArray(data.notableSongs) ? data.notableSongs : [],
      };

      setCustomArtists((prev) => [profile, ...prev.filter((p) => p.name !== profile.name)]);
      setSelectedArtist(profile);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : isMl
            ? 'ഗായകന്റെ വിവരങ്ങൾ കണ്ടെത്താനായില്ല.'
            : 'Failed to find musician details.'
      );
    } finally {
      setAiSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Editorial Split Banner */}
      <section className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 lg:grid-cols-12">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              {isMl ? 'സംഗീത വിജ്ഞാനകോശം (Musicians & Singers)' : 'Legendary Singers & Musicians Directory'}
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
              {isMl
                ? 'പ്രശസ്ത പാട്ടുകാരും സംഗീതജ്ഞരും — ജീവിതവും പാട്ടുകളുടെ ലിസ്റ്റും'
                : 'Master Singers, Composers & Instrumentalists with Curated Song Lists'}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {isMl
                ? 'മലയാളം, കർണാടക, ഹിന്ദുസ്ഥാനി, സൂഫി, വെസ്റ്റേൺ സംഗീതത്തിലെ ഇതിഹാസങ്ങളുടെ വിവരങ്ങളും അവരുടെ ഹിറ്റ് പാട്ടുകളുടെ രാഗവും കോർഡുകളും ഇവിടെ കാണാം. ഏത് ഗായകനെയും പേരെഴുതി AI വഴി സെർച്ച് ചെയ്യുകയും ആവാം.'
                : 'Explore biographies, signature ragas/scales, and playable chord lists for iconic Malayalam, Indian Classical, Sufi, and Global musicians—or look up any artist worldwide.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <div className="relative flex-1 min-w-[210px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    void searchAnyMusicianWithAi();
                  }
                }}
                placeholder={
                  isMl
                    ? 'പാട്ടുകാരന്റെയോ പാട്ടിന്റെയോ പേര് (ഉദാ: M. G. Sreekumar, Shreya Ghoshal)...'
                    : 'Search singer, composer, raga, or song (e.g. Arijit Singh, Beethoven)...'
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <button
              type="button"
              onClick={() => void searchAnyMusicianWithAi()}
              disabled={aiSearching || !searchQuery.trim()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50 whitespace-nowrap"
            >
              {aiSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>{isMl ? 'ഏത് ഗായകനെയും തേടൂ' : 'Find Any Artist'}</span>
            </button>
          </div>

          {aiError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{aiError}</p>}
        </div>

        <div className="relative min-h-[210px] lg:col-span-5">
          <img
            src={musicianHeroImg}
            alt="Vintage studio vocal microphone on an atmospheric spotlighted concert stage"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <div className="text-[11px] font-semibold text-amber-300">
              {allArtists.length}+ {isMl ? 'ഇതിഹാസ കലാകാരന്മാർ & പാട്ടുകൾ' : 'Artists & Curated Repertoires'}
            </div>
            <div className="text-sm font-bold">
              {isMl ? 'ഓരോ പാട്ടിന്റെയും രാഗവും കോർഡുകളും കേട്ടു പഠിക്കൂ' : 'Inspect Ragas, Chords & BPM per Song'}
            </div>
          </div>
        </div>
      </section>

      {/* Tradition Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {id: 'All', ml: 'എല്ലാം (All)', en: 'All Traditions'},
            {id: 'Malayalam', ml: 'മലയാളം', en: 'Malayalam'},
            {id: 'Film Playback', ml: 'ഫിലിം പ്ലേബാക്ക്', en: 'Film & Composers'},
            {id: 'Indian Classical', ml: 'ക്ലാസിക്കൽ', en: 'Indian Classical'},
            {id: 'Sufi & Ghazal', ml: 'സൂഫി & ഖവാലി', en: 'Sufi & Qawwali'},
            {id: 'Western', ml: 'വെസ്റ്റേൺ', en: 'Western'},
          ] as {id: TraditionFilter; ml: string; en: string}[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTradition(tab.id)}
            className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tradition === tab.id
                ? 'bg-amber-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {isMl ? tab.ml : tab.en}
          </button>
        ))}
      </div>

      {/* 3-Column Musician Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredArtists.map((artist) => (
          <article
            key={artist.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-xs backdrop-blur-sm transition-all hover:border-amber-500 dark:border-slate-800 dark:bg-slate-900/90 space-y-4"
          >
            <div className="flex items-start gap-4">
              <InstrumentCrestSvg
                monogram={artist.monogram}
                palette={artist.palette}
                badge={artist.instrumentBadge}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  {artist.tradition} · {artist.era}
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {isMl ? artist.localName : artist.name}
                </h3>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {artist.roleOrInstrument}
                </div>
              </div>
            </div>

            <p className="line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isMl ? artist.bioMl : artist.bioEn}
            </p>

            <div className="border-t border-slate-100 pt-3 dark:border-slate-800 space-y-2.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  {isMl ? 'പ്രധാന രാഗങ്ങൾ:' : 'Signature:'}
                </span>{' '}
                {artist.signatureRagasOrScales.slice(0, 3).join(' · ')}
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-data text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {artist.notableSongs.length} {isMl ? 'പ്രശസ്ത പാട്ടുകൾ' : 'Songs Listed'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedArtist(artist)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                >
                  <span>{isMl ? 'പാട്ടുകളും വിവരങ്ങളും കാണൂ' : 'View Bio & Songs'}</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Musician Details & Song List Modal */}
      {selectedArtist && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedArtist.name}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-7 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-4">
                <InstrumentCrestSvg
                  monogram={selectedArtist.monogram}
                  palette={selectedArtist.palette}
                  badge={selectedArtist.instrumentBadge}
                />
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                    {selectedArtist.tradition} · {selectedArtist.region} · {selectedArtist.era}
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                    {isMl ? selectedArtist.localName : selectedArtist.name}
                  </h3>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {selectedArtist.roleOrInstrument}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedArtist(null)}
                aria-label="Close musician details"
                className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Bio & Awards */}
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {isMl ? selectedArtist.bioMl : selectedArtist.bioEn}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs dark:border-amber-900/60 dark:bg-amber-950/25">
                <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200">
                  <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isMl ? selectedArtist.awardsMl : selectedArtist.awardsEn}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void speakVoiceCoach(
                      isMl ? selectedArtist.bioMl : selectedArtist.bioEn,
                      langCode,
                      `Warm music historian speaking in ${effectiveLanguage}`
                    ).catch(() => {})
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-800"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{isMl ? 'കേൾക്കൂ' : 'Listen'}</span>
                </button>
              </div>
            </div>

            {/* Signature Ragas / Scales */}
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {isMl ? 'പ്രധാന രാഗങ്ങളും സ്കെയിലുകളും:' : 'Signature Ragas & Scales:'}
              </span>{' '}
              {selectedArtist.signatureRagasOrScales.join(' · ')}
            </div>

            {/* Curated Songs List */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isMl ? 'പ്രശസ്ത പാട്ടുകളുടെ ലിസ്റ്റ് (Chords & Raga)' : 'Famous Songs Directory (Raga, Chords & BPM)'}
              </h4>
              <div className="space-y-2.5">
                {selectedArtist.notableSongs.map((song, idx) => (
                  <div
                    key={`${song.title}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/70"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {idx + 1}. {song.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {song.filmOrAlbum} ({song.year}) ·{' '}
                        <span className="font-semibold text-amber-800 dark:text-amber-300">
                          {song.ragaOrScale}
                        </span>{' '}
                        · {song.bpm} BPM
                      </div>
                      <div className="text-xs font-mono-data font-bold text-emerald-700 dark:text-emerald-300">
                        Chords: {song.keyChords.join(' → ')}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => auditionSongChords(song)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-colors ${
                          playingSongTitle === song.title
                            ? 'bg-emerald-600'
                            : 'bg-amber-700 hover:bg-amber-800'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{isMl ? 'കോർഡ്സ് കേൾക്കൂ' : 'Hear Chords'}</span>
                      </button>

                      <a
                        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                          `${song.title} ${selectedArtist.name}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <Youtube className="h-3.5 w-3.5 text-rose-600" />
                        <span>{isMl ? 'കാണൂ' : 'Watch'}</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
