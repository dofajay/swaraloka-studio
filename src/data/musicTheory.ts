export interface MusicNote {
  id: string;
  western: string;
  solfege: string;
  swara: string;
  swaraMl: string;
  swaraFull: string;
  octave: number;
  midi: number;
  freq: number;
  isBlack: boolean;
  diatonicStep: number;
  shortcut?: string;
}

export const NOTE_META = [
  {western: 'C', solfege: 'Do', swara: 'S', swaraMl: 'സ', swaraFull: 'Shadjam', isBlack: false, diatonicOffset: 0},
  {western: 'C#', solfege: 'Di', swara: 'R1', swaraMl: 'രി1', swaraFull: 'Shuddha Rishabham', isBlack: true, diatonicOffset: 0},
  {western: 'D', solfege: 'Re', swara: 'R2', swaraMl: 'രി2', swaraFull: 'Chatushruti Rishabham', isBlack: false, diatonicOffset: 1},
  {western: 'D#', solfege: 'Ri', swara: 'G2', swaraMl: 'ഗ2', swaraFull: 'Sadharana Gandharam', isBlack: true, diatonicOffset: 1},
  {western: 'E', solfege: 'Mi', swara: 'G3', swaraMl: 'ഗ3', swaraFull: 'Antara Gandharam', isBlack: false, diatonicOffset: 2},
  {western: 'F', solfege: 'Fa', swara: 'M1', swaraMl: 'മ1', swaraFull: 'Shuddha Madhyamam', isBlack: false, diatonicOffset: 3},
  {western: 'F#', solfege: 'Fi', swara: 'M2', swaraMl: 'മ2', swaraFull: 'Prati Madhyamam', isBlack: true, diatonicOffset: 3},
  {western: 'G', solfege: 'Sol', swara: 'P', swaraMl: 'പ', swaraFull: 'Panchamam', isBlack: false, diatonicOffset: 4},
  {western: 'G#', solfege: 'Si', swara: 'D1', swaraMl: 'ധ1', swaraFull: 'Shuddha Dhaivatam', isBlack: true, diatonicOffset: 4},
  {western: 'A', solfege: 'La', swara: 'D2', swaraMl: 'ധ2', swaraFull: 'Chatushruti Dhaivatam', isBlack: false, diatonicOffset: 5},
  {western: 'A#', solfege: 'Li', swara: 'N2', swaraMl: 'നി2', swaraFull: 'Kaisiki Nishadam', isBlack: true, diatonicOffset: 5},
  {western: 'B', solfege: 'Ti', swara: 'N3', swaraMl: 'നി3', swaraFull: 'Kakali Nishadam', isBlack: false, diatonicOffset: 6},
];

export function getNoteInfoFromMidi(midi: number): MusicNote {
  const octave = Math.floor(midi / 12) - 1;
  const semitone = ((midi % 12) + 12) % 12;
  const meta = NOTE_META[semitone];
  const freq = Number((440 * Math.pow(2, (midi - 69) / 12)).toFixed(2));
  const diatonicStep = (octave - 4) * 7 + meta.diatonicOffset;
  return {
    id: `${meta.western}${octave}`,
    western: meta.western,
    solfege: meta.solfege,
    swara: meta.swara,
    swaraMl: meta.swaraMl,
    swaraFull: meta.swaraFull,
    octave,
    midi,
    freq,
    isBlack: meta.isBlack,
    diatonicStep,
  };
}

const KEYBOARD_SHORTCUTS: Record<number, string> = {
  60: 'A',
  61: 'W',
  62: 'S',
  63: 'E',
  64: 'D',
  65: 'F',
  66: 'T',
  67: 'G',
  68: 'Y',
  69: 'H',
  70: 'U',
  71: 'J',
  72: 'K',
  73: 'O',
  74: 'L',
  75: 'P',
  76: ';',
};

export const KEYBOARD_NOTES: MusicNote[] = Array.from({length: 25}, (_, i) => {
  const midi = 60 + i;
  return {
    ...getNoteInfoFromMidi(midi),
    shortcut: KEYBOARD_SHORTCUTS[midi],
  };
});

export interface ScaleDefinition {
  id: string;
  tradition: 'Carnatic' | 'Hindustani' | 'Sufi' | 'Western';
  name: string;
  carnaticName: string;
  hindustaniName: string;
  sufiName?: string;
  semitones: number[];
  mood: string;
  arohanamSwaras: string[];
}

export const SCALES_AND_RAGAS: ScaleDefinition[] = [
  {
    id: 'major',
    tradition: 'Western',
    name: 'Major Scale (Ionian)',
    carnaticName: 'Shankarabharanam',
    hindustaniName: 'Bilawal Thaat',
    sufiName: 'Maqam Ajam',
    semitones: [0, 2, 4, 5, 7, 9, 11, 12],
    mood: 'Bright, balanced, foundational',
    arohanamSwaras: ['S', 'R2', 'G3', 'M1', 'P', 'D2', 'N3', 'S'],
  },
  {
    id: 'mayamalavagowla',
    tradition: 'Carnatic',
    name: 'Double Harmonic Major',
    carnaticName: 'Mayamalavagowla',
    hindustaniName: 'Bhairav Thaat',
    sufiName: 'Maqam Hijaz Kar',
    semitones: [0, 1, 4, 5, 7, 8, 11, 12],
    mood: 'Meditative, dawn, devotional',
    arohanamSwaras: ['S', 'R1', 'G3', 'M1', 'P', 'D1', 'N3', 'S'],
  },
  {
    id: 'sufi-hijaz',
    tradition: 'Sufi',
    name: 'Phrygian Dominant / Sufi Hijaz',
    carnaticName: 'Vakulabharanam',
    hindustaniName: 'Ahir Bhairav / Sufi Qawwali',
    sufiName: 'Maqam Hijaz',
    semitones: [0, 1, 4, 5, 7, 8, 10, 12],
    mood: 'Mystical Sufi qawwali, soulful yearning',
    arohanamSwaras: ['S', 'R1', 'G3', 'M1', 'P', 'D1', 'N2', 'S'],
  },
  {
    id: 'sufi-bhairavi',
    tradition: 'Sufi',
    name: 'Phrygian Mode / Sufi Bhairavi',
    carnaticName: 'Hanumatodi',
    hindustaniName: 'Bhairavi Thaat',
    sufiName: 'Maqam Kurd (Qawwali Finale)',
    semitones: [0, 1, 3, 5, 7, 8, 10, 12],
    mood: 'Deep Sufi ecstasy, ghazal & devotional',
    arohanamSwaras: ['S', 'R1', 'G2', 'M1', 'P', 'D1', 'N2', 'S'],
  },
  {
    id: 'mohanam',
    tradition: 'Carnatic',
    name: 'Major Pentatonic',
    carnaticName: 'Mohanam',
    hindustaniName: 'Bhupali',
    sufiName: 'Universal Folk Pentatonic',
    semitones: [0, 2, 4, 7, 9, 12],
    mood: 'Joyful, Malayalam film & folk melody',
    arohanamSwaras: ['S', 'R2', 'G3', 'P', 'D2', 'S'],
  },
  {
    id: 'kalyani',
    tradition: 'Hindustani',
    name: 'Lydian Mode',
    carnaticName: 'Mechakalyani',
    hindustaniName: 'Yaman Kalyan',
    sufiName: 'Sufi Kalyan (Evening)',
    semitones: [0, 2, 4, 6, 7, 9, 11, 12],
    mood: 'Expansive, uplifting, evening raga',
    arohanamSwaras: ['S', 'R2', 'G3', 'M2', 'P', 'D2', 'N3', 'S'],
  },
  {
    id: 'minor',
    tradition: 'Western',
    name: 'Natural Minor (Aeolian)',
    carnaticName: 'Natabhairavi',
    hindustaniName: 'Asavari Thaat',
    sufiName: 'Maqam Nahawand',
    semitones: [0, 2, 3, 5, 7, 8, 10, 12],
    mood: 'Lyrical, soulful, introspective',
    arohanamSwaras: ['S', 'R2', 'G2', 'M1', 'P', 'D1', 'N2', 'S'],
  },
  {
    id: 'kharaharapriya',
    tradition: 'Hindustani',
    name: 'Dorian Mode',
    carnaticName: 'Kharaharapriya',
    hindustaniName: 'Kafi Thaat',
    sufiName: 'Sufi Kafi (Bulleh Shah)',
    semitones: [0, 2, 3, 5, 7, 9, 10, 12],
    mood: 'Warm, expressive Sufi poetry & classical',
    arohanamSwaras: ['S', 'R2', 'G2', 'M1', 'P', 'D2', 'N2', 'S'],
  },
];

export interface TalaPreset {
  id: string;
  label: string;
  beats: number;
  accents: number[];
}

export const TALA_PRESETS: TalaPreset[] = [
  {id: '4-4', label: '4/4 Common Time (Keherwa)', beats: 4, accents: [0]},
  {id: '3-4', label: '3/4 Waltz / Dadra', beats: 3, accents: [0]},
  {id: 'adi', label: 'Adi Tala (8 Beats)', beats: 8, accents: [0, 4, 6]},
  {id: 'qawwali', label: 'Sufi Qawwali (6/8 Dadra)', beats: 6, accents: [0, 3]},
  {id: 'misra', label: 'Misra Chapu (7 Beats)', beats: 7, accents: [0, 3, 5]},
];

export interface GuitarChord {
  id: string;
  name: string;
  frets: number[];
  fingers: string[];
  notes: string[];
  freqs: number[];
}

export const GUITAR_CHORDS: GuitarChord[] = [
  {
    id: 'C',
    name: 'C Major',
    frets: [-1, 3, 2, 0, 1, 0],
    fingers: ['X', '3', '2', '0', '1', '0'],
    notes: ['C3', 'E3', 'G3', 'C4', 'E4'],
    freqs: [130.81, 164.81, 196.0, 261.63, 329.63],
  },
  {
    id: 'G',
    name: 'G Major',
    frets: [3, 2, 0, 0, 0, 3],
    fingers: ['2', '1', '0', '0', '0', '3'],
    notes: ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'],
    freqs: [98.0, 123.47, 146.83, 196.0, 246.94, 392.0],
  },
  {
    id: 'Am',
    name: 'A Minor',
    frets: [-1, 0, 2, 2, 1, 0],
    fingers: ['X', '0', '2', '3', '1', '0'],
    notes: ['A2', 'E3', 'A3', 'C4', 'E4'],
    freqs: [110.0, 164.81, 220.0, 261.63, 329.63],
  },
  {
    id: 'F',
    name: 'F Major (Easy)',
    frets: [-1, -1, 3, 2, 1, 1],
    fingers: ['X', 'X', '3', '2', '1', '1'],
    notes: ['F3', 'A3', 'C4', 'F4'],
    freqs: [174.61, 220.0, 261.63, 349.23],
  },
  {
    id: 'D',
    name: 'D Major',
    frets: [-1, -1, 0, 2, 3, 2],
    fingers: ['X', 'X', '0', '1', '3', '2'],
    notes: ['D3', 'A3', 'D4', 'F#4'],
    freqs: [146.83, 220.0, 293.66, 369.99],
  },
  {
    id: 'Em',
    name: 'E Minor',
    frets: [0, 2, 2, 0, 0, 0],
    fingers: ['0', '2', '3', '0', '0', '0'],
    notes: ['E2', 'B2', 'E3', 'G3', 'B3', 'E4'],
    freqs: [82.41, 123.47, 164.81, 196.0, 246.94, 329.63],
  },
  {
    id: 'Dm',
    name: 'D Minor',
    frets: [-1, -1, 0, 2, 3, 1],
    fingers: ['X', 'X', '0', '2', '3', '1'],
    notes: ['D3', 'A3', 'D4', 'F4'],
    freqs: [146.83, 220.0, 293.66, 349.23],
  },
  {
    id: 'E',
    name: 'E Major',
    frets: [0, 2, 2, 1, 0, 0],
    fingers: ['0', '2', '3', '1', '0', '0'],
    notes: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'],
    freqs: [82.41, 123.47, 164.81, 207.65, 246.94, 329.63],
  },
  {
    id: 'A',
    name: 'A Major',
    frets: [-1, 0, 2, 2, 2, 0],
    fingers: ['X', '0', '1', '2', '3', '0'],
    notes: ['A2', 'E3', 'A3', 'C#4', 'E4'],
    freqs: [110.0, 164.81, 220.0, 277.18, 329.63],
  },
  {
    id: 'Bm',
    name: 'B Minor',
    frets: [-1, 2, 4, 4, 3, 2],
    fingers: ['X', '1', '3', '4', '2', '1'],
    notes: ['B2', 'F#3', 'B3', 'D4', 'F#4'],
    freqs: [123.47, 185.0, 246.94, 293.66, 369.99],
  },
  {
    id: 'F#m',
    name: 'F# Minor',
    frets: [2, 4, 4, 2, 2, 2],
    fingers: ['1', '3', '4', '1', '1', '1'],
    notes: ['F#2', 'C#3', 'F#3', 'A3', 'C#4', 'F#4'],
    freqs: [92.5, 138.59, 185.0, 220.0, 277.18, 369.99],
  },
  {
    id: 'Bb',
    name: 'Bb Major',
    frets: [-1, 1, 3, 3, 3, 1],
    fingers: ['X', '1', '2', '3', '4', '1'],
    notes: ['Bb2', 'F3', 'Bb3', 'D4', 'F4'],
    freqs: [116.54, 174.61, 233.08, 293.66, 349.23],
  },
  {
    id: 'Cm',
    name: 'C Minor',
    frets: [-1, 3, 5, 5, 4, 3],
    fingers: ['X', '1', '3', '4', '2', '1'],
    notes: ['C3', 'G3', 'C4', 'Eb4', 'G4'],
    freqs: [130.81, 196.0, 261.63, 311.13, 392.0],
  },
  {
    id: 'Gm',
    name: 'G Minor',
    frets: [3, 5, 5, 3, 3, 3],
    fingers: ['1', '3', '4', '1', '1', '1'],
    notes: ['G2', 'D3', 'G3', 'Bb3', 'D4', 'G4'],
    freqs: [98.0, 146.83, 196.0, 233.08, 293.66, 392.0],
  },
  {
    id: 'C7',
    name: 'C7 Dominant',
    frets: [-1, 3, 2, 3, 1, 0],
    fingers: ['X', '3', '2', '4', '1', '0'],
    notes: ['C3', 'E3', 'Bb3', 'C4', 'E4'],
    freqs: [130.81, 164.81, 233.08, 261.63, 329.63],
  },
  {
    id: 'G7',
    name: 'G7 Dominant',
    frets: [3, 2, 0, 0, 0, 1],
    fingers: ['3', '2', '0', '0', '0', '1'],
    notes: ['G2', 'B2', 'D3', 'G3', 'B3', 'F4'],
    freqs: [98.0, 123.47, 146.83, 196.0, 246.94, 349.23],
  },
  {
    id: 'D7',
    name: 'D7 Dominant',
    frets: [-1, -1, 0, 2, 1, 2],
    fingers: ['X', 'X', '0', '2', '1', '3'],
    notes: ['D3', 'A3', 'C4', 'F#4'],
    freqs: [146.83, 220.0, 261.63, 369.99],
  },
  {
    id: 'A7',
    name: 'A7 Dominant',
    frets: [-1, 0, 2, 0, 2, 0],
    fingers: ['X', '0', '2', '0', '3', '0'],
    notes: ['A2', 'E3', 'G3', 'C#4', 'E4'],
    freqs: [110.0, 164.81, 196.0, 277.18, 329.63],
  },
  {
    id: 'E7',
    name: 'E7 Dominant',
    frets: [0, 2, 0, 1, 0, 0],
    fingers: ['0', '2', '0', '1', '0', '0'],
    notes: ['E2', 'B2', 'D3', 'G#3', 'B3', 'E4'],
    freqs: [82.41, 123.47, 146.83, 207.65, 246.94, 329.63],
  },
];

const CHROMATIC_SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_TO_SHARP: Record<string, string> = {
  Db: 'C#',
  Eb: 'D#',
  Gb: 'F#',
  Ab: 'G#',
  Bb: 'A#',
};
const SHARP_TO_COMMON: Record<string, string> = {
  'A#': 'Bb',
  'D#': 'Eb',
};

function parseRootAndRest(chord: string): {root: string; rest: string} | null {
  const clean = chord.trim();
  const match = clean.match(/^([A-G])(#|b)?(.*)$/);
  if (!match) return null;
  const rawRoot = `${match[1]}${match[2] || ''}`;
  const normRoot = FLAT_TO_SHARP[rawRoot] || rawRoot;
  return {root: normRoot, rest: match[3] || ''};
}

export function transposeChordName(chord: string, semitones: number): string {
  if (!semitones) return chord;
  const slashParts = chord.split('/');
  const main = parseRootAndRest(slashParts[0]);
  if (!main) return chord;
  const idx = CHROMATIC_SHARPS.indexOf(main.root);
  if (idx === -1) return chord;
  const nextIdx = (((idx + semitones) % 12) + 12) % 12;
  const sharpName = CHROMATIC_SHARPS[nextIdx];
  const displayRoot = SHARP_TO_COMMON[sharpName] || sharpName;

  if (slashParts[1]) {
    const bass = parseRootAndRest(slashParts[1]);
    if (bass) {
      const bassIdx = CHROMATIC_SHARPS.indexOf(bass.root);
      if (bassIdx !== -1) {
        const nextBassIdx = (((bassIdx + semitones) % 12) + 12) % 12;
        const bassSharp = CHROMATIC_SHARPS[nextBassIdx];
        return `${displayRoot}${main.rest}/${SHARP_TO_COMMON[bassSharp] || bassSharp}`;
      }
    }
  }
  return `${displayRoot}${main.rest}`;
}

export function findGuitarChordOrTriad(chordName: string): GuitarChord {
  const clean = chordName.trim().split('/')[0];
  const exact = GUITAR_CHORDS.find((c) => c.id.toLowerCase() === clean.toLowerCase());
  if (exact) return exact;

  // Normalize extensions like Cmaj7 -> C, Am7 -> Am, Dsus4 -> D, Eb -> D#
  const parsed = parseRootAndRest(clean);
  if (!parsed) return GUITAR_CHORDS[0];

  const isMinor = parsed.rest.startsWith('m') && !parsed.rest.startsWith('maj');
  const isSeventh = parsed.rest.includes('7') && !parsed.rest.startsWith('maj7');
  const candidateIds = [
    `${SHARP_TO_COMMON[parsed.root] || parsed.root}${isMinor ? 'm' : isSeventh ? '7' : ''}`,
    `${parsed.root}${isMinor ? 'm' : isSeventh ? '7' : ''}`,
    `${SHARP_TO_COMMON[parsed.root] || parsed.root}${isMinor ? 'm' : ''}`,
    `${parsed.root}${isMinor ? 'm' : ''}`,
  ];

  for (const cid of candidateIds) {
    const found = GUITAR_CHORDS.find((c) => c.id.toLowerCase() === cid.toLowerCase());
    if (found) {
      return {
        ...found,
        id: clean,
        name: `${clean} (${found.id} shape)`,
      };
    }
  }

  // Fallback synthesized triad with capo-like shifted barre/open approximation
  const rootIdx = Math.max(0, CHROMATIC_SHARPS.indexOf(parsed.root));
  const thirdOffset = isMinor ? 3 : 4;
  const baseMidi = 48 + rootIdx; // C3..B3
  const midiNotes = isSeventh
    ? [baseMidi, baseMidi + thirdOffset, baseMidi + 7, baseMidi + 10]
    : [baseMidi, baseMidi + thirdOffset, baseMidi + 7, baseMidi + 12];
  const freqs = midiNotes.map((m) => Number((440 * Math.pow(2, (m - 69) / 12)).toFixed(2)));
  const notes = midiNotes.map((m) => `${CHROMATIC_SHARPS[m % 12]}${Math.floor(m / 12) - 1}`);
  const rootMidiDelta = (rootIdx - 4 + 12) % 12; // shift relative to E major/minor barre root
  const baseShape = isMinor ? [0, 2, 2, 0, 0, 0] : [0, 2, 2, 1, 0, 0];
  const shiftedFrets =
    rootMidiDelta <= 9
      ? baseShape.map((f) => f + rootMidiDelta)
      : [-1, 3, 2, 0, 1, 0];

  return {
    id: clean,
    name: clean,
    frets: shiftedFrets,
    fingers: shiftedFrets.map((f) => (f < 0 ? 'X' : f === 0 ? '0' : 'B')),
    notes,
    freqs,
  };
}

export interface TuningPreset {
  id: string;
  instrument:
    | 'Guitar'
    | 'Bass Guitar'
    | 'Ukulele'
    | 'Mandolin'
    | 'Violin (Western)'
    | 'Violin (Carnatic)'
    | 'Flute / Chromatic'
    | 'Vocal / Tanpura';
  titleMl: string;
  titleEn: string;
  strings: {label: string; note: string; freq: number}[];
}

export const TUNING_PRESETS: TuningPreset[] = [
  {
    id: 'guitar-standard',
    instrument: 'Guitar',
    titleMl: 'ഗിറ്റാർ സ്റ്റാൻഡേർഡ് ട്യൂണിംഗ് (E A D G B E)',
    titleEn: 'Guitar Standard Tuning (E A D G B E)',
    strings: [
      {label: '6th (Low E)', note: 'E2', freq: 82.41},
      {label: '5th (A)', note: 'A2', freq: 110.0},
      {label: '4th (D)', note: 'D3', freq: 146.83},
      {label: '3rd (G)', note: 'G3', freq: 196.0},
      {label: '2nd (B)', note: 'B3', freq: 246.94},
      {label: '1st (High E)', note: 'E4', freq: 329.63},
    ],
  },
  {
    id: 'ukulele-standard',
    instrument: 'Ukulele',
    titleMl: 'യുകുലേലെ സ്റ്റാൻഡേർഡ് ട്യൂണിംഗ് (G C E A)',
    titleEn: 'Ukulele Standard Tuning (G C E A)',
    strings: [
      {label: '4th (G)', note: 'G4', freq: 392.0},
      {label: '3rd (C)', note: 'C4', freq: 261.63},
      {label: '2nd (E)', note: 'E4', freq: 329.63},
      {label: '1st (A)', note: 'A4', freq: 440.0},
    ],
  },
  {
    id: 'bass-standard',
    instrument: 'Bass Guitar',
    titleMl: 'ബാസ് ഗിറ്റാർ ട്യൂണിംഗ് (E A D G)',
    titleEn: 'Bass Guitar Standard Tuning (E A D G)',
    strings: [
      {label: '4th (E1/E2)', note: 'E2', freq: 82.41},
      {label: '3rd (A)', note: 'A2', freq: 110.0},
      {label: '2nd (D)', note: 'D3', freq: 146.83},
      {label: '1st (G)', note: 'G3', freq: 196.0},
    ],
  },
  {
    id: 'violin-western',
    instrument: 'Violin (Western)',
    titleMl: 'വയലിൻ വെസ്റ്റേൺ ട്യൂണിംഗ് (G D A E)',
    titleEn: 'Violin Western Tuning (G D A E)',
    strings: [
      {label: 'G String (4th)', note: 'G3', freq: 196.0},
      {label: 'D String (3rd)', note: 'D4', freq: 293.66},
      {label: 'A String (2nd)', note: 'A4', freq: 440.0},
      {label: 'E String (1st)', note: 'E5', freq: 659.25},
    ],
  },
  {
    id: 'violin-carnatic',
    instrument: 'Violin (Carnatic)',
    titleMl: 'കർണാടക വയലിൻ ട്യൂണിംഗ് (പ സ പ സ)',
    titleEn: 'Carnatic Violin Tuning (Pa Sa Pa Sa - 1 Kattai)',
    strings: [
      {label: 'Mandra Pa (4th)', note: 'G3', freq: 196.0},
      {label: 'Madhya Sa (3rd)', note: 'C4', freq: 261.63},
      {label: 'Madhya Pa (2nd)', note: 'G4', freq: 392.0},
      {label: 'Tara Sa (1st)', note: 'C5', freq: 523.25},
    ],
  },
  {
    id: 'mandolin-standard',
    instrument: 'Mandolin',
    titleMl: 'മാൻഡോലിൻ ട്യൂണിംഗ് (G D A E)',
    titleEn: 'Mandolin Standard Tuning (G D A E)',
    strings: [
      {label: '4th (G Pair)', note: 'G3', freq: 196.0},
      {label: '3rd (D Pair)', note: 'D4', freq: 293.66},
      {label: '2nd (A Pair)', note: 'A4', freq: 440.0},
      {label: '1st (E Pair)', note: 'E5', freq: 659.25},
    ],
  },
  {
    id: 'flute-chromatic',
    instrument: 'Flute / Chromatic',
    titleMl: 'ഫ്ലൂട്ട്, തംബുരു, കീബോർഡ് & എല്ലാ വാദ്യങ്ങളും (ഓട്ടോ ക്രോമാറ്റിക്)',
    titleEn: 'Flute, Wind, Harmonium & Universal Chromatic (Auto)',
    strings: [
      {label: 'Sa / C4 (1 Kattai)', note: 'C4', freq: 261.63},
      {label: 'Ri / D4 (2 Kattai)', note: 'D4', freq: 293.66},
      {label: 'Ma / F4 (4 Kattai)', note: 'F4', freq: 349.23},
      {label: 'Pa / G4 (5 Kattai)', note: 'G4', freq: 392.0},
      {label: 'Sa / C5 (Flute Sa)', note: 'C5', freq: 523.25},
    ],
  },
];

export interface FluteFingering {
  swara: string;
  western: string;
  freq: number;
  holes: boolean[];
  tipMl: string;
  tipEn: string;
}

export const FLUTE_FINGERINGS: FluteFingering[] = [
  {
    swara: 'S (സ)',
    western: 'C5',
    freq: 523.25,
    holes: [true, true, true, false, false, false],
    tipMl: 'മുകളിലെ 3 സുഷിരങ്ങൾ അടച്ച് മൃദുവായി ഊതുക',
    tipEn: 'Close top 3 holes, keep bottom 3 open, blow gently',
  },
  {
    swara: 'R2 (രി)',
    western: 'D5',
    freq: 587.33,
    holes: [true, true, false, false, false, false],
    tipMl: 'മുകളിലെ 2 സുഷിരങ്ങൾ മാത്രം അടയ്ക്കുക',
    tipEn: 'Close top 2 holes only',
  },
  {
    swara: 'G3 (ഗ)',
    western: 'E5',
    freq: 659.25,
    holes: [true, false, false, false, false, false],
    tipMl: 'ഏറ്റവും മുകളിലെ 1 സുഷിരം മാത്രം അടയ്ക്കുക',
    tipEn: 'Close only the 1st top hole',
  },
  {
    swara: 'M1 (മ)',
    western: 'F5',
    freq: 698.46,
    holes: [false, false, false, false, false, false],
    tipMl: 'എല്ലാ സുഷിരങ്ങളും തുറന്ന് (അല്ലെങ്കിൽ 1st half) ഊതുക',
    tipEn: 'All holes open (or half-cover 1st for sharp Ma)',
  },
  {
    swara: 'P (പ)',
    western: 'G5',
    freq: 783.99,
    holes: [true, true, true, true, true, true],
    tipMl: '6 സുഷിരങ്ങളും അടച്ച് അല്പം ശക്തിയിൽ ഊതുക',
    tipEn: 'Close all 6 holes with slightly firmer breath',
  },
  {
    swara: 'D2 (ധ)',
    western: 'A5',
    freq: 880.0,
    holes: [true, true, true, true, true, false],
    tipMl: 'താഴത്തെ 1 സുഷിരം തുറക്കുക',
    tipEn: 'Close top 5 holes, open bottom 1st hole',
  },
  {
    swara: 'N3 (നി)',
    western: 'B5',
    freq: 987.77,
    holes: [true, true, true, true, false, false],
    tipMl: 'മുകളിലെ 4 സുഷിരങ്ങൾ അടയ്ക്കുക',
    tipEn: 'Close top 4 holes, open bottom 2 holes',
  },
];

export interface EasyShortcut {
  id: string;
  titleMl: string;
  titleEn: string;
  summaryMl: string;
  summaryEn: string;
  playableNotes: string[];
}

export const EASY_LEARNING_SHORTCUTS: EasyShortcut[] = [
  {
    id: 'mohanam-trick',
    titleMl: '1. എളുപ്പവഴി: മോഹനം / പെന്ററ്റോണിക് ട്രിക്ക് (5 സ്വരങ്ങൾ)',
    titleEn: '1. Universal Pentatonic / Mohanam Trick (Zero Wrong Notes)',
    summaryMl:
      'സ-രി-ഗ-പ-ധ (C-D-E-G-A) എന്നീ 5 സ്വരങ്ങൾ മാത്രം വായിച്ചാൽ ഒരു തെറ്റുമില്ലാതെ മനോഹരമായ മെലഡി ഉണ്ടാക്കാം. തുടക്കക്കാർക്ക് മലയാളം സിനിമാ ഗാനങ്ങളും ഫോക്ക് ഈണങ്ങളും വായിക്കാൻ ഇതാണ് എളുപ്പവഴി.',
    summaryEn:
      'Play only C-D-E-G-A (Sa-Ri-Ga-Pa-Dha). These 5 notes harmonize with almost any major melody or folk rhythm without clashing.',
    playableNotes: ['C4', 'D4', 'E4', 'G4', 'A4', 'C5'],
  },
  {
    id: 'four-chords',
    titleMl: '2. 4 കോർഡ് ഫോർമുല (നൂറുകണക്കിന് പാട്ടുകൾ വായിക്കാൻ)',
    titleEn: '2. The 4-Chord Song Formula (I - V - vi - IV)',
    summaryMl:
      'ഗിറ്റാറിലും കീബോർഡിലും C Major, G Major, A Minor, F Major എന്നീ 4 കോർഡുകൾ പഠിച്ചാൽ മിക്ക സിനിമാ പാട്ടുകളും പോപ്പ്/സൂഫി പാട്ടുകളും വായിക്കാം.',
    summaryEn:
      'Learn just 4 chords — C, G, Am, and F — on guitar or keyboard to accompany hundreds of Malayalam, Hindi, and English songs.',
    playableNotes: ['C4', 'G4', 'A4', 'F4'],
  },
  {
    id: 'swara-anchor',
    titleMl: '3. ശ്രുതി ഉറപ്പിക്കാനുള്ള "സ-പ-സ" (Sa-Pa-Sa) വഴി',
    titleEn: '3. Lock Your Pitch with the Sa - Pa - Sa Anchor',
    summaryMl:
      'പാടുന്നതിന് മുമ്പ് തംബുരു ശ്രുതി ഓൺ ചെയ്ത് സ - പ - സ (C - G - C) പതുക്കെ ആവർത്തിച്ച് പാടുക. ഇത് ശബ്ദത്തിന്റെ സ്ഥായിയും ശ്രുതിശുദ്ധിയും വേഗത്തിൽ ഉറപ്പിക്കും.',
    summaryEn:
      'Before singing or playing violin/flute, turn on the Tanpura drone and hum Sa - Pa - Sa slowly to lock your ear to the tonal center.',
    playableNotes: ['C4', 'G4', 'C5', 'G4', 'C4'],
  },
  {
    id: 'sufi-qawwali-feel',
    titleMl: '4. സൂഫി / ഗസൽ ഫീൽ കിട്ടാൻ കോമൾ സ്വരങ്ങൾ',
    titleEn: '4. Instant Sufi & Ghazal Mood (Bhairavi / Hijaz)',
    summaryMl:
      'സാധാരണ രി, ഗ, ധ, നി എന്നിവയ്ക്ക് പകരം കോമൾ (R1, G2, D1, N2) ഉപയോഗിച്ചാൽ സൂഫി ഖവാലിയുടെയും ഗസലിന്റെയും ഭാവം ഉടൻ ലഭിക്കും.',
    summaryEn:
      'Lowering Ri and Dha (R1, D1) in Hijaz or Bhairavi immediately gives melodies an authentic Sufi qawwali and ghazal expression.',
    playableNotes: ['C4', 'C#4', 'E4', 'F4', 'G4', 'G#4', 'A#4', 'C5'],
  },
];

export interface RepertoireStep {
  note: string;
  swara: string;
  syllable: string;
  durationMs: number;
}

export interface RepertoirePiece {
  id: string;
  tradition: 'Carnatic' | 'Hindustani' | 'Sufi' | 'Western';
  title: string;
  titleMl: string;
  ragaOrKey: string;
  talaOrMeter: string;
  notesSummaryMl: string;
  notesSummaryEn: string;
  steps: RepertoireStep[];
}

export const REPERTOIRE_LIBRARY: RepertoirePiece[] = [
  {
    id: 'carnatic-lambodara',
    tradition: 'Carnatic',
    title: 'Sri Gananatha (Lambodara Lakumikara)',
    titleMl: 'ശ്രീ ഗണനാഥ (ലംബോദര ലകുമികര — മലഹരി ഗീതം)',
    ragaOrKey: 'Malahari · C Major Root',
    talaOrMeter: 'Rupaka Tala (6 Beats)',
    notesSummaryMl:
      'കർണാടക സംഗീതത്തിലെ ആദ്യ ഗീതം. സ, രി1, മ1, പ, ധ1 എന്നീ സ്വരങ്ങളിൽ 6 അക്ഷരകാലത്തിൽ പാടുക.',
    notesSummaryEn:
      'Traditional first Carnatic Geetham composed by Purandara Dasa in Raga Malahari and Rupaka Tala.',
    steps: [
      {note: 'F4', swara: 'M1', syllable: 'ശ്രീ (Sri)', durationMs: 480},
      {note: 'G4', swara: 'P', syllable: 'ഗ (Ga)', durationMs: 480},
      {note: 'G#4', swara: 'D1', syllable: 'ണ (Na)', durationMs: 480},
      {note: 'C5', swara: 'Ṡ', syllable: 'നാ (Naa)', durationMs: 650},
      {note: 'G#4', swara: 'D1', syllable: 'ഥ (Tha)', durationMs: 480},
      {note: 'G4', swara: 'P', syllable: 'സി (Si)', durationMs: 480},
      {note: 'F4', swara: 'M1', syllable: 'ന്ധൂ (Ndhu)', durationMs: 480},
      {note: 'G4', swara: 'P', syllable: 'ര (Ra)', durationMs: 520},
      {note: 'F4', swara: 'M1', syllable: 'വ (Va)', durationMs: 480},
      {note: 'C#4', swara: 'R1', syllable: 'ർ (R)', durationMs: 480},
      {note: 'C4', swara: 'S', syllable: 'ണ്ണ (Nna)', durationMs: 750},
    ],
  },
  {
    id: 'carnatic-varaveena',
    tradition: 'Carnatic',
    title: 'Varaveena Mridupani (Mohanam Geetham)',
    titleMl: 'വരവീണ മൃദുപാണി (മോഹനം രാഗ ഗീതം)',
    ragaOrKey: 'Mohanam · C Pentatonic',
    talaOrMeter: 'Rupaka Tala',
    notesSummaryMl:
      'സ-രി2-ഗ3-പ-ധ2 എന്നീ 5 സ്വരങ്ങൾ മാത്രം വരുന്ന മനോഹരമായ മോഹനം കീർത്തനം / ഗീതം.',
    notesSummaryEn:
      'Beloved Mohanam Raga Geetham using the 5 joyful pentatonic swaras: Sa, Ri2, Ga3, Pa, Dha2.',
    steps: [
      {note: 'G4', swara: 'P', syllable: 'വ (Va)', durationMs: 480},
      {note: 'G4', swara: 'P', syllable: 'ര (Ra)', durationMs: 480},
      {note: 'A4', swara: 'D2', syllable: 'വീ (Vee)', durationMs: 520},
      {note: 'G4', swara: 'P', syllable: 'ണ (Na)', durationMs: 480},
      {note: 'E4', swara: 'G3', syllable: 'മൃ (Mri)', durationMs: 480},
      {note: 'D4', swara: 'R2', syllable: 'ദു (Du)', durationMs: 480},
      {note: 'C4', swara: 'S', syllable: 'പാ (Paa)', durationMs: 520},
      {note: 'D4', swara: 'R2', syllable: 'ണി (Ni)', durationMs: 650},
      {note: 'E4', swara: 'G3', syllable: 'വ (Va)', durationMs: 480},
      {note: 'G4', swara: 'P', syllable: 'ന (Na)', durationMs: 480},
      {note: 'A4', swara: 'D2', syllable: 'രു (Ru)', durationMs: 480},
      {note: 'C5', swara: 'Ṡ', syllable: 'ഹ (Ha)', durationMs: 700},
    ],
  },
  {
    id: 'carnatic-vatapi',
    tradition: 'Carnatic',
    title: 'Vatapi Ganapatim Bhaje (Pallavi)',
    titleMl: 'വാതാപി ഗണപതിം ഭജേ (ഹംസധ്വനി കീർത്തനം)',
    ragaOrKey: 'Hamsadhwani · C Major Root',
    talaOrMeter: 'Adi Tala (8 Beats)',
    notesSummaryMl:
      'മുത്തുസ്വാമി ദീക്ഷിതരുടെ പ്രശസ്ത ഹംസധ്വനി കൃതി. സ, രി2, ഗ3, പ, നി3 സ്വരങ്ങൾ ശ്രദ്ധിക്കുക.',
    notesSummaryEn:
      'Iconic Muthuswami Dikshitar Krithi in Hamsadhwani Raga (Sa, Ri2, Ga3, Pa, Ni3).',
    steps: [
      {note: 'G4', swara: 'P', syllable: 'വാ (Vaa)', durationMs: 520},
      {note: 'E4', swara: 'G3', syllable: 'താ (Taa)', durationMs: 520},
      {note: 'D4', swara: 'R2', syllable: 'പി (Pi)', durationMs: 480},
      {note: 'C4', swara: 'S', syllable: 'ഗ (Ga)', durationMs: 480},
      {note: 'D4', swara: 'R2', syllable: 'ണ (Na)', durationMs: 480},
      {note: 'E4', swara: 'G3', syllable: 'പ (Pa)', durationMs: 480},
      {note: 'G4', swara: 'P', syllable: 'തിം (Tim)', durationMs: 620},
      {note: 'B4', swara: 'N3', syllable: 'ഭ (Bha)', durationMs: 480},
      {note: 'C5', swara: 'Ṡ', syllable: 'ജേ (Je)', durationMs: 750},
    ],
  },
  {
    id: 'hindustani-yaman',
    tradition: 'Hindustani',
    title: 'Yaman Bandish & Sargam (Eri Aali Piya Bin)',
    titleMl: 'രാഗ യമൻ ബന്ദിഷ് (ഏരി ആലി പിയാ ബിൻ)',
    ragaOrKey: 'Raga Yaman · Lydian (Tivra Ma)',
    talaOrMeter: 'Teentaal (16 Beats)',
    notesSummaryMl:
      'തീവ്ര മധ്യമം (M2 / F#) ഉപയോഗിച്ച് സായാഹ്ന രാഗമായ യമന്റെ മനോഹരമായ പ്രാരംഭ വരികൾ.',
    notesSummaryEn:
      'Classic evening Hindustani Bandish showcasing the luminous Tivra Madhyam (F#4 / M2).',
    steps: [
      {note: 'E4', swara: 'G3', syllable: 'ഏ (E)', durationMs: 500},
      {note: 'F#4', swara: 'M2', syllable: 'രി (Ri)', durationMs: 500},
      {note: 'G4', swara: 'P', syllable: 'ആ (Aa)', durationMs: 550},
      {note: 'A4', swara: 'D2', syllable: 'ലി (Li)', durationMs: 500},
      {note: 'B4', swara: 'N3', syllable: 'പി (Pi)', durationMs: 500},
      {note: 'A4', swara: 'D2', syllable: 'യാ (Yaa)', durationMs: 520},
      {note: 'G4', swara: 'P', syllable: 'ബി (Bi)', durationMs: 500},
      {note: 'F#4', swara: 'M2', syllable: 'ൻ (N)', durationMs: 500},
      {note: 'E4', swara: 'G3', syllable: '...', durationMs: 680},
    ],
  },
  {
    id: 'sufi-chaap-tilak',
    tradition: 'Sufi',
    title: 'Chaap Tilak Sab Cheeni (Amir Khusrau)',
    titleMl: 'ഛാപ് തിലക് സബ് ഛീനി (സൂഫി കലാം — ഖമാജ്)',
    ragaOrKey: 'Sufi Khamaj · Mixolydian (N2)',
    talaOrMeter: 'Qawwali Keherwa (4/4)',
    notesSummaryMl:
      'ഹസ്രത്ത് അമീർ ഖുസ്രോയുടെ പ്രശസ്ത സൂഫി കലാം. കോമൾ നിഷാദം (Bb / N2) നൽകുന്ന ഭാവം ശ്രദ്ധിക്കൂ.',
    notesSummaryEn:
      'Timeless Sufi Qawwali Kalam by Hazrat Amir Khusrau featuring Komal Ni (N2 / A#4).',
    steps: [
      {note: 'E4', swara: 'G3', syllable: 'ഛാ (Chaa)', durationMs: 500},
      {note: 'F4', swara: 'M1', syllable: 'പ് (P)', durationMs: 460},
      {note: 'G4', swara: 'P', syllable: 'തി (Ti)', durationMs: 500},
      {note: 'G4', swara: 'P', syllable: 'ല (La)', durationMs: 500},
      {note: 'A4', swara: 'D2', syllable: 'ക് (K)', durationMs: 480},
      {note: 'A#4', swara: 'N2', syllable: 'സ (Sa)', durationMs: 500},
      {note: 'A4', swara: 'D2', syllable: 'ബ് (B)', durationMs: 500},
      {note: 'G4', swara: 'P', syllable: 'ഛീ (Chee)', durationMs: 540},
      {note: 'F4', swara: 'M1', syllable: 'നി (Ni)', durationMs: 650},
    ],
  },
  {
    id: 'sufi-mast-qalandar',
    tradition: 'Sufi',
    title: 'Dam Mast Qalandar (Sufi Qawwali Hook)',
    titleMl: 'ദം മസ്ത് ഖലന്ദർ (സൂഫി ഖവാലി — ഭൈരവി)',
    ragaOrKey: 'Sufi Bhairavi · Maqam Kurd',
    talaOrMeter: '6/8 Sufi Dadra',
    notesSummaryMl:
      'സൂഫി സംഗീതത്തിലെ ഏറ്റവും ആവേശകരമായ ഖവാലി. കോമൾ രി, ഗ, ധ, നി സ്വരങ്ങളിൽ 6/8 താളത്തിൽ വായിക്കാം.',
    notesSummaryEn:
      'Energetic Sufi Qawwali refrain built on Bhairavi / Maqam Kurd in a driving 6/8 groove.',
    steps: [
      {note: 'C4', swara: 'S', syllable: 'ദം (Dam)', durationMs: 460},
      {note: 'C#4', swara: 'R1', syllable: 'മ (Ma)', durationMs: 460},
      {note: 'D#4', swara: 'G2', syllable: 'സ്ത് (St)', durationMs: 520},
      {note: 'F4', swara: 'M1', syllable: 'ഖ (Qa)', durationMs: 460},
      {note: 'G4', swara: 'P', syllable: 'ല (La)', durationMs: 520},
      {note: 'F4', swara: 'M1', syllable: 'ന്ദ (Nda)', durationMs: 460},
      {note: 'D#4', swara: 'G2', syllable: 'ർ (R)', durationMs: 520},
      {note: 'C#4', swara: 'R1', syllable: 'മ (Ma)', durationMs: 460},
      {note: 'C4', swara: 'S', syllable: 'സ്ത് (St)', durationMs: 680},
    ],
  },
  {
    id: 'western-ode-to-joy',
    tradition: 'Western',
    title: 'Ode to Joy (Beethoven — 9th Symphony)',
    titleMl: 'ഓഡ് ടു ജോയ് (ബീഥോവൻ — വെസ്റ്റേൺ നോട്സ്)',
    ragaOrKey: 'C Major (Ionian)',
    talaOrMeter: '4/4 Common Time',
    notesSummaryMl:
      'വെസ്റ്റേൺ പിയാനോയും ഗിറ്റാറും പഠിക്കാൻ ഏറ്റവും മികച്ച തുടക്കക്കൃതി. വലതുകൈയിലെ 5 വിരലുകൾ ഉപയോഗിച്ച് വായിക്കാം.',
    notesSummaryEn:
      'Classic Western beginner piece in C Major — ideal for 5-finger keyboard position and sight-reading.',
    steps: [
      {note: 'E4', swara: 'Mi', syllable: 'E4', durationMs: 460},
      {note: 'E4', swara: 'Mi', syllable: 'E4', durationMs: 460},
      {note: 'F4', swara: 'Fa', syllable: 'F4', durationMs: 460},
      {note: 'G4', swara: 'Sol', syllable: 'G4', durationMs: 460},
      {note: 'G4', swara: 'Sol', syllable: 'G4', durationMs: 460},
      {note: 'F4', swara: 'Fa', syllable: 'F4', durationMs: 460},
      {note: 'E4', swara: 'Mi', syllable: 'E4', durationMs: 460},
      {note: 'D4', swara: 'Re', syllable: 'D4', durationMs: 460},
      {note: 'C4', swara: 'Do', syllable: 'C4', durationMs: 460},
      {note: 'C4', swara: 'Do', syllable: 'C4', durationMs: 460},
      {note: 'D4', swara: 'Re', syllable: 'D4', durationMs: 460},
      {note: 'E4', swara: 'Mi', syllable: 'E4', durationMs: 560},
      {note: 'E4', swara: 'Mi', syllable: 'E4', durationMs: 460},
      {note: 'D4', swara: 'Re', syllable: 'D4', durationMs: 460},
      {note: 'D4', swara: 'Re', syllable: 'D4', durationMs: 700},
    ],
  },
  {
    id: 'western-fur-elise',
    tradition: 'Western',
    title: 'Für Elise (Opening Motif — Beethoven)',
    titleMl: 'ഫ്യൂർ എലിസ് (ബീഥോവൻ — എ മൈനർ നോട്സ്)',
    ragaOrKey: 'A Minor (Harmonic)',
    talaOrMeter: '3/8 Time',
    notesSummaryMl:
      'കറുത്ത കട്ടകളും (D#5) വെളുത്ത കട്ടകളും ചേർത്ത് വായിക്കുന്ന പ്രശസ്തമായ വെസ്റ്റേൺ പിയാനോ തീം.',
    notesSummaryEn:
      'Iconic Western piano motif teaching chromatic alternation (E5 - D#5) and arpeggiated A Minor resolution.',
    steps: [
      {note: 'E5', swara: 'Mi', syllable: 'E5', durationMs: 360},
      {note: 'D#5', swara: 'Ri', syllable: 'D#5', durationMs: 360},
      {note: 'E5', swara: 'Mi', syllable: 'E5', durationMs: 360},
      {note: 'D#5', swara: 'Ri', syllable: 'D#5', durationMs: 360},
      {note: 'E5', swara: 'Mi', syllable: 'E5', durationMs: 360},
      {note: 'B4', swara: 'Ti', syllable: 'B4', durationMs: 360},
      {note: 'D5', swara: 'Re', syllable: 'D5', durationMs: 360},
      {note: 'C5', swara: 'Do', syllable: 'C5', durationMs: 360},
      {note: 'A4', swara: 'La', syllable: 'A4', durationMs: 720},
    ],
  },
];

export interface DawChapter {
  title: string;
  titleMl: string;
  durationLabel: string;
  practicalStepsMl: string;
  practicalStepsEn: string;
  activeTracks: string[];
}

export interface DawGuide {
  id: 'logic' | 'studio-one' | 'cubase' | 'fl-studio' | 'pro-tools';
  name: string;
  platform: string;
  bestFor: string;
  bestForMl: string;
  shortcuts: {action: string; keys: string}[];
  chapters: DawChapter[];
}

export const DAW_GUIDES: DawGuide[] = [
  {
    id: 'logic',
    name: 'Logic Pro',
    platform: 'macOS / iPadOS',
    bestFor: 'Vocals, Film Scoring, Singer-Songwriters & Alchemy Synths',
    bestForMl: 'വോക്കൽ റെക്കോർഡിംഗ്, ഫിലിം സ്കോറിംഗ്, MIDI & ഇൻബിൽറ്റ് വാദ്യങ്ങൾ',
    shortcuts: [
      {action: 'Record / Stop', keys: 'R / Space'},
      {action: 'Split Region at Playhead', keys: 'Cmd + T'},
      {action: 'Show Mixer / Piano Roll', keys: 'X / P'},
      {action: 'Quantize MIDI Notes', keys: 'Q'},
      {action: 'Cycle Loop On/Off', keys: 'C'},
    ],
    chapters: [
      {
        title: '01. Audio Interface & Low-Latency Setup',
        titleMl: '01. ഓഡിയോ സെറ്റപ്പും ബഫർ സൈസും',
        durationLabel: '03:20',
        practicalStepsMl:
          'Settings > Audio-യിൽ പോയി I/O Buffer Size 128 samples ആക്കുക. 48kHz sample rate തിരഞ്ഞെടുത്താൽ വോക്കലും ഗിറ്റാറും ലേറ്റൻസി ഇല്ലാതെ റെക്കോർഡ് ചെയ്യാം.',
        practicalStepsEn:
          'Set I/O Buffer Size to 128 samples in Audio Preferences and use 48kHz sample rate for zero-lag vocal and guitar tracking.',
        activeTracks: ['Vocal', 'Guitar'],
      },
      {
        title: '02. Vocal Tracking, Take Folders & Comping',
        titleMl: '02. വോക്കൽ റെക്കോർഡിംഗും കംപിംഗും',
        durationLabel: '04:45',
        practicalStepsMl:
          'Cycle (C) ഓൺ ചെയ്ത് 3-4 തവണ പാടി Take Folder ഉണ്ടാക്കുക. അതിൽ നിന്ന് ഏറ്റവും നല്ല വരികൾ Quick Swipe Comping വഴി തിരഞ്ഞെടുക്കാം.',
        practicalStepsEn:
          'Enable Cycle (C) to record multiple vocal takes into a Take Folder, then drag across the best phrases with Quick Swipe Comping.',
        activeTracks: ['Vocal'],
      },
      {
        title: '03. Piano Roll, Drummer & Indian/Western MIDI',
        titleMl: '03. പിയാനോ റോളും റിഥം പ്രോഗ്രാമിംഗും',
        durationLabel: '04:10',
        practicalStepsMl:
          'P അമർത്തി Piano Roll തുറക്കുക. Scale Quantize ഉപയോഗിച്ച് നിങ്ങൾക്ക് ഇഷ്ടമുള്ള രാഗമോ സ്കെയിലോ ലോക്ക് ചെയ്ത് MIDI മെലഡികൾ നിർമ്മിക്കാം.',
        practicalStepsEn:
          'Open Piano Roll (P), enable Scale Quantize to lock notes to your Raga or Major/Minor scale, and pair with Logic Session Player Drums.',
        activeTracks: ['Drums', 'Bass / Tanpura'],
      },
      {
        title: '04. Channel EQ, Compressor & Mastering Bounce',
        titleMl: '04. മിക്സിംഗ് (EQ, Compressor) & ഫൈനൽ എക്സ്പോർട്ട്',
        durationLabel: '05:00',
        practicalStepsMl:
          'Vocal ട്രാക്കിൽ Channel EQ ഉപയോഗിച്ച് 90Hz-ന് താഴെയുള്ള അനാവശ്യ ശബ്ദം കട്ട് ചെയ്യുക. Compressor (Platinum Digital) ചേർത്ത ശേഷം Cmd + B അമർത്തി WAV/MP3 ആക്കി മാറ്റാം.',
        practicalStepsEn:
          'Apply a High-Pass filter at 90Hz in Channel EQ, add 3-4dB gentle compression, route to Chromaverb bus, and Bounce (Cmd+B) at 24-bit WAV.',
        activeTracks: ['Vocal', 'Guitar', 'Drums', 'Bass / Tanpura'],
      },
    ],
  },
  {
    id: 'studio-one',
    name: 'Studio One',
    platform: 'Windows / macOS',
    bestFor: 'Fast Drag-and-Drop Mixing, Vocal Tuning (Melodyne) & Mastering',
    bestForMl: 'വേഗത്തിലുള്ള ഡ്രാഗ്-ആൻഡ്-ഡ്രോപ്പ് മിക്സിംഗും പ്രൊഫഷണൽ മാസ്റ്ററിംഗും',
    shortcuts: [
      {action: 'Record / Play', keys: '* (Numpad) / Space'},
      {action: 'Split Event / Range Tool', keys: 'Alt + Click / 2'},
      {action: 'Open Console Mixer / Editor', keys: 'F3 / F2'},
      {action: 'Quantize 16th', keys: 'Q'},
      {action: 'Bounce Selection', keys: 'Ctrl/Cmd + B'},
    ],
    chapters: [
      {
        title: '01. Song Setup & Drag-and-Drop Routing',
        titleMl: '01. സോങ് സെറ്റപ്പും ട്രാക്ക് റൂട്ടിംഗും',
        durationLabel: '03:15',
        practicalStepsMl:
          'New Song തുറന്ന് Tempo (BPM) സെറ്റ് ചെയ്യുക. വലതുവശത്തുള്ള Browser-ൽ നിന്ന് Instruments, Effects എന്നിവ നേരിട്ട് ട്രാക്കിലേക്ക് ഡ്രാഗ് ചെയ്യാം.',
        practicalStepsEn:
          'Create a New Song at your target BPM and drag plugins or virtual instruments directly from the right-hand Browser onto tracks.',
        activeTracks: ['Guitar', 'Drums'],
      },
      {
        title: '02. Chord Track & Harmony Assistant',
        titleMl: '02. കോർഡ് ട്രാക്കും മെലഡി ഹാർമണിയും',
        durationLabel: '04:00',
        practicalStepsMl:
          'Global Track-ൽ Chord Track ഓൺ ചെയ്താൽ നിങ്ങൾ വായിക്കുന്ന ഗിറ്റാർ/കീബോർഡ് കോർഡുകൾ അനുസരിച്ച് ബാക്കി ട്രാക്കുകൾ ഓട്ടോമാറ്റിക്കായി ട്യൂൺ ചെയ്യാം.',
        practicalStepsEn:
          'Enable the Global Chord Track to detect song harmonies and automatically conform MIDI basslines or backing pads.',
        activeTracks: ['Vocal', 'Guitar', 'Bass / Tanpura'],
      },
      {
        title: '03. ARA Melodyne Vocal Pitch Correction',
        titleMl: '03. വോക്കൽ പിച്ച് കറക്ഷൻ (Melodyne)',
        durationLabel: '04:30',
        practicalStepsMl:
          'വോക്കൽ ക്ലിപ്പിൽ Ctrl/Cmd + M അമർത്തിയാൽ Melodyne നേരിട്ട് തുറക്കും. ശ്രുതി തെറ്റിയ സ്വരങ്ങൾ മൃദുവായി നേരെയാക്കാം.',
        practicalStepsEn:
          'Press Ctrl/Cmd + M on any vocal event to edit pitch and timing directly inside Studio One via integrated ARA Melodyne.',
        activeTracks: ['Vocal'],
      },
      {
        title: '04. Project Page Mastering & Loudness Export',
        titleMl: '04. പ്രൊജക്റ്റ് പേജ് മാസ്റ്ററിംഗും എക്സ്പോർട്ടും',
        durationLabel: '04:20',
        practicalStepsMl:
          'Add to Project നൽകി Digital Release മാസ്റ്ററിംഗ് പേജിൽ -14 LUFS ലക്ഷ്യമാക്കി Limiter സെറ്റ് ചെയ്ത് ഫൈനൽ ഓഡിയോ എക്സ്പോർട്ട് ചെയ്യുക.',
        practicalStepsEn:
          'Send your mix to Studio One Project Page, check integrated LUFS loudness meters (-14 LUFS for streaming), and export.',
        activeTracks: ['Vocal', 'Guitar', 'Drums', 'Bass / Tanpura'],
      },
    ],
  },
  {
    id: 'cubase',
    name: 'Cubase',
    platform: 'Windows / macOS',
    bestFor: 'Orchestral Film Music, Indian Classical Fusion & Deep MIDI Control',
    bestForMl: 'ഓർക്കസ്ട്രൽ ഫിലിം സംഗീതം, വോക്കൽ VariAudio, MIDI എഡിറ്റിംഗ്',
    shortcuts: [
      {action: 'Record / Play', keys: '* / Space'},
      {action: 'Split Tool (Scissors)', keys: '3 (or Alt+Click)'},
      {action: 'MixConsole', keys: 'F3'},
      {action: 'Transport Panel', keys: 'F2'},
      {action: 'Quantize / Duplicate', keys: 'Q / Ctrl+D'},
    ],
    chapters: [
      {
        title: '01. Studio Setup & ASIO Audio Connections',
        titleMl: '01. ASIO ഡ്രൈവറും ഇൻപുട്ട്/ഔട്ട്പുട്ട് സെറ്റപ്പും',
        durationLabel: '03:40',
        practicalStepsMl:
          'Studio > Studio Setup-ൽ ASIO ഡ്രൈവർ തിരഞ്ഞെടുക്കുക. F4 അമർത്തി Audio Connections-ൽ നിങ്ങളുടെ മൈക്കും ഗിറ്റാർ ഇൻപുട്ടും മാപ്പ് ചെയ്യുക.',
        practicalStepsEn:
          'Select your ASIO audio interface in Studio Setup and press F4 (Audio Connections) to route mono mic and stereo line inputs.',
        activeTracks: ['Vocal', 'Guitar'],
      },
      {
        title: '02. VariAudio Pitch & Carnatic Gamaka Care',
        titleMl: '02. VariAudio വോക്കൽ ട്യൂണിംഗും ഗമക സംരക്ഷണവും',
        durationLabel: '04:50',
        practicalStepsMl:
          'വോക്കൽ ട്രാക്ക് ഡബിൾ ക്ലിക്ക് ചെയ്ത് VariAudio ഓൺ ചെയ്യുക. കർണാടക/സൂഫി ഗമകങ്ങൾ നഷ്ടപ്പെടാതെ പ്രധാന സ്ഥായി സ്വരങ്ങൾ മാത്രം Straighten Pitch നൽകുക.',
        practicalStepsEn:
          'Double-click vocals to open VariAudio; tighten sustained pitch centers gently while preserving natural Carnatic and Sufi vibrato curves.',
        activeTracks: ['Vocal'],
      },
      {
        title: '03. Expression Maps & Chord Pads',
        titleMl: '03. കോർഡ് പാഡുകളും വയലിൻ/ഫ്ലൂട്ട് എക്സ്പ്രഷനും',
        durationLabel: '04:15',
        practicalStepsMl:
          'Chord Pads ഉപയോഗിച്ച് ഒറ്റ വിരൽ കൊണ്ട് പിയാനോ/സ്ട്രിംഗ് കോർഡുകൾ പ്ലേ ചെയ്യാം. Modulation wheel വഴി വയലിൻ ഡൈനാമിക്സ് നിയന്ത്രിക്കാം.',
        practicalStepsEn:
          'Trigger instant orchestral voicings with Cubase Chord Pads and automate CC1 Modulation for expressive solo violin and flute lines.',
        activeTracks: ['Guitar', 'Bass / Tanpura'],
      },
      {
        title: '04. MixConsole Group Buses & Audio Mixdown',
        titleMl: '04. ഗ്രൂപ്പ് ബസ് മിക്സിംഗും Audio Mixdown-ഉം',
        durationLabel: '04:30',
        practicalStepsMl:
          'എല്ലാ ഡ്രംസ്/വോക്കൽ ട്രാക്കുകളും ഓരോ Group Channel-ലേക്ക് അയച്ച് ഒന്നിച്ച് EQ & Compression നൽകുക. File > Export > Audio Mixdown വഴി സേവ് ചെയ്യാം.',
        practicalStepsEn:
          'Route vocals and drums to dedicated Group Channels for cohesive bus compression, then run File > Export > Audio Mixdown.',
        activeTracks: ['Vocal', 'Guitar', 'Drums', 'Bass / Tanpura'],
      },
    ],
  },
  {
    id: 'fl-studio',
    name: 'FL Studio',
    platform: 'Windows / macOS',
    bestFor: 'Beat Making, Electronic/Pop Production, Rap & Fast Pattern Loops',
    bestForMl: 'ബീറ്റ് മേക്കിംഗ്, സ്റ്റെപ്പ് സീക്വൻസർ, പോപ്പ് & ഫോക്ക് ഫ്യൂഷൻ ട്രാക്കുകൾ',
    shortcuts: [
      {action: 'Channel Rack / Playlist / Mixer', keys: 'F6 / F5 / F9'},
      {action: 'Piano Roll', keys: 'F7'},
      {action: 'Pattern / Song Mode Toggle', keys: 'L'},
      {action: 'Quick Quantize', keys: 'Alt + Q'},
      {action: 'Export MP3 / WAV', keys: 'Ctrl/Cmd + R'},
    ],
    chapters: [
      {
        title: '01. Channel Rack & 16-Step Beat Pattern',
        titleMl: '01. ചാനൽ റാക്കിൽ ഡ്രംസ് & തബല പാറ്റേൺ',
        durationLabel: '03:10',
        practicalStepsMl:
          'F6 അമർത്തി Channel Rack തുറക്കുക. Kick, Clap/Snare, Hi-Hat എന്നിവ സ്റ്റെപ്പ് ബട്ടണുകളിൽ ക്ലിക്ക് ചെയ്ത് വേഗത്തിൽ ബീറ്റ് നിർമ്മിക്കാം.',
        practicalStepsEn:
          'Press F6 to open the Channel Rack and program punchy Kick, Snare, and Hi-Hat grooves on the 16-step grid.',
        activeTracks: ['Drums'],
      },
      {
        title: '02. Piano Roll Ghost Notes & Scale Highlighting',
        titleMl: '02. പിയാനോ റോൾ & രാഗം/സ്കെയിൽ ഹൈലൈറ്റിംഗ്',
        durationLabel: '04:25',
        practicalStepsMl:
          'F7 അമർത്തി Piano Roll-ൽ View > Scale Highlighting തിരഞ്ഞെടുത്താൽ തെറ്റാത്ത നോട്ടുകൾ സ്ക്രീനിൽ തെളിഞ്ഞു കാണാം.',
        practicalStepsEn:
          'Open Piano Roll (F7), enable Scale Highlighting in the top-left menu, and write chords + melodies right inside the highlighted grid.',
        activeTracks: ['Guitar', 'Bass / Tanpura'],
      },
      {
        title: '03. Playlist Arrangement & Automation Clips',
        titleMl: '03. പ്ലേലിസ്റ്റ് അറേഞ്ച്മെന്റും വോളിയം ഓട്ടോമേഷനും',
        durationLabel: '04:05',
        practicalStepsMl:
          'F5 (Playlist)-ൽ Intro, Pallavi/Verse, Chorus എന്നിങ്ങനെ പാറ്റേണുകൾ നിരത്തുക. ഏതൊരു നോബിലും Right-click > Create Automation Clip നൽകാം.',
        practicalStepsEn:
          'Arrange Intro, Verse, and Chorus patterns in the Playlist (F5) and right-click any fader or filter knob to Create Automation Clip.',
        activeTracks: ['Vocal', 'Drums', 'Guitar'],
      },
      {
        title: '04. Mixer Routing, Fruity Parametric EQ 2 & Export',
        titleMl: '04. മിക്സർ റൂട്ടിംഗും Parametric EQ 2 മിക്സിംഗും',
        durationLabel: '04:40',
        practicalStepsMl:
          'ഓരോ ചാനലും Ctrl + L വഴി Mixer-ലേക്ക് (F9) അയക്കുക. Parametric EQ 2, Fruity Reverb 2 എന്നിവ ചേർത്ത് Ctrl + R അമർത്തി എക്സ്പോർട്ട് ചെയ്യാം.',
        practicalStepsEn:
          'Link channels to Mixer slots (Ctrl+L), carve mud frequencies with Parametric EQ 2, balance levels, and render via Ctrl/Cmd+R.',
        activeTracks: ['Vocal', 'Guitar', 'Drums', 'Bass / Tanpura'],
      },
    ],
  },
  {
    id: 'pro-tools',
    name: 'Pro Tools',
    platform: 'Windows / macOS',
    bestFor: 'Commercial Recording Studios, Film Dubbing, Editing & Final Mix',
    bestForMl: 'പ്രൊഫഷണൽ സ്റ്റുഡിയോ വോക്കൽ റെക്കോർഡിംഗ്, ഫിലിം ഡബ്ബിംഗ്, ഓഡിയോ എഡിറ്റിംഗ്',
    shortcuts: [
      {action: 'Toggle Edit / Mix Window', keys: 'Ctrl/Cmd + ='},
      {action: 'Smart Tool (Trim/Selector/Grab)', keys: 'F6 + F7 + F8'},
      {action: 'Separate Clip at Cursor', keys: 'B'},
      {action: 'Record Enable & Roll', keys: 'Numpad 3 (or F12)'},
      {action: 'Bounce Mix', keys: 'Ctrl/Cmd + Alt + B'},
    ],
    chapters: [
      {
        title: '01. Playback Engine & Session Architecture',
        titleMl: '01. പ്ലേബാക്ക് എഞ്ചിനും സ്റ്റുഡിയോ സെഷൻ സെറ്റപ്പും',
        durationLabel: '03:30',
        practicalStepsMl:
          'Setup > Playback Engine-ൽ H/W Buffer Size റെക്കോർഡിംഗിന് 128-ഉം മിക്സിംഗിന് 1024-ഉം നൽകുക. BWF (.wav) 24-bit/48kHz തിരഞ്ഞെടുക്കുക.',
        practicalStepsEn:
          'Configure Playback Engine (128 samples for tracking, 1024 for mixing) and create a 24-bit / 48kHz WAV session.',
        activeTracks: ['Vocal', 'Guitar'],
      },
      {
        title: '02. Playlists, Punch Recording & Smart Tool',
        titleMl: '02. പഞ്ച് റെക്കോർഡിംഗും സ്മാർട്ട് ടൂൾ എഡിറ്റിംഗും',
        durationLabel: '04:55',
        practicalStepsMl:
          'QuickPunch ഓൺ ചെയ്ത് തെറ്റിയ വരികൾ മാത്രം റീ-റെക്കോർഡ് ചെയ്യാം. "B" കീ അമർത്തി ക്ലിപ്പുകൾ കൃത്യമായി കട്ട് ചെയ്ത് Crossfade (F) നൽകാം.',
        practicalStepsEn:
          'Use QuickPunch to re-record individual vocal phrases seamlessly, split clips at the cursor with B, and apply smooth fades with F.',
        activeTracks: ['Vocal'],
      },
      {
        title: '03. Elastic Audio & Beat Detective Timing',
        titleMl: '03. ഇലാസ്റ്റിക് ഓഡിയോ വഴി താളം ക്രമീകരിക്കൽ',
        durationLabel: '04:10',
        practicalStepsMl:
          'ലൈവ് ഗിറ്റാർ അല്ലെങ്കിൽ തബല/ഡ്രംസ് ട്രാക്കുകളിൽ Elastic Audio (Polyphonic / Rhythmic) ഓൺ ചെയ്ത് ചെറിയ ടൈമിംഗ് വ്യത്യാസങ്ങൾ കൃത്യമാക്കാം.',
        practicalStepsEn:
          'Enable Elastic Audio (Rhythmic for drums, Polyphonic for acoustic guitar) to tighten groove timing without audible artifacts.',
        activeTracks: ['Guitar', 'Drums'],
      },
      {
        title: '04. Aux Sends, Bus Compression & Stems Bounce',
        titleMl: '04. ഓക്സ് സെൻഡ് റിവേർബും സ്റ്റെം ബൗൺസും',
        durationLabel: '04:45',
        practicalStepsMl:
          'Stereo Aux Input ഉണ്ടാക്കി Reverb/Delay അവിടെ ഇടുക. Send വഴി വോക്കലിന് ആവശ്യത്തിന് റിവേർബ് നൽകി Cmd + Alt + B വഴി മാസ്റ്റർ ബൗൺസ് എടുക്കുക.',
        practicalStepsEn:
          'Create a Stereo Aux track for shared Reverb, blend vocal/instrument sends cleanly, and export stems via Bounce Mix.',
        activeTracks: ['Vocal', 'Guitar', 'Drums', 'Bass / Tanpura'],
      },
    ],
  },
];

export interface GuitarStringDef {
  stringNumber: number;
  label: string;
  openMidi: number; // 1st string E4=64 down to 6th string E2=40
}

export const GUITAR_STRINGS_OPEN: GuitarStringDef[] = [
  {stringNumber: 1, label: '1st (e)', openMidi: 64},
  {stringNumber: 2, label: '2nd (B)', openMidi: 59},
  {stringNumber: 3, label: '3rd (G)', openMidi: 55},
  {stringNumber: 4, label: '4th (D)', openMidi: 50},
  {stringNumber: 5, label: '5th (A)', openMidi: 45},
  {stringNumber: 6, label: '6th (E)', openMidi: 40},
];

export interface VocalExerciseLesson {
  id: string;
  tradition: 'Carnatic' | 'Hindustani' | 'Sufi' | 'Western';
  titleMl: string;
  titleEn: string;
  voiceScriptMl: string;
  voiceScriptEn: string;
  breathingCueMl: string;
  breathingCueEn: string;
  notes: {noteId: string; syllableMl: string; syllableEn: string; durationMs: number}[];
}

export const VOCAL_CLASSES: VocalExerciseLesson[] = [
  {
    id: 'sarali-varisai-1',
    tradition: 'Carnatic',
    titleMl: 'വോക്കൽ ക്ലാസ് 1: സരളി വരിശൈ & സ-പ-സ (Shruti Control)',
    titleEn: 'Vocal Class 01: Sarali Varisai & Sa-Pa-Sa Pitch Anchor',
    voiceScriptMl:
      'നമസ്കാരം! ആദ്യം നിവർന്ന് ഇരുന്ന് ആഴത്തിൽ ശ്വാസം ഉള്ളിലേക്ക് എടുക്കുക. തംബുരു ശ്രുതിയോടൊപ്പം സ, രി, ഗ, മ, പ, ധ, നി, സ എന്നീ ഏഴ് സ്വരങ്ങൾ വ്യക്തമായി വായ തുറന്ന് പാടുക.',
    voiceScriptEn:
      'Sit upright, inhale deeply from the diaphragm, and sing Sa Ri Ga Ma Pa Dha Ni Sa steadily alongside the tanpura drone.',
    breathingCueMl: '4 സെക്കൻഡ് ശ്വാസം എടുക്കുക -> വയറ്റിൽ നിന്ന് സ്ഥിരമായി "ആ..." / "സ..." പാടുക',
    breathingCueEn: 'Inhale 4s from diaphragm -> Sustain clear open vowel "Aa / Sa"',
    notes: [
      {noteId: 'C4', syllableMl: 'സ', syllableEn: 'Sa', durationMs: 650},
      {noteId: 'D4', syllableMl: 'രി', syllableEn: 'Ri', durationMs: 550},
      {noteId: 'E4', syllableMl: 'ഗ', syllableEn: 'Ga', durationMs: 550},
      {noteId: 'F4', syllableMl: 'മ', syllableEn: 'Ma', durationMs: 550},
      {noteId: 'G4', syllableMl: 'പ', syllableEn: 'Pa', durationMs: 650},
      {noteId: 'A4', syllableMl: 'ധ', syllableEn: 'Dha', durationMs: 550},
      {noteId: 'B4', syllableMl: 'നി', syllableEn: 'Ni', durationMs: 550},
      {noteId: 'C5', syllableMl: 'സ̇', syllableEn: 'Sȧ', durationMs: 850},
    ],
  },
  {
    id: 'mohanam-alankar',
    tradition: 'Carnatic',
    titleMl: 'വോക്കൽ ക്ലാസ് 2: മോഹനം / ഭൂപാലി രാഗം വോയിസ് ട്രെയിനിംഗ്',
    titleEn: 'Vocal Class 02: Mohanam / Bhupali 5-Note Agility',
    voiceScriptMl:
      'മോഹനം രാഗത്തിലെ സ, രി2, ഗ3, പ, ധ2, സ എന്നീ 5 സ്വരങ്ങൾ തൊണ്ടയ്ക്ക് ബുദ്ധിമുട്ടില്ലാതെ മൃദുവായി പാടി പഠിക്കാം. ഓരോ സ്വരവും കൃത്യമായി കേട്ട് ഒപ്പം പാടൂ.',
    voiceScriptEn:
      'Practice clean pitch jumps across the 5 pentatonic swaras of Raga Mohanam without straining your throat.',
    breathingCueMl: 'ഓരോ ആരോഹണത്തിലും തൊണ്ട അയച്ചിടുക — മൂക്കിലൂടെ ശബ്ദം പോകാതെ ശ്രദ്ധിക്കുക',
    breathingCueEn: 'Keep throat relaxed; project forward through your mouth resonance',
    notes: [
      {noteId: 'C4', syllableMl: 'സ', syllableEn: 'Sa', durationMs: 520},
      {noteId: 'D4', syllableMl: 'രി2', syllableEn: 'Ri2', durationMs: 480},
      {noteId: 'E4', syllableMl: 'ഗ3', syllableEn: 'Ga3', durationMs: 480},
      {noteId: 'G4', syllableMl: 'പ', syllableEn: 'Pa', durationMs: 550},
      {noteId: 'A4', syllableMl: 'ധ2', syllableEn: 'Dha2', durationMs: 480},
      {noteId: 'C5', syllableMl: 'സ̇', syllableEn: 'Sȧ', durationMs: 650},
      {noteId: 'A4', syllableMl: 'ധ2', syllableEn: 'Dha2', durationMs: 480},
      {noteId: 'G4', syllableMl: 'പ', syllableEn: 'Pa', durationMs: 480},
      {noteId: 'E4', syllableMl: 'ഗ3', syllableEn: 'Ga3', durationMs: 480},
      {noteId: 'D4', syllableMl: 'രി2', syllableEn: 'Ri2', durationMs: 480},
      {noteId: 'C4', syllableMl: 'സ', syllableEn: 'Sa', durationMs: 750},
    ],
  },
  {
    id: 'sufi-hijaz-vocal',
    tradition: 'Sufi',
    titleMl: 'വോക്കൽ ക്ലാസ് 3: സൂഫി ആലാപും ഹിജാസ് / ഭൈരവ് ഹർക്കത്തും',
    titleEn: 'Vocal Class 03: Sufi Aalap, Kharaj & Maqam Hijaz Ornamentation',
    voiceScriptMl:
      'സൂഫി ഗസലും ഖവാലിയും പാടുമ്പോൾ കോമൾ രി (R1), ശുദ്ധ ഗ3 (G3), കോമൾ ധ1 (D1) എന്നീ സ്വരങ്ങൾ തമ്മിലുള്ള നേർത്ത അകലം വികാരപൂർവ്വം പാടുക.',
    voiceScriptEn:
      'Feel the soulful interval jump between Komal Ri (C#4) and Antara Ga (E4) central to Sufi Qawwali and Maqam Hijaz.',
    breathingCueMl: 'സൂഫി ഭാവത്തിനായി ചെറിയ ആലാപത്തോടെ (ആ...) തുടങ്ങി സ്വരങ്ങളിലേക്ക് പ്രവേശിക്കുക',
    breathingCueEn: 'Begin gently on "Aa..." with soft vibrato before stepping across R1 to G3',
    notes: [
      {noteId: 'C4', syllableMl: 'സ', syllableEn: 'Sa', durationMs: 600},
      {noteId: 'C#4', syllableMl: 'രി1', syllableEn: 'Ri1', durationMs: 550},
      {noteId: 'E4', syllableMl: 'ഗ3', syllableEn: 'Ga3', durationMs: 620},
      {noteId: 'F4', syllableMl: 'മ1', syllableEn: 'Ma1', durationMs: 520},
      {noteId: 'G4', syllableMl: 'പ', syllableEn: 'Pa', durationMs: 650},
      {noteId: 'G#4', syllableMl: 'ധ1', syllableEn: 'Dha1', durationMs: 550},
      {noteId: 'A#4', syllableMl: 'നി2', syllableEn: 'Ni2', durationMs: 550},
      {noteId: 'C5', syllableMl: 'സ̇', syllableEn: 'Sȧ', durationMs: 820},
    ],
  },
  {
    id: 'western-vocal-arpeggio',
    tradition: 'Western',
    titleMl: 'വോക്കൽ ക്ലാസ് 4: വെസ്റ്റേൺ വോക്കൽ വാം-അപ്പ് (Do-Mi-Sol-Do & Range)',
    titleEn: 'Vocal Class 04: Western Major Arpeggio & Chest-to-Head Mix',
    voiceScriptMl:
      'വെസ്റ്റേൺ പോപ്പ്, സിനിമാ ഗാനങ്ങൾ എന്നിവയിൽ ഉയർന്ന സ്ഥായിയിലേക്ക് അനായാസം എത്താൻ Do-Mi-Sol-Do എന്ന കോർഡ് സ്വരങ്ങൾ ആവർത്തിച്ച് പാടി പരിശീലിക്കുക.',
    voiceScriptEn:
      'Warm up your vocal folds across octave intervals (C4-E4-G4-C5) to build smooth chest-to-head voice transitions.',
    breathingCueMl: 'ചെസ്റ്റ് വോയിസിൽ തുടങ്ങി C5 എത്തുമ്പോൾ ഹെഡ് വോയിസിലേക്ക് മൃദുവായി മാറുക',
    breathingCueEn: 'Anchor low C4 in chest voice and lighten smoothly into C5 head resonance',
    notes: [
      {noteId: 'C4', syllableMl: 'ഡോ (C4)', syllableEn: 'Do (C4)', durationMs: 500},
      {noteId: 'E4', syllableMl: 'മി (E4)', syllableEn: 'Mi (E4)', durationMs: 500},
      {noteId: 'G4', syllableMl: 'സോൾ (G4)', syllableEn: 'Sol (G4)', durationMs: 500},
      {noteId: 'C5', syllableMl: 'ഡോ (C5)', syllableEn: 'Do (C5)', durationMs: 700},
      {noteId: 'G4', syllableMl: 'സോൾ (G4)', syllableEn: 'Sol (G4)', durationMs: 500},
      {noteId: 'E4', syllableMl: 'മി (E4)', syllableEn: 'Mi (E4)', durationMs: 500},
      {noteId: 'C4', syllableMl: 'ഡോ (C4)', syllableEn: 'Do (C4)', durationMs: 750},
    ],
  },
];

export type VideoInstrumentKind =
  | 'vocal'
  | 'keyboard'
  | 'guitar'
  | 'violin'
  | 'flute'
  | 'drums'
  | 'daw';

export interface VideoFrameStep {
  noteId?: string;
  chordId?: string;
  drumPad?: 'kick' | 'snare' | 'hihat' | 'tabla-dayan' | 'tabla-bayan';
  fluteIdx?: number;
  violinPos?: {stringIdx: number; finger: number};
  guitarPos?: {stringIdx: number; fret: number};
  labelMl: string;
  labelEn: string;
  subLabel: string;
  durationMs: number;
}

export interface BuiltInVideoLesson {
  id: string;
  instrument: VideoInstrumentKind;
  titleMl: string;
  titleEn: string;
  voiceIntroMl: string;
  voiceIntroEn: string;
  steps: VideoFrameStep[];
}

export const INSTRUMENT_VIDEO_LESSONS: BuiltInVideoLesson[] = [
  // VOCAL
  {
    id: 'vid-vocal-1',
    instrument: 'vocal',
    titleMl: 'വീഡിയോ 1: ശബ്ദശുദ്ധി, ശ്വാസനിയന്ത്രണം & സപ്തസ്വരങ്ങൾ',
    titleEn: 'Video 01: Breath Control, Shruti Alignment & 7 Swaras',
    voiceIntroMl:
      'വോക്കൽ വീഡിയോ പാഠത്തിലേക്ക് സ്വാഗതം. തംബുരു ശ്രുതിയോടൊപ്പം ശ്വാസം നിയന്ത്രിച്ച് സ-രി-ഗ-മ-പ-ധ-നി-സ പാടുന്ന വിധം കാണൂ.',
    voiceIntroEn:
      'Welcome to the vocal class video. Watch the pitch curve and breathe steadily with each swara.',
    steps: [
      {noteId: 'C4', labelMl: 'ശ്വാസം എടുത്ത് സ (C4) പിടിക്കുക', labelEn: 'Inhale & Hold Sa (C4)', subLabel: 'C4 · S · സ', durationMs: 900},
      {noteId: 'D4', labelMl: 'മൃദുവായി രി2 (D4) ലേക്ക് ഉയർത്തുക', labelEn: 'Step smoothly to Ri2 (D4)', subLabel: 'D4 · R2 · രി2', durationMs: 750},
      {noteId: 'E4', labelMl: 'വായ തുറന്ന് ഗ3 (E4) പാടുക', labelEn: 'Open vowel for Ga3 (E4)', subLabel: 'E4 · G3 · ഗ3', durationMs: 750},
      {noteId: 'F4', labelMl: 'ശുദ്ധ മധ്യമം മ1 (F4)', labelEn: 'Pure Madhyamam Ma1 (F4)', subLabel: 'F4 · M1 · മ1', durationMs: 750},
      {noteId: 'G4', labelMl: 'പഞ്ചമം പ (G4) — ശ്രുതി ഉറപ്പിക്കുക', labelEn: 'Anchor on Panchamam Pa (G4)', subLabel: 'G4 · P · പ', durationMs: 900},
      {noteId: 'A4', labelMl: 'ധൈവതം ധ2 (A4)', labelEn: 'Dhaivatam Dha2 (A4)', subLabel: 'A4 · D2 · ധ2', durationMs: 750},
      {noteId: 'B4', labelMl: 'നിഷാദം നി3 (B4)', labelEn: 'Nishadam Ni3 (B4)', subLabel: 'B4 · N3 · നി3', durationMs: 750},
      {noteId: 'C5', labelMl: 'താര സ്ഥായി സ̇ (C5)', labelEn: 'Upper Octave Sȧ (C5)', subLabel: 'C5 · Ṡ · സ̇', durationMs: 1000},
    ],
  },
  // KEYBOARD
  {
    id: 'vid-keyboard-1',
    instrument: 'keyboard',
    titleMl: 'വീഡിയോ 1: കീബോർഡ് സി മേജർ സ്കെയിൽ & വിരൽ സ്ഥാനം (1-2-3-1-2-3-4-5)',
    titleEn: 'Video 01: Keyboard C Major Scale & Right-Hand Thumb Tuck',
    voiceIntroMl:
      'കീബോർഡിൽ C മുതൽ C5 വരെ വായിക്കുമ്പോൾ 1-2-3 വിരലുകൾക്ക് ശേഷം തള്ളവിരൽ (1) അടിയിലൂടെ F-ലേക്ക് മാറ്റുന്ന വിധം ഈ വീഡിയോയിൽ ശ്രദ്ധിക്കൂ.',
    voiceIntroEn:
      'Watch the thumb tuck technique after Finger 3 on E4 so your right hand flows smoothly up to C5.',
    steps: [
      {noteId: 'C4', labelMl: 'വിരൽ 1 (തള്ളവിരൽ) — C4 / സ', labelEn: 'Thumb (1) on C4 / Sa', subLabel: 'C4 · S · സ', durationMs: 700},
      {noteId: 'D4', labelMl: 'വിരൽ 2 — D4 / രി2', labelEn: 'Index (2) on D4 / Ri2', subLabel: 'D4 · R2 · രി2', durationMs: 650},
      {noteId: 'E4', labelMl: 'വിരൽ 3 — E4 / ഗ3', labelEn: 'Middle (3) on E4 / Ga3', subLabel: 'E4 · G3 · ഗ3', durationMs: 650},
      {noteId: 'F4', labelMl: 'തള്ളവിരൽ (1) അടിയിലൂടെ F4-ലേക്ക്', labelEn: 'Tuck Thumb (1) under to F4 / Ma1', subLabel: 'F4 · M1 · മ1', durationMs: 750},
      {noteId: 'G4', labelMl: 'വിരൽ 2 — G4 / പ', labelEn: 'Index (2) on G4 / Pa', subLabel: 'G4 · P · പ', durationMs: 650},
      {noteId: 'A4', labelMl: 'വിരൽ 3 — A4 / ധ2', labelEn: 'Middle (3) on A4 / Dha2', subLabel: 'A4 · D2 · ധ2', durationMs: 650},
      {noteId: 'B4', labelMl: 'വിരൽ 4 — B4 / നി3', labelEn: 'Ring (4) on B4 / Ni3', subLabel: 'B4 · N3 · നി3', durationMs: 650},
      {noteId: 'C5', labelMl: 'വിരൽ 5 — C5 / സ̇', labelEn: 'Pinky (5) on C5 / Sȧ', subLabel: 'C5 · Ṡ · സ̇', durationMs: 900},
    ],
  },
  // GUITAR
  {
    id: 'vid-guitar-1',
    instrument: 'guitar',
    titleMl: 'വീഡിയോ 1: ഗിറ്റാർ C മേജർ സ്കെയിലും 4-കോർഡ് സ്ട്രമ്മിംഗും',
    titleEn: 'Video 01: Guitar Fretboard C Major Scale & 4-Chord Strumming',
    voiceIntroMl:
      'ഗിറ്റാറിന്റെ ഫ്രെറ്റ്ബോർഡിൽ C മേജർ സ്കെയിൽ നോട്ടുകളും, തുടർന്ന് C-G-Am-F കോർഡുകൾ മാറി മാറി വായിക്കുന്നതും കണ്ടു പഠിക്കൂ.',
    voiceIntroEn:
      'Follow each glowing fret dot for the C Major scale, then practice the C-G-Am-F 4-chord progression.',
    steps: [
      {noteId: 'C4', guitarPos: {stringIdx: 4, fret: 3}, labelMl: '5th String 3rd Fret — C (സ)', labelEn: 'A String Fret 3 — C (Sa)', subLabel: 'C3 · S · സ', durationMs: 750},
      {noteId: 'D4', guitarPos: {stringIdx: 3, fret: 0}, labelMl: '4th Open String — D (രി2)', labelEn: 'D Open String — D (Ri2)', subLabel: 'D3 · R2 · രി2', durationMs: 700},
      {noteId: 'E4', guitarPos: {stringIdx: 3, fret: 2}, labelMl: '4th String 2nd Fret — E (ഗ3)', labelEn: 'D String Fret 2 — E (Ga3)', subLabel: 'E3 · G3 · ഗ3', durationMs: 700},
      {noteId: 'F4', guitarPos: {stringIdx: 3, fret: 3}, labelMl: '4th String 3rd Fret — F (മ1)', labelEn: 'D String Fret 3 — F (Ma1)', subLabel: 'F3 · M1 · മ1', durationMs: 700},
      {chordId: 'C', labelMl: 'C Major കോർഡ് സ്ട്രം (↓ ↓ ↑)', labelEn: 'Strum C Major Chord (D-D-U)', subLabel: 'C · E · G', durationMs: 1100},
      {chordId: 'G', labelMl: 'G Major കോർഡ് മാറ്റുക (↓ ↓ ↑)', labelEn: 'Switch to G Major Chord', subLabel: 'G · B · D', durationMs: 1100},
      {chordId: 'Am', labelMl: 'A Minor കോർഡ് സ്ട്രം (↓ ↓ ↑)', labelEn: 'Switch to A Minor Chord', subLabel: 'A · C · E', durationMs: 1100},
      {chordId: 'F', labelMl: 'F Major കോർഡ് ഫിനിഷ്', labelEn: 'Finish on F Major Chord', subLabel: 'F · A · C', durationMs: 1150},
    ],
  },
  // VIOLIN
  {
    id: 'vid-violin-1',
    instrument: 'violin',
    titleMl: 'വീഡിയോ 1: വയലിൻ ബോയിംഗ്, സ-രി-ഗ-മ പൊസിഷൻ & കർണാടക പ-സ-പ-സ',
    titleEn: 'Video 01: Violin Bowing, String Positions & Scale Stops',
    voiceIntroMl:
      'വയലിൻ ബോ കമ്പികൾക്ക് ലംബമായി പിടിക്കുക. ഓപ്പൺ സ്ട്രിംഗ് സ (Sa) മുതൽ 1, 2, 3 വിരൽ സ്ഥാനങ്ങൾ കൃത്യമായി വായിക്കുന്നത് കാണൂ.',
    voiceIntroEn:
      'Keep your bow perpendicular to the bridge and follow each finger stop across the violin fingerboard.',
    steps: [
      {noteId: 'C4', violinPos: {stringIdx: 1, finger: 0}, labelMl: 'Open 3rd String — സ (C4)', labelEn: 'Open 3rd String — Sa (C4)', subLabel: 'Down Bow · S / C4', durationMs: 800},
      {noteId: 'D4', violinPos: {stringIdx: 1, finger: 1}, labelMl: '1st Finger — രി2 (D4)', labelEn: '1st Finger — Ri2 (D4)', subLabel: 'Up Bow · R2 / D4', durationMs: 750},
      {noteId: 'E4', violinPos: {stringIdx: 1, finger: 2}, labelMl: '2nd Finger — ഗ3 (E4)', labelEn: '2nd Finger — Ga3 (E4)', subLabel: 'Down Bow · G3 / E4', durationMs: 750},
      {noteId: 'F4', violinPos: {stringIdx: 1, finger: 3}, labelMl: '3rd Finger — മ1 (F4)', labelEn: '3rd Finger — Ma1 (F4)', subLabel: 'Up Bow · M1 / F4', durationMs: 750},
      {noteId: 'G4', violinPos: {stringIdx: 2, finger: 0}, labelMl: 'Open 2nd String — പ (G4)', labelEn: 'Open 2nd String — Pa (G4)', subLabel: 'Down Bow · P / G4', durationMs: 850},
      {noteId: 'A4', violinPos: {stringIdx: 2, finger: 1}, labelMl: '1st Finger — ധ2 (A4)', labelEn: '1st Finger — Dha2 (A4)', subLabel: 'Up Bow · D2 / A4', durationMs: 750},
      {noteId: 'B4', violinPos: {stringIdx: 2, finger: 2}, labelMl: '2nd Finger — നി3 (B4)', labelEn: '2nd Finger — Ni3 (B4)', subLabel: 'Down Bow · N3 / B4', durationMs: 750},
      {noteId: 'C5', violinPos: {stringIdx: 3, finger: 0}, labelMl: 'Open 1st String — സ̇ (C5)', labelEn: 'Open 1st String — Sȧ (C5)', subLabel: 'Up Bow · Ṡ / C5', durationMs: 950},
    ],
  },
  // FLUTE
  {
    id: 'vid-flute-1',
    instrument: 'flute',
    titleMl: 'വീഡിയോ 1: ഓടക്കുഴൽ 6 സുഷിരങ്ങളും സ-രി-ഗ-മ-പ-ധ-നി വായനയും',
    titleEn: 'Video 01: 6-Hole Flute Embouchure & Full Scale Fingering',
    voiceIntroMl:
      'ഓടക്കുഴലിൽ ആദ്യം മുകളിലെ 3 സുഷിരങ്ങൾ വിരലുകളുടെ പരന്ന ഭാഗം കൊണ്ട് അടച്ച് സ (C5) ഊതുക. ഓരോ സുഷിരമായി തുറന്ന് ഉയർന്ന സ്വരങ്ങൾ വായിക്കാം.',
    voiceIntroEn:
      'Cover holes smoothly with the flat pads of your fingers, starting with top 3 holes closed for Sa (C5).',
    steps: [
      {noteId: 'C5', fluteIdx: 0, labelMl: 'മുകളിലെ 3 സുഷിരങ്ങൾ അടയ്ക്കുക — സ (C5)', labelEn: 'Close top 3 holes — Sa (C5)', subLabel: '●●● ○○○ · S', durationMs: 850},
      {noteId: 'D5', fluteIdx: 1, labelMl: 'മുകളിലെ 2 സുഷിരങ്ങൾ അടയ്ക്കുക — രി2 (D5)', labelEn: 'Close top 2 holes — Ri2 (D5)', subLabel: '●●○ ○○○ · R2', durationMs: 800},
      {noteId: 'E5', fluteIdx: 2, labelMl: '1st സുഷിരം മാത്രം അടയ്ക്കുക — ഗ3 (E5)', labelEn: 'Close top 1 hole — Ga3 (E5)', subLabel: '●○○ ○○○ · G3', durationMs: 800},
      {noteId: 'F5', fluteIdx: 3, labelMl: '6 സുഷിരങ്ങളും തുറക്കുക — മ1 (F5)', labelEn: 'All holes open — Ma1 (F5)', subLabel: '○○○ ○○○ · M1', durationMs: 800},
      {noteId: 'G5', fluteIdx: 4, labelMl: '6 സുഷിരങ്ങളും അടച്ച് അല്പം ശക്തമായി ഊതുക — പ (G5)', labelEn: 'All 6 closed, firmer air — Pa (G5)', subLabel: '●●● ●●● · P', durationMs: 900},
      {noteId: 'A5', fluteIdx: 5, labelMl: 'താഴത്തെ 1 തുറക്കുക — ധ2 (A5)', labelEn: 'Open bottom hole — Dha2 (A5)', subLabel: '●●● ●●○ · D2', durationMs: 800},
      {noteId: 'B5', fluteIdx: 6, labelMl: 'താഴത്തെ 2 തുറക്കുക — നി3 (B5)', labelEn: 'Open bottom 2 holes — Ni3 (B5)', subLabel: '●●● ●○○ · N3', durationMs: 900},
    ],
  },
  // DRUMS & TABLA
  {
    id: 'vid-drums-1',
    instrument: 'drums',
    titleMl: 'വീഡിയോ 1: 4/4 വെസ്റ്റേൺ ഡ്രം ബീറ്റും തബല ഥാ-ധിൻ-ധിൻ-ഥാ താളവും',
    titleEn: 'Video 01: 4/4 Drum Groove & Tabla Dayan-Bayan Tala Pattern',
    voiceIntroMl:
      'ആദ്യം ബേസ് കിക്കും (1, 3 ബീറ്റ്) സ്നേയർ (2, 4 ബീറ്റ്) താളവും ശ്രദ്ധിക്കുക. തുടർന്ന് തബല ദായൻ-ബായൻ കൈയടി താളവും കാണാം.',
    voiceIntroEn:
      'Watch the kick and snare alternate in 4/4 time alongside Tabla Dayan and Bayan rhythmic strokes.',
    steps: [
      {drumPad: 'kick', labelMl: 'Beat 1: Kick + Hi-Hat (സം / Sam)', labelEn: 'Beat 1: Kick Bass + Hat', subLabel: '1 · Bass / ഗെ', durationMs: 550},
      {drumPad: 'hihat', labelMl: 'And: Closed Hi-Hat', labelEn: 'Beat 1&: Closed Hat', subLabel: '& · Ti / തി', durationMs: 450},
      {drumPad: 'snare', labelMl: 'Beat 2: Snare Crack', labelEn: 'Beat 2: Snare Backbeat', subLabel: '2 · Ta / ത', durationMs: 550},
      {drumPad: 'tabla-bayan', labelMl: 'And: Tabla Bayan (ഗേ / Dhin)', labelEn: 'Beat 2&: Tabla Bayan', subLabel: '& · Dhin / ധിൻ', durationMs: 450},
      {drumPad: 'kick', labelMl: 'Beat 3: Double Kick', labelEn: 'Beat 3: Kick Accent', subLabel: '3 · Dha / ധാ', durationMs: 550},
      {drumPad: 'tabla-dayan', labelMl: 'And: Tabla Dayan (നാ / Na)', labelEn: 'Beat 3&: Tabla Dayan', subLabel: '& · Na / നാ', durationMs: 450},
      {drumPad: 'snare', labelMl: 'Beat 4: Snare Finish', labelEn: 'Beat 4: Snare', subLabel: '4 · Ta / ത', durationMs: 550},
      {drumPad: 'tabla-dayan', labelMl: 'And: Fill Loop', labelEn: 'Beat 4&: Loop Fill', subLabel: '& · Tin / തിൻ', durationMs: 550},
    ],
  },
];

export function findNoteById(noteId: string): MusicNote | undefined {
  const normalized = noteId.trim().toUpperCase();
  return KEYBOARD_NOTES.find((n) => n.id.toUpperCase() === normalized);
}
