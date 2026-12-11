export type InstrumentTimbre = 'piano' | 'harmonium' | 'veena' | 'vocal' | 'flute' | 'violin' | 'guitar';
export type DrumPadId = 'kick' | 'snare' | 'hihat' | 'openhat' | 'tom' | 'crash' | 'tabla-dayan' | 'tabla-bayan';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SWARA_NAMES = ['S', 'R1', 'R2', 'G2', 'G3', 'M1', 'M2', 'P', 'D1', 'D2', 'N2', 'N3'];

class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private droneGain: GainNode | null = null;
  private droneOscillators: OscillatorNode[] = [];

  public getContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playNote(freq: number, timbre: InstrumentTimbre = 'piano', durationSec = 0.65): void {
    const ctx = this.getContext();
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);

    if (timbre === 'piano') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.18, now);

      osc1.connect(masterGain);
      osc2.connect(g2);
      g2.connect(masterGain);

      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.32, now + 0.015);
      masterGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + durationSec + 0.05);
      osc2.stop(now + durationSec + 0.05);
    } else if (timbre === 'harmonium') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.003, now);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);

      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.linearRampToValueAtTime(0.15, now + 0.06);
      masterGain.gain.setValueAtTime(0.14, now + durationSec * 0.75);
      masterGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + durationSec + 0.05);
      osc2.stop(now + durationSec + 0.05);
    } else if (timbre === 'veena' || timbre === 'guitar') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(timbre === 'guitar' ? 2400 : 1800, now);
      filter.frequency.exponentialRampToValueAtTime(450, now + durationSec);

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq, now);

      osc1.connect(filter);
      filter.connect(masterGain);
      osc2.connect(masterGain);

      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.28, now + 0.008);
      masterGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec * 1.25);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + durationSec * 1.3);
      osc2.stop(now + durationSec * 1.3);
    } else if (timbre === 'flute') {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      lfo.frequency.setValueAtTime(5.2, now);
      lfoGain.gain.setValueAtTime(2.5, now);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(masterGain);

      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.linearRampToValueAtTime(0.26, now + 0.09);
      masterGain.gain.setValueAtTime(0.23, now + durationSec * 0.72);
      masterGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

      lfo.start(now);
      osc.start(now);
      lfo.stop(now + durationSec + 0.05);
      osc.stop(now + durationSec + 0.05);
    } else if (timbre === 'violin') {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq * 1.8, now);
      filter.Q.setValueAtTime(1.1, now);

      lfo.frequency.setValueAtTime(5.8, now);
      lfoGain.gain.setValueAtTime(3.2, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      osc.connect(filter);
      filter.connect(masterGain);

      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.linearRampToValueAtTime(0.22, now + 0.12);
      masterGain.gain.setValueAtTime(0.2, now + durationSec * 0.75);
      masterGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

      lfo.start(now);
      osc.start(now);
      lfo.stop(now + durationSec + 0.05);
      osc.stop(now + durationSec + 0.05);
    } else {
      // Rich multi-formant Vocal timbre with subtle natural vibrato
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const formant1 = ctx.createBiquadFilter();
      const formant2 = ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      subOsc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      subOsc.frequency.setValueAtTime(freq, now);

      lfo.frequency.setValueAtTime(5.4, now);
      lfoGain.gain.setValueAtTime(Math.max(1.8, freq * 0.008), now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfoGain.connect(subOsc.frequency);

      formant1.type = 'bandpass';
      formant1.frequency.setValueAtTime(720, now);
      formant1.Q.setValueAtTime(2.4, now);

      formant2.type = 'bandpass';
      formant2.frequency.setValueAtTime(1250, now);
      formant2.Q.setValueAtTime(3.2, now);

      const f1Gain = ctx.createGain();
      f1Gain.gain.setValueAtTime(0.65, now);
      const f2Gain = ctx.createGain();
      f2Gain.gain.setValueAtTime(0.35, now);
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.45, now);

      osc.connect(formant1);
      osc.connect(formant2);
      formant1.connect(f1Gain);
      formant2.connect(f2Gain);
      f1Gain.connect(masterGain);
      f2Gain.connect(masterGain);

      subOsc.connect(subGain);
      subGain.connect(masterGain);

      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.linearRampToValueAtTime(0.28, now + 0.08);
      masterGain.gain.setValueAtTime(0.25, now + durationSec * 0.72);
      masterGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

      lfo.start(now);
      osc.start(now);
      subOsc.start(now);
      lfo.stop(now + durationSec + 0.05);
      osc.stop(now + durationSec + 0.05);
      subOsc.stop(now + durationSec + 0.05);
    }
  }

  public strumGuitarChord(freqs: number[]): void {
    freqs.forEach((f, idx) => {
      window.setTimeout(() => {
        this.playNote(f, 'guitar', 1.15);
      }, idx * 28);
    });
  }

  public playDrumHit(padId: DrumPadId): void {
    const ctx = this.getContext();
    const now = ctx.currentTime;

    if (padId === 'kick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      gain.gain.setValueAtTime(0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (padId === 'snare') {
      const bufferSize = Math.floor(ctx.sampleRate * 0.16);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(900, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    } else if (padId === 'hihat' || padId === 'openhat' || padId === 'crash') {
      const dur = padId === 'hihat' ? 0.06 : padId === 'openhat' ? 0.28 : 0.6;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(padId === 'crash' ? 3200 : 6000, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(padId === 'crash' ? 0.3 : 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    } else if (padId === 'tom') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (padId === 'tabla-dayan') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(261.63, now);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (padId === 'tabla-bayan') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.linearRampToValueAtTime(155, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(78, now + 0.32);
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    }
  }

  public playChord(
    freqs: number[],
    timbre: InstrumentTimbre = 'piano',
    durationSec = 0.85,
    strumDelayMs = 36
  ): void {
    const gapMs = timbre === 'guitar' || timbre === 'veena' ? strumDelayMs : 12;
    freqs.forEach((f, idx) => {
      if (!Number.isFinite(f) || f <= 0) return;
      if (gapMs <= 0 || idx === 0) {
        this.playNote(f, timbre, durationSec);
      } else {
        window.setTimeout(() => {
          this.playNote(f, timbre, durationSec);
        }, idx * gapMs);
      }
    });
  }

  public startDrone(baseFreq = 261.63): void {
    this.stopDrone();
    const ctx = this.getContext();
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(850, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.8);

    filter.connect(gain);
    gain.connect(ctx.destination);

    const ratios = [0.5, 0.75, 1.0, 1.0025];
    const oscs = ratios.map((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);
      osc.connect(filter);
      osc.start(now);
      return osc;
    });

    this.droneGain = gain;
    this.droneOscillators = oscs;
  }

  public stopDrone(): void {
    if (this.droneGain && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.droneGain.gain.linearRampToValueAtTime(0.0001, now + 0.15);
      } catch {
        // ignore audio scheduling edge
      }
    }
    const oscs = this.droneOscillators;
    this.droneOscillators = [];
    setTimeout(() => {
      oscs.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // already stopped
        }
      });
    }, 180);
  }

  public playInTuneChime(): void {
    const ctx = this.getContext();
    const now = ctx.currentTime;
    [880, 1318.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.08 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.24);
    });
  }

  public playMetronomeClick(accent: boolean): void {
    const ctx = this.getContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 1200 : 780, now);
    osc.frequency.exponentialRampToValueAtTime(accent ? 520 : 380, now + 0.045);

    gain.gain.setValueAtTime(accent ? 0.35 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  }
}

export function detectPitchAutocorrelation(buf: Float32Array, sampleRate: number): number | null {
  let rms = 0;
  for (let i = 0; i < buf.length; i++) {
    rms += buf[i] * buf[i];
  }
  rms = Math.sqrt(rms / buf.length);
  if (rms < 0.012) return null;

  // Normalized Square Difference Function (McLeod Pitch Method style) for accurate Guitar low E2 (82Hz) to E6
  const maxLag = Math.min(Math.floor(sampleRate / 65), Math.floor(buf.length * 0.65));
  const minLag = Math.max(12, Math.floor(sampleRate / 1200));
  const nsdf = new Float32Array(maxLag);

  for (let tau = minLag; tau < maxLag; tau++) {
    let acf = 0;
    let divisorM = 0;
    const limit = buf.length - tau;
    for (let i = 0; i < limit; i++) {
      const a = buf[i];
      const b = buf[i + tau];
      acf += a * b;
      divisorM += a * a + b * b;
    }
    nsdf[tau] = divisorM > 0 ? (2 * acf) / divisorM : 0;
  }

  // Find key maxima above clarity threshold
  let bestLag = -1;
  let bestVal = 0;
  let inPositiveRegion = false;
  let regionMaxLag = -1;
  let regionMaxVal = 0;

  for (let tau = minLag; tau < maxLag - 1; tau++) {
    const val = nsdf[tau];
    if (val > 0) {
      inPositiveRegion = true;
      if (val > regionMaxVal) {
        regionMaxVal = val;
        regionMaxLag = tau;
      }
    } else if (inPositiveRegion) {
      if (regionMaxVal > bestVal) {
        bestVal = regionMaxVal;
        bestLag = regionMaxLag;
      }
      // Accept first strong fundamental peak >= 0.78 to avoid subharmonic octave drop
      if (bestVal >= 0.78) break;
      inPositiveRegion = false;
      regionMaxVal = 0;
    }
  }
  if (inPositiveRegion && regionMaxVal > bestVal) {
    bestVal = regionMaxVal;
    bestLag = regionMaxLag;
  }

  if (bestLag <= minLag || bestVal < 0.45) return null;

  // Parabolic interpolation around bestLag for sub-cent tuning precision
  const y1 = nsdf[bestLag - 1] ?? bestVal;
  const y2 = bestVal;
  const y3 = nsdf[bestLag + 1] ?? bestVal;
  const denom = 2 * (2 * y2 - y1 - y3);
  const refinedLag = denom !== 0 ? bestLag + (y3 - y1) / denom : bestLag;

  const freq = sampleRate / refinedLag;
  if (freq < 65 || freq > 1250) return null;
  return freq;
}

export interface DetectedLiveChord {
  chordName: string;
  root: string;
  quality: 'Major' | 'Minor' | '7th';
  notes: string[];
  confidence: number;
}

export function detectChordFromSpectrum(
  byteFreqData: Uint8Array,
  sampleRate: number,
  fftSize: number
): DetectedLiveChord | null {
  const chroma = new Float32Array(12);
  let totalEnergy = 0;
  const nyquist = sampleRate / 2;
  const binHz = nyquist / byteFreqData.length;

  for (let i = 2; i < byteFreqData.length; i++) {
    const hz = i * binHz;
    if (hz < 70 || hz > 1200) continue;
    const amp = byteFreqData[i] / 255;
    if (amp < 0.08) continue;
    const energy = amp * amp;
    const midi = Math.round(69 + 12 * Math.log2(hz / 440));
    const pc = ((midi % 12) + 12) % 12;
    chroma[pc] += energy;
    totalEnergy += energy;
  }

  if (totalEnergy < 0.45) return null;

  for (let c = 0; c < 12; c++) {
    chroma[c] /= totalEnergy;
  }

  let bestScore = -1;
  let bestRoot = 0;
  let bestQuality: 'Major' | 'Minor' | '7th' = 'Major';

  const templates: {quality: 'Major' | 'Minor' | '7th'; intervals: number[]; suffix: string}[] = [
    {quality: 'Major', intervals: [0, 4, 7], suffix: ''},
    {quality: 'Minor', intervals: [0, 3, 7], suffix: 'm'},
    {quality: '7th', intervals: [0, 4, 7, 10], suffix: '7'},
  ];

  for (let root = 0; root < 12; root++) {
    for (const tpl of templates) {
      let score = 0;
      const inChord = new Set(tpl.intervals.map((iv) => (root + iv) % 12));
      for (let pc = 0; pc < 12; pc++) {
        if (inChord.has(pc)) {
          score += chroma[pc] * (pc === root ? 1.25 : 1.0);
        } else {
          score -= chroma[pc] * 0.45;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestRoot = root;
        bestQuality = tpl.quality;
      }
    }
  }

  if (bestScore < 0.28) return null;

  const rootName = NOTE_NAMES[bestRoot];
  const suffix = bestQuality === 'Minor' ? 'm' : bestQuality === '7th' ? '7' : '';
  const intervals =
    bestQuality === 'Minor' ? [0, 3, 7] : bestQuality === '7th' ? [0, 4, 7, 10] : [0, 4, 7];

  return {
    chordName: `${rootName}${suffix}`,
    root: rootName,
    quality: bestQuality,
    notes: intervals.map((iv) => NOTE_NAMES[(bestRoot + iv) % 12]),
    confidence: Math.min(99, Math.round(bestScore * 110)),
  };
}

export function freqToNoteDetails(freq: number) {
  const midiFloat = 69 + 12 * Math.log2(freq / 440);
  const midiRounded = Math.round(midiFloat);
  const cents = Math.round((midiFloat - midiRounded) * 100);
  const noteName = NOTE_NAMES[((midiRounded % 12) + 12) % 12];
  const swaraName = SWARA_NAMES[((midiRounded % 12) + 12) % 12];
  const octave = Math.floor(midiRounded / 12) - 1;
  return {
    noteId: `${noteName}${octave}`,
    swara: swaraName,
    cents,
    freq: Number(freq.toFixed(1)),
  };
}

export const audioEngine = new StudioAudioEngine();
