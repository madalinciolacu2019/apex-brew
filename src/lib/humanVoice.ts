export interface VoiceOptions {
  persona?: 'bono' | 'fred' | 'barista';
  onStart?: () => void;
  onEnd?: () => void;
}

export function prepareTextForSpeech(text: string): string {
  return text.trim();
}

export async function findBestHumanVoice(_persona: 'bono' | 'fred' | 'barista' = 'bono'): Promise<SpeechSynthesisVoice | null> {
  return null;
}

export async function speakHumanVoice(
  _text: string,
  options: VoiceOptions = {}
): Promise<void> {
  if (options.onEnd) {
    options.onEnd();
  }
}

export function stopHumanVoice(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
