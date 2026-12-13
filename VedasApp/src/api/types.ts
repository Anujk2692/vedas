export interface Language {
  id: string;
  code: string;
  name: string;
  nativeName: string;
  script: string;
  rtl: boolean;
}

export interface Veda {
  id: string;
  slug: string;
  order: number;
  scriptureType?: string;
  sanskritName: string;
  transliteration: string;
  title: string;
  description: string;
  coverImageUrl: string;
  chapterCount: number;
  verseCount: number;
  overview?: string;
  significance?: string;
  structure?: string;
  historicalContext?: string;
  period?: string;
  divisionName?: string;
  divisionCount?: number;
  mantraCount?: number;
  compositionType?: string;
  branches?: string;
  primaryDeities?: string[];
  keyThemes?: string[];
  famousSages?: string[];
  specialFeatures?: string;
  philosophy?: string;
  ritualsAndPractices?: string;
  famousHymns?: string[];
  learningGuide?: string;
  coreConcepts?: string[];
  modernRelevance?: string;
  relatedTexts?: string;
  pronunciationGuide?: string;
  pdfUrl?: string;
  pdfTitle?: string;
  pdfSourceName?: string;
  hasPdf?: boolean;
  pdfEditions?: ScripturePdfEdition[];
}

export interface ScripturePdfEdition {
  title: string;
  url: string;
  sourceName: string;
  language: string;
}

export interface Chapter {
  id: string;
  vedaId: string;
  number: number;
  sanskritName: string;
  transliteration: string;
  title: string;
  summary: string;
  verseCount: number;
  audioUrl: string;
  videoUrl: string;
  durationSeconds: number;
  overview?: string;
  divisionLabel?: string;
  suktaCount?: number;
  mantraCount?: number;
  attributedSages?: string[];
  keyThemes?: string[];
  notableSuktas?: string[];
}

export interface Verse {
  id: string;
  vedaId: string;
  chapterId: string;
  number: number;
  sanskrit: string;
  transliteration: string;
  translation: string;
  commentary: string;
  audioUrl: string;
  videoUrl: string;
  audioDurationSeconds: number;
  suktaReference?: string;
  rishi?: string;
}

export interface MediaItem {
  id: string;
  title: string;
  type: 'AUDIO' | 'VIDEO';
  vedaId: string;
  chapterId: string;
  verseId: string;
  url: string;
  thumbnailUrl: string;
  durationSeconds: number;
  languageCode: string;
  reciter: string;
  description: string;
  featured: boolean;
}

export interface SearchResult {
  vedas: Veda[];
  chapters: Chapter[];
  verses: Verse[];
  media: MediaItem[];
  aartis?: AartiSummary[];
}

export interface AartiSummary {
  id: string;
  slug: string;
  order: number;
  deityType: 'DEVI' | 'DEVTA';
  sanskritName: string;
  transliteration: string;
  title: string;
  description: string;
  coverImageUrl: string;
  hasPdf: boolean;
  hasAudio: boolean;
  hasVideo: boolean;
}

export interface AartiLine {
  sanskrit: string;
  transliteration: string;
  translation: string;
}

export interface AartiRecording {
  id: string;
  type: 'AUDIO' | 'VIDEO';
  title: string;
  singer: string;
  style: string;
  url: string;
  durationSeconds: number;
}

export interface AartiDetail extends AartiSummary {
  pdfUrl: string;
  audioUrl: string;
  videoUrl: string;
  audioDurationSeconds: number;
  videoDurationSeconds: number;
  reciter: string;
  lines: AartiLine[];
  recordings?: AartiRecording[];
}

export interface TranslateResult {
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
}

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  url: string;
  artwork?: string;
  duration: number;
}

export interface Topic {
  id: string;
  slug: string;
  order: number;
  icon: string;
  title: string;
  description: string;
  summary: string;
  simpleExplanation?: string;
  detailedExplanation?: string;
  relatedScriptureSlugs?: string[];
}

export interface StudyPathStep {
  order: number;
  title: string;
  description: string;
  durationHint?: string;
  scriptureSlug?: string;
  actionType?: string;
}

export interface StudyPath {
  id: string;
  slug: string;
  order: number;
  level: string;
  durationLabel: string;
  icon: string;
  title: string;
  description: string;
  steps: StudyPathStep[];
}

export interface ExternalResource {
  id: string;
  slug: string;
  order: number;
  type: string;
  url: string;
  sourceName: string;
  title: string;
  description: string;
  scriptureSlug?: string;
  topicSlug?: string;
}

export interface SanatanHub {
  topics: Topic[];
  studyPaths: StudyPath[];
  resources: ExternalResource[];
  scripturesByType: Veda[];
}

export interface DailyShlok {
  sanskrit: string;
  transliteration: string;
  translation: string;
  commentary: string;
  source: string;
  scriptureSlug: string;
  theme: string;
}

export interface Panchang {
  dateLabel: string;
  weekday: string;
  tithi: string;
  nakshatra: string;
  yoga: string;
  festival: string;
  festivalWhy?: string;
  festivalRitual?: string;
  note: string;
}

export interface QuizSummary {
  id: string;
  title: string;
  description: string;
  topicSlug: string;
  questionCount: number;
  level: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  scriptureRef?: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  topicSlug: string;
  level: string;
  questions: QuizQuestion[];
}

export interface Deity {
  slug: string;
  category: string;
  name: string;
  sanskritName: string;
  story: string;
  symbolism: string;
  family: string;
  weapons: string;
  vehicles: string;
  mantras: string[];
  festivalSlugs: string[];
  templeSlugs: string[];
  imageUrl?: string;
}

export interface Temple {
  slug: string;
  name: string;
  deitySlug: string;
  location: string;
  history: string;
  importance: string;
  architecture: string;
  timings: string;
  festivalSlugs: string[];
  nearby: string;
  virtualTourUrl?: string;
  imageUrl?: string;
}

export interface FestivalGuide {
  slug: string;
  name: string;
  whenLabel: string;
  why: string;
  story: string;
  rituals: string;
  pujaMethod: string;
  mantras: string;
  bhog: string;
  regionalTraditions: string;
  deitySlugs: string[];
}

export interface BookmarkSyncItem {
  itemId: string;
  type: string;
  title: string;
  sanskrit?: string;
  subtitle?: string;
  chapterId: string;
  vedaTitle?: string;
  savedAt: number;
}

export interface AskRequest {
  question: string;
  lang?: string;
}

export interface AskResponse {
  answer: string;
  aiPowered?: boolean;
  relatedScriptures: Veda[];
  relatedChapters: Chapter[];
  relatedVerses: Verse[];
  relatedTopics: Topic[];
}

export interface ChildNameRequest {
  fatherName: string;
  motherName: string;
  deity?: string;
  gender?: string;
  religion?: string;
  country?: string;
  language?: string;
  startingLetter?: string;
}

export interface ChildNameSuggestion {
  name: string;
  scriptText: string;
  pronunciation: string;
  meaning: string;
  spiritualSignificance: string;
  combinationSource: string;
  deityConnection: string;
  gender: string;
  religion: string;
  origin: string;
  rashi: string;
  nakshatra: string;
  numerologyNumber: number;
  numerologyTrait: string;
  luckyDay: string;
  luckyColor: string;
  synonyms: string[];
}

export interface ChildNameResponse {
  fatherName: string;
  motherName: string;
  deity: string;
  religion: string;
  country: string;
  language: string;
  totalSuggestions: number;
  suggestions: ChildNameSuggestion[];
}

export interface DevotionalLine {
  sanskrit: string;
  transliteration: string;
  translation: string;
}

export interface DevotionalItem {
  slug: string;
  kind: 'CHALISA' | 'BHAJAN';
  deity: string;
  title: string;
  sanskritName: string;
  description: string;
  lineCount: number;
  lines?: DevotionalLine[];
}

export interface SubscriptionPlan {
  code: string;
  titleEn: string;
  titleHi: string;
  priceDisplay: string;
  billingNoteEn: string;
  billingNoteHi: string;
  durationDays: number;
  amountPaise?: number;
}

export interface SubscriptionModuleInfo {
  code: string;
  titleEn: string;
  titleHi: string;
}

export interface SubscriptionStatus {
  accountKey: string;
  moduleCode?: string;
  active: boolean;
  planCode: string;
  status: string;
  provider: string;
  sandboxMode: boolean;
  devTestingEnabled: boolean;
  razorpayConfigured?: boolean;
  expiresAt: string | null;
  unlockedModules?: string[];
  plans: SubscriptionPlan[];
  modules?: SubscriptionModuleInfo[];
}

export interface KundliRequest {
  name?: string;
  birthDate: string;
  birthTime: string;
  latitude?: number;
  longitude?: number;
  timezoneOffset?: number;
}

export interface PlanetPosition {
  planet: string;
  sign: string;
  signHi: string;
  degreeInSign: number;
  degreeFormatted: string;
  house: number;
  nakshatra: string;
  pada: number;
  signLord: string;
  starLord: string;
  subLord: string;
  navamsaSign: string;
  retrograde: boolean;
}

export interface DashaPeriod {
  planet: string;
  startDate: string;
  endDate: string;
  years: number;
  current: boolean;
}

export interface LalKitabInsight {
  planet: string;
  house: number;
  status: string;
  remedyEn: string;
  remedyHi: string;
}

export interface PredictionSection {
  category: string;
  titleEn: string;
  titleHi: string;
  summary: string;
  details: string;
}

export interface KundliPredictions {
  overview: string;
  luckyColor: string;
  luckyDay: string;
  luckyGemstone: string;
  luckyNumber: string;
  yogas: string[];
  sections: PredictionSection[];
}

export interface MilanPredictions {
  overallSummary: string;
  manglikAnalysis: string;
  doshaAnalysis: string;
  sections: PredictionSection[];
}

export interface KundliResponse {
  name: string;
  birthDate: string;
  birthTime: string;
  ayanamsa: number;
  ayanamsaFormatted: string;
  lagnaSign: string;
  lagnaSignHi: string;
  lagnaDegree: number;
  lagnaNakshatra: string;
  lagnaNavamsaSign: string;
  moonSign: string;
  sunSign: string;
  nakshatra: string;
  pada: number;
  manglik: boolean;
  manglikReason: string;
  planets: PlanetPosition[];
  mahadashas: DashaPeriod[];
  lalKitab: LalKitabInsight[];
  predictions?: KundliPredictions;
}

export interface MilanResponse {
  totalScore: number;
  maxScore: number;
  verdict: string;
  boyRashi: string;
  boyNakshatra: string;
  boyManglik: boolean;
  girlRashi: string;
  girlNakshatra: string;
  girlManglik: boolean;
  kootas: {name: string; obtained: number; max: number; detail: string}[];
  boyKundli?: KundliResponse;
  girlKundli?: KundliResponse;
  predictions?: MilanPredictions;
}

export interface DetailedPanchangResponse {
  date: string;
  weekday: string;
  tithi: string;
  paksha: string;
  nakshatra: string;
  yoga: string;
  karana: string;
  sunSign: string;
  moonSign: string;
  sunrise: string;
  sunset: string;
  abhijitMuhurat: string;
  rahuKaal: string;
  yamaganda: string;
  gulikaKaal: string;
  dayChoghadiya: {period: string; name: string; quality: string; timeRange: string}[];
  shubhMuhurats: {activity: string; window: string; quality: string; notes: string}[];
}

export interface PujaCatalogItem {
  code: string;
  titleEn: string;
  titleHi: string;
  templeName: string;
  deity: string;
  benefitsEn: string;
  benefitsHi: string;
  amountPaise: number;
  priceDisplay: string;
}

export interface TempleAudioItem {
  id: string;
  titleEn: string;
  titleHi: string;
  templeName: string;
  category: string;
  streamUrl: string;
  durationLabel: string;
}

export interface PujaBooking {
  id: number;
  accountKey: string;
  pujaCode: string;
  pujaTitle: string;
  templeName: string;
  devoteeName: string;
  gotra: string;
  bookingDate: string;
  status: string;
}

export interface AstrologerProfile {
  id: string;
  name: string;
  specialtyEn: string;
  specialtyHi: string;
  languages: string;
  experienceYears: number;
  rating: number;
  feePerSessionPaise: number;
  feeDisplay: string;
  online: boolean;
  modes: string[];
}

export interface ConsultationSessionView {
  id: number;
  accountKey: string;
  astrologerId: string;
  astrologerName: string;
  mode: string;
  topic: string;
  roomCode: string;
  joinUrl: string;
  status: string;
  amountPaise: number;
  createdAt: string;
}

export interface ConsultationMessage {
  id: number;
  sessionId: number;
  senderRole: 'USER' | 'ASTROLOGER';
  senderName: string;
  message: string;
  createdAt: string;
}

export interface PlaceSuggestion {
  name: string;
  displayName: string;
  latitude: number;
  longitude: number;
  timezoneOffset: number;
}
