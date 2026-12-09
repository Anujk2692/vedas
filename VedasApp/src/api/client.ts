import {getApiBaseUrl} from './config';
import {buildCacheKey, hydrateCache, storeCache} from './cache';
import type {
  AartiDetail,
  AartiSummary,
  Chapter,
  Language,
  MediaItem,
  SearchResult,
  TranslateResult,
  SanatanHub,
  StudyPath,
  Topic,
  DailyShlok,
  ExternalResource,
  Panchang,
  AskResponse,
  BookmarkSyncItem,
  ChildNameRequest,
  ChildNameResponse,
  Quiz,
  QuizSummary,
  Deity,
  DevotionalItem,
  SubscriptionStatus,
  Temple,
  FestivalGuide,
  Veda,
  Verse,
} from './types';

type RequestOptions = {skipCache?: boolean};

async function request<T>(
  path: string,
  lang?: string,
  options: RequestOptions = {},
): Promise<T> {
  const {skipCache = false} = options;
  const cacheKey = buildCacheKey(path, lang);

  if (!skipCache) {
    const cached = await hydrateCache<T>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const baseUrl = await getApiBaseUrl();
  const separator = path.includes('?') ? '&' : '?';
  const langParam = lang ? `${separator}lang=${lang}` : '';
  const url = `${baseUrl}${path}${langParam}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(url, {signal: controller.signal});
    if (!response.ok) {
      const message = await response.text().catch(() => '');
      throw new Error(message || `Server error (${response.status})`);
    }
    const json = (await response.json()) as T;
    await storeCache(cacheKey, json);
    return json;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out. Check that the backend is running.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function postRequest<T>(path: string, body: unknown, timeoutMs = 45000): Promise<T> {
  const baseUrl = await getApiBaseUrl();
  const url = `${baseUrl}${path}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      const message = await response.text().catch(() => '');
      throw new Error(message || `Server error (${response.status})`);
    }
    return response.json();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out. Check that the backend is running.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  getLanguages: () => request<Language[]>('/languages'),
  getVedas: (lang: string, fresh = false) =>
    request<Veda[]>('/vedas', lang, {skipCache: fresh}),
  getVeda: (idOrSlug: string, lang: string, fresh = false) =>
    request<Veda>(`/vedas/${idOrSlug}`, lang, {skipCache: fresh}),
  getChapters: (vedaId: string, lang: string, fresh = false) =>
    request<Chapter[]>(`/vedas/${vedaId}/chapters`, lang, {skipCache: fresh}),
  getChapter: (chapterId: string, lang: string, fresh = false) =>
    request<Chapter>(`/chapters/${chapterId}`, lang, {skipCache: fresh}),
  getVerses: (chapterId: string, lang: string, fresh = false) =>
    request<Verse[]>(`/chapters/${chapterId}/verses`, lang, {skipCache: fresh}),
  getVerse: (verseId: string, lang: string) =>
    request<Verse>(`/verses/${verseId}`, lang),
  getFeaturedMedia: (type: 'AUDIO' | 'VIDEO', lang: string) =>
    request<MediaItem[]>(`/media/featured?type=${type}`, lang),
  getAllMedia: (type: 'AUDIO' | 'VIDEO', lang: string, fresh = false) =>
    request<MediaItem[]>(`/media/all?type=${type}`, lang, {skipCache: fresh}),
  getVedaMedia: (vedaId: string, type: 'AUDIO' | 'VIDEO', lang: string) =>
    request<MediaItem[]>(`/vedas/${vedaId}/media?type=${type}`, lang),
  getChapterMedia: (chapterId: string, type: 'AUDIO' | 'VIDEO', lang: string) =>
    request<MediaItem[]>(`/chapters/${chapterId}/media?type=${type}`, lang),
  search: (query: string, lang: string) =>
    request<SearchResult>(`/search?q=${encodeURIComponent(query)}`, lang, {skipCache: true}),
  getAartis: (lang: string, fresh = false) =>
    request<AartiSummary[]>('/aartis', lang, {skipCache: fresh}),
  getAartisByType: (type: 'DEVI' | 'DEVTA', lang: string, fresh = false) =>
    request<AartiSummary[]>(`/aartis/type/${type}`, lang, {skipCache: fresh}),
  getAarti: (slug: string, lang: string, fresh = false) =>
    request<AartiDetail>(`/aartis/${slug}`, lang, {skipCache: fresh}),
  translate: (text: string, lang: string) =>
    postRequest<TranslateResult>('/translate', {text, lang}),
  getSanatanHub: (lang: string, fresh = false) =>
    request<SanatanHub>('/sanatan/hub', lang, {skipCache: fresh}),
  getStudyPath: (slug: string, lang: string) =>
    request<StudyPath>(`/sanatan/study-paths/${slug}`, lang),
  getTopic: (slug: string, lang: string) =>
    request<Topic>(`/sanatan/topics/${slug}`, lang),
  getResources: (lang: string, scriptureSlug?: string, topicSlug?: string) => {
    const params = new URLSearchParams();
    if (scriptureSlug) params.set('scriptureSlug', scriptureSlug);
    if (topicSlug) params.set('topicSlug', topicSlug);
    const qs = params.toString();
    return request<ExternalResource[]>(`/sanatan/resources${qs ? `?${qs}` : ''}`, lang);
  },
  getDailyShlok: (lang: string) => request<DailyShlok>('/sanatan/daily-shlok', lang),
  getGitaOfDay: (lang: string) => request<DailyShlok>('/sanatan/gita-of-day', lang),
  getPanchang: (lang: string) => request<Panchang>('/sanatan/panchang', lang),
  getQuizzes: (lang: string) => request<QuizSummary[]>('/sanatan/quizzes', lang),
  getQuiz: (id: string, lang: string) => request<Quiz>(`/sanatan/quizzes/${id}`, lang),
  getDeities: (lang: string) => request<Deity[]>('/sanatan/deities', lang),
  getDeity: (slug: string, lang: string) => request<Deity>(`/sanatan/deities/${slug}`, lang),
  getTemples: (lang: string) => request<Temple[]>('/sanatan/temples', lang),
  getTemple: (slug: string, lang: string) => request<Temple>(`/sanatan/temples/${slug}`, lang),
  getFestivals: (lang: string) => request<FestivalGuide[]>('/sanatan/festivals', lang),
  getFestival: (slug: string, lang: string) =>
    request<FestivalGuide>(`/sanatan/festivals/${slug}`, lang),
  askGuru: (
    question: string,
    lang: string,
    astro?: {
      personName?: string;
      birthDate?: string;
      birthTime?: string;
      birthPlace?: string;
      gender?: string;
      category?: string;
    },
  ) => postRequest<AskResponse>('/sanatan/ask', {question, lang, ...astro}, 90000),
  suggestChildNames: (payload: ChildNameRequest) =>
    postRequest<ChildNameResponse>('/child-names/suggest', payload),
  getChalisas: (lang: string) => request<DevotionalItem[]>('/chalisas', lang),
  getChalisa: (slug: string, lang: string) => request<DevotionalItem>(`/chalisas/${slug}`, lang),
  getBhajans: (lang: string) => request<DevotionalItem[]>('/bhajans', lang),
  getBhajan: (slug: string, lang: string) => request<DevotionalItem>(`/bhajans/${slug}`, lang),
  getSubscriptionStatus: (accountKey: string, moduleCode?: string) => {
    const qs = moduleCode
      ? `accountKey=${encodeURIComponent(accountKey)}&moduleCode=${encodeURIComponent(moduleCode)}`
      : `accountKey=${encodeURIComponent(accountKey)}`;
    return request<SubscriptionStatus>(`/subscription/status?${qs}`, 'en', {skipCache: true});
  },
  activateSubscription: (payload: {
    accountKey: string;
    moduleCode?: string;
    planCode: string;
    provider?: string;
    transactionId?: string;
    sandbox?: boolean;
  }) => postRequest<SubscriptionStatus>('/subscription/activate', payload),
  cancelSubscription: (accountKey: string, moduleCode?: string) =>
    postRequest<SubscriptionStatus>('/subscription/cancel', {accountKey, moduleCode}),
  syncBookmarks: (deviceId: string, bookmarks: BookmarkSyncItem[]) =>
    postRequest<BookmarkSyncItem[]>('/user/bookmarks/sync', {deviceId, bookmarks}),
  computeKundli: (payload: import('./types').KundliRequest) =>
    postRequest<import('./types').KundliResponse>('/jyotish/kundli', payload),
  computeMilan: (boy: import('./types').KundliRequest, girl: import('./types').KundliRequest) =>
    postRequest<import('./types').MilanResponse>('/jyotish/milan', {boy, girl}),
  getDetailedPanchang: (date?: string) =>
    request<import('./types').DetailedPanchangResponse>(
      date ? `/jyotish/panchang?date=${encodeURIComponent(date)}` : '/jyotish/panchang',
      'en',
      {skipCache: true},
    ),
  getSevaCatalog: () =>
    request<{pujas: import('./types').PujaCatalogItem[]; templeAudios: import('./types').TempleAudioItem[]}>(
      '/seva/catalog',
      'en',
    ),
  bookPuja: (payload: {
    accountKey: string;
    pujaCode: string;
    devoteeName: string;
    gotra?: string;
    bookingDate?: string;
    sankalpNotes?: string;
  }) => postRequest<import('./types').PujaBooking>('/seva/pujas/book', payload),
  myPujas: (accountKey: string) =>
    request<import('./types').PujaBooking[]>(
      `/seva/pujas/my?accountKey=${encodeURIComponent(accountKey)}`,
      'en',
      {skipCache: true},
    ),
  getAstrologers: () =>
    request<import('./types').AstrologerProfile[]>('/seva/astrologers', 'en'),
  bookConsultation: (payload: {
    accountKey: string;
    astrologerId: string;
    mode: string;
    topic?: string;
  }) => postRequest<import('./types').ConsultationSessionView>('/seva/consultations/book', payload),
  getConsultationMessages: (sessionId: number) =>
    request<import('./types').ConsultationMessage[]>(
      `/seva/consultations/${sessionId}/messages`,
      'en',
      {skipCache: true},
    ),
  sendConsultationMessage: (sessionId: number, senderName: string, message: string) =>
    postRequest<import('./types').ConsultationMessage[]>(
      `/seva/consultations/${sessionId}/messages`,
      {senderName, message},
    ),
  requestOtp: (accountKey: string) =>
    postRequest<{accountKey: string; message: string; devOtpPreview?: string}>('/auth/request-otp', {
      accountKey,
    }),
  getAuthConfig: () => request<{googleClientId: string}>('/auth/config', 'en'),
  signup: (payload: {
    accountKey: string;
    displayName: string;
    password: string;
    phone?: string;
  }) =>
    postRequest<{
      accountKey: string;
      displayName: string;
      sessionToken: string;
      verified: boolean;
      authProvider?: string;
      avatarUrl?: string;
    }>('/auth/signup', payload),
  login: (payload: {accountKey: string; password: string}) =>
    postRequest<{
      accountKey: string;
      displayName: string;
      sessionToken: string;
      verified: boolean;
      authProvider?: string;
      avatarUrl?: string;
    }>('/auth/login', payload),
  googleLogin: (idToken: string) =>
    postRequest<{
      accountKey: string;
      displayName: string;
      sessionToken: string;
      verified: boolean;
      authProvider?: string;
      avatarUrl?: string;
    }>('/auth/google', {idToken}),
  verifyOtp: (accountKey: string, otp: string) =>
    postRequest<{accountKey: string; displayName: string; sessionToken: string; verified: boolean}>(
      '/auth/verify-otp',
      {accountKey, otp},
    ),
  searchPlaces: (q: string) =>
    request<import('./types').PlaceSuggestion[]>(
      `/jyotish/places?q=${encodeURIComponent(q)}`,
      'en',
    ),
};
