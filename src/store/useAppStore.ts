import { create } from 'zustand';
import type { AnswersMap, Language, ProctorFlag, ResultEvaluation } from '../../content/rules/types.ts';

interface AppState {
  sessionId: string | null;
  language: Language;
  isUrgentNow: boolean;
  activeModuleId: string | null;
  answers: AnswersMap;
  currentQuestionIndex: number;
  proctorRedOverride: boolean;
  proctorClarification: { en: string; hi: string } | null;
  proctorFlags: ProctorFlag[];
  result: ResultEvaluation | null;
  bannerDismissed: boolean;
  deletedNoticeVisible: boolean;

  setLanguage: (lang: Language) => void;
  setUrgentNow: (val: boolean) => void;
  setSessionId: (id: string | null) => void;
  startModule: (moduleId: string, presetAnswers?: AnswersMap, startIndex?: number, forceRed?: boolean) => void;
  setAnswer: (questionId: string, value: string | string[]) => void;
  setAnswersBulk: (answers: AnswersMap) => void;
  setCurrentQuestionIndex: (idx: number) => void;
  setProctorState: (params: {
    redOverride?: boolean;
    clarification?: { en: string; hi: string } | null;
    flags?: ProctorFlag[];
  }) => void;
  setResult: (res: ResultEvaluation | null) => void;
  dismissBanner: () => void;
  clearDeletedNotice: () => void;
  deleteEverything: () => Promise<void>;
}

const initialSessionId =
  typeof window !== 'undefined' ? window.sessionStorage.getItem('nyaysahayak_sid') : null;
const initialLang: Language =
  typeof window !== 'undefined' && window.sessionStorage.getItem('nyaysahayak_lang') === 'hi'
    ? 'hi'
    : 'en';

export const useAppStore = create<AppState>((set, get) => ({
  sessionId: initialSessionId,
  language: initialLang,
  isUrgentNow: false,
  activeModuleId: null,
  answers: {},
  currentQuestionIndex: 0,
  proctorRedOverride: false,
  proctorClarification: null,
  proctorFlags: [],
  result: null,
  bannerDismissed: false,
  deletedNoticeVisible: false,

  setLanguage: (lang) => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('nyaysahayak_lang', lang);
    }
    set({ language: lang });
  },

  setUrgentNow: (val) => set({ isUrgentNow: val }),

  setSessionId: (id) => {
    if (typeof window !== 'undefined') {
      if (id) window.sessionStorage.setItem('nyaysahayak_sid', id);
      else window.sessionStorage.removeItem('nyaysahayak_sid');
    }
    set({ sessionId: id });
  },

  startModule: (moduleId, presetAnswers = {}, startIndex = 0, forceRed = false) =>
    set({
      activeModuleId: moduleId,
      answers: { ...presetAnswers },
      currentQuestionIndex: startIndex,
      proctorRedOverride: forceRed,
      proctorClarification: null,
      proctorFlags: [],
      result: null,
      deletedNoticeVisible: false,
    }),

  setAnswer: (questionId, value) =>
    set((state) => ({
      answers: { ...state.answers, [questionId]: value },
    })),

  setAnswersBulk: (answers) => set({ answers: { ...answers } }),

  setCurrentQuestionIndex: (idx) => set({ currentQuestionIndex: Math.max(0, idx) }),

  setProctorState: ({ redOverride, clarification, flags }) =>
    set((state) => ({
      proctorRedOverride: redOverride ?? state.proctorRedOverride,
      proctorClarification: clarification !== undefined ? clarification : state.proctorClarification,
      proctorFlags: flags ?? state.proctorFlags,
    })),

  setResult: (res) => set({ result: res }),

  dismissBanner: () => set({ bannerDismissed: true }),

  clearDeletedNotice: () => set({ deletedNoticeVisible: false }),

  deleteEverything: async () => {
    const sid = get().sessionId;
    if (sid) {
      try {
        await fetch(`/api/session/${encodeURIComponent(sid)}`, { method: 'DELETE' });
      } catch {
        // Ignore network errors when offline
      }
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('nyaysahayak_sid');
    }
    set({
      sessionId: null,
      isUrgentNow: false,
      activeModuleId: null,
      answers: {},
      currentQuestionIndex: 0,
      proctorRedOverride: false,
      proctorClarification: null,
      proctorFlags: [],
      result: null,
      deletedNoticeVisible: true,
    });
  },
}));
