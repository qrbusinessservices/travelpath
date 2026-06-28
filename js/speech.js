/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * Spoken instructions help guests who are carrying items or who find maps hard
 * to read. The browser's built-in speech engine is used so no audio recording,
 * microphone permission, or external speech service is required.
 */

export class SpeechGuide {
  constructor({ language = 'en-CA', rate = 0.92, pitch = 1, volume = 1 } = {}) {
    this.language = language;
    this.rate = rate;
    this.pitch = pitch;
    this.volume = volume;
    this.enabled = true;
    this.voices = [];
    this.preferredVoice = null;

    if ('speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener('voiceschanged', () => this.refreshVoices());
    }
  }

  get supported() {
    return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  }

  refreshVoices() {
    if (!this.supported) return;
    this.voices = window.speechSynthesis.getVoices();
    this.preferredVoice = this.voices.find((voice) => voice.lang === 'en-CA')
      || this.voices.find((voice) => voice.lang.startsWith('en'))
      || null;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.cancel();
  }

  speak(text, { interrupt = true } = {}) {
    if (!this.enabled || !this.supported || !text) return false;
    if (interrupt) window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = this.language;
    utterance.rate = this.rate;
    utterance.pitch = this.pitch;
    utterance.volume = this.volume;
    if (this.preferredVoice) utterance.voice = this.preferredVoice;

    window.speechSynthesis.speak(utterance);
    return true;
  }

  cancel() {
    if (this.supported) window.speechSynthesis.cancel();
  }
}
