export interface SplitStemsResult {
  original: AudioBuffer;
  instrumental: AudioBuffer;
  vocal: AudioBuffer;
  isMonoSource: boolean;
  stereoWidthScore: number;
  vocalPeaks: number[];
  instrumentalPeaks: number[];
}

function getAudioContextClass(): typeof AudioContext {
  return (
    window.AudioContext ||
    (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext
  );
}

export async function decodeAudioFileToBuffer(file: File): Promise<AudioBuffer> {
  const arrayBuffer = await file.arrayBuffer();
  const Ctx = getAudioContextClass();
  const ctx = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    return decoded;
  } finally {
    await ctx.close().catch(() => {});
  }
}

export function extractWaveformPeaks(buffer: AudioBuffer, numBars = 64): number[] {
  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : ch0;
  const totalSamples = ch0.length;
  const blockSize = Math.max(1, Math.floor(totalSamples / numBars));
  const peaks: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < numBars; i++) {
    const start = i * blockSize;
    const end = Math.min(totalSamples, start + blockSize);
    const step = Math.max(1, Math.floor((end - start) / 64));
    let peak = 0;
    for (let j = start; j < end; j += step) {
      const mag = (Math.abs(ch0[j]) + Math.abs(ch1[j])) * 0.5;
      if (mag > peak) peak = mag;
    }
    peaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return peaks.map((p) => Math.min(1, p / maxPeak));
}

function computeStereoCorrelation(buffer: AudioBuffer): number {
  if (buffer.numberOfChannels < 2) return 1;
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const step = Math.max(1, Math.floor(left.length / 25000));
  let sumLR = 0;
  let sumLL = 0;
  let sumRR = 0;

  for (let i = 0; i < left.length; i += step) {
    const l = left[i];
    const r = right[i];
    sumLR += l * r;
    sumLL += l * l;
    sumRR += r * r;
  }

  const denom = Math.sqrt(sumLL * sumRR);
  if (denom < 1e-9) return 1;
  return Math.max(-1, Math.min(1, sumLR / denom));
}

async function renderFilteredBuffer(
  source: AudioBuffer,
  buildGraph: (ctx: OfflineAudioContext, srcNode: AudioBufferSourceNode) => AudioNode
): Promise<AudioBuffer> {
  const offline = new OfflineAudioContext(
    source.numberOfChannels,
    source.length,
    source.sampleRate
  );
  const srcNode = offline.createBufferSource();
  srcNode.buffer = source;
  const outNode = buildGraph(offline, srcNode);
  outNode.connect(offline.destination);
  srcNode.start(0);
  return offline.startRendering();
}

export async function splitSongIntoStems(source: AudioBuffer): Promise<SplitStemsResult> {
  const sampleRate = source.sampleRate;
  const length = source.length;
  const numChannels = Math.min(2, source.numberOfChannels);
  const correlation = computeStereoCorrelation(source);
  const isMonoSource = source.numberOfChannels < 2 || correlation > 0.965;
  const stereoWidthScore = Math.round(Math.max(0, Math.min(100, (1 - correlation) * 180)));

  const left = source.getChannelData(0);
  const right = numChannels > 1 ? source.getChannelData(1) : left;

  const Ctx = getAudioContextClass();
  const tempCtx = new Ctx();
  const rawSideBuffer = tempCtx.createBuffer(2, length, sampleRate);
  const rawMidBuffer = tempCtx.createBuffer(2, length, sampleRate);
  const rawLowKeepBuffer = tempCtx.createBuffer(2, length, sampleRate);
  await tempCtx.close().catch(() => {});

  const sideL = rawSideBuffer.getChannelData(0);
  const sideR = rawSideBuffer.getChannelData(1);
  const midL = rawMidBuffer.getChannelData(0);
  const midR = rawMidBuffer.getChannelData(1);
  const lowL = rawLowKeepBuffer.getChannelData(0);
  const lowR = rawLowKeepBuffer.getChannelData(1);

  for (let i = 0; i < length; i++) {
    const l = left[i];
    const r = right[i];
    const mid = (l + r) * 0.5;
    const diff = (l - r) * 0.5;

    // Mid-only energy (Lead vocals, snare center, bass)
    midL[i] = mid;
    midR[i] = mid;

    // Side stereo cancellation (removes center lead vocal)
    sideL[i] = diff * 1.15;
    sideR[i] = -diff * 1.15;

    // Preserve centered bass & kick in instrumental stem
    lowL[i] = mid;
    lowR[i] = mid;
  }

  let instrumental: AudioBuffer;
  let vocal: AudioBuffer;

  if (!isMonoSource) {
    // 1. High-passed Stereo Side (removes center vocals above 150Hz)
    const highSide = await renderFilteredBuffer(rawSideBuffer, (ctx, src) => {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 150;
      hp.Q.value = 0.7;

      const air = ctx.createBiquadFilter();
      air.type = 'highshelf';
      air.frequency.value = 4800;
      air.gain.value = 2.5;

      src.connect(hp);
      hp.connect(air);
      return air;
    });

    // 2. Low-passed Center Bass & Kick (< 155Hz preserved for solid karaoke groove)
    const lowBass = await renderFilteredBuffer(rawLowKeepBuffer, (ctx, src) => {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 155;
      lp.Q.value = 0.7;
      src.connect(lp);
      return lp;
    });

    // Merge Low Bass + Stereo Side into final Instrumental (Karaoke) Buffer
    const mergeCtx = new Ctx();
    instrumental = mergeCtx.createBuffer(2, length, sampleRate);
    await mergeCtx.close().catch(() => {});

    const instL = instrumental.getChannelData(0);
    const instR = instrumental.getChannelData(1);
    const hsL = highSide.getChannelData(0);
    const hsR = highSide.getChannelData(1);
    const lbL = lowBass.getChannelData(0);
    const lbR = lowBass.getChannelData(1);

    for (let i = 0; i < length; i++) {
      instL[i] = Math.max(-0.98, Math.min(0.98, hsL[i] + lbL[i] * 0.92));
      instR[i] = Math.max(-0.98, Math.min(0.98, hsR[i] + lbR[i] * 0.92));
    }

    // 3. Isolated Vocal Stem: Subtract side signal from mid, then focus 175Hz - 4.4kHz vocal band
    const mergeVocalCtx = new Ctx();
    const midMinusSide = mergeVocalCtx.createBuffer(2, length, sampleRate);
    await mergeVocalCtx.close().catch(() => {});
    const vmsL = midMinusSide.getChannelData(0);
    const vmsR = midMinusSide.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const midVal = midL[i];
      const sideEnergy = Math.abs(left[i] - right[i]) * 0.32;
      const attenuated =
        Math.abs(midVal) > sideEnergy
          ? midVal - Math.sign(midVal) * sideEnergy * 0.6
          : midVal * 0.25;
      vmsL[i] = attenuated;
      vmsR[i] = attenuated;
    }

    vocal = await renderFilteredBuffer(midMinusSide, (ctx, src) => {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 175;
      hp.Q.value = 0.8;

      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 1950;
      presence.Q.value = 1.1;
      presence.gain.value = 3.2;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 4600;
      lp.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 1.18;

      src.connect(hp);
      hp.connect(presence);
      presence.connect(lp);
      lp.connect(gain);
      return gain;
    });
  } else {
    // Mono Source Fallback: Dual-band Formant Vocal Notch vs Vocal Band-pass
    instrumental = await renderFilteredBuffer(rawMidBuffer, (ctx, src) => {
      const n1 = ctx.createBiquadFilter();
      n1.type = 'notch';
      n1.frequency.value = 520;
      n1.Q.value = 1.6;

      const n2 = ctx.createBiquadFilter();
      n2.type = 'notch';
      n2.frequency.value = 1350;
      n2.Q.value = 1.4;

      const n3 = ctx.createBiquadFilter();
      n3.type = 'notch';
      n3.frequency.value = 2650;
      n3.Q.value = 1.5;

      const bassBoost = ctx.createBiquadFilter();
      bassBoost.type = 'lowshelf';
      bassBoost.frequency.value = 180;
      bassBoost.gain.value = 2.5;

      src.connect(n1);
      n1.connect(n2);
      n2.connect(n3);
      n3.connect(bassBoost);
      return bassBoost;
    });

    vocal = await renderFilteredBuffer(rawMidBuffer, (ctx, src) => {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 220;
      hp.Q.value = 0.9;

      const boost = ctx.createBiquadFilter();
      boost.type = 'peaking';
      boost.frequency.value = 1600;
      boost.Q.value = 1.0;
      boost.gain.value = 4.0;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3800;
      lp.Q.value = 0.8;

      src.connect(hp);
      hp.connect(boost);
      boost.connect(lp);
      return lp;
    });
  }

  return {
    original: source,
    instrumental,
    vocal,
    isMonoSource,
    stereoWidthScore,
    vocalPeaks: extractWaveformPeaks(vocal, 56),
    instrumentalPeaks: extractWaveformPeaks(instrumental, 56),
  };
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const dataByteLength = length * numChannels * bytesPerSample;
  const totalLength = 44 + dataByteLength;

  const wavBuffer = new ArrayBuffer(totalLength);
  const view = new DataView(wavBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const ch0 = buffer.getChannelData(0);
  const ch1 = numChannels > 1 ? buffer.getChannelData(1) : ch0;

  let offset = 44;
  for (let i = 0; i < length; i++) {
    const s0 = Math.max(-1, Math.min(1, ch0[i]));
    view.setInt16(offset, s0 < 0 ? s0 * 0x8000 : s0 * 0x7fff, true);
    offset += 2;
    if (numChannels > 1) {
      const s1 = Math.max(-1, Math.min(1, ch1[i]));
      view.setInt16(offset, s1 < 0 ? s1 * 0x8000 : s1 * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([wavBuffer], {type: 'audio/wav'});
}

export async function encodeVocalClipBase64(
  vocalBuffer: AudioBuffer,
  maxSeconds = 35
): Promise<string> {
  const targetRate = 16000;
  const clipDuration = Math.min(maxSeconds, vocalBuffer.duration);
  const frameCount = Math.max(1600, Math.floor(clipDuration * targetRate));

  const offline = new OfflineAudioContext(1, frameCount, targetRate);
  const src = offline.createBufferSource();
  src.buffer = vocalBuffer;
  src.connect(offline.destination);
  src.start(0);
  const rendered = await offline.startRendering();

  const wavBlob = audioBufferToWavBlob(rendered);
  const bytes = new Uint8Array(await wavBlob.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function createDemoStereoSongBuffer(): Promise<AudioBuffer> {
  const sampleRate = 44100;
  const durationSec = 16;
  const offline = new OfflineAudioContext(2, sampleRate * durationSec, sampleRate);

  const master = offline.createGain();
  master.gain.value = 0.85;
  master.connect(offline.destination);

  // Progression: C - G - Am - F (4 seconds each)
  const chordFreqs = [
    {bass: 130.81, notes: [261.63, 329.63, 392.0]},
    {bass: 98.0, notes: [246.94, 293.66, 392.0]},
    {bass: 110.0, notes: [220.0, 261.63, 329.63]},
    {bass: 87.31, notes: [220.0, 261.63, 349.23]},
  ];

  // Wide Stereo Instrument Chords + Centered Bass + Stereo Percussion
  chordFreqs.forEach((ch, barIdx) => {
    const startT = barIdx * 4;

    // Centered Bass (stays in karaoke instrumental)
    [0, 1.5, 2.0, 3.0].forEach((beatOff) => {
      const osc = offline.createOscillator();
      const g = offline.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(ch.bass, startT + beatOff);
      g.gain.setValueAtTime(0.001, startT + beatOff);
      g.gain.exponentialRampToValueAtTime(0.32, startT + beatOff + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, startT + beatOff + 0.45);
      osc.connect(g);
      g.connect(master);
      osc.start(startT + beatOff);
      osc.stop(startT + beatOff + 0.48);
    });

    // Wide Stereo Guitar / Keyboard Arpeggios (pan L & R)
    ch.notes.forEach((freq, noteIdx) => {
      const panner = offline.createStereoPanner();
      panner.pan.value = noteIdx === 0 ? -0.65 : noteIdx === 1 ? 0.65 : -0.4;
      panner.connect(master);

      for (let sub = 0; sub < 8; sub++) {
        const t = startT + sub * 0.5 + noteIdx * 0.06;
        const osc = offline.createOscillator();
        const g = offline.createGain();
        osc.type = 'sawtooth';
        const lp = offline.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1600;

        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(lp);
        lp.connect(g);
        g.connect(panner);
        osc.start(t);
        osc.stop(t + 0.45);
      }
    });
  });

  // Center-Panned Lead Vocal Melody (will isolate cleanly into Vocal Stem and disappear in Karaoke!)
  const melody = [
    {t: 0.4, f: 523.25, d: 0.6},
    {t: 1.1, f: 587.33, d: 0.6},
    {t: 1.8, f: 659.25, d: 0.9},
    {t: 2.8, f: 523.25, d: 0.8},
    {t: 4.4, f: 587.33, d: 0.7},
    {t: 5.2, f: 659.25, d: 0.7},
    {t: 6.0, f: 587.33, d: 1.0},
    {t: 7.2, f: 493.88, d: 0.6},
    {t: 8.4, f: 523.25, d: 0.7},
    {t: 9.2, f: 587.33, d: 0.7},
    {t: 10.0, f: 659.25, d: 0.9},
    {t: 11.1, f: 440.0, d: 0.7},
    {t: 12.4, f: 440.0, d: 0.6},
    {t: 13.1, f: 523.25, d: 0.7},
    {t: 14.0, f: 587.33, d: 0.8},
    {t: 14.9, f: 523.25, d: 0.9},
  ];

  melody.forEach((m) => {
    const osc = offline.createOscillator();
    const mod = offline.createOscillator();
    const modG = offline.createGain();
    const formant = offline.createBiquadFilter();
    const g = offline.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(m.f, m.t);

    // Expressive vocal vibrato
    mod.frequency.value = 5.4;
    modG.gain.value = 5;
    mod.connect(modG);
    modG.connect(osc.frequency);

    formant.type = 'bandpass';
    formant.frequency.value = 1150;
    formant.Q.value = 1.4;

    g.gain.setValueAtTime(0.001, m.t);
    g.gain.exponentialRampToValueAtTime(0.42, m.t + 0.08);
    g.gain.setValueAtTime(0.36, m.t + m.d - 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, m.t + m.d);

    osc.connect(formant);
    formant.connect(g);
    g.connect(master);
    osc.start(m.t);
    mod.start(m.t);
    osc.stop(m.t + m.d + 0.02);
    mod.stop(m.t + m.d + 0.02);
  });

  return offline.startRendering();
}
