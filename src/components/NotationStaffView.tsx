import React from 'react';
import {KEYBOARD_NOTES, findNoteById, type MusicNote} from '../data/musicTheory';
import {audioEngine, type InstrumentTimbre} from '../utils/audioEngine';

export interface StaffNoteItem {
  noteId: string;
  customLabel?: string;
}

interface NotationStaffViewProps {
  items: StaffNoteItem[];
  timbre?: InstrumentTimbre;
  activeIdx?: number;
  activeNoteId?: string | null;
  langCode?: string;
  title?: string;
  onNoteClick?: (note: MusicNote, idx: number) => void;
}

export const NotationStaffView: React.FC<NotationStaffViewProps> = ({
  items,
  timbre = 'piano',
  activeIdx = -1,
  activeNoteId = null,
  langCode = 'ml',
  title,
  onNoteClick,
}) => {
  const isMl = langCode === 'ml';
  if (!items || items.length === 0) return null;

  const spacing = Math.max(54, Math.min(76, Math.floor(620 / Math.max(items.length, 1))));
  const svgWidth = Math.max(460, 96 + items.length * spacing);
  // Staff lines: F5(top=42), D5(54), B4(66), G4(78), E4(90).
  // E4 has diatonicStep = 2 -> y = 90. Each +1 diatonicStep moves up 6px!
  const stepToY = (diatonicStep: number) => 90 - (diatonicStep - 2) * 6;
  const staffLines = [42, 54, 66, 78, 90];

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700 dark:bg-slate-950/75 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          {title ||
            (isMl
              ? 'സ്റ്റാഫ് നോട്ടേഷനും അക്ഷരങ്ങളും (Staff Notation + Alphabets + Swaras)'
              : 'Musical Staff Notation + Alphabet Letters + Swaras')}
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {isMl ? 'ഏത് നോട്ടിലും തൊട്ട് ശബ്ദം കേൾക്കാം' : 'Tap any note on the staff to hear it'}
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} 168`}
          className="h-40 min-w-[460px] w-full select-none"
          role="img"
          aria-label="Musical staff notation showing Western alphabets and Indian swaras"
        >
          {/* 5 Staff Horizontal Lines */}
          {staffLines.map((y) => (
            <line
              key={y}
              x1="20"
              y1={y}
              x2={svgWidth - 16}
              y2={y}
              stroke="currentColor"
              className="text-slate-300 dark:text-slate-700"
              strokeWidth="1.2"
            />
          ))}

          {/* Stylized Treble Clef */}
          <text
            x="28"
            y="88"
            fontSize="58"
            className="fill-amber-700 dark:fill-amber-400"
            style={{fontFamily: 'serif'}}
          >
            𝄞
          </text>

          {items.map((item, idx) => {
            const note =
              findNoteById(item.noteId) ??
              KEYBOARD_NOTES.find((n) => n.western === item.noteId.toUpperCase()) ??
              KEYBOARD_NOTES[0];
            const x = 92 + idx * spacing;
            const y = Math.max(24, Math.min(108, stepToY(note.diatonicStep)));
            const isActive = activeIdx === idx || (activeNoteId !== null && activeNoteId === note.id);
            const hasSharp = note.western.includes('#');

            return (
              <g
                key={`${item.noteId}-${idx}`}
                onClick={() => {
                  audioEngine.playNote(note.freq, timbre, 0.55);
                  onNoteClick?.(note, idx);
                }}
                className="cursor-pointer group"
              >
                {/* Invisible wider hit zone for mobile touch */}
                <rect x={x - 20} y="16" width="40" height="145" fill="transparent" />

                {/* Ledger line for C4 (Middle C, y=102) or A5 (y=30) */}
                {y >= 100 && (
                  <line
                    x1={x - 12}
                    y1="102"
                    x2={x + 12}
                    y2="102"
                    stroke="currentColor"
                    className="text-slate-500 dark:text-slate-400"
                    strokeWidth="1.5"
                  />
                )}
                {y <= 32 && (
                  <line
                    x1={x - 12}
                    y1="30"
                    x2={x + 12}
                    y2="30"
                    stroke="currentColor"
                    className="text-slate-500 dark:text-slate-400"
                    strokeWidth="1.5"
                  />
                )}

                {/* Sharp symbol if needed */}
                {hasSharp && (
                  <text
                    x={x - 15}
                    y={y + 4}
                    fontSize="13"
                    fontWeight="700"
                    className={isActive ? 'fill-amber-600 dark:fill-amber-300' : 'fill-slate-600 dark:fill-slate-300'}
                  >
                    ♯
                  </text>
                )}

                {/* Note stem */}
                <line
                  x1={y > 66 ? x + 6.5 : x - 6.5}
                  y1={y}
                  x2={y > 66 ? x + 6.5 : x - 6.5}
                  y2={y > 66 ? y - 28 : y + 28}
                  stroke="currentColor"
                  className={
                    isActive
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-700 group-hover:text-amber-700 dark:text-slate-200'
                  }
                  strokeWidth="1.8"
                />

                {/* Note head */}
                <ellipse
                  cx={x}
                  cy={y}
                  rx="7.5"
                  ry="5.5"
                  transform={`rotate(-18 ${x} ${y})`}
                  className={
                    isActive
                      ? 'fill-amber-600 dark:fill-amber-400'
                      : 'fill-slate-900 group-hover:fill-amber-700 dark:fill-slate-100'
                  }
                />

                {/* Alphabet Label (C4, D4...) */}
                <text
                  x={x}
                  y="128"
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  className={`font-mono-data ${
                    isActive ? 'fill-amber-700 dark:fill-amber-300' : 'fill-slate-900 dark:fill-slate-100'
                  }`}
                >
                  {note.western}
                  {note.octave}
                </text>

                {/* Swara Label (S / സ) */}
                <text
                  x={x}
                  y="146"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  className={
                    isActive ? 'fill-amber-700 dark:fill-amber-300' : 'fill-slate-500 dark:fill-slate-400'
                  }
                >
                  {item.customLabel || `${note.swara} · ${note.swaraMl}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
