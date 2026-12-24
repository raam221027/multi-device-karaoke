import React from 'react';
import {interpolate} from 'remotion';
import {C} from './theme';

/** 0 to 1 between two frames, clamped. */
export const ramp = (frame: number, from: number, to: number) =>
  interpolate(frame, [from, to], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** Pop: 0 → 1 with a little overshoot, for avatars and badges. */
export const pop = (frame: number, at: number) => {
  const t = ramp(frame, at, at + 14);
  return t === 0 ? 0 : 1 + Math.sin(t * Math.PI) * 0.18 * (1 - t) - (1 - t) * (1 - t) * 0.6;
};

/** Fade a scene out over its last few frames. */
export const exitFade = (frame: number, total: number) =>
  interpolate(frame, [total - 8, total], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

const AVATARS = [C.lilac, C.peach, C.accent, '#8fd3f4'];

export function Avatar({name, index, size = 64, ring}: {name: string; index: number; size?: number; ring?: string}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        background: AVATARS[index % AVATARS.length],
        color: '#171d0e',
        fontWeight: 800,
        fontSize: size * 0.44,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: ring ? `0 0 0 4px ${ring}` : 'none',
      }}>
      {name[0]}
    </div>
  );
}

export function Pill({children, bg = C.accent, fg = C.accentInk, style}: {children: React.ReactNode; bg?: string; fg?: string; style?: React.CSSProperties}) {
  return (
    <div style={{display: 'inline-flex', alignItems: 'center', padding: '8px 18px', borderRadius: 30, background: bg, color: fg, fontWeight: 800, fontSize: 22, ...style}}>
      {children}
    </div>
  );
}
