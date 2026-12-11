export type ChordQualityKey = '' | 'm' | '7' | 'maj7' | 'm7' | 'sus4' | 'dim';

export interface ChordQualityGuide {
  quality: ChordQualityKey;
  titleEn: string;
  titleMl: string;
  feelSummaryEn: string;
  feelSummaryMl: string;
  emotionTagsEn: string[];
  emotionTagsMl: string[];
  situationsEn: string[];
  situationsMl: string[];
  songSectionsEn: string;
  songSectionsMl: string;
  carnaticConnectionEn: string;
  carnaticConnectionMl: string;
  nextChordSuggestions: {
    labelEn: string;
    labelMl: string;
    semitoneFromChordRoot: number;
    targetQuality: ChordQualityKey;
  }[];
}

export interface DegreeRoleNote {
  roleEn: string;
  roleMl: string;
  whenToUseEn: string;
  whenToUseMl: string;
}

export interface ChordSituationPreset {
  id: string;
  category: 'happy' | 'sad' | 'romantic' | 'devotional' | 'suspense' | 'groove';
  titleEn: string;
  titleMl: string;
  feelBadgeEn: string;
  feelBadgeMl: string;
  feelDetailEn: string;
  feelDetailMl: string;
  situationsEn: string[];
  situationsMl: string[];
  carnaticRagaHintEn: string;
  carnaticRagaHintMl: string;
  tempoHint: string;
  steps: {
    degreeLabel: string;
    semitoneOffset: number;
    quality: ChordQualityKey;
    whyHereEn: string;
    whyHereMl: string;
  }[];
}

export const CHORD_QUALITY_GUIDES: Record<ChordQualityKey, ChordQualityGuide> = {
  '': {
    quality: '',
    titleEn: 'Major Triad (Root · Major 3rd · 5th)',
    titleMl: 'മേജർ കോർഡ് (Major — പ്രകാശവും സന്തോഷവും)',
    feelSummaryEn:
      'Open, stable, bright, confident, and joyful. Because of the Major 3rd interval, the ear hears instant warmth and resolution.',
    feelSummaryMl:
      'വ്യക്തവും പ്രകാശപൂർണ്ണവും ആത്മവിശ്വാസവും നൽകുന്ന ശബ്ദം. മനസ്സിന് ഉണർവും സന്തോഷവും നൽകുന്ന ഏറ്റവും അടിസ്ഥാന കോർഡാണിത്.',
    emotionTagsEn: ['Happy', 'Bright', 'Confident', 'Hopeful', 'Stable Home'],
    emotionTagsMl: ['സന്തോഷം', 'ഉണർവ്', 'പ്രത്യാശ', 'ആഘോഷം', 'സ്ഥിരത'],
    situationsEn: [
      'Joyful celebration, festival songs, and uplifting morning melodies',
      'Heroic or motivational chorus lines where the story turns positive',
      'Ending a song cleanly on the home root (I) or lifting energy on IV and V',
      'Folk, acoustic pop, upbeat film songs, and bright devotional bhajans',
    ],
    situationsMl: [
      'സന്തോഷകരമായ ആഘോഷ ഗാനങ്ങൾ, ഉത്സവപ്പാട്ടുകൾ, പ്രഭാത രാഗാധിഷ്ഠിത പാട്ടുകൾ',
      'പ്രചോദനം നൽകുന്നതും വിജയം കാണിക്കുന്നതുമായ കോറസ് (Chorus) ഭാഗങ്ങൾ',
      'പാട്ട് പൂർണ്ണതയോടെ അവസാനിപ്പിക്കാനും (Home I) ഊർജ്ജം കൂട്ടാനും (IV, V)',
      'ഫോക്ക്, പോപ്പ്, അക്കൗസ്റ്റിക് ഗിറ്റാർ പാട്ടുകൾ, പ്രസാദാത്മക ഭക്തിഗാനങ്ങൾ',
    ],
    songSectionsEn: 'Best in Chorus lift, Verse home base, and Final Song Ending',
    songSectionsMl: 'പല്ലവിയിലെ തുടക്കത്തിലും കോറസ് ഭാഗങ്ങളിലും പാട്ട് അവസാനിപ്പിക്കാനും മികച്ചത്',
    carnaticConnectionEn:
      'Matches the bright stability of Shankarabharanam (Ionian), Mohanam (Pentatonic), and Kalyani melodies.',
    carnaticConnectionMl:
      'ശങ്കരാഭരണം, മോഹനം, ഹംസധ്വനി തുടങ്ങിയ പ്രസന്നമായ കർണാടക രാഗങ്ങളോട് ഏറ്റവും നന്നായി ചേരുന്നു.',
    nextChordSuggestions: [
      {labelEn: 'Lift to IV (+5)', labelMl: 'ഉയർച്ചയ്ക്ക് IV (+5)', semitoneFromChordRoot: 5, targetQuality: ''},
      {labelEn: 'Build Drive V (+7)', labelMl: 'ഡ്രൈവിന് V (+7)', semitoneFromChordRoot: 7, targetQuality: ''},
      {labelEn: 'Emotional Shift vi (+9m)', labelMl: 'വികാരത്തിന് vi (+9m)', semitoneFromChordRoot: 9, targetQuality: 'm'},
    ],
  },
  m: {
    quality: 'm',
    titleEn: 'Minor Triad (Root · Minor 3rd · 5th)',
    titleMl: 'മൈനർ കോർഡ് (Minor — വിഷാദം, ഗൗരവം & പ്രണയനൊമ്പരം)',
    feelSummaryEn:
      'Deep, reflective, tender, melancholic, or serious. Lowering the 3rd by one half-step instantly shifts sunlight into twilight emotion.',
    feelSummaryMl:
      'ആഴമുള്ള വികാരങ്ങൾ, വിരഹം, സങ്കടം, ചിന്ത, ഗൗരവമുള്ള പ്രണയം എന്നിവയെല്ലാം ഉണർത്തുന്ന ഫീൽ. മേജർ 3rd നെ അര സ്വരം താഴ്ത്തുമ്പോഴാണ് ഈ നൊമ്പരം വരുന്നത്.',
    emotionTagsEn: ['Sad', 'Nostalgic', 'Romantic Depth', 'Serious', 'Soulful'],
    emotionTagsMl: ['സങ്കടം', 'വിരഹം', 'നൊസ്റ്റാൾജിയ', 'ഗൗരവം', 'ആഴമുള്ള പ്രണയം'],
    situationsEn: [
      'Heartbreak, longing, rain/night scenes, and nostalgic memory songs',
      'Emotional Anupallavi / Bridge twist inside a bright Major song (vi chord)',
      'Serious cinematic BGM, Sufi heartbreak poetry, and introspective ballads',
      'Building emotional contrast right before returning to a bright Major chorus',
    ],
    situationsMl: [
      'വിരഹഗാനങ്ങൾ, മഴ/രാത്രി രംഗങ്ങൾ, പഴയ ഓർമ്മകൾ പറയുന്ന നൊസ്റ്റാൾജിക് പാട്ടുകൾ',
      'സന്തോഷമുള്ള മേജർ പാട്ടിനിടയിൽ പെട്ടെന്ന് ഒരു ഇമോഷണൽ ട്വിസ്റ്റ് നൽകാൻ (vi)',
      'സിനിമാറ്റിക് ഇമോഷണൽ ബിജിഎം (BGM), സൂഫി ഗസൽ, ഗൗരവമുള്ള ബല്ലാഡുകൾ',
      'കോറസിലേക്ക് പ്രവേശിക്കുന്നതിന് മുമ്പ് മനസ്സിൽ ആഴം ഉണ്ടാക്കാൻ',
    ],
    songSectionsEn: 'Best in Emotional Verses, Pre-Chorus tension, and Nostalgic Bridges',
    songSectionsMl: 'ഇമോഷണൽ പല്ലവി, അനുപല്ലവിയിലെ ട്വിസ്റ്റ്, ബ്രിഡ്ജ് ഭാഗങ്ങൾ എന്നിവയ്ക്ക് ഉത്തമം',
    carnaticConnectionEn:
      'Echoes the soulful pathos of Natabhairavi, Kharaharapriya, Keeravani, and Hindolam.',
    carnaticConnectionMl:
      'നഠഭൈരവി, കീരവാണി, ഖരഹരപ്രിയ, ഹിന്ദോളം തുടങ്ങിയ ഭാവഗംഭീര രാഗങ്ങളുടെ ഫീൽ നൽകുന്നു.',
    nextChordSuggestions: [
      {labelEn: 'Warm Relief bVI (+8 Maj)', labelMl: 'ആശ്വാസത്തിന് (+8 Maj)', semitoneFromChordRoot: 8, targetQuality: ''},
      {labelEn: 'Lift to bIII (+3 Maj)', labelMl: 'പ്രകാശത്തിന് (+3 Maj)', semitoneFromChordRoot: 3, targetQuality: ''},
      {labelEn: 'Dramatic Pull V7 (+7 7th)', labelMl: 'ക്ലൈമാക്സ് (+7 7th)', semitoneFromChordRoot: 7, targetQuality: '7'},
    ],
  },
  '7': {
    quality: '7',
    titleEn: 'Dominant 7th (1 · 3 · 5 · b7)',
    titleMl: 'ഡൊമിനന്റ് സെവന്ത് (7th — ആകാംക്ഷ, ബ്ലൂസ് & വഴിത്തിരിവ്)',
    feelSummaryEn:
      'Restless, bluesy, energetic tension that strongly pulls the listener forward. It asks a musical question that begs to resolve home.',
    feelSummaryMl:
      'അടുത്ത കോർഡിലേക്ക് ഉടൻ മാറാൻ തോന്നിപ്പിക്കുന്ന ശക്തമായ ആകാംക്ഷയും (Tension) ബ്ലൂസ് എനർജിയും ഉള്ള കോർഡ്. പാട്ടിൽ ഒരു ചോദ്യം പോലെ നിൽക്കും.',
    emotionTagsEn: ['Tension', 'Bluesy', 'Energetic Pull', 'Questioning', 'Retro'],
    emotionTagsMl: ['ആകാംക്ഷ', 'ബ്ലൂസ് ഫീൽ', 'ചടുലത', 'ട്വിസ്റ്റ്', 'റെട്രോ'],
    situationsEn: [
      'Right before returning to the main Chorus / Pallavi (V7 -> I turnaround)',
      'Blues, rock-and-roll, funk grooves, and playful retro film melodies',
      'Sufi Qawwali or folk rhythms where a strong forward push is needed',
      'Passing chord before moving to the IV chord (I -> I7 -> IV)',
    ],
    situationsMl: [
      'ചരണത്തിൽ നിന്ന് പല്ലവിയിലേക്കോ പ്രധാന കോറസിലേക്കോ തിരിച്ചു കയറുന്ന ടേൺഎറൗണ്ട് (V7 -> I)',
      'ബ്ലൂസ്, റോക്ക്, ഫങ്ക് ഗ്രൂവ്, പഴയ റെട്രോ സിനിമാ ഗാനങ്ങൾ',
      'കൈകൊട്ടി പാടുന്ന ഖവാലി, ചടുലമായ ഫാസ്റ്റ് നമ്പറുകൾ',
      'IV കോർഡിലേക്ക് മനോഹരമായി മാറുന്നതിന് തൊട്ടുമുമ്പ് (I -> I7 -> IV)',
    ],
    songSectionsEn: 'Best at End of Bridge, Pre-Chorus Climax, and Turnaround bars',
    songSectionsMl: 'ബ്രിഡ്ജിന്റെ അവസാനവും പല്ലവിയിലേക്ക് തിരിച്ചു കയറുന്ന ബാറുകളിലും',
    carnaticConnectionEn:
      'Resembles Harikambhoji and Khamas phrases that naturally highlight the N2 (b7) pull.',
    carnaticConnectionMl:
      'ഹരികാംബോജി, ഖമാസ് രാഗങ്ങളിലെ നി2 (b7) സ്വരത്തിന്റെ മനോഹരമായ ആകർഷണം നൽകുന്നു.',
    nextChordSuggestions: [
      {labelEn: 'Resolve Home (+5 Maj)', labelMl: 'ഹോം റൂട്ടിലേക്ക് (+5 Maj)', semitoneFromChordRoot: 5, targetQuality: ''},
      {labelEn: 'Minor Resolve (+5 Min)', labelMl: 'മൈനറിലേക്ക് (+5 Min)', semitoneFromChordRoot: 5, targetQuality: 'm'},
    ],
  },
  maj7: {
    quality: 'maj7',
    titleEn: 'Major 7th (1 · 3 · 5 · 7)',
    titleMl: 'മേജർ സെവന്ത് (Maj7 — പ്രണയവും സ്വപ്നതുല്യവുമായ ശാന്തി)',
    feelSummaryEn:
      'Lush, dreamy, romantic, cinematic sunset, and velvet-smooth. Adding the major 7th softens sharp edges into floating beauty.',
    feelSummaryMl:
      'വളരെ മൃദുവായ, സ്വപ്നതുല്യമായ പ്രണയവും സായാഹ്ന ശാന്തതയും നൽകുന്ന ക്ലാസി കോർഡ്. കാതുകൾക്ക് സുഖമുള്ള ഒരു ഒഴുക്ക് ഇതിലുണ്ട്.',
    emotionTagsEn: ['Dreamy', 'Romantic', 'Sunset Chill', 'Jazz Luxury', 'Gentle Peace'],
    emotionTagsMl: ['സ്വപ്നസദൃശം', 'റൊമാന്റിക്', 'ശാന്തത', 'ലോ-ഫൈ', 'മൃദുത്വം'],
    situationsEn: [
      'Soft romantic duets, acoustic love intros, and dreamy guitar fingerpicking',
      'Lo-Fi chill beats, jazz ballads, Bossa Nova, and soulful neo-soul hooks',
      'Peaceful nature scenes, monsoon romance, and gentle film background pads',
      'Sustained opening chord to immediately set a classy, warm mood',
    ],
    situationsMl: [
      'മൃദുവായ പ്രണയ ഗാനങ്ങൾ, ഫിംഗർപിക്കിംഗ് ഗിറ്റാർ ഇൻട്രോകൾ',
      'ലോ-ഫൈ (Lo-Fi) ചിൽ മ്യൂസിക്, ജാസ്, സോൾ ബല്ലാഡുകൾ',
      'മനോഹരമായ പ്രകൃതി ദൃശ്യങ്ങൾ, ശാന്തമായ മഴ-പ്രണയ ബിജിഎം',
      'പാട്ടിന്റെ തുടക്കത്തിൽ തന്നെ ശ്രോതാവിനെ ആകർഷിക്കുന്ന ഹംമിംഗ് പാഡായി',
    ],
    songSectionsEn: 'Best in Soft Intros, Romantic Verses, and Gentle Outro fades',
    songSectionsMl: 'സ്ലോ ഇൻട്രോ, പ്രണയ പല്ലവി, ശാന്തമായ എൻഡിംഗ് (Outro) എന്നിവയ്ക്ക്',
    carnaticConnectionEn:
      'Shares the sweet N3 coloration heard in Behag, Desh, and Yaman / Kalyani phrases.',
    carnaticConnectionMl:
      'ബേഹാഗ്, യമൻ/കല്യാണി രാഗങ്ങളിലെ നി3 സ്വരത്തിന്റെ മധുരമുള്ള ചന്തം ഇതിൽ അനുഭവപ്പെടും.',
    nextChordSuggestions: [
      {labelEn: 'Dreamy IVmaj7 (+5)', labelMl: 'മൃദുവായ IVmaj7 (+5)', semitoneFromChordRoot: 5, targetQuality: 'maj7'},
      {labelEn: 'Smooth vi7 (+9 m7)', labelMl: 'ഒഴുക്കിന് vi7 (+9 m7)', semitoneFromChordRoot: 9, targetQuality: 'm7'},
      {labelEn: 'Jazz ii7 (+2 m7)', labelMl: 'ജാസ് ടച്ച് ii7 (+2 m7)', semitoneFromChordRoot: 2, targetQuality: 'm7'},
    ],
  },
  m7: {
    quality: 'm7',
    titleEn: 'Minor 7th (1 · b3 · 5 · b7)',
    titleMl: 'മൈനർ സെവന്ത് (m7 — സോൾഫുൾ, സുഖമുള്ള ചിന്ത & റെയ്ൻ വൈബ്)',
    feelSummaryEn:
      'Bittersweet, silky, warm melancholy without harshness. Softer and hipper than a plain minor triad.',
    feelSummaryMl:
      'കടുത്ത സങ്കടത്തിനേക്കാൾ മനസ്സിന് സുഖമുള്ളൊരു വിഷാദവും പ്രണയ ഭാവവും നൽകുന്ന കോർഡ്. വളരെ സ്മൂത്തായ ഒഴുക്കാണ് ഇതിന്റെ പ്രത്യേകത.',
    emotionTagsEn: ['Smooth Sadness', 'Rainy Chill', 'Soulful', 'Cool', 'Bittersweet'],
    emotionTagsMl: ['സുഖമുള്ള വിഷാദം', 'മഴ വൈബ്', 'സോൾഫുൾ', 'സ്മൂത്ത്', 'ക്ലാസി'],
    situationsEn: [
      'Late-night acoustic covers, R&B/Soul, and modern Malayalam indie melodies',
      'Smooth transition chord (ii7 -> V7 -> Imaj7) in film & jazz harmony',
      'Rainy evening reflection scenes where pure sadness feels too heavy',
      'Easy 1-finger or jazz rhythm strumming without harsh edges',
    ],
    situationsMl: [
      'രാത്രികാല അക്കൗസ്റ്റിക് പാട്ടുകൾ, ആധുനിക ഇൻഡി മെലഡികൾ, R&B/Soul',
      'മനോഹരമായ കോർഡ് പ്രോഗ്രഷനിൽ പാലമായി (ii7 -> V7 -> Imaj7)',
      'അമിത കരച്ചിലില്ലാത്ത, ആഴമുള്ള പ്രണയമോ ചിന്തയോ കാണിക്കുന്ന രംഗങ്ങൾ',
      'പിയാനോയിലും ഗിറ്റാറിലും വളരെ സ്മൂത്തായ ബാക്ക്ഗ്രൗണ്ട് നൽകാൻ',
    ],
    songSectionsEn: 'Best in Indie Verses, Pre-Chorus smooth connectors, and Chill Grooves',
    songSectionsMl: 'മെലഡി പല്ലവി, പ്രീ-കോറസ് കണക്ഷൻ, ചിൽ ഗ്രൂവുകൾ എന്നിവയ്ക്ക്',
    carnaticConnectionEn:
      'Connects smoothly with Kharaharapriya, Kafi, and Darbari/Abheri sweetness.',
    carnaticConnectionMl:
      'ആഭേരി, ഖരഹരപ്രിയ, കാഫി തുടങ്ങിയ രാഗങ്ങളുടെ മാധുര്യവും ഗാംഭീര്യവും നൽകുന്നു.',
    nextChordSuggestions: [
      {labelEn: 'Smooth V7 (+5 7th)', labelMl: 'ഒഴുക്കിന് V7 (+5 7th)', semitoneFromChordRoot: 5, targetQuality: '7'},
      {labelEn: 'Lift to IVmaj7 (+5)', labelMl: 'ഉണർവിന് (+5 Maj7)', semitoneFromChordRoot: 5, targetQuality: 'maj7'},
      {labelEn: 'Down to Root (-2 Maj7)', labelMl: 'റൂട്ടിലേക്ക് (-2 Maj7)', semitoneFromChordRoot: 10, targetQuality: 'maj7'},
    ],
  },
  sus4: {
    quality: 'sus4',
    titleEn: 'Suspended 4th (1 · 4 · 5 — No 3rd)',
    titleMl: 'സസ്പെൻഡഡ് 4 (Sus4 — കാത്തിരിപ്പ്, ഭക്തി & ആകാശവിശാലത)',
    feelSummaryEn:
      'Floating, open, neutral, and full of anticipation. Replacing the 3rd with the 4th creates an airy longing that sounds gorgeous when resolved back to Major.',
    feelSummaryMl:
      'മേജറോ മൈനറോ എന്ന് ഉറപ്പിക്കാതെ വായുവിൽ തങ്ങിനിൽക്കുന്ന ഒരു കാത്തിരിപ്പ്. ഇതിന് ശേഷം സാധാരണ മേജർ കോർഡിലേക്ക് മടങ്ങുമ്പോൾ വലിയ ഭംഗിയാണ്.',
    emotionTagsEn: ['Anticipation', 'Devotional', 'Airy Space', 'Epic Hold', 'Yearning'],
    emotionTagsMl: ['കാത്തിരിപ്പ്', 'ഭക്തി', 'വിശാലത', 'സമാധാനം', 'ക്ലൈമാക്സ് ഹോൾഡ്'],
    situationsEn: [
      'Devotional prayers, worship choruses, and peaceful temple/ambient intros',
      'Holding tension before dropping into a big Chorus (e.g. Dsus4 -> D)',
      'Ornamental guitar strumming (switching back and forth between Major & Sus4)',
      'Emotional climax pause where singers hold a long sustained high note',
    ],
    situationsMl: [
      'ഭക്തിഗാനങ്ങൾ, പ്രാർത്ഥനാ ഗാനങ്ങൾ, ശാന്തമായ ആംബിയന്റ് ഇൻട്രോകൾ',
      'വലിയൊരു കോറസ് തുടങ്ങുന്നതിന് തൊട്ടുമുമ്പുള്ള കാത്തിരിപ്പ് (Dsus4 -> D)',
      'ഗിറ്റാർ സ്ട്രമ്മിംഗിനിടയിൽ വെറൈറ്റി അലങ്കാരത്തിനായി (Major <-> Sus4)',
      'ഗായകൻ ഒരു നീട്ടിയ സ്വരം പിടിച്ചു നിർത്തുന്ന ക്ലൈമാക്സ് ഭാഗങ്ങളിൽ',
    ],
    songSectionsEn: 'Best in Pre-Chorus Pauses, Sustains, and Ornamenting Static Major Bars',
    songSectionsMl: 'നീട്ടിയ സ്വരങ്ങൾക്കും, പ്രീ-കോറസ് കാത്തിരിപ്പിനും, ഇൻട്രോയ്ക്കും ഉത്തമം',
    carnaticConnectionEn:
      'Built purely from Sa - Ma1 - Pa, the most sacred consonance in Indian classical drones.',
    carnaticConnectionMl:
      'സ - മ1 - പ എന്ന ശുദ്ധമായ തംബുരു സ്വരസഞ്ചയത്തിന് സമാനമായ ഭക്തിഭാവം ഇതിനുണ്ട്.',
    nextChordSuggestions: [
      {labelEn: 'Resolve to Major (0)', labelMl: 'മേജറിലേക്ക് തിരിക്കൂ (0)', semitoneFromChordRoot: 0, targetQuality: ''},
      {labelEn: 'Resolve to Minor (0m)', labelMl: 'മൈനറിലേക്ക് (0m)', semitoneFromChordRoot: 0, targetQuality: 'm'},
      {labelEn: 'Lift to V (+7)', labelMl: 'V കോർഡിലേക്ക് (+7)', semitoneFromChordRoot: 7, targetQuality: ''},
    ],
  },
  dim: {
    quality: 'dim',
    titleEn: 'Diminished (1 · b3 · b5)',
    titleMl: 'ഡിമിനിഷ്ഡ് കോർഡ് (Dim — സസ്‌പെൻസ്, ത്രില്ലർ & നാടകീയത)',
    feelSummaryEn:
      'Tense, dark, mysterious, and unstable. Both the 3rd and 5th are flattened, creating sharp suspense that wants immediate dramatic movement.',
    feelSummaryMl:
      'അസ്വസ്ഥതയും ഭയവും സസ്‌പെൻസും നിറഞ്ഞ നാടകീയ ശബ്ദം. സിനിമയിലെ ത്രില്ലർ രംഗങ്ങളിലും, പ്രതീക്ഷിക്കാത്ത ട്വിസ്റ്റുകളിലും ഇത് ഉപയോഗിക്കുന്നു.',
    emotionTagsEn: ['Suspense', 'Thriller', 'Dark Mystery', 'Dramatic Twist', 'Tension'],
    emotionTagsMl: ['സസ്‌പെൻസ്', 'ത്രില്ലർ', 'നിഗൂഢത', 'നാടകീയത', 'ഭയം / ട്വിസ്റ്റ്'],
    situationsEn: [
      'Thriller, horror, detective, or sudden dramatic plot twist in BGM',
      'Quick chromatic passing chord connecting two scale chords (e.g. C -> C#dim -> Dm)',
      'High-drama tragic climax right before resolving a half-step up',
      'Classical orchestral tension and cinematic film score stabs',
    ],
    situationsMl: [
      'സിനിമാ ബിജിഎമ്മിലെ ത്രില്ലർ, സസ്‌പെൻസ്, നിഗൂഢത നിറഞ്ഞ രംഗങ്ങൾ',
      'രണ്ട് കോർഡുകളെ കൂട്ടിച്ചേർക്കാൻ പെട്ടെന്ന് തൊട്ടുപോകുന്ന പാസിംഗ് കോർഡായി (C -> C#dim -> Dm)',
      'ദുരന്തമോ വലിയ ഞെട്ടലോ കാണിക്കുന്ന നാടകീയ ക്ലൈമാക്സുകളിൽ',
      'അര സ്വരം മുകളിലുള്ള അടുത്ത കോർഡിലേക്ക് ശക്തമായി കയറുന്നതിന് മുമ്പ്',
    ],
    songSectionsEn: 'Best as 1-beat Passing Chord, Thriller BGM, and Dramatic Bridge Turn',
    songSectionsMl: 'പാസിംഗ് കോർഡ് ആയും ത്രില്ലർ BGM ആയും നാടകീയ വഴിത്തിരിവിലും',
    carnaticConnectionEn:
      'Evokes the intense dramatic tension of Todi, Subhapantuvarali, and Pantuvarali gamakas.',
    carnaticConnectionMl:
      'ശുഭപന്തുവരാളി, തോടി, പന്തുവരാളി രാഗങ്ങളിലെ തീവ്രമായ ഗാംഭീര്യത്തോട് അടുത്തുനിൽക്കുന്നു.',
    nextChordSuggestions: [
      {labelEn: 'Half-Step Up (+1 Maj)', labelMl: 'അര സ്വരം മുകളിലേക്ക് (+1)', semitoneFromChordRoot: 1, targetQuality: ''},
      {labelEn: 'Resolve Minor (+1 Min)', labelMl: 'മൈനറിലേക്ക് (+1 Min)', semitoneFromChordRoot: 1, targetQuality: 'm'},
      {labelEn: 'Turn to Dom7 (+8 7th)', labelMl: 'V7 ലേക്ക് (+8 7th)', semitoneFromChordRoot: 8, targetQuality: '7'},
    ],
  },
};

export const DEGREE_ROLE_NOTES: Record<string, DegreeRoleNote> = {
  I: {
    roleEn: 'Tonic Home (Sa / 1st)',
    roleMl: 'പ്രധാന വീട് / ഹോം കോർഡ് (I - സാ)',
    whenToUseEn: 'Use to start safely, ground the melody, and end the song with complete satisfaction.',
    whenToUseMl: 'പാട്ട് തുടങ്ങാനും അവസാനിപ്പിക്കാനും ശ്രോതാവിന് "ഇതാണ് ശരിയായ താവളം" എന്ന ഫീൽ നൽകാനും ഉപയോഗിക്കുന്നു.',
  },
  i: {
    roleEn: 'Minor Tonic Home (1st)',
    roleMl: 'മൈനർ ഹോം കോർഡ് (i - സാ)',
    whenToUseEn: 'Main resting home for sad, intense, Sufi, or dramatic minor-key songs.',
    whenToUseMl: 'സങ്കടവും ഗൗരവവും സൂഫി ഭാവവുമുള്ള മൈനർ പാട്ടുകളുടെ പ്രധാന അടിസ്ഥാന താവളം.',
  },
  ii: {
    roleEn: 'Supertonic (2nd Minor)',
    roleMl: 'സെക്കൻഡ് മൈനർ (ii - റി)',
    whenToUseEn: 'Creates gentle questioning longing before pushing into the V chord (ii -> V -> I).',
    whenToUseMl: 'മനോഹരമായ ഒരു ചോദ്യം പോലെ വന്ന് V കോർഡിലേക്ക് നയിക്കാൻ (ii -> V -> I) വളരെ നല്ലതാണ്.',
  },
  III: {
    roleEn: 'Relative Major Lift (3rd)',
    roleMl: 'പ്രകാശത്തിലേക്കുള്ള ഉയർച്ച (bIII)',
    whenToUseEn: 'In minor songs, jumping to III brings an instant ray of hope and emotional relief.',
    whenToUseMl: 'സങ്കടകരമായ മൈനർ പാട്ടിൽ പെട്ടെന്ന് പ്രത്യാശയുടെയും ആശ്വാസത്തിന്റെയും വെളിച്ചം കൊണ്ടുവരുന്നു.',
  },
  iii: {
    roleEn: 'Mediant Bridge (3rd Minor)',
    roleMl: 'മീഡിയന്റ് മൈനർ (iii - ഗ)',
    whenToUseEn: 'Dreamy, bittersweet bridge color between I and IV (very common in romantic ballads).',
    whenToUseMl: 'I-നും IV-നും ഇടയിൽ വളരെ മൃദുവായ ഒരു സ്വപ്നഭാവവും പ്രണയ സ്പർശവും നൽകാൻ.',
  },
  IV: {
    roleEn: 'Subdominant Lift (4th Major)',
    roleMl: 'സബ്-ഡൊമിനന്റ് ലിഫ്റ്റ് (IV - മ)',
    whenToUseEn: 'Opens up the song emotionally—feels like stepping outdoors into fresh air, great for Chorus & Pre-Chorus.',
    whenToUseMl: 'പാട്ടിനെ തുറന്ന ആകാശത്തേക്ക് ഉയർത്തുന്ന ഫീൽ. ചരണത്തിലേക്കും പ്രീ-കോറസിലേക്കും പ്രവേശിക്കാൻ ഏറ്റവും മികച്ചത്.',
  },
  iv: {
    roleEn: 'Subdominant Minor (4th Minor)',
    roleMl: 'മൈനർ സബ്-ഡൊമിനന്റ് (iv - മ)',
    whenToUseEn: 'Deepens emotion or heartbreak dramatically (especially borrowed into Major songs: IV -> iv -> I).',
    whenToUseMl: 'വലിയൊരു നൊമ്പരമോ വിരഹമോ കാണിക്കാൻ (IV-ൽ നിന്ന് iv-ലേക്ക് മാറുന്നത് സിനിമാ പാട്ടുകളിലെ സൂപ്പർ ട്രിക്കാണ്).',
  },
  V: {
    roleEn: 'Dominant Climax (5th Major)',
    roleMl: 'ഡൊമിനന്റ് ക്ലൈമാക്സ് (V - പ)',
    whenToUseEn: 'Highest energy & drive in the scale—pushes excitedly back home to I.',
    whenToUseMl: 'പാട്ടിലെ ഏറ്റവും ഉയർന്ന ആകാംക്ഷയും ഡ്രൈവും! ഇത് വായിച്ചാൽ തിരിച്ച് ഹോം (I) കോർഡിലേക്ക് പോകാൻ മനസ്സ് കൊതിക്കും.',
  },
  vi: {
    roleEn: 'Relative Minor Heart (6th)',
    roleMl: 'ഇമോഷണൽ റിലേറ്റീവ് മൈനർ (vi - ധ)',
    whenToUseEn: 'Adds instant human emotion, softness, or heartfelt nostalgia to any Major key song.',
    whenToUseMl: 'ഒരു മേജർ പാട്ടിൽ ഹൃദയസ്പർശിയായ സൗന്ദര്യവും ചെറിയൊരു നൊമ്പരവും ചേർക്കാൻ ഏറ്റവും ഉപയോഗിക്കുന്ന കോർഡ്.',
  },
  VI: {
    roleEn: 'Epic Minor-Key VI (bVI Major)',
    roleMl: 'സിനിമാറ്റിക് bVI മേജർ',
    whenToUseEn: 'Huge heroic/cinematic emotional lift inside minor-key songs.',
    whenToUseMl: 'മൈനർ പാട്ടുകളിൽ പെട്ടെന്ന് വലിയൊരു സിനിമാറ്റിക് ഗാംഭീര്യം നൽകുന്നു.',
  },
  'vii°': {
    roleEn: 'Leading-Tone Diminished (7th)',
    roleMl: 'ലീഡിംഗ് ഡിമിനിഷ്ഡ് (vii° - നി)',
    whenToUseEn: 'Sharp tension that immediately climbs half-step into the Root (I) or turns into V7.',
    whenToUseMl: 'വലിയ ആകാംക്ഷയോടെ തൊട്ടടുത്ത ഹോം റൂട്ടിലേക്ക് (I) ചാടാൻ തയ്യാറായി നിൽക്കുന്ന കോർഡ്.',
  },
};

export const CHORD_SITUATION_PRESETS: ChordSituationPreset[] = [
  {
    id: 'sit-happy-bright',
    category: 'happy',
    titleEn: 'Joyful, Festival & Bright Morning',
    titleMl: 'സന്തോഷം, ആഘോഷം & പ്രഭാത ഉണർവ്',
    feelBadgeEn: 'Bright · Positive · Energetic',
    feelBadgeMl: 'പ്രസാദം · ആഘോഷം · പോസിറ്റീവ്',
    feelDetailEn:
      'Pure Major triads (I - IV - V - I) create sunshine, open energy, and celebratory confidence with zero darkness.',
    feelDetailMl:
      'ശുദ്ധമായ മേജർ കോർഡുകൾ മാത്രം (I - IV - V - I) മനസ്സിന് വലിയ പ്രസാദവും ആഘോഷത്തിന്റെ ഉത്സാഹവും നൽകുന്നു.',
    situationsEn: [
      'Wedding, festival, or celebratory dance choruses',
      'Cheerful travel / friendship songs and children rhymes',
      'Bright morning prayers and positive anthem endings',
    ],
    situationsMl: [
      'ഉത്സവ ഗാനങ്ങൾ, കല്യാണപ്പാട്ടുകൾ, സന്തോഷകരമായ ഡാൻസ് നമ്പറുകൾ',
      'യാത്രാ ഗാനങ്ങൾ, സൗഹൃദ ഗാനങ്ങൾ, ഉല്ലാസഭരിതമായ പല്ലവികൾ',
      'ശുഭപ്രതീക്ഷ നൽകുന്ന ക്ലൈമാക്സ് & പോസിറ്റീവ് എൻഡിംഗ്',
    ],
    carnaticRagaHintEn: 'Shankarabharanam / Mohanam / Hamsadhwani feel',
    carnaticRagaHintMl: 'ശങ്കരാഭരണം / മോഹനം / ഹംസധ്വനി ഭാവം',
    tempoHint: '105–128 BPM (4/4 or Adi Tala)',
    steps: [
      {degreeLabel: 'I', semitoneOffset: 0, quality: '', whyHereEn: 'Stable joyful home', whyHereMl: 'സന്തോഷത്തിന്റെ തുടക്കം'},
      {degreeLabel: 'IV', semitoneOffset: 5, quality: '', whyHereEn: 'Bright emotional lift', whyHereMl: 'ഉയർച്ചയും തുറന്ന ഫീലും'},
      {degreeLabel: 'V', semitoneOffset: 7, quality: '', whyHereEn: 'Peak happy momentum', whyHereMl: 'ആവേശവും ഡ്രൈവും'},
      {degreeLabel: 'I', semitoneOffset: 0, quality: '', whyHereEn: 'Satisfying home finish', whyHereMl: 'പൂർണ്ണ സന്തോഷത്തോടെ മടക്കം'},
    ],
  },
  {
    id: 'sit-heartbreak-sad',
    category: 'sad',
    titleEn: 'Heartbreak, Separation & Rainy Tears',
    titleMl: 'വിരഹം, സങ്കടം & വേദന (Heartbreak)',
    feelBadgeEn: 'Sad · Vulnerable · Deep Pathos',
    feelBadgeMl: 'വിരഹം · വേദന · ആഴമുള്ള നൊമ്പരം',
    feelDetailEn:
      'Minor tonic paired with the cinematic bVI and bVII creates heavy emotional longing and unforgettable film-style pathos.',
    feelDetailMl:
      'മൈനർ ടോണിക്കും bVI, bVII കോർഡുകളും ചേരുമ്പോൾ ഹൃദയത്തിൽ തട്ടുന്ന വിരഹവും മഴയുടെ തണുപ്പും നിറഞ്ഞ വിഷാദ ഭാവം ലഭിക്കും.',
    situationsEn: [
      'Separation scenes, broken heart verses, and rainy night montages',
      'Emotional climax in Malayalam sad film melodies',
      'Slow guitar arpeggios or sustained piano ballads',
    ],
    situationsMl: [
      'പ്രണയ നഷ്ടം, വിരഹം, ഒറ്റപ്പെടൽ കാണിക്കുന്ന ഗാനങ്ങൾ',
      'മലയാളം മെലഡികളിലെ ഹൃദയഭേദകമായ ചരണവും വികാരഭരിത രംഗങ്ങളും',
      'സ്ലോ പിയാനോ അല്ലെങ്കിൽ ഗിറ്റാർ ആർപെജിയോ പാട്ടുകൾ',
    ],
    carnaticRagaHintEn: 'Natabhairavi / Keeravani / Shivaranjani feel',
    carnaticRagaHintMl: 'നഠഭൈരവി / കീരവാണി / ശിവരഞ്ജിനി ഭാവം',
    tempoHint: '64–82 BPM (3/4 Waltz or 6/8)',
    steps: [
      {degreeLabel: 'i', semitoneOffset: 0, quality: 'm', whyHereEn: 'Deep sorrow base', whyHereMl: 'വിഷാദത്തിന്റെ അടിസ്ഥാനം'},
      {degreeLabel: 'bVI', semitoneOffset: 8, quality: '', whyHereEn: 'Cinematic tragic sigh', whyHereMl: 'നെടുവീർപ്പിന്റെ ആഴം'},
      {degreeLabel: 'bIII', semitoneOffset: 3, quality: '', whyHereEn: 'Brief memory of warmth', whyHereMl: 'പഴയ നല്ല ഓർമ്മകൾ'},
      {degreeLabel: 'V7', semitoneOffset: 7, quality: '7', whyHereEn: 'Cry back to minor home', whyHereMl: 'വീണ്ടും വേദനയിലേക്ക് മടക്കം'},
    ],
  },
  {
    id: 'sit-romantic-dreamy',
    category: 'romantic',
    titleEn: 'Soft Romance, Sunset & Dreamy Love',
    titleMl: 'മൃദു പ്രണയം, സായാഹ്നം & സ്വപ്നഭാവം',
    feelBadgeEn: 'Romantic · Velvet · Nostalgic Glow',
    feelBadgeMl: 'പ്രണയം · മൃദുത്വം · സ്വപ്നതുല്യം',
    feelDetailEn:
      'Major 7th and Minor 7th chords remove sharp tension, enveloping the vocal in a warm, dreamy, cinematic hug.',
    feelDetailMl:
      'Maj7, m7 കോർഡുകൾ പരുക്കൻ ശബ്ദങ്ങളില്ലാതെ വളരെ മാധുര്യമുള്ള, കാറ്റുപോലെ ഒഴുകുന്ന പ്രണയഭാവം സൃഷ്ടിക്കുന്നു.',
    situationsEn: [
      'Romantic duets, first love glances, and dreamy coastal/sunset scenes',
      'Acoustic fingerpicking intros and jazz-tinged melody verses',
      'Soothing lullabies and late-evening chill BGM',
    ],
    situationsMl: [
      'പ്രണയ യുഗ്മഗാനങ്ങൾ, ആദ്യപ്രണയ രംഗങ്ങൾ, സായാഹ്ന കാഴ്ചകൾ',
      'മനോഹരമായ ഫിംഗർപിക്കിംഗ് ഇൻട്രോയും മൃദു പല്ലവികളും',
      'താരാട്ടുപാട്ടുകൾ, ശാന്തമായ രാത്രി ലോ-ഫൈ & ജാസ് മെലഡികൾ',
    ],
    carnaticRagaHintEn: 'Kalyani / Behag / Desh romantic sweetness',
    carnaticRagaHintMl: 'കല്യാണി / ബേഹാഗ് / ദേശ് രാഗ മാധുര്യം',
    tempoHint: '76–94 BPM (4/4 Soft Groove)',
    steps: [
      {degreeLabel: 'Imaj7', semitoneOffset: 0, quality: 'maj7', whyHereEn: 'Warm velvet opening', whyHereMl: 'മൃദു പ്രണയ തുടക്കം'},
      {degreeLabel: 'vim7', semitoneOffset: 9, quality: 'm7', whyHereEn: 'Intimate tender heart', whyHereMl: 'ഹൃദയസ്പർശിയായ അടുപ്പം'},
      {degreeLabel: 'iim7', semitoneOffset: 2, quality: 'm7', whyHereEn: 'Gentle swaying motion', whyHereMl: 'ഒഴുകുന്ന താളഭാവം'},
      {degreeLabel: 'V7', semitoneOffset: 7, quality: '7', whyHereEn: 'Sweet kiss back to I', whyHereMl: 'മധുരമായ തിരിച്ചു കയറ്റം'},
    ],
  },
  {
    id: 'sit-devotional-peace',
    category: 'devotional',
    titleEn: 'Devotional, Prayer & Climax Anticipation',
    titleMl: 'ഭക്തി, പ്രാർത്ഥന & ക്ലൈമാക്സ് കാത്തിരിപ്പ്',
    feelBadgeEn: 'Sacred · Peaceful · Anticipation',
    feelBadgeMl: 'ഭക്തി · ശാന്തി · കാത്തിരിപ്പ്',
    feelDetailEn:
      'Suspended (Sus4) chords pause time with pure Sa-Ma-Pa openness before resolving gracefully into bright Major peace.',
    feelDetailMl:
      'Sus4 കോർഡുകൾ സ-മ-പ പോലെ ശുദ്ധമായ ആത്മീയ അന്തരീക്ഷവും, വലിയൊരു കോറസിന് മുമ്പുള്ള പ്രതീക്ഷയും നൽകുന്നു.',
    situationsEn: [
      'Temple morning prayers, spiritual hymns, and meditative intros',
      'Holding a sustained vocal alapana or high note before the beat drops',
      'Creating peaceful space in ambient keyboard pads',
    ],
    situationsMl: [
      'ഭക്തിഗാനങ്ങൾ, പ്രാർത്ഥനകൾ, ധ്യാനാത്മകമായ ഇൻട്രോ പാഡുകൾ',
      'ആലാപനമോ നീട്ടിയ സ്വരമോ പിടിച്ച ശേഷം താളം തുടങ്ങുന്ന ഇടം',
      'മനസ്സിന് സ്വസ്ഥതയും പ്രതീക്ഷയും നൽകുന്ന ബ്രിഡ്ജ് ഭാഗം',
    ],
    carnaticRagaHintEn: 'Tanpura Sa-Ma-Pa / Madhyamavati / Anandabhairavi',
    carnaticRagaHintMl: 'മധ്യമാവതി / ആനന്ദഭൈരവി / തംബുരു സ-മ-പ ഭാവം',
    tempoHint: '68–90 BPM (Adi / Free Alap)',
    steps: [
      {degreeLabel: 'Isus4', semitoneOffset: 0, quality: 'sus4', whyHereEn: 'Sacred open pause', whyHereMl: 'ധ്യാനാത്മക കാത്തിരിപ്പ്'},
      {degreeLabel: 'I', semitoneOffset: 0, quality: '', whyHereEn: 'Peaceful blessing resolve', whyHereMl: 'ശാന്തമായ സമാധാനം'},
      {degreeLabel: 'IV', semitoneOffset: 5, quality: '', whyHereEn: 'Soaring devotion lift', whyHereMl: 'ഭക്തിയുടെ ഉയർച്ച'},
      {degreeLabel: 'Vsus4', semitoneOffset: 7, quality: 'sus4', whyHereEn: 'Holding climax prayer', whyHereMl: 'ക്ലൈമാക്സ് പ്രാർത്ഥന'},
    ],
  },
  {
    id: 'sit-emotional-anthem',
    category: 'romantic',
    titleEn: 'Emotional Anthem & Hopeful Tearjerker (vi-IV-I-V)',
    titleMl: 'ഹൃദയസ്പർശിയായ ഹിറ്റ് മെലഡി & പ്രചോദനം',
    feelBadgeEn: 'Bittersweet · Epic · Inspiring',
    feelBadgeMl: 'വികാരഭരിതം · പ്രചോദനം · ഹിറ്റ് ഫോർമുല',
    feelDetailEn:
      'Starting on the relative minor (vi) and climbing through IV and I creates a deeply moving journey from struggle into hope.',
    feelDetailMl:
      'വികാരത്തോടെ (vi) തുടങ്ങി പ്രത്യാശയിലേക്കും (I) കരുത്തിലേക്കും (V) ഉയരുന്ന ലോകമെമ്പാടും ഏറ്റവും വിജയിച്ച ഹിറ്റ് കോർഡ് ശൈലി.',
    situationsEn: [
      'Emotional climax songs where pain turns into strength',
      'Memorable Anupallavi and power chorus progressions',
      'Unplugged acoustic sing-alongs and modern cinema ballads',
    ],
    situationsMl: [
      'വേദനയിൽ നിന്ന് ആത്മവിശ്വാസത്തിലേക്ക് ഉയരുന്ന സിനിമാ ഗാനങ്ങൾ',
      'ഏത് ഗായകനും എളുപ്പത്തിൽ പാടി ഫലിപ്പിക്കാവുന്ന ഹിറ്റ് പ്രോഗ്രഷൻ',
      'അൺപ്ലഗ്ഡ് ഗിറ്റാർ & പിയാനോ സ്റ്റേജ് പെർഫോമൻസുകൾ',
    ],
    carnaticRagaHintEn: 'Kharaharapriya / Shankarabharanam blend',
    carnaticRagaHintMl: 'ഖരഹരപ്രിയയും ശങ്കരാഭരണവും ചേരുന്ന ഭാവം',
    tempoHint: '84–108 BPM (4/4 Ballad)',
    steps: [
      {degreeLabel: 'vi', semitoneOffset: 9, quality: 'm', whyHereEn: 'Touch the heart first', whyHereMl: 'ഹൃദയസ്പർശി തുടക്കം'},
      {degreeLabel: 'IV', semitoneOffset: 5, quality: '', whyHereEn: 'Open horizon lifts up', whyHereMl: 'പ്രതീക്ഷയുടെ വെളിച്ചം'},
      {degreeLabel: 'I', semitoneOffset: 0, quality: '', whyHereEn: 'Clear strength arrives', whyHereMl: 'വ്യക്തമായ ശക്തി'},
      {degreeLabel: 'V', semitoneOffset: 7, quality: '', whyHereEn: 'Drives into next line', whyHereMl: 'അടുത്ത വരിയിലേക്കുള്ള ആവേശം'},
    ],
  },
  {
    id: 'sit-suspense-thriller',
    category: 'suspense',
    titleEn: 'Suspense, Mystery & Thriller Twist',
    titleMl: 'സസ്‌പെൻസ്, ത്രില്ലർ & നിഗൂഢത',
    feelBadgeEn: 'Dark · Tense · Dramatic',
    feelBadgeMl: 'സസ്‌പെൻസ് · ത്രില്ലർ · നാടകീയത',
    feelDetailEn:
      'Combining Minor home with Diminished tension and a half-step/Dom7 twist sparks instant edge-of-the-seat mystery.',
    feelDetailMl:
      'മൈനർ കോർഡും ഡിമിനിഷ്ഡ് കോർഡും V7-ഉം ചേരുമ്പോൾ ആകാംക്ഷയും നിഗൂഢതയും നിറഞ്ഞ സിനിമാ ത്രില്ലർ അന്തരീക്ഷം ലഭിക്കും.',
    situationsEn: [
      'Detective / suspense background scores and dark mysterious scenes',
      'Dramatic turning points in stage plays or orchestral arrangements',
      'Passing diminished chords to shock the listener smoothly',
    ],
    situationsMl: [
      'ത്രില്ലർ സിനിമകളിലെ സസ്‌പെൻസ്, അന്വേഷണ, ഭയ രംഗങ്ങൾ (BGM)',
      'നാടകീയമായ കഥാ വഴിത്തിരിവുകൾ കാണിക്കാൻ',
      'അടുത്ത കോർഡിലേക്ക് പെട്ടെന്ന് ഷോക്ക് പോലെ മാറുന്ന പാസിംഗ് കോർഡ്',
    ],
    carnaticRagaHintEn: 'Subhapantuvarali / Todi / Simhendramadhyamam',
    carnaticRagaHintMl: 'ശുഭപന്തുവരാളി / തോടി / സിംഹേന്ദ്രമധ്യമം ഭാവം',
    tempoHint: '72–96 BPM (Sharp Staccato / Tremolo)',
    steps: [
      {degreeLabel: 'i', semitoneOffset: 0, quality: 'm', whyHereEn: 'Dark mysterious shadow', whyHereMl: 'നിഗൂഢമായ നിഴൽ'},
      {degreeLabel: 'bVI', semitoneOffset: 8, quality: '', whyHereEn: 'Ominous heavy step', whyHereMl: 'ഭയപ്പെടുത്തുന്ന ഗൗരവം'},
      {degreeLabel: 'vii°', semitoneOffset: 11, quality: 'dim', whyHereEn: 'Sharp thriller spike', whyHereMl: 'പെട്ടെന്നുള്ള സസ്‌പെൻസ് ട്വിസ്റ്റ്'},
      {degreeLabel: 'V7', semitoneOffset: 7, quality: '7', whyHereEn: 'Unresolved cliffhanger', whyHereMl: 'ആകാംക്ഷ നിറഞ്ഞ ക്ലൈമാക്സ്'},
    ],
  },
  {
    id: 'sit-sufi-andalusian',
    category: 'groove',
    titleEn: 'Sufi Qawwali, Ghazal & Andalusian Passion',
    titleMl: 'സൂഫി, ഖവാലി & ഗസൽ ഭാവം (Andalusian)',
    feelBadgeEn: 'Mystical · Soulful · Passionate',
    feelBadgeMl: 'സൂഫി · ആത്മീയ തീവ്രത · ഗസൽ',
    feelDetailEn:
      'Stepping gracefully down (i -> bVII -> bVI -> V7) creates the timeless hypnotic pull heard in Sufi Qawwalis, Ghazals, and Spanish flamenco.',
    feelDetailMl:
      'പടിപടിയായി താഴേക്ക് ഇറങ്ങുന്ന (i -> bVII -> bVI -> V7) ശൈലി സൂഫി ഖവാലികൾക്കും ഗസലുകൾക്കും സ്പാനിഷ് ഗിറ്റാറിനും ജീവൻ നൽകുന്നു.',
    situationsEn: [
      'Sufi mehfils, Qawwali claps, and soulful Ghazal bridges',
      'Passionate Spanish acoustic guitar strumming patterns',
      'Mystical desert or historical dramatic sequences',
    ],
    situationsMl: [
      'സൂഫി ഖവാലികൾ, ഗസലുകൾ, മഹ്ഫിൽ ഗാനങ്ങൾ',
      'സ്പാനിഷ് അക്കൗസ്റ്റിക് ഗിറ്റാർ സ്ട്രമ്മിംഗ്',
      'ഗൗരവവും ആത്മീയ ആവേശവും നിറഞ്ഞ മെലഡികൾ',
    ],
    carnaticRagaHintEn: 'Charukesi / Keeravani / Bhairavi Qawwali cadence',
    carnaticRagaHintMl: 'ചാരുകേശി / കീരവാണി / ഭൈരവി ഖവാലി ഫീൽ',
    tempoHint: '92–118 BPM (6/8 Dadra / Keherwa)',
    steps: [
      {degreeLabel: 'i', semitoneOffset: 0, quality: 'm', whyHereEn: 'Mystical home drone', whyHereMl: 'സൂഫി താളത്തുടക്കം'},
      {degreeLabel: 'bVII', semitoneOffset: 10, quality: '', whyHereEn: 'Graceful step down', whyHereMl: 'മനോഹരമായ ഇറക്കം'},
      {degreeLabel: 'bVI', semitoneOffset: 8, quality: '', whyHereEn: 'Passionate heart swell', whyHereMl: 'ആത്മീയ തീവ്രത'},
      {degreeLabel: 'V7', semitoneOffset: 7, quality: '7', whyHereEn: 'Magnetic pull to Sa', whyHereMl: 'ശ്രുതിയിലേക്ക് മടങ്ങുന്ന കാന്തശക്തി'},
    ],
  },
  {
    id: 'sit-blues-groove',
    category: 'groove',
    titleEn: 'Blues, Funk & High-Energy Stage Jam',
    titleMl: 'ബ്ലൂസ്, ഫങ്ക് & ലൈവ് സ്റ്റേജ് എനർജി',
    feelBadgeEn: 'Groovy · Cool · Playful Swagger',
    feelBadgeMl: 'ഗ്രൂവ് · കൂൾ · സ്റ്റേജ് എനർജി',
    feelDetailEn:
      'Turning every main chord into a Dominant 7th adds grit, bounce, and irresistible danceable swagger.',
    feelDetailMl:
      'പ്രധാന കോർഡുകളെല്ലാം 7th ആക്കി വായിക്കുമ്പോൾ കിടിലൻ ബ്ലൂസ്, ഫങ്ക് താളവും സ്റ്റേജ് ആവേശവും ലഭിക്കും.',
    situationsEn: [
      'Guitar/Piano live jam sessions, Blues solos, and Funk grooves',
      'Playful hero entry or retro fast-paced film numbers',
      'Improvising Pentatonic solos over lively backing chords',
    ],
    situationsMl: [
      'ഗിറ്റാർ / പിയാനോ ലൈവ് ജാമിംഗ്, ബ്ലൂസ് സോളോ പ്രാക്ടീസ്',
      'രസകരമായ ഫാസ്റ്റ് നമ്പറുകൾ, റെട്രോ ബീറ്റുകൾ',
      'പെന്റടോണിക് സ്കെയിലിൽ സോളോ വായിച്ച് രസിക്കാൻ',
    ],
    carnaticRagaHintEn: 'Harikambhoji / Khamas upbeat syncopation',
    carnaticRagaHintMl: 'ഹരികാംബോജി / ഖമാസ് ഫാസ്റ്റ് ബീറ്റ് ഭാവം',
    tempoHint: '96–124 BPM (Swing / 4-4 Funk)',
    steps: [
      {degreeLabel: 'I7', semitoneOffset: 0, quality: '7', whyHereEn: 'Cool groovy swagger', whyHereMl: 'കൂൾ ബ്ലൂസ് തുടക്കം'},
      {degreeLabel: 'IV7', semitoneOffset: 5, quality: '7', whyHereEn: 'Energetic turn', whyHereMl: 'താളത്തിനൊത്ത മാറ്റം'},
      {degreeLabel: 'V7', semitoneOffset: 7, quality: '7', whyHereEn: 'Funky peak tension', whyHereMl: 'ഉച്ചസ്ഥായി ആവേശം'},
      {degreeLabel: 'I7', semitoneOffset: 0, quality: '7', whyHereEn: 'Snap back to groove', whyHereMl: 'തിരിച്ച് ഗ്രൂവിലേക്ക്'},
    ],
  },
];

export function getDegreeRoleNote(degreeLabel: string): DegreeRoleNote | null {
  const clean = degreeLabel.trim();
  if (DEGREE_ROLE_NOTES[clean]) return DEGREE_ROLE_NOTES[clean];
  // Match stripped prefix (e.g. "I / Sa" -> "I")
  const firstToken = clean.split(' ')[0];
  if (DEGREE_ROLE_NOTES[firstToken]) return DEGREE_ROLE_NOTES[firstToken];
  return null;
}
