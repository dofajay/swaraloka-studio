export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  dir?: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം'},
  {code: 'en', name: 'English', nativeName: 'English'},
  {code: 'hi', name: 'Hindi', nativeName: 'हिन्दी'},
  {code: 'ta', name: 'Tamil', nativeName: 'தமிழ்'},
  {code: 'te', name: 'Telugu', nativeName: 'తెలుగు'},
  {code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ'},
  {code: 'es', name: 'Spanish', nativeName: 'Español'},
  {code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl'},
  {code: 'ja', name: 'Japanese', nativeName: '日本語'},
  {code: 'ko', name: 'Korean', nativeName: '한국어'},
  {code: 'fr', name: 'French', nativeName: 'Français'},
  {code: 'de', name: 'German', nativeName: 'Deutsch'},
];

export interface UiStrings {
  navRoadmap: string;
  navStudio: string;
  navInstruments: string;
  navTunerEar: string;
  navVoiceVideo: string;
  askDoubtBtn: string;
  installApp: string;
  heroTitle: string;
  heroSubtitle: string;
  openLessons: string;
  openRoadmap: string;
  languageLabel: string;
  customLangPlaceholder: string;
  notationLabel: string;
  notationDual: string;
  notationSwara: string;
  notationWestern: string;
  instrumentLabel: string;
  tanpuraDrone: string;
  droneOn: string;
  droneOff: string;
  scaleExplorer: string;
  playScale: string;
  stopScale: string;
  lessonBuilderTitle: string;
  lessonTopicLabel: string;
  lessonLevelLabel: string;
  generateLesson: string;
  playExercise: string;
  lyricsCoachTitle: string;
  lyricsPlaceholder: string;
  analyzeLyrics: string;
  tutorTitle: string;
  tutorPlaceholder: string;
  askTutor: string;
  metronomeTitle: string;
  tapTempo: string;
  startBeat: string;
  stopBeat: string;
  earQuizTitle: string;
  playMysteryNote: string;
  streakLabel: string;
  accuracyLabel: string;
}

const EN_STRINGS: UiStrings = {
  navRoadmap: 'Curriculum',
  navStudio: 'Studio',
  navInstruments: 'Instruments',
  navTunerEar: 'Tuner & Ear',
  navVoiceVideo: 'Voice & Video',
  askDoubtBtn: 'Ask Doubt',
  installApp: 'Install App',
  heroTitle: 'Learn Music Step by Step in Malayalam, English & All Languages',
  heroSubtitle:
    'Follow a clear ordered path across Carnatic, Hindustani, Sufi, and Western music—covering Vocal, Keyboard, Guitar, Drums, Flute, Violin, DAW production, tuning, and ear training.',
  openLessons: 'Voice & Video Lessons',
  openRoadmap: 'Start Ordered Course',
  languageLabel: 'Primary Learning Language',
  customLangPlaceholder: 'Any other language (e.g. Bengali, Urdu, Swahili)...',
  notationLabel: 'Note Display',
  notationDual: 'Dual (C · Sa)',
  notationSwara: 'Swaras (Sa Ri Ga)',
  notationWestern: 'Western (C D E)',
  instrumentLabel: 'Sound',
  tanpuraDrone: 'Tanpura Drone',
  droneOn: 'Drone Active',
  droneOff: 'Start Drone',
  scaleExplorer: 'Scales, Ragas & Sufi Maqams',
  playScale: 'Play Scale',
  stopScale: 'Stop',
  lessonBuilderTitle: 'Voice & Video AI Music Lesson',
  lessonTopicLabel: 'Topic or Song Concept',
  lessonLevelLabel: 'Skill Level',
  generateLesson: 'Generate Lesson',
  playExercise: 'Play Notes on Keyboard',
  lyricsCoachTitle: 'Song Lyrics & Pronunciation Coach',
  lyricsPlaceholder: 'Paste lyrics in Malayalam, Hindi, Sufi Urdu, English, Tamil...',
  analyzeLyrics: 'Break Down Lyrics',
  tutorTitle: 'Ask Your Music Doubt',
  tutorPlaceholder: 'Ask any doubt about ragas, Sufi qawwali, guitar chords, violin, flute, or DAW...',
  askTutor: 'Get Answer',
  metronomeTitle: 'Metronome & Tala Trainer',
  tapTempo: 'Tap Tempo',
  startBeat: 'Start Beat',
  stopBeat: 'Stop Beat',
  earQuizTitle: 'Ear & Swara Training',
  playMysteryNote: 'Play Note',
  streakLabel: 'Streak',
  accuracyLabel: 'Accuracy',
};

const ML_STRINGS: UiStrings = {
  navRoadmap: 'പാഠ്യക്രമം',
  navStudio: 'സ്റ്റുഡിയോ',
  navInstruments: 'വാദ്യങ്ങൾ',
  navTunerEar: 'ട്യൂണർ & ശ്രുതി',
  navVoiceVideo: 'വോയിസ് & വീഡിയോ',
  askDoubtBtn: 'സംശയം ചോദിക്കൂ',
  installApp: 'ആപ്പ് ഇൻസ്റ്റാൾ',
  heroTitle: 'മലയാളത്തിലും ഇംഗ്ലീഷിലും ക്രമമായി സംഗീതം പഠിക്കാം',
  heroSubtitle:
    'അടിസ്ഥാന സ്വരങ്ങൾ മുതൽ കർണാടക, ഹിന്ദുസ്ഥാനി, സൂഫി, വെസ്റ്റേൺ സംഗീതവും വോക്കൽ, കീബോർഡ്, ഗിറ്റാർ, ഡ്രംസ്, ഫ്ലൂട്ട്, വയലിൻ, മ്യൂസിക് സോഫ്റ്റ്‌വെയർ പ്രാക്റ്റിക്കലും കൃത്യമായ ഓർഡറിൽ പഠിക്കൂ.',
  openLessons: 'വോയിസ് & വീഡിയോ പാഠങ്ങൾ',
  openRoadmap: 'ക്രമത്തിലുള്ള പാഠ്യക്രമം',
  languageLabel: 'പ്രധാന പഠന ഭാഷ (Malayalam / English)',
  customLangPlaceholder: 'മറ്റേതെങ്കിലും ഭാഷ (ഉദാ: Hindi, Tamil, Arabic)...',
  notationLabel: 'സ്വര ചിഹ്നങ്ങൾ',
  notationDual: 'രണ്ടും (C · സ)',
  notationSwara: 'സ്വരങ്ങൾ (സ രി ഗ)',
  notationWestern: 'വെസ്റ്റേൺ (C D E)',
  instrumentLabel: 'വാദ്യം',
  tanpuraDrone: 'തംബുരു ശ്രുതി',
  droneOn: 'ശ്രുതി ഓൺ ആണ്',
  droneOff: 'ശ്രുതി തുടങ്ങൂ',
  scaleExplorer: 'രാഗങ്ങൾ, സൂഫി മഖാമുകൾ & സ്കെയിലുകൾ',
  playScale: 'ആരോഹണം കേൾക്കൂ',
  stopScale: 'നിർത്തൂ',
  lessonBuilderTitle: 'വോയിസ് & വീഡിയോ AI സംഗീത പാഠം',
  lessonTopicLabel: 'പഠിക്കേണ്ട വിഷയം',
  lessonLevelLabel: 'നിലവാരം',
  generateLesson: 'പാഠം നിർമ്മിക്കൂ',
  playExercise: 'കീബോർഡിൽ കേൾക്കൂ',
  lyricsCoachTitle: 'പാട്ടിന്റെ വരികളും ഉച്ചാരണവും',
  lyricsPlaceholder: 'മലയാളം, ഹിന്ദി, സൂഫി, ഇംഗ്ലീഷ് പാട്ടുകളുടെ വരികൾ ഇവിടെ നൽകൂ...',
  analyzeLyrics: 'വരികൾ വിശദീകരിക്കൂ',
  tutorTitle: 'സംശയങ്ങൾ ചോദിക്കൂ (Music Doubt Solver)',
  tutorPlaceholder: 'രാഗം, സൂഫി സംഗീതം, ഗിറ്റാർ, വയലിൻ, ഫ്ലൂട്ട്, DAW എന്നിവയിലെ സംശയം ചോദിക്കൂ...',
  askTutor: 'ഉത്തരം നേടൂ',
  metronomeTitle: 'താളം & മെട്രോനോം പരിശീലനം',
  tapTempo: 'ടാപ്പ് ടെമ്പോ',
  startBeat: 'താളം തുടങ്ങൂ',
  stopBeat: 'നിർത്തൂ',
  earQuizTitle: 'ശ്രുതി തിരിച്ചറിയൽ (Ear Training)',
  playMysteryNote: 'സ്വരം കേൾക്കൂ',
  streakLabel: 'തുടർച്ച',
  accuracyLabel: 'കൃത്യത',
};

const HI_STRINGS: UiStrings = {
  ...EN_STRINGS,
  navRoadmap: 'पाठ्यक्रम',
  navStudio: 'स्टूडियो',
  navInstruments: 'वाद्य यंत्र',
  navTunerEar: 'ट्यूनर व सुर',
  navVoiceVideo: 'वॉयस व वीडियो',
  askDoubtBtn: 'सवाल पूछें',
  installApp: 'ऐप इंस्टॉल',
  heroTitle: 'हर भाषा में क्रम से संगीत सीखें',
  playScale: 'सरगम सुनें',
};

const TA_STRINGS: UiStrings = {
  ...EN_STRINGS,
  navRoadmap: 'பாடத்திட்டம்',
  navStudio: 'ஸ்டுഡിയോ',
  navInstruments: 'கருவிகள்',
  navTunerEar: 'டியூனர் & சுருதி',
  navVoiceVideo: 'குரல் & வீடியோ',
  askDoubtBtn: 'சந்தேகம் கேளுங்கள்',
  installApp: 'ஆப் நிறுவுக',
  heroTitle: 'எல்லா மொழிகளிலும் வரிசையாக இசை கற்கலாம்',
};

const ES_STRINGS: UiStrings = {
  ...EN_STRINGS,
  navRoadmap: 'Programa',
  navStudio: 'Estudio',
  navInstruments: 'Instrumentos',
  navTunerEar: 'Afinador y Oído',
  navVoiceVideo: 'Voz y Video',
  askDoubtBtn: 'Preguntar',
  installApp: 'Instalar App',
  heroTitle: 'Aprende música paso a paso en todos los idiomas',
};

const AR_STRINGS: UiStrings = {
  ...EN_STRINGS,
  navRoadmap: 'المنهج',
  navStudio: 'الاستوديو',
  navInstruments: 'الآلات',
  navTunerEar: 'الموالف والأذن',
  navVoiceVideo: 'الصوت والفيديو',
  askDoubtBtn: 'اسأل سؤالاً',
  installApp: 'تثبيت التطبيق',
  heroTitle: 'تعلّم الموسيقى خطوة بخطوة بجميع اللغات',
};

const DICTIONARY: Record<string, UiStrings> = {
  ml: ML_STRINGS,
  en: EN_STRINGS,
  hi: HI_STRINGS,
  ta: TA_STRINGS,
  es: ES_STRINGS,
  ar: AR_STRINGS,
};

export function getUiStrings(langCode: string): UiStrings {
  return DICTIONARY[langCode] ?? EN_STRINGS;
}
