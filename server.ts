import 'dotenv/config';
import express from 'express';
import type {Request, Response} from 'express';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

let cachedTtsAi: GoogleGenAI | null = null;
function getTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  if (!cachedTtsAi) {
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

function handleApiError(res: Response, error: unknown): void {
  const message =
    error instanceof Error ? error.message : 'An unexpected error occurred while processing the music request.';
  const status = message.includes('GEMINI_API_KEY')
    ? 503
    : message.includes('PERMISSION_DENIED') || message.includes('403')
      ? 403
      : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
        ? 429
        : 500;
  res.status(status).json({error: message});
}

const YT_CACHE = new Map<string, {ts: number; items: YouTubeSearchItem[]}>();
const YT_CACHE_TTL_MS = 60 * 60 * 1000;

interface YouTubeSearchItem {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

async function fetchYouTubeVideos(query: string): Promise<YouTubeSearchItem[]> {
  const key = query.toLowerCase();
  const cached = YT_CACHE.get(key);
  if (cached && Date.now() - cached.ts < YT_CACHE_TTL_MS) {
    return cached.items;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=en`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9,ml;q=0.8',
      },
    });
    if (!resp.ok) {
      throw new Error(`YouTube search responded with status ${resp.status}`);
    }
    const html = await resp.text();
    const match = html.match(/var ytInitialData = (.*?);<\/script>/);
    if (!match?.[1]) {
      return [];
    }

    const data = JSON.parse(match[1]) as {
      contents?: {
        twoColumnSearchResultsRenderer?: {
          primaryContents?: {
            sectionListRenderer?: {
              contents?: Array<{
                itemSectionRenderer?: {
                  contents?: Array<{
                    videoRenderer?: {
                      videoId?: string;
                      title?: {runs?: Array<{text?: string}>};
                      ownerText?: {runs?: Array<{text?: string}>};
                      lengthText?: {simpleText?: string};
                      thumbnail?: {thumbnails?: Array<{url?: string}>};
                    };
                  }>;
                };
              }>;
            };
          };
        };
      };
    };

    const sections =
      data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
    const results: YouTubeSearchItem[] = [];
    const seen = new Set<string>();

    for (const section of sections) {
      const contents = section.itemSectionRenderer?.contents || [];
      for (const entry of contents) {
        const v = entry.videoRenderer;
        if (!v?.videoId || seen.has(v.videoId)) continue;
        // Skip YouTube Shorts (vertical clips under typical horizontal lessons) unless needed
        const title = v.title?.runs?.map((r) => r.text || '').join('').trim() || 'Music Tutorial';
        const channel = v.ownerText?.runs?.[0]?.text?.trim() || 'YouTube Educator';
        const duration = v.lengthText?.simpleText?.trim() || '';
        if (!duration) continue; // skip live streams without duration

        seen.add(v.videoId);
        results.push({
          videoId: v.videoId,
          title,
          channel,
          duration,
          thumbnail: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        });
        if (results.length >= 6) break;
      }
      if (results.length >= 6) break;
    }

    if (results.length > 0) {
      YT_CACHE.set(key, {ts: Date.now(), items: results});
    }
    return results;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({limit: '10mb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  app.get('/api/youtube/search', async (req: Request, res: Response) => {
    try {
      const rawQ = typeof req.query.q === 'string' ? req.query.q : '';
      const q = rawQ.trim().slice(0, 140);
      if (!q) {
        res.status(400).json({error: 'Search query q is required.'});
        return;
      }
      const items = await fetchYouTubeVideos(q);
      res.json({query: q, items});
    } catch (error) {
      handleApiError(res, error);
    }
  });

  app.post('/api/music/lesson', async (req: Request, res: Response) => {
    try {
      const {language, tradition, level, topic, instrument} = req.body as {
        language?: string;
        tradition?: string;
        level?: string;
        topic?: string;
        instrument?: string;
      };

      const targetLanguage = (language || 'Malayalam').trim().slice(0, 60);
      const musicTradition = (tradition || 'Carnatic, Hindustani, Sufi & Western').trim().slice(0, 100);
      const skillLevel = (level || 'Beginner').trim().slice(0, 40);
      const lessonTopic = (topic || 'Basic Swaras and Major Scale').trim().slice(0, 160);
      const instrumentFocus = (instrument || 'Vocal & Keyboard').trim().slice(0, 80);

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a structured, practical music lesson (theory + hands-on practice + easy shortcut) in "${targetLanguage}" for a ${skillLevel} learner.
Tradition focus: "${musicTradition}"
Instrument focus: "${instrumentFocus}"
Topic: "${lessonTopic}"

Requirements:
- Write ALL titles, summaries, explanations, tips, voiceScript, and practice goals naturally and fluently in "${targetLanguage}" (if Malayalam, use natural Malayalam script with clear English music terms where helpful).
- voiceScript: A warm, clear 3-4 sentence spoken audio script in "${targetLanguage}" summarizing how to practice this lesson step by step.
- Include a playableSequence of 6 to 12 notes using valid scientific pitch notation between C4 and C6 (only from C4, C#4, D4, D#4, E4, F4, F#4, G4, G#4, A4, A#4, B4, C5, D5, E5, F5, G5, A5, B5, C6) with corresponding swara/solfege label and durationMs (between 350 and 900).`,
        config: {
          systemInstruction:
            'You are an accomplished multilingual music conservatoire teacher fluent in Carnatic, Hindustani, Sufi (Qawwali/Maqam), and Western music theory across Vocal, Keyboard, Guitar, Drums, Flute, and Violin. Respond strictly with valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {type: Type.STRING},
              summary: {type: Type.STRING},
              voiceScript: {type: Type.STRING},
              keyConcepts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    heading: {type: Type.STRING},
                    explanation: {type: Type.STRING},
                    tip: {type: Type.STRING},
                  },
                },
              },
              playableSequence: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    note: {type: Type.STRING},
                    swara: {type: Type.STRING},
                    durationMs: {type: Type.INTEGER},
                    cue: {type: Type.STRING},
                  },
                },
              },
              practiceGoal: {type: Type.STRING},
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error);
    }
  });

  app.post('/api/music/instrument-profile', async (req: Request, res: Response) => {
    try {
      const {instrumentName, language} = req.body as {
        instrumentName?: string;
        language?: string;
      };

      const cleanName = (instrumentName || '').trim().slice(0, 80);
      if (!cleanName) {
        res.status(400).json({error: 'Instrument name is required.'});
        return;
      }
      const targetLanguage = (language || 'Malayalam').trim().slice(0, 60);

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a complete music-learning profile for the instrument "${cleanName}" for a learner whose primary language is "${targetLanguage}" alongside English.

Rules:
- category: Must be strictly one of "strings-fretted", "keyboard-wind-bow", or "percussion-rhythm".
- timbre: Pick the closest synthesized sound strictly from: "guitar", "piano", "harmonium", "veena", "flute", "violin", "vocal".
- tuningNotes: 2 to 6 open string notes or drum tuning center notes using scientific pitch notation from C3..C6 (e.g. G4, C4, E4, A4).
- chords: 4 to 6 essential chords (or melodic intervals/drone combinations if monophonic/percussion) with valid notes between C4 and C5 (e.g. ["C4","E4","G4"]).
- rhythmPatterns: 2 to 3 authentic rhythm/tala/strumming patterns with bpm (60..140), 6 to 8 syllables (e.g. ["Tha","Dhi","Thom","Nam"] or ["Down","-","Down","Up"]), and beatPadTypes strictly from ["kick","snare","hihat","tabla-dayan","tabla-bayan"].
- recommendedScaleIds: 3 to 5 IDs strictly from ["major","mayamalavagowla","sufi-hijaz","sufi-bhairavi","mohanam","kalyani","minor","kharaharapriya"].
- Provide natural Malayalam explanations in all *Ml fields and clear English in all *En fields.`,
        config: {
          systemInstruction:
            'You are a master multi-instrumentalist conservatory director fluent in Western, Carnatic, Hindustani, Sufi, and Kerala traditional instruments. Return strictly valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: {type: Type.STRING},
              nameMl: {type: Type.STRING},
              category: {type: Type.STRING},
              timbre: {type: Type.STRING},
              summaryMl: {type: Type.STRING},
              summaryEn: {type: Type.STRING},
              voiceIntroMl: {type: Type.STRING},
              voiceIntroEn: {type: Type.STRING},
              tuningTitleMl: {type: Type.STRING},
              tuningTitleEn: {type: Type.STRING},
              tuningNotes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: {type: Type.STRING},
                    noteId: {type: Type.STRING},
                  },
                },
              },
              howToUseMl: {type: Type.ARRAY, items: {type: Type.STRING}},
              howToUseEn: {type: Type.ARRAY, items: {type: Type.STRING}},
              howToLearnMl: {type: Type.ARRAY, items: {type: Type.STRING}},
              howToLearnEn: {type: Type.ARRAY, items: {type: Type.STRING}},
              recommendedScaleIds: {type: Type.ARRAY, items: {type: Type.STRING}},
              chords: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: {type: Type.STRING},
                    notes: {type: Type.ARRAY, items: {type: Type.STRING}},
                    tipMl: {type: Type.STRING},
                    tipEn: {type: Type.STRING},
                  },
                },
              },
              rhythmPatterns: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    nameMl: {type: Type.STRING},
                    nameEn: {type: Type.STRING},
                    bpm: {type: Type.INTEGER},
                    syllables: {type: Type.ARRAY, items: {type: Type.STRING}},
                    beatPadTypes: {type: Type.ARRAY, items: {type: Type.STRING}},
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error);
    }
  });

  app.post('/api/music/song-chords', async (req: Request, res: Response) => {
    try {
      const {videoTitle, channel, query, language} = req.body as {
        videoTitle?: string;
        channel?: string;
        query?: string;
        language?: string;
      };

      const title = (videoTitle || query || '').trim().slice(0, 180);
      if (!title) {
        res.status(400).json({error: 'Song title or search query is required.'});
        return;
      }

      const targetLanguage = (language || 'Malayalam').trim().slice(0, 60);
      const artistChannel = (channel || '').trim().slice(0, 100);

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a synchronized Guitar & Keyboard Chord-Along practice sheet (Chord AI style) for the YouTube song "${title}"${artistChannel ? ` (Channel: "${artistChannel}")` : ''}.
Primary learner language: "${targetLanguage}" alongside clear English music notation.

Requirements:
- Identify the realistic musical key, scale or raga connection, BPM (60..160), recommended capoFret (0..7), and strummingPattern (e.g. "D - D U - U D U").
- chordsSummary: 3 to 7 distinct standard chord names used in the song (e.g. ["Am", "F", "C", "G", "Dm", "E7"]).
- timeline: Generate 16 to 24 consecutive timed chord blocks covering 0 seconds through roughly 210–240 seconds (with realistic 6–14 second phrasing intervals where each block has startSec, endSec, chord, sectionMl, sectionEn, lyricHint).
- Ensure timeline startSec is strictly increasing starting at 0, and endSec > startSec.
- Write sectionMl and tipMl in natural "${targetLanguage}" and sectionEn/tipEn in English.`,
        config: {
          systemInstruction:
            'You are an expert session guitarist, ear-training specialist, and Bollywood/Malayalam/Sufi/Western chord transcriber. Always return strictly valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              songTitle: {type: Type.STRING},
              key: {type: Type.STRING},
              scaleOrRaga: {type: Type.STRING},
              bpm: {type: Type.INTEGER},
              capoFret: {type: Type.INTEGER},
              strummingPattern: {type: Type.STRING},
              tipMl: {type: Type.STRING},
              tipEn: {type: Type.STRING},
              chordsSummary: {type: Type.ARRAY, items: {type: Type.STRING}},
              timeline: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    startSec: {type: Type.INTEGER},
                    endSec: {type: Type.INTEGER},
                    chord: {type: Type.STRING},
                    sectionMl: {type: Type.STRING},
                    sectionEn: {type: Type.STRING},
                    lyricHint: {type: Type.STRING},
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim()) as {
        songTitle?: string;
        key?: string;
        scaleOrRaga?: string;
        bpm?: number;
        capoFret?: number;
        strummingPattern?: string;
        tipMl?: string;
        tipEn?: string;
        chordsSummary?: string[];
        timeline?: Array<{
          startSec?: number;
          endSec?: number;
          chord?: string;
          sectionMl?: string;
          sectionEn?: string;
          lyricHint?: string;
        }>;
      };

      const cleanTimeline =
        Array.isArray(parsed.timeline) && parsed.timeline.length >= 4
          ? parsed.timeline.map((item, idx) => {
              const s = typeof item.startSec === 'number' ? item.startSec : idx * 10;
              const e = typeof item.endSec === 'number' && item.endSec > s ? item.endSec : s + 10;
              return {
                startSec: s,
                endSec: e,
                chord: (item.chord || 'C').trim(),
                sectionMl: item.sectionMl || 'പല്ലവി / മെലഡി',
                sectionEn: item.sectionEn || 'Verse / Groove',
                lyricHint: item.lyricHint || 'Play steady chords with the beat',
              };
            })
          : [
              {startSec: 0, endSec: 12, chord: 'C', sectionMl: 'ആമുഖം', sectionEn: 'Intro', lyricHint: 'Soft acoustic intro'},
              {startSec: 12, endSec: 24, chord: 'G', sectionMl: 'പല്ലവി', sectionEn: 'Verse 1', lyricHint: 'Hold 4 beats'},
              {startSec: 24, endSec: 36, chord: 'Am', sectionMl: 'പല്ലവി', sectionEn: 'Verse 1', lyricHint: 'Smooth switch'},
              {startSec: 36, endSec: 48, chord: 'F', sectionMl: 'അനുപല്ലവി', sectionEn: 'Chorus', lyricHint: 'Full strum'},
            ];

      res.json({
        songTitle: parsed.songTitle || title,
        key: parsed.key || 'C Major',
        scaleOrRaga: parsed.scaleOrRaga || 'Shankarabharanam / Bilawal',
        bpm: parsed.bpm || 92,
        capoFret: typeof parsed.capoFret === 'number' ? parsed.capoFret : 0,
        strummingPattern: parsed.strummingPattern || 'D - D U - U D U',
        tipMl:
          parsed.tipMl ||
          'താഴെ കാണുന്ന കോർഡുകൾക്കൊപ്പം ഗിറ്റാറിലോ കീബോർഡിലോ പതുക്കെ സ്ട്രം ചെയ്തു പഠിക്കൂ.',
        tipEn:
          parsed.tipEn ||
          'Follow the highlighted live chord card below the video and strum along steadily.',
        chordsSummary:
          Array.isArray(parsed.chordsSummary) && parsed.chordsSummary.length > 0
            ? parsed.chordsSummary
            : Array.from(new Set(cleanTimeline.map((t) => t.chord))),
        timeline: cleanTimeline,
      });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  app.post('/api/music/voice', async (req: Request, res: Response) => {
    try {
      const {text, style} = req.body as {text?: string; style?: string};
      if (!text || !text.trim()) {
        res.status(400).json({error: 'Text is required for voice narration.'});
        return;
      }

      const cleanText = text.trim().slice(0, 1200);
      const voiceStyle = (style || 'Warm, patient music teacher speaking clearly').trim().slice(0, 120);

      const ttsAi = getTtsClient();
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: voiceStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {voiceName: 'Kore'},
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({error: 'Voice audio could not be generated for this request.'});
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  app.post('/api/music/tutor', async (req: Request, res: Response) => {
    try {
      const {language, question, tradition} = req.body as {
        language?: string;
        question?: string;
        tradition?: string;
      };

      if (!question || !question.trim()) {
        res.status(400).json({error: 'Please enter a music question.'});
        return;
      }

      const targetLanguage = (language || 'Malayalam').trim().slice(0, 60);
      const musicTradition = (tradition || 'Carnatic, Hindustani, Sufi & Western').trim().slice(0, 80);
      const cleanQuestion = question.trim().slice(0, 600);

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Learner language: "${targetLanguage}"
Tradition focus: "${musicTradition}"
Question: "${cleanQuestion}"

Answer clearly, warmly, and practically in "${targetLanguage}". If a musical scale, chord, or vocal exercise helps explain the answer, include 4 to 8 suggested notes in scientific pitch notation (C4 to C6).`,
        config: {
          systemInstruction:
            'You are a patient, expert multilingual music tutor covering Carnatic, Hindustani, Sufi, and Western music across Vocal, Keyboard, Guitar, Drums, Flute, and Violin. Always respond in the learner language requested.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: {type: Type.STRING},
              exerciseTitle: {type: Type.STRING},
              suggestedNotes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    note: {type: Type.STRING},
                    swara: {type: Type.STRING},
                    durationMs: {type: Type.INTEGER},
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error);
    }
  });

  app.post('/api/music/translate-lyrics', async (req: Request, res: Response) => {
    try {
      const {lyrics, targetLanguage} = req.body as {
        lyrics?: string;
        targetLanguage?: string;
      };

      if (!lyrics || !lyrics.trim()) {
        res.status(400).json({error: 'Please provide song lyrics to analyze.'});
        return;
      }

      const cleanLyrics = lyrics.trim().slice(0, 1200);
      const language = (targetLanguage || 'Malayalam').trim().slice(0, 60);

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze and teach these song lyrics for a music student whose primary learning language is "${language}".
Lyrics:
"""
${cleanLyrics}
"""

Provide:
1. detectedLanguage: Name of the original lyrics language.
2. lines: Line-by-line breakdown with originalLine, phoneticGuide (easy-to-sing pronunciation), meaningInTargetLanguage (written in "${language}"), and singingExpression (breath/phrasing/pitch cue written in "${language}").
3. rhythmNote: Overall tempo/feel tip written in "${language}".`,
        config: {
          systemInstruction:
            'You are a multilingual vocal coach and lyric diction specialist. Return valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: {type: Type.STRING},
              lines: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    originalLine: {type: Type.STRING},
                    phoneticGuide: {type: Type.STRING},
                    meaningInTargetLanguage: {type: Type.STRING},
                    singingExpression: {type: Type.STRING},
                  },
                },
              },
              rhythmNote: {type: Type.STRING},
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error);
    }
  });

  app.post('/api/music/lyrics', async (req: Request, res: Response) => {
    try {
      const {songTitle, language, durationSec} = req.body as {
        songTitle?: string;
        language?: string;
        durationSec?: number;
      };

      const cleanTitle = (songTitle || '').trim().slice(0, 180);
      if (!cleanTitle) {
        res.status(400).json({error: 'Song title is required to fetch lyrics.'});
        return;
      }

      const targetLang = (language || 'Malayalam').trim().slice(0, 60);
      const totalDuration =
        typeof durationSec === 'number' && durationSec >= 40 && durationSec <= 900
          ? Math.round(durationSec)
          : 220;

      const ai = getAiClient();
      const lyricsPrompt = `Provide structured Karaoke sing-along lyrics and vocal timing cues for the song "${cleanTitle}".
Learner explanation language: "${targetLang}".
Estimated song duration: ${totalDuration} seconds.

Instructions:
1. Identify the song's proper title, singer/composer, original language, musical key/raga, and tempo (BPM).
2. Provide the complete lyrics cleanly line by line (for classical, keerthanams, devotional, folk, and traditional songs, give the full lyrics; if any modern track has restrictions, provide the allowable opening/chorus sing-along phrasing plus rhythmic vocal guide lines so the singer is never left blank).
3. For each line in "lines" (10 to 28 lines spanning 0 to ${totalDuration}s):
   - startSec & endSec (ascending seconds)
   - section (e.g. "Pallavi", "Anupallavi", "Charanam", "Verse", "Chorus")
   - originalLine (in original song script, e.g., Malayalam, Hindi, Tamil, Sanskrit, English)
   - phoneticGuide (easy-to-read Roman/English or ${targetLang} pronunciation guide)
   - vocalCue (short singing breath/expression tip in "${targetLang}")`;

      const lyricsConfig = {
        systemInstruction:
          'You are a multilingual Karaoke & vocal lyrics director covering Malayalam, Carnatic, Hindustani, Tamil, Hindi, Sufi, and English songs. Always return valid JSON matching the schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            songTitle: {type: Type.STRING},
            artistOrComposer: {type: Type.STRING},
            originalLanguage: {type: Type.STRING},
            keyOrRaga: {type: Type.STRING},
            bpm: {type: Type.INTEGER},
            singAlongTip: {type: Type.STRING},
            lines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  startSec: {type: Type.INTEGER},
                  endSec: {type: Type.INTEGER},
                  section: {type: Type.STRING},
                  originalLine: {type: Type.STRING},
                  phoneticGuide: {type: Type.STRING},
                  vocalCue: {type: Type.STRING},
                },
              },
            },
          },
        },
      };

      let response;
      try {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: lyricsPrompt,
          config: lyricsConfig,
        });
      } catch {
        response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: lyricsPrompt,
          config: lyricsConfig,
        });
      }

      const parsed = JSON.parse((response.text || '{}').trim()) as {
        songTitle?: string;
        artistOrComposer?: string;
        originalLanguage?: string;
        keyOrRaga?: string;
        bpm?: number;
        singAlongTip?: string;
        lines?: Array<{
          startSec?: number;
          endSec?: number;
          section?: string;
          originalLine?: string;
          phoneticGuide?: string;
          vocalCue?: string;
        }>;
      };

      const cleanLines =
        Array.isArray(parsed.lines) && parsed.lines.length > 0
          ? parsed.lines.map((line, idx) => {
              const s = typeof line.startSec === 'number' ? Math.max(0, line.startSec) : idx * 10;
              const e =
                typeof line.endSec === 'number' && line.endSec > s ? line.endSec : s + 10;
              return {
                startSec: s,
                endSec: e,
                section: line.section || 'Verse',
                originalLine: line.originalLine || '',
                phoneticGuide: line.phoneticGuide || '',
                vocalCue: line.vocalCue || '',
              };
            })
          : [];

      res.json({
        songTitle: parsed.songTitle || cleanTitle,
        artistOrComposer: parsed.artistOrComposer || 'Traditional / Artist',
        originalLanguage: parsed.originalLanguage || targetLang,
        keyOrRaga: parsed.keyOrRaga || 'C Major / Shankarabharanam',
        bpm: parsed.bpm || 92,
        singAlongTip:
          parsed.singAlongTip ||
          'Follow the highlighted lyric lines steadily along with the rhythm.',
        lines: cleanLines,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('GEMINI_API_KEY')) {
        handleApiError(res, error);
        return;
      }

      const rawTitle = ((req.body as {songTitle?: string})?.songTitle || 'Song').trim();
      const lower = rawTitle.toLowerCase();
      if (lower.includes('harivarasanam')) {
        res.json({
          songTitle: 'Harivarasanam (ഹരിവരാസനം)',
          artistOrComposer: 'Kambankudi Kulathur Srinivasa Iyer / K. J. Yesudas',
          originalLanguage: 'Sanskrit / Malayalam',
          keyOrRaga: 'Madhyamavati Ragam',
          bpm: 76,
          singAlongTip: 'Sing calmly in Madhyamavati (Sa Ri2 Ma1 Pa Ni2 Sa) with steady 4-beat Adi Tala flow.',
          lines: [
            {startSec: 0, endSec: 18, section: 'Stanza 1', originalLine: 'ഹരിവരാസനം വിശ്വമോഹനം ഹരിദധീശ്വരം ആരാധ്യപാദുകം', phoneticGuide: 'Harivarasanam Vishwamohanam Haridadhishwaram Aradhyapadukam', vocalCue: 'Soft, serene opening on Pa - Ma - Ri'},
            {startSec: 18, endSec: 36, section: 'Stanza 1 (Cont.)', originalLine: 'അരിവിമർദ്ദനം നിത്യനർത്തനം ഹരിഹരാത്മജം ദേവമാശ്രയേ', phoneticGuide: 'Arivimardanam Nityanartanam Hariharatmaja Devamashraye', vocalCue: 'Hold gentle gamaka on Devamashraye'},
            {startSec: 36, endSec: 54, section: 'Stanza 2', originalLine: 'ശരണകീർത്തനം ശക്തമാനസം ഭരണലോലുപം നർത്തനാലസം', phoneticGuide: 'Sharanakeertanam Shaktamanasam Bharanalolupam Nartanalasam', vocalCue: 'Clear diction on sharp consonants'},
            {startSec: 54, endSec: 72, section: 'Stanza 2 (Cont.)', originalLine: 'അരുണഭാസുരം ഭൂതനായകം ഹരിഹരാത്മജം ദേവമാശ്രയേ', phoneticGuide: 'Arunabhasuram Bhootanayakam Hariharatmajam Devamashraye', vocalCue: 'Smooth breath before Hariharatmajam'},
            {startSec: 72, endSec: 92, section: 'Stanza 3', originalLine: 'പ്രണയസത്യകം പ്രാണനായകം പ്രണതകല്പകം സുപ്രഭാഞ്ചിതം', phoneticGuide: 'Pranayasatyakam Prananayakam Pranatakalpakam Suprabhanchitam', vocalCue: 'Keep Shruti steady on higher Ni2'},
            {startSec: 92, endSec: 112, section: 'Stanza 3 (Cont.)', originalLine: 'പ്രണവമന്ദിരം കീർത്തനപ്രിയം ഹരിഹരാത്മജം ദേവമാശ്രയേ', phoneticGuide: 'Pranavamandiram Keertanapriyam Hariharatmajam Devamashraye', vocalCue: 'Graceful return to lower Sa'},
          ],
        });
        return;
      }

      if (lower.includes('vatapi')) {
        res.json({
          songTitle: 'Vatapi Ganapatim Bhaje (വാതാപി ഗണപതിം ഭജേ)',
          artistOrComposer: 'Muthuswami Dikshitar',
          originalLanguage: 'Sanskrit',
          keyOrRaga: 'Hamsadhwani (Sa Ri2 Ga3 Pa Ni3 Sa)',
          bpm: 88,
          singAlongTip: 'Hamsadhwani has no Ma or Dha — keep Ga3 and Ni3 bright and clear.',
          lines: [
            {startSec: 0, endSec: 16, section: 'Pallavi', originalLine: 'വാതാപി ഗണപതിം ഭജേഹം വാരണാസ്യം വരപ്രദം ശ്രീ', phoneticGuide: 'Vatapi Ganapatim Bhajeham Varanasyam Varapradam Shri', vocalCue: 'Strong bright start on Pa - Ga - Ri - Sa'},
            {startSec: 16, endSec: 34, section: 'Anupallavi', originalLine: 'ഭൂതാദി സംസേവിത ചരണം ഭൂത ഭൗതിക പ്രപഞ്ച ഭരണം', phoneticGuide: 'Bhootadi Samsevita Charanam Bhoota Bhautika Prapancha Bharanam', vocalCue: 'Climb cleanly to Tara Shadjam (Sa5)'},
            {startSec: 34, endSec: 54, section: 'Charanam', originalLine: 'പുരാണ പുരുഷോത്തമാദി പഞ്ചാക്ഷര മന്ത്രമധ്യസ്ഥിതം', phoneticGuide: 'Purana Purushottamadi Panchakshara Mantramadhyasthitam', vocalCue: 'Articulate rhythmic kalpana flow clearly'},
          ],
        });
        return;
      }

      res.json({
        songTitle: rawTitle,
        artistOrComposer: 'Sing-Along Practice Guide',
        originalLanguage: req.body?.language || 'Malayalam / Multi',
        keyOrRaga: 'Auto Practice Scale',
        bpm: 92,
        singAlongTip:
          'AI സെർവറിൽ താൽക്കാലിക തിരക്കുള്ളതിനാൽ, മുകളിലുള്ള "സ്വന്തം ലിറിക്സ് പേസ്റ്റ് ചെയ്യൂ" അല്ലെങ്കിൽ "Extract Lyrics from Audio" ഉപയോഗിക്കുകയോ അല്പസമയത്തിന് ശേഷം "ലിറിക്സ് എടുക്കൂ" വീണ്ടും തൊടുകയോ ചെയ്യാം.',
        lines: [
          {
            startSec: 0,
            endSec: 20,
            section: 'Intro',
            originalLine: `${rawTitle} — ആമുഖം / Intro Music`,
            phoneticGuide: 'Listen to the opening chord and catch the Shruti (Sa)',
            vocalCue: 'Set your pitch gently before verse 1 enters',
          },
          {
            startSec: 20,
            endSec: 60,
            section: 'Pallavi / Verse 1',
            originalLine: 'പല്ലവി / Verse 1 — Click "Paste Custom Lyrics" or retry Sync Lyrics',
            phoneticGuide: 'Tap Paste Custom Lyrics to paste full song words and auto-sync',
            vocalCue: 'Keep breathing steady across phrases',
          },
          {
            startSec: 60,
            endSec: 110,
            section: 'Anupallavi / Chorus',
            originalLine: 'അനുപല്ലവി / Chorus Section',
            phoneticGuide: 'Usually rises to upper octave (Tara Sa / Pa)',
            vocalCue: 'Open voice clearly on the chorus hook',
          },
        ],
      });
    }
  });

  app.post('/api/music/transcribe-lyrics', async (req: Request, res: Response) => {
    try {
      const {audioBase64, mimeType, language} = req.body as {
        audioBase64?: string;
        mimeType?: string;
        language?: string;
      };

      if (!audioBase64 || typeof audioBase64 !== 'string') {
        res.status(400).json({error: 'Audio clip data is required for transcription.'});
        return;
      }

      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('audio/')
          ? mimeType.slice(0, 40)
          : 'audio/wav';
      const targetLang = (language || 'Malayalam').trim().slice(0, 60);

      const ai = getAiClient();
      const transcribeResp = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: audioBase64,
              },
            },
            {
              text: `Transcribe all sung song lyrics and words clearly line by line in the original language (if Malayalam/Hindi/Tamil/English, write accurately). Preferred context language: ${targetLang}.`,
            },
          ],
        },
      });

      const rawTranscript = (transcribeResp.text || '').trim();
      const rawLines = rawTranscript
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      res.json({
        transcript: rawTranscript,
        lines: rawLines.map((line, idx) => ({
          startSec: idx * 5,
          endSec: (idx + 1) * 5,
          section: `Line ${idx + 1}`,
          originalLine: line,
          phoneticGuide: '',
          vocalCue: '',
        })),
      });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  app.post('/api/music/compose', async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      theme?: string;
      language?: string;
      scaleOrRaga?: string;
      bpm?: number;
      style?: string;
    };

    const targetLanguage = (body.language || 'Malayalam').trim().slice(0, 60);
    const theme = (body.theme || 'Peaceful rain melody and hope').trim().slice(0, 180);
    const scaleOrRaga = (body.scaleOrRaga || 'mohanam').trim().slice(0, 80);
    const style = (body.style || 'Malayalam Acoustic Melody').trim().slice(0, 80);
    const requestedBpm = Math.min(160, Math.max(60, Math.round(Number(body.bpm) || 92)));

    const composePrompt = `Compose an original song arrangement (lyrics + 8-bar chord progression + 16-step lead melody) in "${targetLanguage}".
Theme / Mood: "${theme}"
Musical Style: "${style}"
Preferred Scale/Raga ID: "${scaleOrRaga}"
Target BPM: ${requestedBpm}

Requirements:
- Write poetic, singable, original lyrics in "${targetLanguage}" divided into 3 sections: verse1 (Pallavi / Verse 1, 2-4 lines), chorus (Anupallavi / Chorus, 2-4 lines), and verse2 (Charanam / Verse 2, 2-4 lines). Include chord markers in square brackets like [C] or [Am] gently above or before phrases where helpful, OR keep lines clean and melodic.
- title: Short poetic song title in "${targetLanguage}".
- scaleId: Pick the closest match from ["major", "minor", "mohanam", "kalyani", "mayamalavagowla", "kharaharapriya", "sufi-hijaz", "sufi-bhairavi"].
- bpm: Integer between 60 and 160.
- tempoFeel: Short rhythmic feel label (e.g. "4/4 Melody", "6/8 Dadra", "Adi Tala Groove").
- chords: Exactly 8 playable chord names from ["C", "G", "Am", "F", "Dm", "Em", "D", "E", "A", "Bm", "Bb", "Cm", "Gm", "F#m", "C7", "G7", "D7", "A7", "E7"].
- melodyNotes: Exactly 16 items forming a catchy, singable 16-step melody phrase using ONLY scientific pitch names ["C4","C#4","D4","D#4","E4","F4","F#4","G4","G#4","A4","A#4","B4","C5","D5","E5","G5"] or "-" for a rhythmic rest/hold.`;

    const composeSchema = {
      type: Type.OBJECT,
      properties: {
        title: {type: Type.STRING},
        scaleId: {type: Type.STRING},
        bpm: {type: Type.INTEGER},
        tempoFeel: {type: Type.STRING},
        chords: {type: Type.ARRAY, items: {type: Type.STRING}},
        melodyNotes: {type: Type.ARRAY, items: {type: Type.STRING}},
        sections: {
          type: Type.OBJECT,
          properties: {
            verse1: {type: Type.STRING},
            chorus: {type: Type.STRING},
            verse2: {type: Type.STRING},
          },
        },
      },
    };

    try {
      const ai = getAiClient();
      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
      let rawText = '';

      for (let i = 0; i < modelsToTry.length; i++) {
        try {
          const resp = await ai.models.generateContent({
            model: modelsToTry[i],
            contents: composePrompt,
            config: {
              systemInstruction:
                'You are an award-winning composer, chord arranger, and lyricist skilled in Malayalam, Hindi, Tamil, Sufi, Classical, and Western songwriting. Output strictly valid JSON matching the schema.',
              responseMimeType: 'application/json',
              responseSchema: composeSchema,
            },
          });
          rawText = (resp.text || '').trim();
          if (rawText) break;
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('GEMINI_API_KEY')) throw err;
          if (i === modelsToTry.length - 1) throw err;
        }
      }

      const parsed = JSON.parse(rawText || '{}') as {
        title?: string;
        scaleId?: string;
        bpm?: number;
        tempoFeel?: string;
        chords?: string[];
        melodyNotes?: string[];
        sections?: {verse1?: string; chorus?: string; verse2?: string};
      };

      const validChords = Array.isArray(parsed.chords) && parsed.chords.length > 0
        ? parsed.chords.slice(0, 8)
        : ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'];
      while (validChords.length < 8) {
        validChords.push(validChords[validChords.length % Math.max(1, validChords.length)] || 'C');
      }

      const validMelody = Array.isArray(parsed.melodyNotes) && parsed.melodyNotes.length > 0
        ? parsed.melodyNotes.slice(0, 16)
        : ['C4', 'D4', 'E4', '-', 'G4', 'E4', 'D4', 'C4', 'E4', 'G4', 'A4', '-', 'G4', 'E4', 'D4', 'C4'];
      while (validMelody.length < 16) {
        validMelody.push('-');
      }

      res.json({
        title: parsed.title || theme,
        scaleId: parsed.scaleId || scaleOrRaga || 'mohanam',
        bpm: Math.min(160, Math.max(60, Math.round(Number(parsed.bpm) || requestedBpm))),
        tempoFeel: parsed.tempoFeel || style,
        chords: validChords,
        melodyNotes: validMelody,
        sections: {
          verse1: parsed.sections?.verse1 || '',
          chorus: parsed.sections?.chorus || '',
          verse2: parsed.sections?.verse2 || '',
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('GEMINI_API_KEY')) {
        handleApiError(res, error);
        return;
      }

      const isMlLang = targetLanguage.toLowerCase().includes('malayalam') || targetLanguage.toLowerCase() === 'ml';
      res.json({
        title: isMlLang ? `മഴനിലാവ് (${theme.slice(0, 28)})` : `Morning Breeze (${theme.slice(0, 28)})`,
        scaleId: scaleOrRaga || 'mohanam',
        bpm: requestedBpm,
        tempoFeel: style || '4/4 Melody',
        chords:
          scaleOrRaga.includes('minor') || scaleOrRaga.includes('sufi')
            ? ['Am', 'F', 'G', 'Em', 'Am', 'Dm', 'E7', 'Am']
            : ['C', 'G', 'Am', 'F', 'C', 'F', 'G', 'C'],
        melodyNotes:
          scaleOrRaga.includes('minor') || scaleOrRaga.includes('sufi')
            ? ['A4', 'C5', 'B4', '-', 'A4', 'G4', 'E4', '-', 'F4', 'G4', 'A4', '-', 'G4', 'E4', 'D4', 'C4']
            : ['C4', 'D4', 'E4', '-', 'G4', 'A4', 'G4', '-', 'E4', 'G4', 'A4', 'C5', 'A4', 'G4', 'E4', 'C4'],
        sections: isMlLang
          ? {
              verse1:
                '[C] മഴതുള്ളി പോലെ മനസ്സിൽ പെയ്തൊരു\n[G] മധുരമാം രാഗം നീയാണോ...\n[Am] തംബുരു മീട്ടും കാറ്റിൽ ഒഴുകും\n[F] സ്വരലയം പോലെ കൂടെ വരൂ',
              chorus:
                '[C] പാടാം നമുക്കീ [F] രാവിന്റെ ഈണം\n[G] സ-രി-ഗ-മ സ്വര [C] മാലയായി\n[Am] താളത്തിനൊപ്പം [F] ഹൃദയം തുടിപ്പൂ\n[G] സ്നേഹ സംഗീത [C] തീരങ്ങളിൽ',
              verse2:
                '[C] വെയിലിൻ ചിറകിൽ [G] പുലരി വിരിഞ്ഞു\n[Am] പുതിയൊരു പാട്ടിൻ [F] ചിറകുകളായി\n[C] ഓരോ സ്വരവും [G] പ്രതീക്ഷയായി\n[F] മനസ്സിൻ വീണയിൽ [C] ഉണർന്നിടട്ടെ',
            }
          : {
              verse1:
                '[C] Gentle light across the morning sky\n[G] Softly hums a melody within\n[Am] Every quiet note begins to fly\n[F] Where the heart and rhythm meet again',
              chorus:
                '[C] Sing along with [F] chords that softly glow\n[G] Let the gentle [C] music freely flow\n[Am] Beat by beat we [F] weave a brand new song\n[G] Carrying our [C] harmony along',
              verse2:
                '[C] Fingers find the [G] steady evening groove\n[Am] Echoing the [F] words we long to say\n[C] Every step and [G] melody will move\n[F] Brightening the [C] path along our way',
            },
      });
    }
  });

  app.post('/api/music/analyze-song', async (req: Request, res: Response) => {
    const {
      detectedChord = 'C',
      detectedScale = 'C Major',
      detectedNotes = [],
      detectedChordsHistory = [],
      bpm = 92,
      songHint = '',
      inputMode = 'sing',
      language = 'Malayalam',
    } = (req.body || {}) as {
      detectedChord?: string;
      detectedScale?: string;
      detectedNotes?: string[];
      detectedChordsHistory?: string[];
      bpm?: number;
      songHint?: string;
      inputMode?: string;
      language?: string;
    };

    try {
      const ai = getAiClient();
      const prompt = `A learner just ${inputMode === 'sing' ? 'sang a melody' : 'played an instrument'} into the mic.
Acoustic Telemetry:
- Detected Chord: ${detectedChord}
- Detected Scale/Raga Estimate: ${detectedScale}
- Captured Notes Trail: ${Array.isArray(detectedNotes) ? detectedNotes.join(', ') : ''}
- Chord History: ${Array.isArray(detectedChordsHistory) ? detectedChordsHistory.join(' -> ') : ''}
- Tempo: ${bpm} BPM
- Optional Song Hint: "${songHint}"
- Target Explanation Language: "${language}"

Respond in "${language}" with:
1. refinedRagaOrScale: Clear Western + Carnatic/Hindustani Raga & Scale match.
2. recommendedChords: Array of 4 to 6 clean chord names (e.g. ["Am", "F", "C", "G"]) that fit this song.
3. capoTip: Practical guitar capo advice (e.g. "No Capo (Open Chords)" or "Capo on 2nd Fret").
4. strummingPattern: Recommended rhythm pattern (e.g. "D - D U - U D U (4/4)" or "6/8 Dadra Acoustic").
5. summary: Helpful explanation in "${language}" about the song mood, raga, and tala.
6. instrumentPositionsNote: Concise guidance in "${language}" showing how to play these chords/swaras across Guitar, Keyboard, Violin, and Flute.`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          refinedRagaOrScale: {type: Type.STRING},
          recommendedChords: {type: Type.ARRAY, items: {type: Type.STRING}},
          capoTip: {type: Type.STRING},
          strummingPattern: {type: Type.STRING},
          summary: {type: Type.STRING},
          instrumentPositionsNote: {type: Type.STRING},
        },
      };

      let raw = '';
      for (const model of ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const) {
        try {
          const resp = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction:
                'You are a master Indian Classical, Malayalam film, Sufi, and Western musicologist & multi-instrument instructor. Return clean JSON.',
              responseMimeType: 'application/json',
              responseSchema: schema,
            },
          });
          raw = (resp.text || '').trim();
          if (raw) break;
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('GEMINI_API_KEY')) throw err;
        }
      }

      const parsed = JSON.parse(raw || '{}');
      res.json({
        refinedRagaOrScale: parsed.refinedRagaOrScale || detectedScale,
        recommendedChords:
          Array.isArray(parsed.recommendedChords) && parsed.recommendedChords.length > 0
            ? parsed.recommendedChords.slice(0, 6)
            : [detectedChord, 'G', 'Am', 'F'],
        capoTip: parsed.capoTip || 'Open Position (No Capo)',
        strummingPattern: parsed.strummingPattern || 'D - D U - U D U',
        summary: parsed.summary || `Matched ${detectedScale} around ${detectedChord} at ${bpm} BPM.`,
        instrumentPositionsNote:
          parsed.instrumentPositionsNote ||
          'Play the highlighted chord shapes on Guitar & Keyboard while matching Violin and Flute root notes.',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('GEMINI_API_KEY')) {
        handleApiError(res, error);
        return;
      }
      const isMl = language.toLowerCase().includes('malayalam') || language.toLowerCase() === 'ml';
      res.json({
        refinedRagaOrScale: `${detectedScale} (${detectedChord})`,
        recommendedChords: [detectedChord || 'C', 'G', 'Am', 'F'],
        capoTip: 'Open Position (No Capo)',
        strummingPattern: bpm < 80 ? 'D - D U - D U (Slow Ballad)' : 'D - D U - U D U (4/4)',
        summary: isMl
          ? `നിങ്ങൾ പാടിയ/വായിച്ച ശബ്ദം ${detectedScale} അടിസ്ഥാനത്തിലും ${bpm} BPM താളത്തിലുമാണ്. താഴെയുള്ള കോർഡുകൾ ഇതിന് അനുയോജ്യമാണ്.`
          : `Your performance aligns with ${detectedScale} around ${bpm} BPM.`,
        instrumentPositionsNote: isMl
          ? 'ഗിറ്റാറിൽ താഴെ കാണുന്ന ഫ്രെറ്റ് ഡയഗ്രമും കീബോർഡിൽ പച്ച/സ്വർണ്ണ നിറത്തിലുള്ള കട്ടകളും ഒരുമിച്ച് വായിക്കൂ.'
          : 'Use the synchronized Guitar fretboard, Piano highlight, Violin stops, and Flute holes shown below.',
      });
    }
  });

  app.post('/api/music/musician', async (req: Request, res: Response) => {
    const query = String(req.body?.query || '').trim().slice(0, 140);
    const language = String(req.body?.language || 'Malayalam').trim().slice(0, 60);

    if (!query) {
      res.status(400).json({error: 'Musician or singer name is required.'});
      return;
    }

    try {
      const ai = getAiClient();
      const prompt = `Provide an accurate, inspiring encyclopedic profile and famous songs directory for the singer, composer, or musician: "${query}".
Explanation Language: "${language}".

Include:
- name: Official English stage/full name
- localName: Native script / local honorific name (e.g. Malayalam/Hindi/Tamil script if applicable)
- roleOrInstrument: Vocalist / Music Director / Instrumentalist & primary instruments
- era: Active decades (e.g. "1961 – Present")
- tradition: One of "Malayalam", "Indian Classical", "Sufi & Ghazal", "Film Playback", "Western"
- region: Home state/country
- bio: 2–3 clear engaging sentences written in "${language}" about their musical style, voice/craft, and legacy
- signatureRagasOrScales: Array of 3 to 5 ragas/scales they are famous for
- awardsOrHighlight: Major awards or milestone written in "${language}"
- notableSongs: Array of 5 to 7 iconic songs/pieces by this artist with:
  - title (song name)
  - filmOrAlbum (movie, album, or concert name)
  - year (e.g. "1995")
  - ragaOrScale (e.g. "Mohanam / C Pentatonic")
  - keyChords (array of 3–4 playable chord symbols like ["Am", "F", "G", "Em"])
  - bpm (integer tempo e.g. 90)`;

      const musicianSchema = {
        type: Type.OBJECT,
        required: [
          'name',
          'localName',
          'roleOrInstrument',
          'bio',
          'signatureRagasOrScales',
          'notableSongs',
        ],
        properties: {
          name: {type: Type.STRING},
          localName: {type: Type.STRING},
          roleOrInstrument: {type: Type.STRING},
          era: {type: Type.STRING},
          tradition: {type: Type.STRING},
          region: {type: Type.STRING},
          bio: {type: Type.STRING},
          signatureRagasOrScales: {type: Type.ARRAY, items: {type: Type.STRING}},
          awardsOrHighlight: {type: Type.STRING},
          notableSongs: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['title', 'filmOrAlbum', 'ragaOrScale', 'keyChords', 'bpm'],
              properties: {
                title: {type: Type.STRING},
                filmOrAlbum: {type: Type.STRING},
                year: {type: Type.STRING},
                ragaOrScale: {type: Type.STRING},
                keyChords: {type: Type.ARRAY, items: {type: Type.STRING}},
                bpm: {type: Type.INTEGER},
              },
            },
          },
        },
      };

      let raw = '';
      for (const model of ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const) {
        try {
          const resp = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction:
                'You are an encyclopedic music historian specializing in Malayalam, Carnatic, Hindustani, Bollywood, Sufi, and Global musicians and singers. Always include complete bio and 5 to 6 notableSongs.',
              responseMimeType: 'application/json',
              responseSchema: musicianSchema,
              thinkingConfig: {
                thinkingLevel:
                  model === 'gemini-4-hydrogen' ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL,
              },
            },
          });
          raw = (resp.text || '').trim();
          if (raw) break;
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('GEMINI_API_KEY')) throw err;
        }
      }

      const parsed = JSON.parse(raw || '{}');
      res.json({
        id: `ai-${query.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        name: parsed.name || query,
        localName: parsed.localName || query,
        roleOrInstrument: parsed.roleOrInstrument || 'Vocalist & Musician',
        era: parsed.era || 'Classic & Contemporary',
        tradition: parsed.tradition || 'Film Playback',
        region: parsed.region || 'India / Global',
        bio: parsed.bio || `${query} is celebrated for expressive musical artistry and timeless melodies.`,
        signatureRagasOrScales:
          Array.isArray(parsed.signatureRagasOrScales) && parsed.signatureRagasOrScales.length > 0
            ? parsed.signatureRagasOrScales
            : ['Mohanam', 'Kalyani', 'Major Scale'],
        awardsOrHighlight: parsed.awardsOrHighlight || 'Celebrated across generations of listeners',
        notableSongs: Array.isArray(parsed.notableSongs) ? parsed.notableSongs : [],
      });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  app.post('/api/music/knowledge', async (req: Request, res: Response) => {
    const query = String(req.body?.query || '').trim().slice(0, 200);
    const language = String(req.body?.language || 'Malayalam').trim().slice(0, 60);

    if (!query) {
      res.status(400).json({error: 'Search query is required.'});
      return;
    }

    try {
      const ai = getAiClient();
      const prompt = `Search and synthesize comprehensive, accurate musical knowledge from all reliable music sources about: "${query}".
Learner Language: "${language}".

Write a well-organized, practical guide entirely in "${language}" covering:
- Overview / Origin (Singer, Raga, Song, Instrument, or Theory concept)
- Musical Details: Scale / Raga, Root Note (Shruti/Key), Swaras, Tala/BPM, and Guitar/Piano Chords (where relevant)
- Famous Songs or Examples & Listening/Practice Tips

Keep formatting clean, clear, and easy to read.`;

      let answerText = '';
      let sources: Array<{title: string; uri: string}> = [];

      // 1. Try Gemini Google Search Grounding first
      try {
        const groundedResp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            tools: [{googleSearch: {}}],
            systemInstruction:
              'You are an omnilingual music encyclopedia combining Carnatic, Hindustani, Sufi, Malayalam, Bollywood, and Western music theory with grounded web sources.',
          },
        });

        answerText = (groundedResp.text || '').trim();
        const chunks = groundedResp.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          const seen = new Set<string>();
          sources = chunks
            .map((c: {web?: {title?: string; uri?: string}}) => ({
              title: (c.web?.title || '').trim(),
              uri: (c.web?.uri || '').trim(),
            }))
            .filter((s) => s.uri && !seen.has(s.uri) && seen.add(s.uri))
            .slice(0, 6);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('GEMINI_API_KEY')) throw err;
      }

      // 2. Gather real public music sources (Wikipedia, MusicBrainz, YouTube)
      if (!answerText || sources.length === 0) {
        const sourceSnippets: string[] = [];
        const collectedSources: Array<{title: string; uri: string}> = [...sources];
        const seenUris = new Set(collectedSources.map((s) => s.uri));

        const addSource = (title: string, uri: string) => {
          if (uri && !seenUris.has(uri)) {
            seenUris.add(uri);
            collectedSources.push({title, uri});
          }
        };

        const [wikiRes, mbRes, ytRes] = await Promise.allSettled([
          fetch(
            `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
              `${query} music`
            )}&srlimit=3&utf8=&format=json`,
            {headers: {'User-Agent': 'SwaraLokaStudio/2.4'}}
          ).then((r) => (r.ok ? r.json() : null)),
          fetch(
            `https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(query)}&limit=3&fmt=json`,
            {headers: {'User-Agent': 'SwaraLokaStudio/2.4 (music-learning)'}}
          ).then((r) => (r.ok ? r.json() : null)),
          fetchYouTubeVideos(`${query} song raga chords tutorial`),
        ]);

        if (wikiRes.status === 'fulfilled' && wikiRes.value?.query?.search) {
          for (const item of wikiRes.value.query.search as Array<{
            title?: string;
            snippet?: string;
            pageid?: number;
          }>) {
            if (item.title && item.pageid) {
              const cleanSnippet = String(item.snippet || '').replace(/<[^>]+>/g, '');
              sourceSnippets.push(`Wikipedia (${item.title}): ${cleanSnippet}`);
              addSource(
                `Wikipedia: ${item.title}`,
                `https://en.wikipedia.org/?curid=${item.pageid}`
              );
            }
          }
        }

        if (mbRes.status === 'fulfilled' && Array.isArray(mbRes.value?.recordings)) {
          for (const rec of mbRes.value.recordings.slice(0, 3) as Array<{
            id?: string;
            title?: string;
            'artist-credit'?: Array<{name?: string}>;
          }>) {
            if (rec.id && rec.title) {
              const artist = rec['artist-credit']?.[0]?.name || 'Artist';
              sourceSnippets.push(`MusicBrainz Recording: ${rec.title} by ${artist}`);
              addSource(
                `MusicBrainz: ${rec.title} — ${artist}`,
                `https://musicbrainz.org/recording/${rec.id}`
              );
            }
          }
        }

        if (ytRes.status === 'fulfilled' && Array.isArray(ytRes.value)) {
          for (const vid of ytRes.value.slice(0, 2)) {
            sourceSnippets.push(`YouTube Lesson/Track: ${vid.title} (${vid.channel})`);
            addSource(
              `YouTube: ${vid.title}`,
              `https://www.youtube.com/watch?v=${vid.videoId}`
            );
          }
        }

        sources = collectedSources.slice(0, 6);

        if (!answerText) {
          const groundedPrompt = `${prompt}

Reference snippets retrieved from Wikipedia, MusicBrainz & YouTube:
${sourceSnippets.length > 0 ? sourceSnippets.join('\n') : 'Use verified global & Indian classical/film music knowledge.'}`;

          for (const model of ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const) {
            try {
              const synth = await ai.models.generateContent({
                model,
                contents: groundedPrompt,
                config: {
                  systemInstruction:
                    'You are an omnilingual music encyclopedia combining Carnatic, Hindustani, Sufi, Malayalam, Bollywood, and Western music theory.',
                  thinkingConfig: {
                    thinkingLevel:
                      model === 'gemini-4-hydrogen' ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL,
                  },
                },
              });
              answerText = (synth.text || '').trim();
              if (answerText) break;
            } catch (err) {
              const msg = err instanceof Error ? err.message : '';
              if (msg.includes('GEMINI_API_KEY')) throw err;
            }
          }

          if (!answerText && sourceSnippets.length > 0) {
            answerText = sourceSnippets.join('\n\n');
          }
        }
      }

      if (!answerText) {
        res.status(502).json({error: 'Could not retrieve music details for this query.'});
        return;
      }

      res.json({
        query,
        language,
        answerText,
        sources,
      });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
        },
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SwaraLoka server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
