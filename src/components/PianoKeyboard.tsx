import React, {useEffect, useMemo, useState} from 'react';
import {KEYBOARD_NOTES, type MusicNote} from '../data/musicTheory';
import {audioEngine, type InstrumentTimbre} from '../utils/audioEngine';

export type NotationMode = 'dual' | 'swara' | 'western';

interface PianoKeyboardProps {
  notation: NotationMode;
  timbre: InstrumentTimbre;
  highlightedSemitones?: number[];
  activeNoteId?: string | null;
  onNotePlay?: (note: MusicNote) => void;
}

export const PianoKeyboard: React.FC<PianoKeyboardProps> = ({
  notation,
  timbre,
  highlightedSemitones = [],
  activeNoteId = null,
  onNotePlay,
}) => {
  const [pressedIds, setPressedIds] = useState<Record<string, boolean>>({});
  const [lastNote, setLastNote] = useState<MusicNote>(KEYBOARD_NOTES[0]);

  const whiteKeys = useMemo(() => KEYBOARD_NOTES.filter((n) => !n.isBlack), []);
  const blackKeys = useMemo(() => KEYBOARD_NOTES.filter((n) => n.isBlack), []);

  const triggerNote = (note: MusicNote) => {
    audioEngine.playNote(note.freq, timbre);
    setLastNote(note);
    setPressedIds((prev) => ({...prev, [note.id]: true}));
    onNotePlay?.(note);
    window.setTimeout(() => {
      setPressedIds((prev) => {
        const next = {...prev};
        delete next[note.id];
        return next;
      });
    }, 220);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const keyChar = e.key.toUpperCase();
      const matched = KEYBOARD_NOTES.find((n) => n.shortcut === keyChar);
      if (matched) {
        triggerNote(matched);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [timbre, onNotePlay]);

  const isHighlighted = (midi: number) => {
    if (highlightedSemitones.length === 0) return false;
    const offset = midi - 60;
    return highlightedSemitones.includes(offset) || highlightedSemitones.includes(offset % 12);
  };

  const renderLabel = (note: MusicNote) => {
    if (notation === 'swara') return `${note.swara} · ${note.swaraMl}`;
    if (notation === 'western') return note.id;
    return `${note.id} · ${note.swara}/${note.swaraMl}`;
  };

  const whiteIndexBeforeBlack = (midi: number) => {
    return whiteKeys.findIndex((w) => w.midi > midi) - 1;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-data font-bold text-slate-900 dark:text-slate-100">{lastNote.id}</span>
          <span aria-hidden="true">·</span>
          <span>
            {lastNote.swaraFull} ({lastNote.swara} / {lastNote.swaraMl})
          </span>
          <span aria-hidden="true">·</span>
          <span>{lastNote.solfege}</span>
        </div>
        <div className="font-mono-data text-slate-700 dark:text-amber-300">
          {lastNote.freq.toFixed(1)} Hz
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="relative h-52 min-w-[660px] select-none rounded-xl border border-slate-200 bg-slate-100 p-2 shadow-inner dark:border-slate-800 dark:bg-slate-950 sm:h-56">
          <div className="relative flex h-full w-full gap-1">
            {whiteKeys.map((note) => {
              const isActive = pressedIds[note.id] || activeNoteId === note.id;
              const inScale = isHighlighted(note.midi);
              return (
                <button
                  key={note.id}
                  type="button"
                  onPointerDown={() => triggerNote(note)}
                  aria-label={`${note.id} ${note.swaraFull}`}
                  className={`relative flex flex-1 flex-col items-center justify-end rounded-b-lg border pb-2.5 transition-transform duration-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-amber-600 ${
                    isActive
                      ? 'border-amber-600 bg-amber-100 text-slate-950'
                      : inScale
                        ? 'border-amber-300 bg-white text-slate-900 hover:bg-amber-50/70'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {inScale && (
                    <span
                      className={`mb-auto mt-2.5 h-2 w-2 rounded-full ${
                        isActive ? 'bg-amber-700' : 'bg-amber-500'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  {note.shortcut && (
                    <span className="font-mono-data mb-1 hidden text-[10px] text-slate-400 sm:block">
                      {note.shortcut}
                    </span>
                  )}
                  <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                    {renderLabel(note)}
                  </span>
                </button>
              );
            })}

            {blackKeys.map((note) => {
              const prevWhiteIdx = whiteIndexBeforeBlack(note.midi);
              const leftPercent = ((prevWhiteIdx + 1) / whiteKeys.length) * 100;
              const isActive = pressedIds[note.id] || activeNoteId === note.id;
              const inScale = isHighlighted(note.midi);
              return (
                <button
                  key={note.id}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    triggerNote(note);
                  }}
                  style={{left: `calc(${leftPercent}% - 2.1%)`}}
                  aria-label={`${note.id} ${note.swaraFull}`}
                  className={`absolute top-0 z-10 flex h-[60%] w-[4.2%] min-w-[28px] flex-col items-center justify-end rounded-b-lg border pb-2 transition-transform duration-100 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-amber-500 ${
                    isActive
                      ? 'border-amber-500 bg-amber-600 text-white'
                      : inScale
                        ? 'border-amber-500/70 bg-slate-800 text-amber-200 hover:bg-slate-700'
                        : 'border-slate-950 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {inScale && (
                    <span
                      className="mb-auto mt-2 h-1.5 w-1.5 rounded-full bg-amber-400"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-[10px] font-medium leading-none whitespace-nowrap">
                    {notation === 'western' ? note.western : note.swara}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
