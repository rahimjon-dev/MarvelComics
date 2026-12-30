// Pronunciation with the device's own voices: free, but not every device has
// every language, so the button is shown only where a voice exists.
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;

// Phones have hundreds of voices and listing them is slow, so each language is looked up once.
const found = new Map();
function voiceFor(lang) {
  if (!found.has(lang)) {
    const voices = synth?.getVoices() || [];
    if (!voices.length) return undefined; // still loading: ask again next time
    found.set(lang, voices.find((v) => v.lang.toLowerCase().startsWith(lang)));
  }
  return found.get(lang);
}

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
  const changed = () => {
    found.clear();
    fn();
  };
  synth?.addEventListener?.('voiceschanged', changed);
  return () => synth?.removeEventListener?.('voiceschanged', changed);
}
