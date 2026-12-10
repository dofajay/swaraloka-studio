import React, {useEffect, useState} from 'react';
import {ExternalLink, Loader2, Play, RefreshCw, Search, Youtube} from 'lucide-react';

export interface YouTubeVideoItem {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

export interface YouTubeQuickQuery {
  label: string;
  query: string;
}

interface YouTubeVideoSectionProps {
  query: string;
  titleMl: string;
  titleEn: string;
  langCode: string;
  quickQueries?: YouTubeQuickQuery[];
  compact?: boolean;
}

const LOCAL_CACHE_PREFIX = 'swaraloka_yt_v1_';

export const YouTubeVideoSection: React.FC<YouTubeVideoSectionProps> = ({
  query,
  titleMl,
  titleEn,
  langCode,
  quickQueries,
  compact = false,
}) => {
  const isMl = langCode === 'ml';
  const [activeQuery, setActiveQuery] = useState(query);
  const [customSearch, setCustomSearch] = useState('');
  const [videos, setVideos] = useState<YouTubeVideoItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setActiveQuery(query);
    setSelectedIdx(0);
  }, [query]);

  const loadVideos = async (q: string, bypassCache = false) => {
    const clean = q.trim();
    if (!clean) return;

    const cacheKey = `${LOCAL_CACHE_PREFIX}${clean.toLowerCase()}`;
    if (!bypassCache) {
      try {
        const cachedRaw = localStorage.getItem(cacheKey);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw) as {ts: number; items: YouTubeVideoItem[]};
          if (Date.now() - parsed.ts < 6 * 60 * 60 * 1000 && parsed.items?.length > 0) {
            setVideos(parsed.items);
            setSelectedIdx(0);
            setError(null);
            return;
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not load YouTube videos.');
      }
      const items = (data.items || []) as YouTubeVideoItem[];
      setVideos(items);
      setSelectedIdx(0);
      if (items.length > 0) {
        try {
          localStorage.setItem(cacheKey, JSON.stringify({ts: Date.now(), items}));
        } catch {
          // ignore quota
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isMl
            ? 'യൂട്യൂബ് വീഡിയോകൾ ലോഡ് ചെയ്യാൻ ഇന്റർനെറ്റ് ആവശ്യമാണ്.'
            : 'Internet connection required to stream YouTube videos.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadVideos(activeQuery);
  }, [activeQuery]);

  const activeVideo = videos[selectedIdx] ?? null;

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSearch.trim()) return;
    setActiveQuery(customSearch.trim());
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white shrink-0">
            <Youtube className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
              {isMl ? titleMl : titleEn}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isMl
                ? 'പഠിക്കാനുള്ള യൂട്യൂബ് ക്ലാസ് വീഡിയോകൾ — ആപ്പിനുള്ളിൽ തന്നെ നേരിട്ട് കാണാം'
                : 'Curated YouTube learning tutorials playable directly inside SwaraLoka'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadVideos(activeQuery, true)}
            aria-label="Refresh YouTube videos"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            <span>{isMl ? 'പുതുക്കൂ' : 'Refresh'}</span>
          </button>

          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(activeQuery)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? 'YouTube-ൽ കാണൂ' : 'More on YouTube'}</span>
          </a>
        </div>
      </div>

      {/* Quick Presets + Inline Custom Video Search */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {quickQueries && quickQueries.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {quickQueries.map((qq) => {
              const selected = activeQuery.toLowerCase() === qq.query.toLowerCase();
              return (
                <button
                  key={qq.label}
                  type="button"
                  onClick={() => setActiveQuery(qq.query)}
                  className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {qq.label}
                </button>
              );
            })}
          </div>
        )}

        <form onSubmit={handleCustomSubmit} className="flex flex-1 min-w-[220px] max-w-sm items-center gap-1.5">
          <input
            type="text"
            value={customSearch}
            onChange={(e) => setCustomSearch(e.target.value)}
            placeholder={isMl ? 'മറ്റു YouTube ക്ലാസുകൾ തിരയൂ...' : 'Search any YouTube music lesson...'}
            aria-label="Search YouTube music tutorials"
            className="min-h-[36px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-red-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <button
            type="submit"
            className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          {error}{' '}
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(activeQuery)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
          >
            {isMl ? 'YouTube-ൽ നേരിട്ട് തുറക്കുക' : 'Open directly on YouTube'}
          </a>
        </div>
      )}

      {loading && videos.length === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-red-600" />
          <span>{isMl ? 'YouTube ട്യൂട്ടോറിയൽ വീഡിയോകൾ തിരയുന്നു...' : 'Finding YouTube tutorial videos...'}</span>
        </div>
      ) : activeVideo ? (
        <div className={`grid grid-cols-1 gap-4 ${compact ? 'lg:grid-cols-12' : 'lg:grid-cols-12'}`}>
          {/* Embedded Playable YouTube Iframe */}
          <div className="space-y-2.5 lg:col-span-7">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-800">
              <iframe
                key={activeVideo.videoId}
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.videoId}?rel=0&modestbranding=1`}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>

            <div className="flex flex-wrap items-start justify-between gap-2 px-0.5">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                  {activeVideo.title}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {activeVideo.channel} · <span className="font-mono-data">{activeVideo.duration}</span>
                </div>
              </div>
              <a
                href={`https://www.youtube.com/watch?v=${activeVideo.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMl ? 'യൂട്യൂബ് ആപ്പിൽ തുറക്കൂ' : 'Watch on YouTube'}</span>
              </a>
            </div>
          </div>

          {/* Playlist / Video Picker */}
          <div className="space-y-2 lg:col-span-5 max-h-[360px] overflow-y-auto pr-1">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isMl ? `കൂടുതൽ ട്യൂട്ടോറിയലുകൾ (${videos.length})` : `More YouTube Lessons (${videos.length})`}
            </div>
            {videos.map((v, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <button
                  key={v.videoId}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-red-600 bg-red-50/80 dark:border-red-500 dark:bg-red-950/40'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 font-mono-data text-[10px] font-semibold text-white">
                      {v.duration}
                    </span>
                    {!isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <Play className="h-5 w-5 text-white drop-shadow" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-xs font-bold leading-snug text-slate-900 dark:text-slate-100 line-clamp-2">
                      {v.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{v.channel}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
          {isMl ? 'വീഡിയോകൾ കണ്ടെത്തിയില്ല. മുകളിൽ മറ്റൊരു വാക്ക് തിരയുക.' : 'No videos matched yet. Try refreshing or searching above.'}
        </div>
      )}
    </section>
  );
};
