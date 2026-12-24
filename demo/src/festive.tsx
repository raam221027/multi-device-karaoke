import React, {createContext, useContext} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {THEMES} from './theme';

/** True inside the Christmas edition of the video. */
export const FestiveContext = createContext(false);
export const useFestive = () => useContext(FestiveContext);

export const GOLD = '#ffd45e';

/** The regular themes, plus Paskong Pinoy in the Christmas edition. */
export const THEMES_FESTIVE = [...THEMES, {name: 'Paskong Pinoy', bg: '#0c1511', accent: '#ff4d5e', logo: 'mic-pasko.png'}];
export const useThemes = () => (useFestive() ? THEMES_FESTIVE : THEMES);

const PALETTES = {
  red: ['#ff5a67', '#c81d2e'],
  gold: ['#ffe27a', '#e0a923'],
  green: ['#52d68f', '#1f9a5c'],
} as const;

const CX = 60;
const CY = 80;
const OUTER = 56;
const INNER = 23;
const CORNERS = Array.from({length: 10}, (_, i) => {
  const a = ((-90 + i * 36) * Math.PI) / 180;
  const r = i % 2 === 0 ? OUTER : INNER;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
});
const WEDGES = [0, 2, 4, 6, 8].flatMap((tip) => {
  const left = CORNERS[(tip + 9) % 10];
  const right = CORNERS[(tip + 1) % 10];
  const top = CORNERS[tip];
  return [
    {points: `${CX},${CY} ${top[0]},${top[1]} ${left[0]},${left[1]}`, shade: 0},
    {points: `${CX},${CY} ${top[0]},${top[1]} ${right[0]},${right[1]}`, shade: 1},
  ];
});

/** A parol (Filipino star lantern) on a string: panels light in turn, it sways, and it glows. */
export function Parol({x, y, w, color, phase = 0, glow = 16}: {x: number; y: number; w: number; color: keyof typeof PALETTES; phase?: number; glow?: number}) {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const [light, dark] = PALETTES[color];
  const sway = Math.sin(t * 1.1 + phase) * 3.5;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, transform: `rotate(${sway}deg)`, transformOrigin: '50% 8%', filter: `drop-shadow(0 0 ${glow}px ${light}99)`}}>
      <svg viewBox="0 0 120 200" width={w} height={(w * 200) / 120} style={{overflow: 'visible', display: 'block'}}>
        <line x1={CX} y1={-600} x2={CX} y2={26} stroke="#d9c27a" strokeWidth="1.8" />
        <ellipse cx={CX} cy={26} rx="7" ry="4.5" fill={GOLD} />
        <defs>
          <radialGradient id={`core-${color}`}>
            <stop offset="0%" stopColor="#fffbe0" />
            <stop offset="60%" stopColor="#ffe9a0" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffe9a0" stopOpacity="0" />
          </radialGradient>
        </defs>
        {[
          {x: -9, c: '#ff5a67'},
          {x: 0, c: GOLD},
          {x: 9, c: '#52d68f'},
        ].map((r, i) => (
          <g key={i} style={{transformOrigin: '60px 112px', transform: `rotate(${Math.sin(t * 2.6 + phase + i) * 5}deg)`}}>
            <path d={`M${CX + r.x * 0.4} 112 q${r.x - 8} 22 ${r.x} 42 t${-r.x * 0.5} 40`} stroke={r.c} strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <circle cx={CX + r.x * 0.5 + (i === 1 ? 0 : r.x > 0 ? -4 : 4)} cy="197" r="4" fill={r.c} />
          </g>
        ))}
        {WEDGES.map((wedge, k) => (
          <polygon key={k} points={wedge.points} fill={wedge.shade === 0 ? light : dark} opacity={0.62 + 0.38 * (0.5 + 0.5 * Math.sin(t * 3.7 + k * 0.9 + phase))} />
        ))}
        <polygon points={CORNERS.map((c) => c.join(',')).join(' ')} fill="none" stroke={GOLD} strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx={CX} cy={CY} r="26" fill={`url(#core-${color})`} />
      </svg>
    </div>
  );
}

/** Gentle snow across the whole picture. */
export function SnowLayer() {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const t = frame / 30;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none'}}>
      {Array.from({length: 46}, (_, i) => {
        const speed = 36 + ((i * 13) % 46);
        const size = 3 + ((i * 7) % 5);
        const y = ((t * speed + ((i * 97) % height)) % (height + 40)) - 20;
        const x = ((i * 47) % 100) * (width / 100) + Math.sin(t * 0.9 + i) * 22;
        return <span key={i} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: '#fff', opacity: 0.3 + ((i * 11) % 5) * 0.1}} />;
      })}
    </div>
  );
}

const BULB_COLORS = ['#ff4d5e', '#ffd45e', '#52d68f', '#fff1cf'];

/** A string of Christmas lights across the top of the picture; the glow travels slowly along it. */
export function LightsLayer() {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const tall = height > width;
  const t = frame / 30;
  const swags = tall ? 4 : 6;
  const perSwag = tall ? 4 : 5;
  const sag = tall ? 20 : 26;
  const swagW = width / swags;
  let wire = 'M0 4';
  for (let s = 0; s < swags; s++) wire += ` Q${s * swagW + swagW / 2} ${4 + 2 * sag} ${(s + 1) * swagW} 4`;
  const bulbs: {x: number; y: number; i: number}[] = [];
  for (let s = 0; s < swags; s++) {
    for (let k = 1; k <= perSwag; k++) {
      const u = k / (perSwag + 1);
      bulbs.push({x: s * swagW + u * swagW, y: 4 + 4 * sag * u * (1 - u), i: bulbs.length});
    }
  }
  return (
    <svg width={width} height={sag + 50} style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
      <path d={wire} fill="none" stroke="#2a3a30" strokeWidth="2.4" />
      {bulbs.map((b) => {
        const color = BULB_COLORS[b.i % 4];
        const glow = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.4 - b.i * 0.55));
        return (
          <g key={b.i} opacity={glow}>
            <circle cx={b.x} cy={b.y + 13} r="17" fill={color} opacity="0.25" />
            <rect x={b.x - 2.6} y={b.y} width="5.2" height="6.5" rx="1.4" fill="#33463a" />
            <ellipse cx={b.x} cy={b.y + 13} rx="6.2" ry="8.4" fill={color} />
            <ellipse cx={b.x - 1.8} cy={b.y + 10.4} rx="1.8" ry="2.6" fill="#fff" opacity="0.55" />
          </g>
        );
      })}
    </svg>
  );
}

/** Two parols hanging in the top corners of the picture. */
export function CornerParols() {
  const {width, height} = useVideoConfig();
  const tall = height > width;
  const w = tall ? 80 : 98;
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <Parol x={tall ? 6 : 14} y={tall ? -34 : -26} w={w} color="red" phase={0} />
      <Parol x={width - w - (tall ? 6 : 14)} y={tall ? -30 : -22} w={w} color="gold" phase={1.3} />
    </div>
  );
}
