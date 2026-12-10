import {findGuitarChordOrTriad, findNoteById} from '../data/musicTheory';
import {audioBufferToWavBlob} from './stemSplitter';

export type ComposerLeadTimbre = 'piano' | 'flute' | 'veena' | 'violin' | 'guitar';
export type ChordFeel = 'strum' | 'arp' | 'block';
export type SectionTag = 'Intro' | 'Pallavi / Verse 1' | 'Anupallavi / Chorus' | 'Charanam / Verse 2' | 'Outro';

export interface ArrangedBar {
  id: string;
  section: SectionTag;
  chord: string;
  feel: ChordFeel;
}

export interface DrumGridState {
  kick: boolean[];
  snare: boolean[];
  hihat: boolean[];
  bayan: boolean[];
}

export interface TrackLevels {
  melodyMute: boolean;
  chordsMute: boolean;
  bassMute: boolean;
  drumsMute: boolean;
  melodyVol: number;
  chordsVol: number;
  bassVol: number;
  drumsVol: number;
}

export interface ComposerProject {
  id: string;
  title: string;
  updatedAt: number;
  scaleId: string;
  bpm: number;
  leadTimbre: ComposerLeadTimbre;
  bars: ArrangedBar[];
  melodySteps: string[]; // 16 steps of noteId (e.g. 'C4') or '-'
  drums: DrumGridState;
  lyrics: {
    verse1: string;
    chorus: string;
    verse2: string;
  };
  levels: TrackLevels;
}

export interface DrumPreset {
  id: string;
  labelMl: string;
  labelEn: string;
  bpm: number;
  drums: DrumGridState;
}

export const DRUM_PRESETS: DrumPreset[] = [
  {
    id: 'malayalam-melody',
    labelMl: 'മലയാളം മെലഡി',
    labelEn: 'Malayalam Melody',
    bpm: 88,
    drums: {
      kick: [true, false, false, false, false, false, true, false, true, false, false, false, false, false, false, false],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
      hihat: [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false],
      bayan: [true, false, false, true, false, false, true, false, false, false, true, false, false, true, false, false],
    },
  },
  {
    id: 'acoustic-pop',
    labelMl: 'അക്കോസ്റ്റിക് പോപ്പ്',
    labelEn: 'Acoustic Pop (4/4)',
    bpm: 104,
    drums: {
      kick: [true, false, false, false, false, false, false, true, true, false, true, false, false, false, false, false],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
      hihat: [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true],
      bayan: [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
    },
  },
  {
    id: 'sufi-6-8',
    labelMl: 'സൂഫി 6/8 ദാദ്ര',
    labelEn: 'Sufi 6/8 Dadra',
    bpm: 96,
    drums: {
      kick: [true, false, false, false, false, false, true, false, false, true, false, false, false, false, false, false],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
      hihat: [true, false, true, true, false, true, true, false, true, true, false, true, true, false, true, false],
      bayan: [true, false, false, true, false, false, true, false, false, true, false, true, false, false, true, false],
    },
  },
  {
    id: 'adi-tala',
    labelMl: 'ആദിതാളം ഫ്യൂഷൻ',
    labelEn: 'Adi Tala Fusion',
    bpm: 84,
    drums: {
      kick: [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
      snare: [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
      hihat: [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false],
      bayan: [true, false, false, true, false, true, false, false, true, false, false, true, false, false, true, false],
    },
  },
];

export const COMMON_CHORD_BANK = [
  'C',
  'Dm',
  'Em',
  'F',
  'G',
  'Am',
  'G7',
  'C7',
  'D',
  'E',
  'A',
  'Bm',
  'F#m',
  'Bb',
  'Cm',
  'Gm',
  'D7',
  'A7',
  'E7',
];

function scheduleLeadNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  freq: number,
  timbre: ComposerLeadTimbre,
  durationSec: number,
  volume: number
): void {
  const gain = ctx.createGain();
  gain.connect(dest);
  const peak = Math.max(0.001, 0.28 * volume);

  if (timbre === 'piano') {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 2, when);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.18, when);
    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, when + durationSec);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + durationSec + 0.03);
    osc2.stop(when + durationSec + 0.03);
  } else if (timbre === 'flute') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    osc.connect(gain);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(peak * 0.9, when + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0005, when + durationSec);
    osc.start(when);
    osc.stop(when + durationSec + 0.03);
  } else if (timbre === 'violin') {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, when);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 1.8, when);
    filter.Q.setValueAtTime(1.1, when);
    osc.connect(filter);
    filter.connect(gain);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(peak * 0.8, when + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0005, when + durationSec);
    osc.start(when);
    osc.stop(when + durationSec + 0.03);
  } else {
    // veena or guitar pluck
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(timbre === 'guitar' ? 2300 : 1750, when);
    filter.frequency.exponentialRampToValueAtTime(420, when + durationSec);
    osc.connect(filter);
    filter.connect(gain);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak * 0.9, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, when + durationSec);
    osc.start(when);
    osc.stop(when + durationSec + 0.03);
  }
}

function scheduleChordVoices(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  chordName: string,
  feel: ChordFeel,
  durationSec: number,
  volume: number
): void {
  const chord = findGuitarChordOrTriad(chordName);
  const freqs = chord.freqs.slice(0, 4);
  if (freqs.length === 0) return;

  freqs.forEach((freq, idx) => {
    const offset =
      feel === 'strum' ? idx * 0.024 : feel === 'arp' ? idx * (durationSec / freqs.length) : 0;
    const noteDur = feel === 'arp' ? Math.max(0.2, durationSec * 0.45) : durationSec;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = feel === 'block' ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(freq, when + offset);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(feel === 'block' ? 1400 : 1900, when + offset);
    filter.frequency.exponentialRampToValueAtTime(480, when + offset + noteDur);

    g.gain.setValueAtTime(0.0001, when + offset);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, 0.075 * volume), when + offset + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0004, when + offset + noteDur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);

    osc.start(when + offset);
    osc.stop(when + offset + noteDur + 0.03);
  });
}

function scheduleBassNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  chordName: string,
  durationSec: number,
  volume: number
): void {
  const chord = findGuitarChordOrTriad(chordName);
  const rawFreq = chord.freqs[0] || 130.81;
  const bassFreq = rawFreq > 155 ? rawFreq * 0.5 : rawFreq;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(bassFreq, when);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, when);

  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(Math.max(0.001, 0.24 * volume), when + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0005, when + durationSec);

  osc.connect(filter);
  filter.connect(g);
  g.connect(dest);

  osc.start(when);
  osc.stop(when + durationSec + 0.03);
}

function scheduleDrumStep(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  drums: DrumGridState,
  stepIdx: number,
  volume: number
): void {
  const s = stepIdx % 16;

  if (drums.kick[s]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.13);
    g.gain.setValueAtTime(Math.max(0.001, 0.48 * volume), when);
    g.gain.exponentialRampToValueAtTime(0.0008, when + 0.22);
    osc.connect(g);
    g.connect(dest);
    osc.start(when);
    osc.stop(when + 0.24);
  }

  if (drums.snare[s]) {
    const len = Math.floor(ctx.sampleRate * 0.13);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(950, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.001, 0.24 * volume), when);
    g.gain.exponentialRampToValueAtTime(0.0008, when + 0.12);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(when);
  }

  if (drums.hihat[s]) {
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5800, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.001, 0.13 * volume), when);
    g.gain.exponentialRampToValueAtTime(0.0008, when + 0.05);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(when);
  }

  if (drums.bayan[s]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(116, when);
    osc.frequency.linearRampToValueAtTime(152, when + 0.09);
    osc.frequency.exponentialRampToValueAtTime(76, when + 0.25);
    g.gain.setValueAtTime(Math.max(0.001, 0.34 * volume), when);
    g.gain.exponentialRampToValueAtTime(0.0008, when + 0.28);
    osc.connect(g);
    g.connect(dest);
    osc.start(when);
    osc.stop(when + 0.3);
  }
}

export function playLiveComposerStep(
  ctx: AudioContext,
  project: ComposerProject,
  barIdx: number,
  stepInBar: number
): void {
  const now = ctx.currentTime + 0.015;
  const stepSec = 60 / project.bpm / 4; // 16th note
  const bar = project.bars[barIdx % Math.max(1, project.bars.length)];
  const {levels} = project;

  if (!levels.drumsMute && levels.drumsVol > 0) {
    scheduleDrumStep(ctx, ctx.destination, now, project.drums, stepInBar, levels.drumsVol);
  }

  if (bar && !levels.chordsMute && levels.chordsVol > 0) {
    if (stepInBar === 0 || (bar.feel === 'strum' && stepInBar === 8)) {
      const chordDur = bar.feel === 'strum' ? stepSec * 7.5 : stepSec * 15;
      scheduleChordVoices(ctx, ctx.destination, now, bar.chord, bar.feel, chordDur, levels.chordsVol);
    }
  }

  if (bar && !levels.bassMute && levels.bassVol > 0) {
    if (stepInBar === 0 || stepInBar === 8) {
      scheduleBassNote(ctx, ctx.destination, now, bar.chord, stepSec * 7, levels.bassVol);
    }
  }

  if (!levels.melodyMute && levels.melodyVol > 0) {
    const noteId = project.melodySteps[stepInBar % 16];
    if (noteId && noteId !== '-') {
      const note = findNoteById(noteId);
      if (note) {
        scheduleLeadNote(
          ctx,
          ctx.destination,
          now,
          note.freq,
          project.leadTimbre,
          stepSec * 2.1,
          levels.melodyVol
        );
      }
    }
  }
}

export async function renderComposedSongToWavBlob(project: ComposerProject): Promise<Blob> {
  const sampleRate = 44100;
  const barsCount = Math.max(1, project.bars.length);
  const stepSec = 60 / project.bpm / 4;
  const barSec = stepSec * 16;
  const totalSec = barsCount * barSec + 1.2;

  const offline = new OfflineAudioContext(2, Math.ceil(totalSec * sampleRate), sampleRate);
  const master = offline.createGain();
  master.gain.value = 0.92;
  master.connect(offline.destination);

  const {levels} = project;

  for (let b = 0; b < barsCount; b++) {
    const bar = project.bars[b];
    const barStart = 0.08 + b * barSec;

    if (!levels.chordsMute && levels.chordsVol > 0) {
      scheduleChordVoices(
        offline,
        master,
        barStart,
        bar.chord,
        bar.feel,
        bar.feel === 'strum' ? stepSec * 7.5 : stepSec * 15,
        levels.chordsVol
      );
      if (bar.feel === 'strum') {
        scheduleChordVoices(
          offline,
          master,
          barStart + stepSec * 8,
          bar.chord,
          bar.feel,
          stepSec * 7.5,
          levels.chordsVol
        );
      }
    }

    if (!levels.bassMute && levels.bassVol > 0) {
      scheduleBassNote(offline, master, barStart, bar.chord, stepSec * 7, levels.bassVol);
      scheduleBassNote(offline, master, barStart + stepSec * 8, bar.chord, stepSec * 7, levels.bassVol);
    }

    for (let s = 0; s < 16; s++) {
      const stepTime = barStart + s * stepSec;
      if (!levels.drumsMute && levels.drumsVol > 0) {
        scheduleDrumStep(offline, master, stepTime, project.drums, s, levels.drumsVol);
      }
      if (!levels.melodyMute && levels.melodyVol > 0) {
        const noteId = project.melodySteps[s];
        if (noteId && noteId !== '-') {
          const note = findNoteById(noteId);
          if (note) {
            scheduleLeadNote(
              offline,
              master,
              stepTime,
              note.freq,
              project.leadTimbre,
              stepSec * 2.1,
              levels.melodyVol
            );
          }
        }
      }
    }
  }

  const rendered = await offline.startRendering();
  return audioBufferToWavBlob(rendered);
}
