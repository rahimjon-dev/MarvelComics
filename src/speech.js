// Pronunciation with the device's own voices: free, but not every device has
// every language, so the button is shown only where a voice exists.
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;

const voiceFor = (lang) => synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));

export const canSpeak = (lang) => Boolean(voiceFor(lang));

export function speak(text, lang) {
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voiceFor(lang) || null;
  u.lang = u.voice?.lang || lang;
  u.rate = 0.9;
  synth.speak(u);
}

export function onVoices(fn) {
  synth?.addEventListener?.('voiceschanged', fn);
  return () => synth?.removeEventListener?.('voiceschanged', fn);
}
