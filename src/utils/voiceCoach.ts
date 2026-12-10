const LANG_TO_BCP47: Record<string, string> = {
  ml: 'ml-IN',
  en: 'en-US',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  es: 'es-ES',
  ar: 'ar-SA',
  ja: 'ja-JP',
  ko: 'ko-KR',
  fr: 'fr-FR',
  de: 'de-DE',
};

let activeAudioEl: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;

export function stopVoiceCoach(): void {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface VoicePlaybackResult {
  source: 'studio-tts' | 'device-voice';
  audioUrl?: string;
}

export async function speakVoiceCoach(
  text: string,
  langCode: string,
  style = 'Warm, patient music teacher speaking clearly'
): Promise<VoicePlaybackResult> {
  stopVoiceCoach();
  const clean = text.trim();
  if (!clean) {
    throw new Error('No script provided.');
  }

  // 1. Try high-fidelity Studio TTS backend first
  try {
    const res = await fetch('/api/music/voice', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({text: clean, style}),
    });
    if (res.ok) {
      const data = (await res.json()) as {audioBase64?: string};
      if (data.audioBase64) {
        const binaryStr = atob(data.audioBase64);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        const blob = new Blob([bytes], {type: 'audio/wav'});
        const url = URL.createObjectURL(blob);
        activeObjectUrl = url;
        const audio = new Audio(url);
        activeAudioEl = audio;
        await audio.play();
        return {source: 'studio-tts', audioUrl: url};
      }
    }
  } catch {
    // Fall through cleanly to offline SpeechSynthesis voice
  }

  // 2. Offline / instant browser speech synthesis fallback
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    return new Promise<VoicePlaybackResult>((resolve, reject) => {
      try {
        const utterance = new SpeechSynthesisUtterance(clean);
        const bcp = LANG_TO_BCP47[langCode] || 'en-US';
        utterance.lang = bcp;
        utterance.rate = 0.92;
        utterance.pitch = 1.02;

        const voices = window.speechSynthesis.getVoices();
        const exactVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith(langCode.toLowerCase())) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en'));
        if (exactVoice) {
          utterance.voice = exactVoice;
        }

        utterance.onstart = () => resolve({source: 'device-voice'});
        utterance.onerror = () => resolve({source: 'device-voice'});
        window.speechSynthesis.speak(utterance);
        // Resolve shortly if onstart does not fire immediately on some webviews
        window.setTimeout(() => resolve({source: 'device-voice'}), 200);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Voice synthesis unavailable'));
      }
    });
  }

  throw new Error('Voice synthesis unavailable on this device.');
}
