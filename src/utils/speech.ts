export interface SpeechResult {
  supported: boolean;
  hasMandarinVoice: boolean;
}

function findMandarinVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const exact = voices.find((v) => v.lang.toLowerCase() === 'zh-cn');
  if (exact) return exact;
  const simplified = voices.find((v) => v.lang.toLowerCase().startsWith('zh-hans'));
  if (simplified) return simplified;
  return voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
}

export function getSpeechStatus(): SpeechResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { supported: false, hasMandarinVoice: false };
  }
  const voices = window.speechSynthesis.getVoices();
  return {
    supported: true,
    hasMandarinVoice: Boolean(findMandarinVoice(voices)),
  };
}

export function speakMandarin(text: string, rate = 0.9): SpeechResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { supported: false, hasMandarinVoice: false };
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = rate;
  utterance.pitch = 1;

  const voices = synth.getVoices();
  const voice = findMandarinVoice(voices);
  if (voice) {
    utterance.voice = voice;
  }

  synth.speak(utterance);
  return {
    supported: true,
    hasMandarinVoice: Boolean(voice) || voices.length === 0,
  };
}
