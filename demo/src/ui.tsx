import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, fontFamily, H, W} from './theme';

/** iOS-like spring: quick, a touch of overshoot. */
export function useSpring(delay = 0, config: Partial<{damping: number; stiffness: number; mass: number}> = {}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping: 16, stiffness: 110, mass: 0.9, ...config}});
}

/** True when the video is tall (1080 x 1920) so scenes stack their devices vertically. */
export function useLayout() {
  const {width, height} = useVideoConfig();
  return {p: height > width};
}

export function Backdrop({glow = C.accent, children}: {glow?: string; children?: React.ReactNode}) {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 60) * 40;
  return (
    <AbsoluteFill style={{background: C.bg, fontFamily, color: C.ink}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 600px at ${50 + drift / 40}% 45%, ${glow}22, transparent 70%)`,
        }}
      />
      {children}
    </AbsoluteFill>
  );
}

export function Logo({size, style}: {size: number; style?: React.CSSProperties}) {
  return <Img src={staticFile('logos/mic-midnight.png')} width={size} height={size} style={style} />;
}

/** A phone: 390 x 800 inside, rounded bezel. `scale` shrinks the whole device. */
export function Phone({scale = 1, children, style}: {scale?: number; children: React.ReactNode; style?: React.CSSProperties}) {
  return (
    <div style={{width: 390 * scale, height: 800 * scale, ...style}}>
     <div style={{width: 390, height: 800, transform: `scale(${scale})`, transformOrigin: 'top left'}}>
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 56,
          padding: 12,
          background: 'linear-gradient(145deg, #2d3039, #14151a)',
          boxShadow: '0 40px 100px rgba(0,0,0,0.6), 0 0 0 2px #3a3d48 inset',
        }}>
        <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 44, background: C.bg, overflow: 'hidden'}}>
          <div style={{position: 'absolute', top: 12, left: '50%', width: 110, height: 30, marginLeft: -55, borderRadius: 20, background: '#000', zIndex: 5}} />
          <div style={{padding: '58px 22px 22px', height: '100%', display: 'flex', flexDirection: 'column', gap: 16}}>{children}</div>
        </div>
      </div>
     </div>
    </div>
  );
}

/** A TV: 16:9 screen 960 x 540, thin bezel, stand. */
export function Tv({scale = 1, children, style}: {scale?: number; children: React.ReactNode; style?: React.CSSProperties}) {
  return (
    <div style={{width: 984 * scale, height: 600 * scale, ...style}}>
     <div style={{width: 984, transform: `scale(${scale})`, transformOrigin: 'top left'}}>
      <div style={{padding: 12, borderRadius: 18, background: 'linear-gradient(145deg, #2d3039, #14151a)', boxShadow: '0 40px 100px rgba(0,0,0,0.6)'}}>
        <div style={{position: 'relative', width: 960, height: 540, borderRadius: 8, background: C.screen, overflow: 'hidden'}}>{children}</div>
      </div>
      <div style={{width: 160, height: 26, margin: '0 auto', background: 'linear-gradient(#22242b, #14151a)', borderRadius: '0 0 12px 12px'}} />
      <div style={{width: 320, height: 10, margin: '0 auto', background: '#1b1d24', borderRadius: 10}} />
     </div>
    </div>
  );
}

/**
 * Karaoke-style lyrics: every word starts white and fills with lime, left to right,
 * as the voice "sings" it. Longer words take longer, like real lyric timing.
 */
export function Caption({text, start, frames, bottom}: {text: string; start: number; frames: number; bottom?: number}) {
  const frame = useCurrentFrame();
  const {p} = useLayout();
  const words = text.split(' ');
  const weights = words.map((w) => w.replace(/[^A-Za-z0-9']/g, '').length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  const t = Math.min(1, Math.max(0, (frame - start) / frames));
  const enter = interpolate(frame, [start - 6, start + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  let acc = 0;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: bottom ?? (p ? 70 : 36), display: 'flex', justifyContent: 'center', opacity: enter, transform: `translateY(${(1 - enter) * 18}px)`}}>
      <div style={{maxWidth: p ? 990 : 1640, padding: '16px 40px 18px', borderRadius: 28, background: 'linear-gradient(rgba(9,10,13,0.35), rgba(9,10,13,0.7))', fontSize: p ? 52 : 54, fontWeight: 800, lineHeight: 1.2, textAlign: 'center', letterSpacing: -0.5}}>
        {words.map((w, i) => {
          const a = acc / total;
          acc += weights[i];
          const b = acc / total;
          const p = Math.min(1, Math.max(0, (t - a) / (b - a)));
          const singing = p > 0 && p < 1;
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                whiteSpace: 'nowrap',
                marginRight: '0.28em',
                color: 'transparent',
                backgroundImage: `linear-gradient(90deg, ${C.accent} ${p * 100}%, #ffffff ${p * 100}%)`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                transform: `scale(${singing ? 1.06 : 1})`,
                filter: singing
                  ? `drop-shadow(0 0 14px ${C.accent}) drop-shadow(0 3px 0 rgba(0,0,0,0.55))`
                  : 'drop-shadow(0 3px 0 rgba(0,0,0,0.55))',
              }}>
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** A fake but QR-looking code (deterministic). */
export function FakeQr({size, seed = 7}: {size: number; seed?: number}) {
  const n = 25;
  const cell = size / n;
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const finder = (x: number, y: number) => x < 7 && y < 7 || x > n - 8 && y < 7 || x < 7 && y > n - 8;
  const rects: React.ReactNode[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let on = rnd() > 0.52;
      if (finder(x, y)) {
        const fx = x < 7 ? x : x - (n - 7);
        const fy = y < 7 ? y : y - (n - 7);
        on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
      }
      if (on) rects.push(<rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell + 0.5} height={cell + 0.5} fill="#101115" />);
    }
  }
  return (
    <svg width={size} height={size} style={{background: '#fff', borderRadius: 10, padding: 0}}>
      {rects}
    </svg>
  );
}

export const FULL = {width: W, height: H};

/** A one-shot sound effect that starts at a frame of the current scene. */
export function Sfx({at, name, volume = 0.5, rate = 1}: {at: number; name: string; volume?: number; rate?: number}) {
  return (
    <Sequence from={at} durationInFrames={90} layout="none">
      <Audio src={staticFile(`sfx/${name}.mp3`)} volume={volume} playbackRate={rate} />
    </Sequence>
  );
}
