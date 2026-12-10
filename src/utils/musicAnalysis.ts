const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export interface VocalScaleMatch {
  root: string;
  scaleNameEn: string;
  scaleNameMl: string;
  traditionTag: string;
  confidence: number;
  notes: string[];
  compatibleChords: string[];
}

interface ScaleTemplate {
  nameEn: string;
  nameMl: string;
  traditionTag: string;
  intervals: number[];
  isMinorRoot: boolean;
}

const VOCAL_SCALE_TEMPLATES: ScaleTemplate[] = [
  {
    nameEn: 'Major (Shankarabharanam / Bilawal)',
    nameMl: 'മേജർ / ശങ്കരാഭരണം / ബിലാവൽ',
    traditionTag: 'Western · Carnatic · Hindustani',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    isMinorRoot: false,
  },
  {
    nameEn: 'Natural Minor (Asavari / Natabhairavi)',
    nameMl: 'നാച്ചുറൽ മൈനർ / നഠഭൈരവി / ആസാവരി',
    traditionTag: 'Western · Carnatic · Film',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    isMinorRoot: true,
  },
  {
    nameEn: 'Mohanam / Pentatonic Major (Bhupali)',
    nameMl: 'മോഹനം / ഭൂപാലി (5 സ്വരങ്ങൾ)',
    traditionTag: 'Carnatic · Hindustani · Folk',
    intervals: [0, 2, 4, 7, 9],
    isMinorRoot: false,
  },
  {
    nameEn: 'Kalyani / Yaman (Lydian)',
    nameMl: 'കല്യാണി / യമൻ (തീവ്ര മ)',
    traditionTag: 'Carnatic · Hindustani · Sufi',
    intervals: [0, 2, 4, 6, 7, 9, 11],
    isMinorRoot: false,
  },
  {
    nameEn: 'Kharaharapriya / Kafi (Dorian)',
    nameMl: 'ഖരഹരപ്രിയ / കാഫി (Dorian)',
    traditionTag: 'Carnatic · Hindustani · Sufi',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    isMinorRoot: true,
  },
  {
    nameEn: 'Mayamalavagowla / Bhairav (Hijaz)',
    nameMl: 'മായാമാളവഗൗള / ഭൈരവ് / സൂഫി ഹിജാസ്',
    traditionTag: 'Carnatic · Sufi · Maqam',
    intervals: [0, 1, 4, 5, 7, 8, 11],
    isMinorRoot: false,
  },
  {
    nameEn: 'Hindolam / Malkauns (Minor Pentatonic)',
    nameMl: 'ഹിന്ദോളം / മാൽകൗൻസ് (Minor Pentatonic)',
    traditionTag: 'Carnatic · Hindustani · Blues',
    intervals: [0, 3, 5, 7, 10],
    isMinorRoot: true,
  },
  {
    nameEn: 'Harikambhoji / Khamaj (Mixolydian)',
    nameMl: 'ഹരികാംബോജി / ഖമാജ് (Khamaj)',
    traditionTag: 'Carnatic · Sufi Qawwali',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    isMinorRoot: false,
  },
];

export function identifyVocalScaleFromHistogram(
  counts: number[],
  dominantPitchClass?: number | null
): VocalScaleMatch[] {
  const totalHits = counts.reduce((sum, v) => sum + v, 0);
  if (totalHits < 3) return [];

  const norm = counts.map((v) => v / totalHits);
  const candidates: VocalScaleMatch[] = [];

  for (let root = 0; root < 12; root++) {
    for (const tpl of VOCAL_SCALE_TEMPLATES) {
      const inScale = new Set(tpl.intervals.map((iv) => (root + iv) % 12));
      let inScaleEnergy = 0;
      let outScalePenalty = 0;
      let coveredCount = 0;

      for (let pc = 0; pc < 12; pc++) {
        if (inScale.has(pc)) {
          inScaleEnergy += norm[pc];
          if (norm[pc] > 0.04) coveredCount += 1;
        } else {
          outScalePenalty += norm[pc] * 1.45;
        }
      }

      // Bonus for root and 5th (Sa & Pa) stability + dominant landing pitch
      const rootBoost = norm[root] * 0.25 + norm[(root + 7) % 12] * 0.15;
      const tonicMatchBoost = dominantPitchClass === root ? 0.12 : 0;
      const coverageRatio = coveredCount / tpl.intervals.length;

      // Penalize 5-note pentatonic templates slightly if 6+ distinct pitch classes are sung strongly
      const activeNotesCount = norm.filter((v) => v > 0.05).length;
      const complexityPenalty =
        tpl.intervals.length === 5 && activeNotesCount >= 6 ? 0.16 : 0;

      const rawScore =
        inScaleEnergy - outScalePenalty + rootBoost + tonicMatchBoost + coverageRatio * 0.22 - complexityPenalty;

      const confidence = Math.max(12, Math.min(99, Math.round(rawScore * 78)));
      const rootName = NOTE_NAMES[root];
      const fourth = NOTE_NAMES[(root + 5) % 12];
      const fifth = NOTE_NAMES[(root + 7) % 12];
      const relMinor = NOTE_NAMES[(root + 9) % 12];
      const relMajor = NOTE_NAMES[(root + 3) % 12];

      const compatibleChords = tpl.isMinorRoot
        ? [`${rootName}m`, `${fourth}m`, relMajor, fifth]
        : [rootName, fourth, fifth, `${relMinor}m`];

      candidates.push({
        root: rootName,
        scaleNameEn: `${rootName} ${tpl.nameEn}`,
        scaleNameMl: `${rootName} ${tpl.nameMl}`,
        traditionTag: tpl.traditionTag,
        confidence,
        notes: tpl.intervals.map((iv) => NOTE_NAMES[(root + iv) % 12]),
        compatibleChords,
      });
    }
  }

  candidates.sort((a, b) => b.confidence - a.confidence);
  return candidates.slice(0, 3);
}

export function computeMedianBpmFromOnsets(timestampsMs: number[]): {
  bpm: number;
  feelMl: string;
  feelEn: string;
} | null {
  if (timestampsMs.length < 3) return null;
  const intervals: number[] = [];
  for (let i = 1; i < timestampsMs.length; i++) {
    const dt = timestampsMs[i] - timestampsMs[i - 1];
    // Reasonable beat range: 260ms (~230 BPM) to 1500ms (~40 BPM)
    if (dt >= 260 && dt <= 1500) {
      intervals.push(dt);
    }
  }
  if (intervals.length < 2) return null;

  intervals.sort((a, b) => a - b);
  const mid = Math.floor(intervals.length / 2);
  const medianMs =
    intervals.length % 2 === 0
      ? (intervals[mid - 1] + intervals[mid]) / 2
      : intervals[mid];

  let bpm = Math.round(60000 / medianMs);
  while (bpm < 50) bpm *= 2;
  while (bpm > 210) bpm = Math.round(bpm / 2);

  if (bpm < 72) {
    return {
      bpm,
      feelMl: 'വിലംബിത് / സ്ലോ ബാലഡ് താളം',
      feelEn: 'Vilambit / Slow Ballad Tempo',
    };
  }
  if (bpm <= 112) {
    return {
      bpm,
      feelMl: 'മധ്യമലയം / ആദി താളം / 4/4 ഫിലിം ഗ്രൂവ്',
      feelEn: 'Madhyama Laya / Adi Tala / Classic 4/4 Groove',
    };
  }
  if (bpm <= 145) {
    return {
      bpm,
      feelMl: 'ദ്രുത താളം / ഖവാലി & അപ്പ്ബീറ്റ് റിഥം',
      feelEn: 'Druta / Upbeat Pop & Qawwali Drive',
    };
  }
  return {
    bpm,
    feelMl: 'അതിദ്രുതം / ഫാസ്റ്റ് ഫോക്ക് & റോക്ക്',
    feelEn: 'Fast / Energetic Folk & Rock Groove',
  };
}
