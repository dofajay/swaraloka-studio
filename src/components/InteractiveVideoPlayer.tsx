import React, {useEffect, useRef, useState} from 'react';
import {Film, Loader2, Pause, Play, RotateCcw, Volume2, VolumeX} from 'lucide-react';
import {
  FLUTE_FINGERINGS,
  GUITAR_CHORDS,
  KEYBOARD_NOTES,
  findNoteById,
  type VideoFrameStep,
  type VideoInstrumentKind,
} from '../data/musicTheory';
import {audioEngine, type InstrumentTimbre} from '../utils/audioEngine';
import {speakVoiceCoach, stopVoiceCoach} from '../utils/voiceCoach';

interface InteractiveVideoPlayerProps {
  instrument: VideoInstrumentKind;
  titleMl: string;
  titleEn: string;
  voiceIntroMl?: string;
  voiceIntroEn?: string;
  steps: VideoFrameStep[];
  langCode: string;
  dawName?: string;
}

export const InteractiveVideoPlayer: React.FC<InteractiveVideoPlayerProps> = ({
  instrument,
  titleMl,
  titleEn,
  voiceIntroMl,
  voiceIntroEn,
  steps,
  langCode,
  dawName = 'Studio DAW',
}) => {
  const isMl = langCode === 'ml';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);

  const stepTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const stepStartTimeRef = useRef<number>(performance.now());

  const activeStep = steps[stepIdx] ?? steps[0];

  const getTimbreForInstrument = (): InstrumentTimbre => {
    if (instrument === 'vocal') return 'vocal';
    if (instrument === 'guitar') return 'guitar';
    if (instrument === 'flute') return 'flute';
    if (instrument === 'violin') return 'violin';
    return 'piano';
  };

  const triggerStepAudio = (step: VideoFrameStep) => {
    if (!soundEnabled || !step) return;
    if (step.drumPad) {
      audioEngine.playDrumHit(step.drumPad);
      return;
    }
    if (step.chordId) {
      const chord = GUITAR_CHORDS.find((c) => c.id === step.chordId);
      if (chord) audioEngine.strumGuitarChord(chord.freqs);
      return;
    }
    if (step.noteId) {
      const found = findNoteById(step.noteId);
      if (found) {
        audioEngine.playNote(found.freq, getTimbreForInstrument(), Math.max(0.45, (step.durationMs / 1000) * 0.9));
      }
    }
  };

  useEffect(() => {
    return () => {
      if (stepTimerRef.current) window.clearTimeout(stepTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopVoiceCoach();
    };
  }, []);

  // Reset if lesson changes
  useEffect(() => {
    setIsPlaying(false);
    setStepIdx(0);
    if (stepTimerRef.current) window.clearTimeout(stepTimerRef.current);
  }, [instrument, titleEn, steps.length]);

  // Playback step loop
  useEffect(() => {
    if (!isPlaying || steps.length === 0) {
      if (stepTimerRef.current) window.clearTimeout(stepTimerRef.current);
      return;
    }

    const current = steps[stepIdx] ?? steps[0];
    stepStartTimeRef.current = performance.now();
    triggerStepAudio(current);

    const dur = Math.round((current.durationMs || 750) / speed);
    stepTimerRef.current = window.setTimeout(() => {
      setStepIdx((prev) => (prev + 1 >= steps.length ? 0 : prev + 1));
    }, dur);

    return () => {
      if (stepTimerRef.current) window.clearTimeout(stepTimerRef.current);
    };
  }, [isPlaying, stepIdx, speed, soundEnabled, steps]);

  // 60fps HTML5 Canvas Instructional Video Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = true;
    const renderFrame = (now: number) => {
      if (!running) return;
      const w = canvas.width;
      const h = canvas.height;
      const elapsedSec = now / 1000;
      const stepProgress = Math.min(
        1,
        (now - stepStartTimeRef.current) / Math.max(200, (activeStep?.durationMs || 750) / speed)
      );

      // Deep Studio Gradient Backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#0B1120');
      bgGrad.addColorStop(0.55, '#111827');
      bgGrad.addColorStop(1, '#1E1B18');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle Studio Grid
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 40; gy < h; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Top Header Overlay inside Video Frame
      ctx.fillStyle = 'rgba(245, 158, 11, 0.92)';
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        `${instrument === 'daw' ? dawName : instrument.toUpperCase()} VIDEO CLASS · ${stepIdx + 1}/${steps.length}`,
        24,
        30
      );

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(isMl ? titleMl : titleEn, 24, 56, w - 48);

      // INSTRUMENT-SPECIFIC ANIMATED VIDEO VISUALS
      if (instrument === 'keyboard') {
        const whiteNotes = KEYBOARD_NOTES.filter((n) => !n.isBlack).slice(0, 14);
        const startX = 48;
        const kw = (w - 96) / whiteNotes.length;
        const ky = 175;
        const kh = 115;

        // Falling Rhythm Guidance Lane
        steps.forEach((st, idx) => {
          const offset = idx - stepIdx;
          if (offset < -1 || offset > 4) return;
          const noteObj = st.noteId ? findNoteById(st.noteId) : null;
          const wIdx = noteObj ? whiteNotes.findIndex((wn) => wn.western === noteObj.western && wn.octave === noteObj.octave) : -1;
          const drawIdx = wIdx >= 0 ? wIdx : idx % whiteNotes.length;
          const barY = ky - 18 - offset * 24 + (isPlaying ? stepProgress * 22 : 0);
          if (barY > 74 && barY < ky) {
            ctx.fillStyle = idx === stepIdx ? '#F59E0B' : 'rgba(245, 158, 11, 0.35)';
            ctx.beginPath();
            ctx.roundRect(startX + drawIdx * kw + 4, barY - 14, kw - 8, 16, 4);
            ctx.fill();
          }
        });

        whiteNotes.forEach((wn, i) => {
          const isHit = activeStep?.noteId?.toUpperCase() === wn.id.toUpperCase();
          const kx = startX + i * kw;
          ctx.fillStyle = isHit ? '#FBBF24' : '#F8FAFC';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(kx, ky, kw - 2, kh, [0, 0, 6, 6]);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isHit ? '#0F172A' : '#475569';
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.fillText(wn.id, kx + 5, ky + kh - 24);
          ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(wn.swaraMl, kx + 6, ky + kh - 8);
        });
      } else if (instrument === 'guitar') {
        const fx = 60;
        const fw = w - 120;
        const fy = 100;
        const fh = 175;
        const frets = 6;

        // Fretboard Wood Surface
        ctx.fillStyle = '#3E2723';
        ctx.beginPath();
        ctx.roundRect(fx, fy, fw, fh, 8);
        ctx.fill();

        // Fret Wires
        for (let f = 0; f <= frets; f++) {
          const x = fx + (f * fw) / frets;
          ctx.strokeStyle = f === 0 ? '#F59E0B' : '#94A3B8';
          ctx.lineWidth = f === 0 ? 5 : 2;
          ctx.beginPath();
          ctx.moveTo(x, fy);
          ctx.lineTo(x, fy + fh);
          ctx.stroke();
        }

        // 6 Strings
        const strNames = ['e (1st)', 'B (2nd)', 'G (3rd)', 'D (4th)', 'A (5th)', 'E (6th)'];
        for (let s = 0; s < 6; s++) {
          const sy = fy + 16 + s * 28;
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1.2 + s * 0.35;
          ctx.beginPath();
          ctx.moveTo(fx, sy);
          ctx.lineTo(fx + fw, sy);
          ctx.stroke();
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.fillText(strNames[s], 12, sy + 4);
        }

        // Active Chord or Single Note Finger Positions
        if (activeStep?.chordId) {
          const chord = GUITAR_CHORDS.find((c) => c.id === activeStep.chordId);
          if (chord) {
            chord.frets.forEach((fVal, lowIdx) => {
              // chord.frets is 6th (0) -> 1st (5). Visual string s=0 is 1st string.
              const sIdx = 5 - lowIdx;
              const sy = fy + 16 + sIdx * 28;
              if (fVal > 0) {
                const dotX = fx + ((fVal - 0.5) * fw) / frets;
                ctx.fillStyle = '#F59E0B';
                ctx.beginPath();
                ctx.arc(dotX, sy, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#0F172A';
                ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
                ctx.fillText(chord.fingers[lowIdx], dotX - 4, sy + 4);
              }
            });
          }
        } else if (activeStep?.guitarPos) {
          const {stringIdx, fret} = activeStep.guitarPos;
          const sIdx = stringIdx; // 0 = 1st string
          const sy = fy + 16 + sIdx * 28;
          const dotX = fret === 0 ? fx + 12 : fx + ((fret - 0.5) * fw) / frets;
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(dotX, sy, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.fillText(fret === 0 ? 'O' : String(fret), dotX - 4, sy + 4);
        }

        // Right-hand strum motion bar
        if (isPlaying) {
          const strumY = fy + stepProgress * fh;
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(fx + fw + 14, fy);
          ctx.lineTo(fx + fw + 14, strumY);
          ctx.stroke();
        }
      } else if (instrument === 'vocal') {
        // Animated Singing Pitch Contour + Breath Diaphragm Circle
        const cx = 135;
        const cy = 185;
        const breathR = 46 + (isPlaying ? Math.sin(elapsedSec * 2.8) * 14 : 0);

        ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, breathR + 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
        ctx.beginPath();
        ctx.arc(cx, cy, breathR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FDE68A';
        ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(activeStep?.subLabel || 'Sa', cx, cy + 5);
        ctx.textAlign = 'left';

        // Pitch Contour Graph on right side
        const gx = 250;
        const gw = w - 285;
        const gy = 110;
        const gh = 150;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.strokeRect(gx, gy, gw, gh);

        ctx.beginPath();
        steps.forEach((st, i) => {
          const px = gx + 20 + (i / Math.max(1, steps.length - 1)) * (gw - 40);
          const noteObj = st.noteId ? findNoteById(st.noteId) : null;
          const midi = noteObj?.midi ?? 60 + i;
          const py = gy + gh - 20 - ((midi - 60) / 14) * (gh - 40);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.stroke();

        steps.forEach((st, i) => {
          const px = gx + 20 + (i / Math.max(1, steps.length - 1)) * (gw - 40);
          const noteObj = st.noteId ? findNoteById(st.noteId) : null;
          const midi = noteObj?.midi ?? 60 + i;
          const py = gy + gh - 20 - ((midi - 60) / 14) * (gh - 40);
          const hit = i === stepIdx;
          ctx.fillStyle = hit ? '#F59E0B' : '#94A3B8';
          ctx.beginPath();
          ctx.arc(px, py, hit ? 9 : 5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (instrument === 'violin') {
        const bx = 80;
        const bw = w - 160;
        const by = 110;
        const bh = 160;
        ctx.fillStyle = '#1C1917';
        ctx.strokeStyle = '#78716C';
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.stroke();

        const labels = ['4th (G / Pa)', '3rd (D / Sa)', '2nd (A / Pa)', '1st (E / Sa)'];
        for (let s = 0; s < 4; s++) {
          const sy = by + 28 + s * 35;
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 2.5 - s * 0.35;
          ctx.beginPath();
          ctx.moveTo(bx, sy);
          ctx.lineTo(bx + bw, sy);
          ctx.stroke();
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.fillText(labels[s], bx + 8, sy - 6);
        }

        if (activeStep?.violinPos) {
          const {stringIdx, finger} = activeStep.violinPos;
          const sy = by + 28 + stringIdx * 35;
          const fx = bx + 115 + finger * 95;
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(fx, sy, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(finger === 0 ? 'O' : `F${finger}`, fx - 7, sy + 4);
        }

        // Animated Bow gliding across strings
        const bowX = isPlaying ? bx + 150 + Math.sin(elapsedSec * 3.5) * 140 : bx + bw / 2;
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bowX, by - 14);
        ctx.lineTo(bowX + 45, by + bh + 14);
        ctx.stroke();
      } else if (instrument === 'flute') {
        const flX = 65;
        const flY = 165;
        const flW = w - 130;
        const flH = 44;

        // Golden Bamboo Flute Tube
        const tubeGrad = ctx.createLinearGradient(flX, flY, flX, flY + flH);
        tubeGrad.addColorStop(0, '#D97706');
        tubeGrad.addColorStop(0.5, '#F59E0B');
        tubeGrad.addColorStop(1, '#92400E');
        ctx.fillStyle = tubeGrad;
        ctx.beginPath();
        ctx.roundRect(flX, flY, flW, flH, 22);
        ctx.fill();

        // Blow Hole + Breath Plume
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(flX + 45, flY + 22, 9, 0, Math.PI * 2);
        ctx.fill();
        if (isPlaying) {
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(flX + 45, flY - 26);
          ctx.lineTo(flX + 45, flY + 8);
          ctx.stroke();
        }

        const fIdx = activeStep?.fluteIdx ?? 0;
        const fingering = FLUTE_FINGERINGS[fIdx] ?? FLUTE_FINGERINGS[0];
        fingering.holes.forEach((closed, i) => {
          const hx = flX + 165 + i * 56;
          ctx.fillStyle = closed ? '#0F172A' : '#FEF3C7';
          ctx.strokeStyle = '#451A03';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(hx, flY + 22, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.fillText(closed ? 'CLOSED' : 'OPEN', hx - 18, flY + 66);
        });
      } else if (instrument === 'drums') {
        const pads = [
          {id: 'kick', label: 'KICK', x: 130, y: 175, r: 44},
          {id: 'snare', label: 'SNARE', x: 255, y: 175, r: 36},
          {id: 'hihat', label: 'HI-HAT', x: 375, y: 160, r: 32},
          {id: 'tabla-dayan', label: 'DAYAN', x: 500, y: 175, r: 38},
          {id: 'tabla-bayan', label: 'BAYAN', x: 615, y: 175, r: 42},
        ];
        pads.forEach((p) => {
          const hit = activeStep?.drumPad === p.id;
          ctx.fillStyle = hit ? '#F59E0B' : '#1E293B';
          ctx.strokeStyle = hit ? '#FEF3C7' : '#64748B';
          ctx.lineWidth = hit ? 4 : 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, hit ? p.r + 5 : p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = hit ? '#0F172A' : '#F8FAFC';
          ctx.font = '700 12px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(p.label, p.x, p.y + 4);
          ctx.textAlign = 'left';
        });
      } else {
        // DAW Video Mode: Arrangement Timeline + Live EQ Spectrum
        const tx = 40;
        const tw = w - 80;
        const tracks = ['Vocal Track', 'Guitar / Chords', 'Drums / Tabla', 'Bass / Tanpura'];
        tracks.forEach((tr, ti) => {
          const ty = 92 + ti * 34;
          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(tr, tx, ty + 16);

          ctx.fillStyle = '#1E293B';
          ctx.fillRect(tx + 105, ty, tw - 105, 24);
          for (let b = 0; b < 8; b++) {
            const on = (b + ti) % 2 === 0;
            if (on) {
              ctx.fillStyle = ti === 0 ? '#D97706' : ti === 1 ? '#0284C7' : ti === 2 ? '#059669' : '#7C3AED';
              ctx.beginPath();
              ctx.roundRect(tx + 110 + b * 66, ty + 3, 58, 18, 4);
              ctx.fill();
            }
          }
        });

        // Scrolling DAW Playhead
        const phX = tx + 108 + ((stepIdx + (isPlaying ? stepProgress : 0)) / Math.max(1, steps.length)) * (tw - 114);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(phX, 86);
        ctx.lineTo(phX, 232);
        ctx.stroke();

        // Live EQ Spectrum Bars at bottom of DAW stage
        for (let b = 0; b < 24; b++) {
          const bh = isPlaying ? 12 + Math.abs(Math.sin(elapsedSec * 6 + b * 0.6)) * 28 : 10;
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(tx + 105 + b * 22, 272 - bh, 14, bh);
        }
      }

      // Bottom Subtitle Caption Bar inside Video Frame
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.fillRect(0, h - 68, w, 68);
      ctx.fillStyle = '#FBBF24';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(activeStep?.subLabel || '', 24, h - 42);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(isMl ? activeStep?.labelMl || '' : activeStep?.labelEn || '', 24, h - 18, w - 48);

      if (isPlaying) {
        rafRef.current = requestAnimationFrame(renderFrame);
      }
    };

    rafRef.current = requestAnimationFrame(renderFrame);
    return () => {
      running = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, stepIdx, activeStep, instrument, isMl, titleMl, titleEn, dawName, speed, steps]);

  const handleVoiceGuide = async () => {
    const script =
      (isMl ? voiceIntroMl : voiceIntroEn) ||
      `${isMl ? titleMl : titleEn}. ${steps.map((s) => (isMl ? s.labelMl : s.labelEn)).join('. ')}`;

    setVoiceLoading(true);
    try {
      await speakVoiceCoach(script, langCode);
      setVoiceActive(true);
    } catch {
      setVoiceActive(false);
    } finally {
      setVoiceLoading(false);
    }
  };

  const totalSec = Math.round(steps.reduce((acc, s) => acc + (s.durationMs || 750), 0) / 1000 / speed);
  const currentSec = Math.round(
    steps.slice(0, stepIdx).reduce((acc, s) => acc + (s.durationMs || 750), 0) / 1000 / speed
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-white dark:border-slate-800">
      {/* 16:9 Widescreen Built-In Canvas Video Viewport */}
      <div className="relative aspect-video w-full bg-slate-950">
        <canvas ref={canvasRef} width={760} height={380} className="h-full w-full object-contain" />
      </div>

      {/* Interactive Video Scrubber + Transport Controls */}
      <div className="border-t border-slate-800 bg-slate-900/95 p-3.5 sm:p-4 space-y-3">
        {/* Step Timeline Bar */}
        <div className="flex items-center gap-1.5">
          {steps.map((st, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setStepIdx(idx);
                triggerStepAudio(st);
              }}
              aria-label={`Jump to step ${idx + 1}`}
              className={`h-2.5 flex-1 rounded-full transition-colors ${
                idx === stepIdx
                  ? 'bg-amber-400'
                  : idx < stepIdx
                    ? 'bg-amber-700/80'
                    : 'bg-slate-700 hover:bg-slate-600'
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? (isMl ? 'താൽക്കാലികമായി നിർത്തൂ' : 'Pause') : isMl ? 'വീഡിയോ ക്ലാസ് പ്ലേ ചെയ്യൂ' : 'Play Video Class'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStepIdx(0);
                setIsPlaying(true);
              }}
              aria-label="Restart video"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSoundEnabled((v) => !v);
              }}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-amber-400" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
            </button>

            <button
              type="button"
              disabled={voiceLoading}
              onClick={() => void handleVoiceGuide()}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                voiceActive
                  ? 'border-amber-500 bg-amber-950/70 text-amber-200'
                  : 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
              }`}
            >
              {voiceLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Film className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span>{isMl ? 'വോയിസ് വിശദീകരണം' : 'Voice Narration'}</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-data text-xs text-slate-400">
              00:{String(currentSec).padStart(2, '0')} / 00:{String(totalSec).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-1 rounded-lg bg-slate-800 p-1">
              {[0.75, 1, 1.25].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`rounded px-2 py-1 font-mono-data text-[11px] font-semibold ${
                    speed === s ? 'bg-amber-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
