import React, { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import type { Language } from '../../content/rules/types.ts';
import { t } from '../../lib/i18n.ts';

interface VoiceInputProps {
  language: Language;
  onTranscript: (text: string) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export const VoiceInput: React.FC<VoiceInputProps> = ({ language, onTranscript }) => {
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  const handleToggle = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setUnsupported(true);
      return;
    }

    if (listening) return;

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      setListening(true);
      setUnsupported(false);

      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript || '';
        if (transcript) onTranscript(transcript);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setUnsupported(true);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={listening ? t(language, 'entry.voiceListening') : t(language, 'entry.voiceStart')}
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
          listening
            ? 'border-[#B45309] bg-amber-50 text-[#92400E]'
            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        {listening ? <MicOff className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
        <span>{listening ? t(language, 'entry.voiceListening') : t(language, 'entry.voiceStart')}</span>
      </button>
      {unsupported && (
        <span className="text-xs text-slate-500">{t(language, 'entry.voiceUnsupported')}</span>
      )}
    </div>
  );
};
