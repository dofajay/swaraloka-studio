import {SCALES_AND_RAGAS} from './musicTheory';
import type {DrumPadId, InstrumentTimbre} from '../utils/audioEngine';

export type InstrumentCategory = 'strings-fretted' | 'keyboard-wind-bow' | 'percussion-rhythm';

export interface CustomInstrumentChord {
  name: string;
  notes: string[];
  tipMl: string;
  tipEn: string;
}

export interface CustomInstrumentRhythm {
  nameMl: string;
  nameEn: string;
  bpm: number;
  syllables: string[];
  beatPadTypes: DrumPadId[];
}

export interface CustomInstrumentProfile {
  id: string;
  name: string;
  nameMl: string;
  category: InstrumentCategory;
  timbre: InstrumentTimbre;
  summaryMl: string;
  summaryEn: string;
  voiceIntroMl: string;
  voiceIntroEn: string;
  tuningTitleMl: string;
  tuningTitleEn: string;
  tuningNotes: {label: string; noteId: string}[];
  howToUseMl: string[];
  howToUseEn: string[];
  howToLearnMl: string[];
  howToLearnEn: string[];
  recommendedScaleIds: string[];
  chords: CustomInstrumentChord[];
  rhythmPatterns: CustomInstrumentRhythm[];
}

export const QUICK_ADD_INSTRUMENT_PRESETS: CustomInstrumentProfile[] = [
  {
    id: 'preset-ukulele',
    name: 'Ukulele',
    nameMl: 'യുകുലേലെ (Ukulele)',
    category: 'strings-fretted',
    timbre: 'guitar',
    summaryMl: '4 കമ്പികളുള്ള, പഠിക്കാൻ ഏറ്റവും എളുപ്പമുള്ള അക്കൗസ്റ്റിക് വാദ്യം. മലയാളം, ഹിന്ദി, ഇംഗ്ലീഷ് പാട്ടുകൾ വേഗത്തിൽ വായിക്കാം.',
    summaryEn: 'Compact 4-string fretted instrument ideal for fast chord accompaniment, island strums, and scales.',
    voiceIntroMl: 'യുകുലേലെ പഠനത്തിലേക്ക് സ്വാഗതം. മുകളിലെ കമ്പി മുതൽ താഴേക്ക് G-C-E-A എന്നാണ് ട്യൂണിംഗ്. C മേജർ ഒറ്റ വിരൽ കൊണ്ട് പിടിക്കാം.',
    voiceIntroEn: 'Welcome to Ukulele. Standard re-entrant tuning is G4, C4, E4, A4 from top string to bottom.',
    tuningTitleMl: 'സ്റ്റാൻഡേർഡ് ട്യൂണിംഗ് (G4 - C4 - E4 - A4)',
    tuningTitleEn: 'Standard Tuning (G4 - C4 - E4 - A4)',
    tuningNotes: [
      {label: '4th (G)', noteId: 'G4'},
      {label: '3rd (C)', noteId: 'C4'},
      {label: '2nd (E)', noteId: 'E4'},
      {label: '1st (A)', noteId: 'A4'},
    ],
    howToUseMl: [
      'വലത് കൈമുട്ടിനോട് ചേർത്ത് യുകുലേലെ നെഞ്ചോട് പിടിക്കുക; ചൂണ്ടുവിരൽ കൊണ്ട് സൗണ്ട്ഹോളിന് മുകളിൽ മൃദുവായി സ്ട്രം ചെയ്യുക.',
      'ട്യൂണർ ഉപയോഗിച്ച് 4th(G4), 3rd(C4), 2nd(E4), 1st(A4) എന്നിങ്ങനെ ട്യൂൺ ചെയ്യുക.',
      'ഇടതുകൈ വിരലുകളുടെ അഗ്രം (fingertips) ഉപയോഗിച്ച് ഫ്രെറ്റ് കമ്പിക്ക് തൊട്ടുമുകളിലായി അമർത്തുക.',
    ],
    howToUseEn: [
      'Hold the body comfortably against your chest with your right forearm and strum near the fretboard-body joint.',
      'Tune strings top-to-bottom to G4, C4, E4, A4 using the built-in tuner.',
      'Press strings lightly with your left fingertips just behind each fret wire.',
    ],
    howToLearnMl: [
      'ഘട്ടം 1: C Major (1st string 3rd fret), A Minor, F Major, G Major എന്നീ 4 കോർഡുകൾ പഠിക്കുക.',
      'ഘട്ടം 2: Island Strum (Down - Down - Up - Up - Down - Up) താളം പരിശീലിക്കുക.',
      'ഘട്ടം 3: C Major / മോഹനം സ്കെയിൽ നോട്ടുകൾ സിംഗിൾ സ്ട്രിംഗിൽ വായിച്ചു തുടങ്ങുക.',
    ],
    howToLearnEn: [
      'Step 1: Master the 4 essential chords — C, Am, F, and G — with clean transitions.',
      'Step 2: Lock in the Island Strum (D-D-U-U-D-U) at 85 BPM.',
      'Step 3: Play Major and Mohanam pentatonic melody scales across C and E strings.',
    ],
    recommendedScaleIds: ['major', 'mohanam', 'minor', 'kalyani'],
    chords: [
      {name: 'C Major', notes: ['C4', 'E4', 'G4'], tipMl: '1st string 3rd fret (0-0-0-3)', tipEn: 'Hold 1st string 3rd fret (0-0-0-3)'},
      {name: 'A Minor', notes: ['A4', 'C4', 'E4'], tipMl: '4th string 2nd fret (2-0-0-0)', tipEn: '4th string 2nd fret only (2-0-0-0)'},
      {name: 'F Major', notes: ['F4', 'A4', 'C4'], tipMl: '4th 2nd fret + 2nd 1st fret (2-0-1-0)', tipEn: '2-0-1-0 fingering'},
      {name: 'G Major', notes: ['G4', 'B4', 'D4'], tipMl: 'ത്രികോണ ആകൃതി (0-2-3-2)', tipEn: 'Triangle shape (0-2-3-2)'},
    ],
    rhythmPatterns: [
      {
        nameMl: 'ഐലൻഡ് സ്ട്രം (4/4 Pop)',
        nameEn: 'Island Strum (D - D - U - U - D - U)',
        bpm: 92,
        syllables: ['Down', '·', 'Down', 'Up', '·', 'Up', 'Down', 'Up'],
        beatPadTypes: ['kick', 'hihat', 'snare', 'hihat', 'kick', 'hihat', 'snare', 'hihat'],
      },
      {
        nameMl: 'വാൾട്ട്സ് (3/4 Dadra)',
        nameEn: 'Acoustic 3/4 Waltz',
        bpm: 84,
        syllables: ['Bass', 'Strum', 'Up', 'Bass', 'Strum', 'Up'],
        beatPadTypes: ['kick', 'hihat', 'hihat', 'kick', 'snare', 'hihat'],
      },
    ],
  },
  {
    id: 'preset-harmonium',
    name: 'Harmonium',
    nameMl: 'ഹാർമോണിയം (Harmonium)',
    category: 'keyboard-wind-bow',
    timbre: 'harmonium',
    summaryMl: 'ഹിന്ദുസ്ഥാനി, സൂഫി ഖവാലി, ഗസൽ, ഭജനുകൾ എന്നിവയുടെ ജീവനാഡിയായ ബെല്ലോ കീബോർഡ് വാദ്യം.',
    summaryEn: 'Traditional hand-pumped reed organ foundational to Hindustani classical, Sufi Qawwali, and Ghazals.',
    voiceIntroMl: 'ഹാർമോണിയത്തിൽ ഇടതുകൈ കൊണ്ട് കാറ്റ് (bellows) സ്ഥിരമായി പമ്പ് ചെയ്യുക. വലതുകൈ കൊണ്ട് കോർഡുകളും സ-രി-ഗ-മ സ്വരങ്ങളും വായിക്കാം.',
    voiceIntroEn: 'Pump the bellows smoothly with your left hand while your right hand plays ragas and drone chords.',
    tuningTitleMl: 'ശ്രുതി & സ്കെയിൽ സെറ്റിംഗ് (440 Hz Standard)',
    tuningTitleEn: 'Scale Center (Kali 1 / C#4 & Safed 1 / C4)',
    tuningNotes: [
      {label: 'Safed 1 (C4)', noteId: 'C4'},
      {label: 'Kali 1 (C#4)', noteId: 'C#4'},
      {label: 'Pancham (G4)', noteId: 'G4'},
      {label: 'Tara Sa (C5)', noteId: 'C5'},
    ],
    howToUseMl: [
      'ഇടതുകൈ ബെല്ലോയിൽ വെച്ച് മൃദുവായി തുറന്നും അടച്ചും ഒരേ മർദ്ദത്തിൽ കാറ്റ് നൽകുക.',
      'വലതുകൈയിലെ തള്ളവിരൽ കറുത്ത കട്ടകളിൽ തൊടാതെ, വെളുത്ത കട്ടകൾക്കും വിരൽ മാറ്റങ്ങൾക്കും ഉപയോഗിക്കുക.',
      'കൂടുതൽ ആഴമുള്ള ശബ്ദത്തിന് പിന്നിലെ Bass / Male Drone സ്റ്റോപ്പുകൾ പുറത്തേക്ക് വലിച്ചിടുക.',
    ],
    howToUseEn: [
      'Pump the bellows gently with your left hand using steady wrist control for an even tone.',
      'Glide your right thumb cleanly across white keys while Fingers 2-4 cover sharp/flat black keys.',
      'Pull out main air stops and drone knobs matching your chosen Sa.',
    ],
    howToLearnMl: [
      'ഘട്ടം 1: ബിലാവൽ, കല്യാൺ (യമൻ), ഭൈരവി ഥാട്ടുകൾ 1-2-3-1-2-3-4-5 വിരൽ ക്രമത്തിൽ വായിക്കുക.',
      'ഘട്ടം 2: സൂഫി ഖവാലിക്ക് പാടുമ്പോൾ ഒപ്പം വായിക്കാൻ സ-പ അല്ലെങ്കിൽ മേജർ/മൈനർ കോർഡുകൾ പിടിക്കുക.',
      'ഘട്ടം 3: വരികൾക്കൊപ്പം കൺ-സ്വരം (grace notes) ചേർത്ത് ഗസലുകൾ പരിശീലിക്കുക.',
    ],
    howToLearnEn: [
      'Step 1: Practice Bilawal, Kalyan (Yaman), and Bhairavi Thaats with smooth thumb-under fingering.',
      'Step 2: Sustain two-note (Sa+Pa) or three-note chord accompaniment under vocals.',
      'Step 3: Add quick grace notes (Kan-Swaras) for authentic Sufi and Ghazal phrasing.',
    ],
    recommendedScaleIds: ['sufi-bhairavi', 'sufi-hijaz', 'kalyani', 'major', 'kharaharapriya'],
    chords: [
      {name: 'Sa-Ga-Pa (C Maj)', notes: ['C4', 'E4', 'G4'], tipMl: 'ബിലാവൽ / മേജർ അടിസ്ഥാന കോർഡ്', tipEn: 'Major drone chord for Bilawal & Bhajan'},
      {name: 'Sufi Minor (Cm)', notes: ['C4', 'D#4', 'G4'], tipMl: 'കഫി / ഭൈരവി ഗസലുകൾക്ക് അനുയോജ്യം', tipEn: 'Soulful chord for Sufi Kafi & Ghazals'},
      {name: 'Kalyan Chord', notes: ['C4', 'E4', 'G4', 'B4'], tipMl: 'യമൻ രാഗത്തിന് സന്ധ്യാഭാവം നൽകുന്നു', tipEn: 'Evening Yaman / Lydian open harmony'},
      {name: 'Sa-Pa Open Drone', notes: ['C4', 'G4', 'C5'], tipMl: 'ക്ലാസ്സിക്കൽ വോക്കലിന് ഒപ്പം പിടിക്കാൻ', tipEn: 'Pure Classical vocal accompaniment drone'},
    ],
    rhythmPatterns: [
      {
        nameMl: 'ഖവാലി കഹെർവ (4/4)',
        nameEn: 'Sufi Qawwali Pump Pulse',
        bpm: 100,
        syllables: ['Dha', 'Ge', 'Na', 'Ti', 'Na', 'Ka', 'Dhi', 'Na'],
        beatPadTypes: ['tabla-bayan', 'tabla-dayan', 'hihat', 'tabla-dayan', 'kick', 'snare', 'tabla-bayan', 'tabla-dayan'],
      },
      {
        nameMl: 'ഗസൽ ദാദ്ര (6/8)',
        nameEn: 'Ghazal Dadra Sway (6 Beats)',
        bpm: 86,
        syllables: ['Dha', 'Dhi', 'Na', 'Dha', 'Tu', 'Na'],
        beatPadTypes: ['tabla-bayan', 'tabla-dayan', 'hihat', 'kick', 'tabla-dayan', 'hihat'],
      },
    ],
  },
  {
    id: 'preset-mridangam',
    name: 'Mridangam',
    nameMl: 'മൃദംഗം (Mridangam)',
    category: 'percussion-rhythm',
    timbre: 'piano',
    summaryMl: 'കർണാടക സംഗീത കച്ചേരികളിലെ പ്രധാന താളവാദ്യം. വലന്തല (Treble) ഇടന്തല (Bass) എന്നിവയിലൂടെ താളം വായിക്കാം.',
    summaryEn: 'Double-headed Carnatic concert percussion drum mastering Solkattu (Tha-Dhi-Thom-Nam).',
    voiceIntroMl: 'മൃദംഗത്തിൽ വലതുവശത്ത് "ത" (Tha), "നം" (Nam) എന്നീ ശബ്ദങ്ങളും ഇടതുവശത്ത് "തൊം" (Thom) ബേസ് ശബ്ദവും പരിശീലിക്കാം.',
    voiceIntroEn: 'Learn the four core Mridangam syllables: Tha, Dhi, Thom, and Nam across Adi Tala.',
    tuningTitleMl: 'ശ്രുതി ട്യൂണിംഗ് (Sa / Kattai Alignment)',
    tuningTitleEn: 'Right-Head Pitch Tuning (Sa / Root Note)',
    tuningNotes: [
      {label: 'Nam / Meetu (Sa)', noteId: 'C4'},
      {label: 'Chappu (Sȧ)', noteId: 'C5'},
    ],
    howToUseMl: [
      'മൃദംഗം മടിയിൽ തിരശ്ചീനമായി വെച്ച് വലതുവശം (വലന്തല) വലതുകൈയ്ക്ക് നേരെ വയ്ക്കുക.',
      'ഇടതുകൈയിൽ മൈദ/റവ കൂട്ടോ (Sooji) മറ്റോ ചേർത്ത ബേസ് ഭാഗത്ത് മൃദുവായി "തൊം" കൊട്ടുക.',
      'വലതുകൈയിലെ മോതിരവിരലും ചൂണ്ടുവിരലും ഉപയോഗിച്ച് നടുവിലും അരികിലുമായി വ്യത്യസ്ത അക്ഷരങ്ങൾ വായിക്കുക.',
    ],
    howToUseEn: [
      'Rest the drum horizontally across your lap or cushion with the smaller treble head on your dominant side.',
      'Strike the bass left head gently with the heel and flat palm for deep Thom resonance.',
      'Use separate finger tips on the right head for Tha, Dhi, Nam, and Chappu.',
    ],
    howToLearnMl: [
      'ഘട്ടം 1: "ത - ധി - തൊം - നം" എന്നീ അടിസ്ഥാന സൊൽക്കെട്ടുകൾ 1-ാം കാലത്തിൽ പഠിക്കുക.',
      'ഘട്ടം 2: 2-ാം കാലം (Double speed), 3-ാം കാലം എന്നിവ കൈയ്യടിച്ച് ആദിതാളത്തിൽ (8 ബീറ്റ്) വായിക്കുക.',
      'ഘട്ടം 3: കീർത്തനങ്ങൾക്ക് അകമ്പടിയായി സരളി വരിശൈക്കൊപ്പം താളം പിടിക്കുക.',
    ],
    howToLearnEn: [
      'Step 1: Recite and play "Tha - Dhi - Thom - Nam" steadily at 1st speed (1 beat per stroke).',
      'Step 2: Double your speed inside Adi Tala (8 beats: Laghu + Drutam + Drutam).',
      'Step 3: Practice Farans and Korvais (cadences) ending precisely on Sam.',
    ],
    recommendedScaleIds: ['mayamalavagowla', 'mohanam', 'major'],
    chords: [
      {name: 'Sruthi C4 (1 Kattai)', notes: ['C4', 'G4'], tipMl: 'മൃദംഗം ശ്രുതി C-യിൽ ചേർക്കാൻ', tipEn: 'Standard 1-Kattai Shruti reference'},
      {name: 'Sruthi G4 (5 Kattai)', notes: ['G4', 'D5'], tipMl: 'സ്ത്രീ ശബ്ദ കച്ചേരികൾക്ക്', tipEn: 'Concert female vocal pitch Shruti'},
    ],
    rhythmPatterns: [
      {
        nameMl: 'ആദിതാളം — ഥ ധി തൊം നം (8 Beat)',
        nameEn: 'Adi Tala Sarvalaghu (Tha-Dhi-Thom-Nam)',
        bpm: 88,
        syllables: ['Tha', 'Dhi', 'Thom', 'Nam', 'Tha', 'Ki', 'Ta', 'Thom'],
        beatPadTypes: ['tabla-dayan', 'snare', 'tabla-bayan', 'tabla-dayan', 'hihat', 'snare', 'hihat', 'tabla-bayan'],
      },
      {
        nameMl: 'രൂപക താളം (6 Beats)',
        nameEn: 'Rupaka Tala Groove (3 + 3)',
        bpm: 96,
        syllables: ['Tha', 'Ka', 'Dhi', 'Mi', 'Tha', 'Thom'],
        beatPadTypes: ['tabla-bayan', 'hihat', 'tabla-dayan', 'snare', 'tabla-dayan', 'tabla-bayan'],
      },
    ],
  },
  {
    id: 'preset-chenda',
    name: 'Chenda (ചെണ്ട)',
    nameMl: 'ചെണ്ട (Kerala Percussion)',
    category: 'percussion-rhythm',
    timbre: 'piano',
    summaryMl: 'കേരളത്തിന്റെ തനത് വാദ്യമായ ചെണ്ടയുടെ ചെമ്പട, പഞ്ചാരി മേളം, തായമ്പക താളങ്ങളും കോൽപിടുത്തവും.',
    summaryEn: 'Iconic Kerala percussion drum covering Chempada, Panchari Melam, and stick-grip basics.',
    voiceIntroMl: 'നമസ്കാരം! ചെണ്ട പഠനത്തിലേക്ക് സ്വാഗതം. കോൽ (വടികൾ) കൈത്തണ്ടയിൽ നിന്ന് അയച്ച് പിടിച്ച് ചെമ്പട താളത്തിൽ "തക ധിമി തക ജൊണു" വായിച്ചു തുടങ്ങാം.',
    voiceIntroEn: 'Hold the tamarind wood sticks loosely from your wrists and practice Chempada 8-beat cycles.',
    tuningTitleMl: 'ചെണ്ട വലംതല / ഇടന്തല വായന',
    tuningTitleEn: 'Valanthala (Sharp) vs Idanthala (Bass) Tone',
    tuningNotes: [
      {label: 'Valanthala Accent', noteId: 'G4'},
      {label: 'Idanthala Bass', noteId: 'C4'},
    ],
    howToUseMl: [
      'രണ്ട് പുളിമരക്കോലുകൾ (Sticks) കൈത്തണ്ട (wrist) ഉപയോഗിച്ച് 60-ഡിഗ്രി കോണിൽ മുകളിലേക്ക് ഉയർത്തി അടിക്കുക.',
      'ഒരു കൈയിലെ തള്ളവിരലും ചൂണ്ടുവിരലും ചേർത്ത് കോലിന്റെ ബാലൻസ് പിടിക്കുക; ബലമായി ഞെരുക്കരുത്.',
      'ചെണ്ടയുടെ വലതുഭാഗത്ത് വലംകോലും ഇടതുഭാഗത്ത് കൈയോ ഇടംകോലോ ഉപയോഗിച്ച് വായിക്കുന്നു.',
    ],
    howToUseEn: [
      'Grip both curved sticks lightly between thumb and index finger allowing natural wrist rebound.',
      'Strike cleanly near the sweet spot of the drumhead for crisp, ringing accents.',
      'Balance strong downbeats (Sam) with soft rebounding filler strokes.',
    ],
    howToLearnMl: [
      'ഘട്ടം 1: ചെമ്പട താളം (8 അക്ഷരം — തക ധിമി തക ജൊണു) പതുക്കെ 1-ാം കാലത്തിൽ കൊട്ടുക.',
      'ഘട്ടം 2: പഞ്ചാരി മേളം (6 അക്ഷര താളം: ധിം കിട തക ധും) പരിശീലിക്കുക.',
      'ഘട്ടം 3: 1, 2, 3 കാലങ്ങളിൽ വേഗത കൂട്ടി കലാശം വായിക്കാൻ പഠിക്കുക.',
    ],
    howToLearnEn: [
      'Step 1: Practice Chempada 8-beat pattern cleanly in 1st speed.',
      'Step 2: Learn the famous 6-beat Panchari Melam cycle.',
      'Step 3: Master progressive tempo acceleration (Kalam doubling) into the climax Kootikal.',
    ],
    recommendedScaleIds: ['mohanam', 'mayamalavagowla'],
    chords: [
      {name: 'Sopana Shruti (Sa-Pa)', notes: ['C4', 'G4'], tipMl: 'സോപാന സംഗീത താള അകമ്പടിക്ക്', tipEn: 'Traditional Sopana temple pitch reference'},
    ],
    rhythmPatterns: [
      {
        nameMl: 'ചെമ്പട മേളം (8 Beats)',
        nameEn: 'Chempada Melam (8-Beat Cycle)',
        bpm: 92,
        syllables: ['Tha', 'Ka', 'Dhi', 'Mi', 'Tha', 'Ka', 'Jo', 'Nu'],
        beatPadTypes: ['kick', 'snare', 'tom', 'snare', 'kick', 'hihat', 'tom', 'snare'],
      },
      {
        nameMl: 'പഞ്ചാരി മേളം (6 Beats)',
        nameEn: 'Panchari Melam (6-Beat Cycle)',
        bpm: 100,
        syllables: ['Dhim', '·', 'Ki', 'Ta', 'Tha', 'Ka'],
        beatPadTypes: ['kick', 'hihat', 'snare', 'tom', 'kick', 'snare'],
      },
    ],
  },
  {
    id: 'preset-veena',
    name: 'Saraswati Veena',
    nameMl: 'സരസ്വതി വീണ (Veena)',
    category: 'strings-fretted',
    timbre: 'veena',
    summaryMl: 'കർണാടക സംഗീതത്തിലെ ഗമകങ്ങളും മെലഡിയും താഴെത്തട്ടി താള കമ്പികളും (Talam strings) ചേർത്ത് വായിക്കുന്ന പ്രൗഢ വാദ്യം.',
    summaryEn: 'Classical 24-fret Carnatic plucked string instrument tuned to Pa-Sa-Pa-Sa with 3 tala drone strings.',
    voiceIntroMl: 'വീണയിൽ വലതുകൈ ചൂണ്ടുവിരൽ കൊണ്ട് മീട്ടുകയും ചെറുവിരൽ കൊണ്ട് താളക്കമ്പികൾ (Talam strings) കൊട്ടുകയും ചെയ്യുക.',
    voiceIntroEn: 'Pluck melody strings with index/middle fingers while brushing the 3 side Tala strings with your pinky.',
    tuningTitleMl: 'വീണ ട്യൂണിംഗ് (Anusaranai: സ - പ - സ - പ)',
    tuningTitleEn: 'Carnatic Veena Tuning (Sa - Pa - Mandra Sa - Anu Pa)',
    tuningNotes: [
      {label: '1st (Madhya Sa)', noteId: 'C4'},
      {label: '2nd (Mandra Pa)', noteId: 'G3'},
      {label: '3rd (Mandra Sa)', noteId: 'C3'},
      {label: 'Talam Sa', noteId: 'C5'},
    ],
    howToUseMl: [
      'കുടം (Gourd) തറയിൽ വെച്ച് ദണ്ഡ് ഇടതുകൈ മുട്ടിന് മുകളിലോ ഇടതുകാലിലോ ചരിച്ചു വെക്കുക.',
      'ഇടതുകൈയിലെ ചൂണ്ടുവിരലും നടുവിരലും ചേർത്ത് ഫ്രെറ്റുകളിൽ സ്വരങ്ങൾ അമർത്തുകയും വലിച്ചു ഗമകം ഉണ്ടാക്കുകയും ചെയ്യുക.',
      'വലതുകൈയിൽ നഖം അല്ലെങ്കിൽ മീട്ട് ഉപയോഗിച്ച് ചൂണ്ടുവിരലും നടുവിരലും മാറി മാറി മീട്ടുക.',
    ],
    howToUseEn: [
      'Balance the main resonator on the floor and rest the neck securely against your left thigh.',
      'Press beside the wax frets cleanly and pull downward gently for authentic Gamakas.',
      'Alternate index and middle finger plucks while ticking the upper Tala strings cleanly.',
    ],
    howToLearnMl: [
      'ഘട്ടം 1: സരളി വരിശൈ ആദ്യം മായാമാളവഗൗള (ര1, ഗ3, ധ1) ഫ്രെറ്റുകളിൽ വായിക്കുക.',
      'ഘട്ടം 2: ഓരോ താള ബീറ്റിനും ചെറുവിരൽ കൊണ്ട് മുകളിലെ താളക്കമ്പി മീട്ടി താളം ഉറപ്പിക്കുക.',
      'ഘട്ടം 3: മോഹനം, ഹംസധ്വനി, കല്യാണി കീർത്തനങ്ങൾ ഗമകങ്ങളോടെ വായിക്കുക.',
    ],
    howToLearnEn: [
      'Step 1: Play Sarali Varisai across the 1st and 2nd frets in Mayamalavagowla.',
      'Step 2: Add side Tala-string plucks cleanly on every Adi Tala beat.',
      'Step 3: Master Kampita & Jaru gamakas across Mohanam and Kalyani krithis.',
    ],
    recommendedScaleIds: ['mayamalavagowla', 'mohanam', 'kalyani', 'major'],
    chords: [
      {name: 'Sa - Pa Shruti', notes: ['C4', 'G4', 'C5'], tipMl: 'താനവും പല്ലവിയും വായിക്കുമ്പോൾ', tipEn: 'Traditional Tanam drone chord'},
      {name: 'Mohanam Harmony', notes: ['C4', 'E4', 'G4', 'A4'], tipMl: 'മോഹനം രാഗ പൂർണ്ണ ഭാവം', tipEn: 'Mohanam consonant intervals'},
    ],
    rhythmPatterns: [
      {
        nameMl: 'വീണ താളക്കമ്പി — ആദിതാളം',
        nameEn: 'Side Tala-String Pulse (Adi Tala)',
        bpm: 78,
        syllables: ['Pluck', 'Tala', 'Pluck', 'Tala', 'Pluck', 'Pluck', 'Tala', 'Pluck'],
        beatPadTypes: ['tabla-dayan', 'hihat', 'tabla-dayan', 'hihat', 'tabla-dayan', 'snare', 'hihat', 'tabla-bayan'],
      },
    ],
  },
  {
    id: 'preset-bass-guitar',
    name: 'Bass Guitar',
    nameMl: 'ബേസ് ഗിറ്റാർ (Bass Guitar)',
    category: 'strings-fretted',
    timbre: 'guitar',
    summaryMl: 'പാട്ടിന്റെ കോർഡുകൾക്കും ഡ്രം ബീറ്റിനും ഉറപ്പുള്ള അടിത്തറ (Groove & Root Notes) നൽകുന്ന 4-സ്ട്രിംഗ് വാദ്യം.',
    summaryEn: '4-string groove engine linking Kick Drum rhythm directly to song chord root notes (E-A-D-G).',
    voiceIntroMl: 'ബേസ് ഗിറ്റാറിൽ ഡ്രംസിന്റെ കിക്ക് ഡ്രമ്മിനൊപ്പം ഓരോ കോർഡിന്റെയും പ്രധാന സ്വരം (Root Note) പ്ലേ ചെയ്യാനാണ് ആദ്യം പഠിക്കേണ്ടത്.',
    voiceIntroEn: 'Tune E-A-D-G and lock your right-hand thumb/index plucks tightly with the Kick drum.',
    tuningTitleMl: 'ബേസ് സ്റ്റാൻഡേർഡ് ട്യൂണിംഗ് (E1 - A1 - D2 - G2)',
    tuningTitleEn: '4-String Standard Bass (E - A - D - G)',
    tuningNotes: [
      {label: '4th (E)', noteId: 'E3'},
      {label: '3rd (A)', noteId: 'A3'},
      {label: '2nd (D)', noteId: 'D4'},
      {label: '1st (G)', noteId: 'G4'},
    ],
    howToUseMl: [
      'വലതുകൈ തള്ളവിരൽ (Thumb) പിക്കപ്പിന് മുകളിൽ വെച്ച് ചൂണ്ടുവിരലും നടുവിരലും മാറി മാറി (Walking fingers) കമ്പി വലിക്കുക.',
      'ഇടതുകൈയിലെ 1, 2, 3, 4 വിരലുകൾ ഓരോ ഫ്രെറ്റിനും ഓരോ വിരൽ എന്ന ക്രമത്തിൽ വയ്ക്കുക.',
      'ഒരു കമ്പി വായിച്ച ശേഷം മറ്റേ കമ്പികൾ ശബ്ദിക്കാതിരിക്കാൻ വിരലുകൾ കൊണ്ട് മ്യൂട്ട് (Muting) ചെയ്യുക.',
    ],
    howToUseEn: [
      'Anchor your right thumb on the pickup and alternate index and middle fingers strictly.',
      'Use one-finger-per-fret across frets 1–4 on the left hand.',
      'Mute unused strings lightly so low bass frequencies stay punchy and clean.',
    ],
    howToLearnMl: [
      'ഘട്ടം 1: C-G-Am-F കോർഡ് നിരയ്ക്ക് ഒപ്പം C, G, A, F എന്നീ റൂട്ട് നോട്ടുകൾ കിക്ക് ഡ്രമ്മിനൊപ്പം വായിക്കുക.',
      'ഘട്ടം 2: Root + 5th (സ-പ) ബേസ് ലൈൻ പാറ്റേൺ പഠിക്കുക.',
      'ഘട്ടം 3: മേജർ, മൈനർ പെന്ററ്റോണിക് ഫില്ലുകൾ (Groove Fills) ചേർക്കുക.',
    ],
    howToLearnEn: [
      'Step 1: Lock Root Notes (C-G-Am-F) strictly onto Kick drum hits.',
      'Step 2: Add Root-Fifth (Sa-Pa) octave shapes for folk & pop grooves.',
      'Step 3: Connect chord changes with Minor/Major Pentatonic bass runs.',
    ],
    recommendedScaleIds: ['minor', 'major', 'mohanam', 'kharaharapriya'],
    chords: [
      {name: 'C Root-5th Power', notes: ['C4', 'G4'], tipMl: 'A String Fret 3 + D String Fret 5', tipEn: 'Lock with C Major chord'},
      {name: 'G Root-5th Power', notes: ['G4', 'D4'], tipMl: 'E String Fret 3 + A String Fret 5', tipEn: 'Lock with G Major chord'},
      {name: 'Am Walking Bass', notes: ['A4', 'C4', 'E4'], tipMl: 'മൈനർ വാക്കിംഗ് ബേസ് അർപ്പെജിയോ', tipEn: 'Minor Triad walking bass pattern'},
    ],
    rhythmPatterns: [
      {
        nameMl: 'ബേസ് + കിക്ക് ഗ്രൂവ് (4/4)',
        nameEn: 'Bass & Kick Pocket Groove',
        bpm: 95,
        syllables: ['Root', '·', 'Root', '5th', 'Root', 'Oct', '5th', '·'],
        beatPadTypes: ['kick', 'hihat', 'kick', 'snare', 'kick', 'hihat', 'snare', 'hihat'],
      },
    ],
  },
  {
    id: 'preset-saxophone',
    name: 'Saxophone',
    nameMl: 'സാക്സോഫോൺ (Saxophone)',
    category: 'keyboard-wind-bow',
    timbre: 'flute',
    summaryMl: 'ജാസ്, വെസ്റ്റേൺ, മലയാളം സിനിമാ സംഗീതത്തിൽ മനോഹരമായി ഉപയോഗിക്കുന്ന ബ്രാസ്/റീഡ് വിൻഡ് വാദ്യം.',
    summaryEn: 'Expressive reed woodwind essential for Jazz, Pop, Film Solo themes, and Blues scales.',
    voiceIntroMl: 'സാക്സോഫോണിൽ കീഴ്ച്ചുണ്ട് പല്ലുകൾക്ക് മുകളിൽ മൃദുവായി മടക്കി മൗത്ത്പീസിൽ ഊതുക. ഇടതുകൈ മുകളിലും വലതുകൈ താഴെയും പിടിക്കുക.',
    voiceIntroEn: 'Roll your bottom lip slightly over your lower teeth for clean embouchure and keep steady air support.',
    tuningTitleMl: 'പ്രധാന ടോൺ ചെക്ക് (Concert Pitch Reference)',
    tuningTitleEn: 'Pitch & Tone Alignment',
    tuningNotes: [
      {label: 'Do (C4)', noteId: 'C4'},
      {label: 'Sol (G4)', noteId: 'G4'},
      {label: 'La (A4)', noteId: 'A4'},
    ],
    howToUseMl: [
      'നെക്ക് സ്ട്രാപ്പ് കഴുത്തിൽ ഇട്ട് സാക്സോഫോണിന്റെ ഭാരം സ്ട്രാപ്പിൽ താങ്ങുക.',
      'മുകളിൽ ഇടതുകൈ (1, 2, 3 കീകൾ) താഴെ വലതുകൈ (1, 2, 3 കീകൾ) എന്ന ക്രമത്തിൽ വിരലുകൾ വയ്ക്കുക.',
      'ദീർഘശ്വാസത്തോടെ (Long Tones) കടിക്കാതെ സ്ഥിരമായി വായു ഊതുക.',
    ],
    howToUseEn: [
      'Adjust your neck strap so the mouthpiece meets your lips naturally without slouching.',
      'Left hand rests on the upper pearl keys (B-A-G), right hand on lower keys (F-E-D).',
      'Sustain Long Tones at steady volume before moving to fast melodies.',
    ],
    howToLearnMl: [
      'ഘട്ടം 1: Long Tones — B, A, G, C എന്നീ നോട്ടുകൾ 8 സെക്കൻഡ് സ്ഥിരമായി ഊതി ശബ്ദം ഉറപ്പിക്കുക.',
      'ഘട്ടം 2: Major Pentatonic / Blues / മോഹനം സ്കെയിൽ 1 ഒക്ടേവിൽ വായിക്കുക.',
      'ഘട്ടം 3: Octave Key അമർത്തി മുകളിലത്തെ സ്ഥായിയിലെ സ്വരങ്ങൾ പരിശീലിക്കുക.',
    ],
    howToLearnEn: [
      'Step 1: Hold clean B-A-G-C long tones with steady breath pressure.',
      'Step 2: Learn Major, Natural Minor, and Blues/Pentatonic scales.',
      'Step 3: Master the left-thumb Octave Key transitions.',
    ],
    recommendedScaleIds: ['major', 'minor', 'mohanam', 'kalyani'],
    chords: [
      {name: 'Major Arpeggio', notes: ['C4', 'E4', 'G4', 'C5'], tipMl: 'ഒരുമിച്ച് കോർഡ് ഇല്ല, സ്വരങ്ങൾ ഒന്നിനുപുറകെ ഒന്ന് വായിക്കാം', tipEn: 'Arpeggiate chord tones C-E-G-C smoothly'},
      {name: 'Minor 7th Arpeggio', notes: ['A4', 'C5', 'E5', 'G4'], tipMl: 'ജാസ് & സിനിമാ സോലോ ഫീൽ', tipEn: 'Warm Jazz/Soul Minor 7th arpeggio'},
    ],
    rhythmPatterns: [
      {
        nameMl: 'ജാസ് സ്വിംഗ് 8th പൾസ്',
        nameEn: 'Jazz & Pop Breath Phrasing',
        bpm: 96,
        syllables: ['Doo', 'Bah', 'Doo', 'Bah', 'Doo', 'Wah', 'Doo', '·'],
        beatPadTypes: ['hihat', 'snare', 'hihat', 'kick', 'hihat', 'snare', 'kick', 'hihat'],
      },
    ],
  },
  {
    id: 'preset-sitar',
    name: 'Sitar',
    nameMl: 'സിതാർ (Sitar)',
    category: 'strings-fretted',
    timbre: 'veena',
    summaryMl: 'ഹിന്ദുസ്ഥാനി, സൂഫി സംഗീതത്തിലെ മീണ്ട് (Meend) സ്വരങ്ങളും ചികാരി താളവും വായിക്കുന്ന ശാസ്ത്രീയ വാദ്യം.',
    summaryEn: 'North Indian Hindustani classical lute famous for sympathetic tarab resonance and soulful Meend bends.',
    voiceIntroMl: 'സിതാറിൽ വലതുകൈ ചൂണ്ടുവിരലിൽ മിസ്രാബ് (Mizrab) അണിഞ്ഞ് "ദാ" (Da) താഴേക്കും "രാ" (Ra) മുകളിലേക്കും മീട്ടുക.',
    voiceIntroEn: 'Wear the wire Mizrab plectrum on your right index finger and alternate Da (inward) and Ra (outward) strokes.',
    tuningTitleMl: 'സിതാർ ട്യൂണിംഗ് (Baaaj Ma/Sa · Jodi Sa · Chikari)',
    tuningTitleEn: 'Hindustani Sitar Tuning (Sa - Pa - Chikari)',
    tuningNotes: [
      {label: 'Baj String (Ma/Sa)', noteId: 'F4'},
      {label: 'Jodi (Sa)', noteId: 'C4'},
      {label: 'Chikari (High Sa)', noteId: 'C5'},
    ],
    howToUseMl: [
      'ഇടതുകാലിന്റെ തുടയിൽ തുമ്പ (Gourd) ഉറപ്പിച്ച്, വലതുകൈത്തണ്ട തുമ്പയുടെ അരികിൽ വിശ്രമിക്കുക.',
      'ചൂണ്ടുവിരലിൽ മിസ്രാബ് ഇട്ട് "ദാ-രാ-ദാ-രാ" (Da-Ra) എന്ന ക്രമത്തിൽ പ്രധാന കമ്പി മീട്ടുക.',
      'ഇടതുകൈയിലെ ചൂണ്ടുവിരലും നടുവിരലും ഫ്രെറ്റുകളിൽ വെച്ച് കമ്പി മുകളിലേക്ക്/താഴേക്ക് വലിച്ച് മീണ്ട് (Meend) വായിക്കുക.',
    ],
    howToUseEn: [
      'Cradle the lower gourd securely inside your left foot sole while resting your right forearm near the bridge.',
      'Strike inward (Da) and outward (Ra) smoothly using the Mizrab plectrum.',
      'Bend strings laterally on the curved frets with your left index finger to glide between ragas.',
    ],
    howToLearnMl: [
      'ഘട്ടം 1: "ദാ-രാ-ദിരി" സ്ട്രോക്കുകൾ 15 മിനിറ്റ് താളത്തിൽ വായിക്കുക.',
      'ഘട്ടം 2: രാഗ യമൻ (കല്യാൺ), ഭൈരവി, ഭൂപാലി അലങ്കാരങ്ങൾ പഠിക്കുക.',
      'ഘട്ടം 3: ചികാരി (Chikari) കമ്പികൾ മീട്ടി ഝാലാ (Jhala) താളവേഗത പരിശീലിക്കുക.',
    ],
    howToLearnEn: [
      'Step 1: Practice steady Da-Ra-Diri strokes across open Sa and Chikari.',
      'Step 2: Play Raga Yaman & Bhupali Sargam alankars across main frets.',
      'Step 3: Master Jhala high-speed Chikari rhythmic patterns.',
    ],
    recommendedScaleIds: ['kalyani', 'sufi-bhairavi', 'mohanam', 'kharaharapriya'],
    chords: [
      {name: 'Chikari Drone (Sa-Sȧ)', notes: ['C4', 'C5'], tipMl: 'ഓരോ വാക്യത്തിനും ഒടുവിൽ ചികാരി കൊട്ടാൻ', tipEn: 'Classic Chikari drone punctuation'},
      {name: 'Yaman Resonance', notes: ['C4', 'E4', 'F#4', 'G4'], tipMl: 'യമൻ രാഗ Tarab കമ്പികളുടെ അനുരണനം', tipEn: 'Raga Yaman sympathetic interval set'},
    ],
    rhythmPatterns: [
      {
        nameMl: 'തീൻതാൽ ദാ-രാ-ദാ-രാ (Teentaal)',
        nameEn: 'Sitarkhani / Teentaal Mizrab Groove',
        bpm: 96,
        syllables: ['Da', '·', 'Da', 'Ra', 'Da', '·', 'Da', 'Ra'],
        beatPadTypes: ['tabla-bayan', 'hihat', 'tabla-dayan', 'snare', 'tabla-bayan', 'hihat', 'tabla-dayan', 'snare'],
      },
    ],
  },
  {
    id: 'preset-cajon',
    name: 'Cajon Box Drum',
    nameMl: 'കഹോൺ ബോക്സ് ഡ്രം (Cajon)',
    category: 'percussion-rhythm',
    timbre: 'piano',
    summaryMl: 'ഇരുന്നുകൊണ്ട് കൈകൾ കൊണ്ട് വായിക്കുന്ന അക്കൗസ്റ്റിക് ഡ്രം കിറ്റ്. ഗിറ്റാറിനും അൺപ്ലഗ്ഡ് പാട്ടുകൾക്കും ഏറ്റവും മികച്ചത്.',
    summaryEn: 'Acoustic box percussion providing crisp Kick Bass (center) and Snare Slap (top corners) for unplugged songs.',
    voiceIntroMl: 'കഹോണിന് മുകളിൽ ഇരുന്ന് കൈപ്പത്തിയുടെ നടുഭാഗം കൊണ്ട് മധ്യത്തിൽ അടിച്ചാൽ കിക്ക് (Bass) ശബ്ദവും മുകളിലെ അരികിൽ അടിച്ചാൽ സ്നേയർ (Snare) ശബ്ദവും ലഭിക്കും.',
    voiceIntroEn: 'Sit atop the Cajon: strike the center with a cupped palm for Bass Kick and tap top edges with relaxed fingers for Snare.',
    tuningTitleMl: 'ടോൺ സോണുകൾ (Bass Center · Top Snare Corners)',
    tuningTitleEn: 'Cajon Strike Zones (Center Bass & Corner Slap)',
    tuningNotes: [
      {label: 'Snare Corner', noteId: 'G4'},
      {label: 'Center Bass', noteId: 'C3'},
    ],
    howToUseMl: [
      'നടുവ് വളയാതെ കഹോണിന് മുകളിൽ ഇരിക്കുക; മുന്നിലേക്ക് ചെറുതായി ചരിഞ്ഞ് കൈകൾ താപ-പ്ലേറ്റിൽ എത്താൻ സൗകര്യമൊരുക്കുക.',
      'മധ്യഭാഗത്തു നിന്നും 5-6 ഇഞ്ച് താഴെയായി കൈപ്പത്തി ചേർത്ത് അടിക്കുമ്പോൾ ആഴമുള്ള Bass ലഭിക്കും.',
      'മുകളിലെ രണ്ട് മൂലകളിൽ (Top Corners) വിരലുകൾ അയച്ചിട്ട് അടിക്കുമ്പോൾ Snare ശബ്ദം കിട്ടും.',
    ],
    howToUseEn: [
      'Sit upright with legs straddling the box so both hands reach the upper faceplate effortlessly.',
      'Strike ~6 inches below the top edge with a flat hand for deep Kick thump.',
      'Tap the upper corners with relaxed fingers for crisp Snare cracks.',
    ],
    howToLearnMl: [
      'ഘട്ടം 1: Bass (1) - Ghost Tap - Snare (2) - Bass (3) - Snare (4) എന്ന 4/4 പാറ്റേൺ വായിക്കുക.',
      'ഘട്ടം 2: 6/8 സൂഫി / മലയാളം മെലഡി ബീറ്റ് പ്രാക്ടീസ് ചെയ്യുക.',
      'ഘട്ടം 3: ഗിറ്റാർ കോർഡുകൾക്കൊപ്പം ലൈവ് അൺപ്ലഗ്ഡ് താളം പിടിക്കുക.',
    ],
    howToLearnEn: [
      'Step 1: Lock the basic Bass-Tap-Snare 4/4 unplugged groove.',
      'Step 2: Practice 6/8 acoustic ballad and Sufi Qawwali patterns.',
      'Step 3: Add muted heel-toe ghost taps between main snare hits.',
    ],
    recommendedScaleIds: ['major', 'minor'],
    chords: [
      {name: 'Acoustic Song Root (C)', notes: ['C4', 'G4'], tipMl: 'അൺപ്ലഗ്ഡ് ഗിറ്റാറിന് ഒപ്പം വായിക്കാൻ', tipEn: 'Acoustic Jam Shruti reference'},
    ],
    rhythmPatterns: [
      {
        nameMl: 'അൺപ്ലഗ്ഡ് പോപ്പ് & ഫിലിം (4/4)',
        nameEn: 'Unplugged Song Groove (4/4)',
        bpm: 94,
        syllables: ['Bass', 'tip', 'Bass', 'tap', 'Snare', 'tip', 'Bass', 'Snare'],
        beatPadTypes: ['kick', 'hihat', 'kick', 'hihat', 'snare', 'hihat', 'kick', 'snare'],
      },
      {
        nameMl: 'മെലഡി 6/8 അക്കൗസ്റ്റിക് ബീറ്റ്',
        nameEn: 'Acoustic 6/8 Ballad Feel',
        bpm: 84,
        syllables: ['Bass', 'tip', 'tip', 'Snare', 'tip', 'Bass'],
        beatPadTypes: ['kick', 'hihat', 'hihat', 'snare', 'hihat', 'kick'],
      },
    ],
  },
];

export function buildFallbackInstrumentProfile(rawName: string): CustomInstrumentProfile {
  const clean = rawName.trim();
  const low = clean.toLowerCase();

  // Check if user searched something matching our built-in rich presets first
  const presetMatch = QUICK_ADD_INSTRUMENT_PRESETS.find(
    (p) => low.includes(p.name.toLowerCase()) || p.id.replace('preset-', '').includes(low)
  );
  if (presetMatch) return presetMatch;

  const isPercussion =
    /drum|tabla|mridangam|chenda|dhol|maddalam|thavil|ghatam|conga|bongo|cajon|timpani|kahon|marimba|percussion|ചെണ്ട|മൃദംഗം|തബല|മദ്ദളം/.test(
      low
    );
  const isFrettedStrings =
    /ukulele|guitar|mandolin|banjo|sitar|veena|oud|bass|sarod|lute|ഗിറ്റാർ|വീണ|സിതാർ/.test(low);

  const category: InstrumentCategory = isPercussion
    ? 'percussion-rhythm'
    : isFrettedStrings
      ? 'strings-fretted'
      : 'keyboard-wind-bow';

  const timbre: InstrumentTimbre = /flute|bansuri|sax|clarinet|trumpet|horn|shenai|nadaswaram/.test(low)
    ? 'flute'
    : /violin|cello|viola|sarangi|esraj|dilruba/.test(low)
      ? 'violin'
      : /harmonium|accordion|organ|melodica/.test(low)
        ? 'harmonium'
        : /veena|sitar|santoor|harp|mandolin|banjo|oud|ukulele/.test(low)
          ? 'veena'
          : isFrettedStrings
            ? 'guitar'
            : 'piano';

  return {
    id: `custom-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
    name: clean,
    nameMl: clean,
    category,
    timbre,
    summaryMl: `${clean} വാദ്യത്തിന്റെ അടിസ്ഥാന ട്യൂണിംഗ്, സ്കെയിലുകൾ, ${
      isPercussion ? 'താളക്കണക്കുകൾ (Rhythm & Tala)' : 'കോർഡുകൾ & സ്വരങ്ങൾ'
    }, പഠനരീതി എന്നിവ ക്രമത്തിൽ പഠിക്കാം.`,
    summaryEn: `Complete beginner-to-intermediate studio guide for ${clean}: setup, tuning, scales, chords & rhythm patterns.`,
    voiceIntroMl: `${clean} വാദ്യത്തിന്റെ പഠന സ്റ്റുഡിയോയിലേക്ക് സ്വാഗതം. ഈ വാദ്യം ശരിയായി പിടിക്കുന്ന വിധവും പ്രധാന സ്കെയിലുകളും താളവും നമുക്ക് പരിശീലിക്കാം.`,
    voiceIntroEn: `Welcome to the ${clean} practice lab. Start by checking your posture and tuning reference notes before practicing the scales and rhythm.`,
    tuningTitleMl: `${clean} — അടിസ്ഥാന ശ്രുതി / ട്യൂണിംഗ്`,
    tuningTitleEn: `${clean} — Reference Pitch & Tuning`,
    tuningNotes: isPercussion
      ? [
          {label: 'Center / Bass', noteId: 'C4'},
          {label: 'Sharp / Accent', noteId: 'G4'},
        ]
      : [
          {label: 'Root (Sa)', noteId: 'C4'},
          {label: 'Fifth (Pa)', noteId: 'G4'},
          {label: 'Octave (Sȧ)', noteId: 'C5'},
        ],
    howToUseMl: isPercussion
      ? [
          `${clean} സുഖപ്രദമായ ഇരിപ്പിൽ ബാലൻസ് ചെയ്ത് വയ്ക്കുക; കൈത്തണ്ട അയച്ചിടുക.`,
          'ബേസ് (Deep tone) നടുഭാഗത്തും തീവ്ര ശബ്ദം (Treble/Rim) അരികിലുമായി കൊട്ടാൻ ശീലിക്കുക.',
          'കുറഞ്ഞ വേഗതയിൽ (70–80 BPM) സ്ഥിരമായ താളബോധത്തോടെ അടിസ്ഥാന അക്ഷരങ്ങൾ വായിക്കുക.',
        ]
      : [
          `${clean} നട്ടെല്ല് നിവർത്തി പിടിക്കുക — വിരലുകൾ/ചുണ്ടുകൾ/ബോ എന്നിവയിൽ അധിക സമ്മർദ്ദം കൊടുക്കരുത്.`,
          'ആദ്യം C4 - G4 ശ്രുതി ട്യൂൺ ചെയ്ത് വ്യക്തമായ ശബ്ദം (Clean Tone) പുറപ്പെടുവിക്കാൻ പരിശീലിക്കുക.',
          'താഴെയുള്ള സ്കെയിലുകളും കോർഡുകളും പതുക്കെ ഒന്നിനുപുറകെ ഒന്നായി വായിച്ചുനോക്കുക.',
        ],
    howToUseEn: isPercussion
      ? [
          `Balance ${clean} steadily and keep both wrists relaxed to allow natural rebound.`,
          'Distinguish deep center bass strokes from sharp rim/edge strokes cleanly.',
          'Practice strokes at slow steady tempo (70-80 BPM) alongside the interactive sequencer.',
        ]
      : [
          `Hold ${clean} with relaxed posture so fingers or breath move smoothly without tension.`,
          'Verify your root tuning (C4 / G4) and focus on producing a steady, clean tone.',
          'Explore full scales and harmonic chords below step by step.',
        ],
    howToLearnMl: [
      `ഘട്ടം 1: ${clean} ശരിയായി പിടിക്കാനും അടിസ്ഥാന ശബ്ദം / ടോൺ കൃത്യമായി ഉണ്ടാക്കാനും പഠിക്കുക.`,
      'ഘട്ടം 2: സ-രി-ഗ-മ-പ-ധ-നി (Major & Mohanam) സ്കെയിലുകൾ അല്ലെങ്കിൽ 4/4, ആദിതാള പാറ്റേണുകൾ പരിശീലിക്കുക.',
      'ഘട്ടം 3: ഇഷ്ടമുള്ള മലയാളം, സൂഫി, ഹിന്ദുസ്ഥാനി അല്ലെങ്കിൽ വെസ്റ്റേൺ ഗാനങ്ങൾക്കൊപ്പം വായിക്കുക.',
    ],
    howToLearnEn: [
      `Step 1: Master proper posture, grip, and clean tone production on ${clean}.`,
      'Step 2: Drill Major, Mohanam, and Minor scales along with core chords or Tala rhythms.',
      'Step 3: Jam along with backing tracks, chord progressions, and YouTube tutorials below.',
    ],
    recommendedScaleIds: SCALES_AND_RAGAS.slice(0, 5).map((s) => s.id),
    chords: [
      {name: 'C Major', notes: ['C4', 'E4', 'G4'], tipMl: 'പ്രധാന മേജർ ട്രയാഡ് (സ-ഗ3-പ)', tipEn: 'Foundational Major triad (Sa-Ga3-Pa)'},
      {name: 'A Minor', notes: ['A4', 'C4', 'E4'], tipMl: 'വൈകാരിക മൈനർ കോർഡ്', tipEn: 'Expressive Minor triad'},
      {name: 'G Major', notes: ['G4', 'B4', 'D4'], tipMl: 'പഞ്ചമ കോർഡ് (V)', tipEn: 'Dominant V chord resolution'},
      {name: 'F Major', notes: ['F4', 'A4', 'C4'], tipMl: 'മധ്യമ കോർഡ് (IV)', tipEn: 'Subdominant IV chord'},
    ],
    rhythmPatterns: [
      {
        nameMl: '4/4 സാധാരണ താളം (Common Groove)',
        nameEn: '4/4 Foundational Groove',
        bpm: 90,
        syllables: ['Tha', '·', 'Dhi', 'Ta', 'Tha', '·', 'Dhi', 'Nam'],
        beatPadTypes: ['kick', 'hihat', 'snare', 'hihat', 'kick', 'hihat', 'snare', 'hihat'],
      },
      {
        nameMl: 'ആദിതാളം / 8-Beat Tala',
        nameEn: 'Adi Tala 8-Beat Cycle',
        bpm: 84,
        syllables: ['Dha', 'Dhi', 'Thom', 'Nam', 'Tha', 'Ka', 'Dhi', 'Mi'],
        beatPadTypes: ['tabla-bayan', 'hihat', 'tabla-dayan', 'snare', 'kick', 'snare', 'tabla-bayan', 'tabla-dayan'],
      },
    ],
  };
}
