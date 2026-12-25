import React from 'react';
import {Audio, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {C, FPS} from '../theme';
import {useFestive, useThemes} from '../festive';
import {Backdrop, Sfx, useSpring} from '../ui';

export const SCENE9_FRAMES = 315;

/**
 * The scoring sound is 10 s of build-up ending on a crash (see the app's scoring screen).
 * It plays in full: from its first note (skipping only the 1 s of silence at the start of the file)
 * to the crash at CRASH, where the logo bursts in, then it fades out.
 */
const SOUND_START_S = 1;
const CRASH = Math.round((10.5 - SOUND_START_S) * FPS); // 285
const FADE_FROM = CRASH + 4;
const FADE_TO = CRASH + 26;

const TAGLINE = ['Your friends.', 'Your songs.', 'Your Videokehan.'];

export const Scene9Closing: React.FC = () => {
  const frame = useCurrentFrame();
  const THEMES = useThemes();
  const festive = useFestive();
  const burst = useSpring(CRASH - 6, {damping: 12, stiffness: 140});
  const flash = interpolate(frame, [CRASH - 2, CRASH + 2, CRASH + 22], [0, 0.28, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const out = interpolate(frame, [FADE_FROM, FADE_TO + 4], [1, 0.0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // Colour cycle: the five themes swirl by, then settle on the brand lime for the logo.
  const cycleStart = 120;
  const cycle = interpolate(frame, [cycleStart, CRASH - 8], [0, THEMES.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const idx = Math.min(THEMES.length - 1, Math.floor(cycle));
  const showCycle = frame >= cycleStart && frame < CRASH - 8;
  const theme = showCycle ? THEMES[idx] : THEMES[0];

  // Music sits under the voice, then comes up for the crash, then fades out.
  const volume = (f: number) => {
    // No narration here now: a steady build, then up for the crash.
    const level = interpolate(f, [0, CRASH - 40, CRASH], [0.4, 0.4, 0.5], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const fade = interpolate(f, [FADE_FROM, FADE_TO], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return level * fade;
  };

  return (
    <Backdrop glow={theme.accent}>
      <Audio src={staticFile('score-sound.mp3')} startFrom={SOUND_START_S * FPS} volume={volume} />
      {/* No narration here: the tagline is text only. */}
      {THEMES.map((_, i) => Math.round(120 + (i * (CRASH - 8 - 120)) / THEMES.length)).map((f, i) => (
        <Sfx key={f} at={f} name="pop" volume={0.3} rate={1 + i * 0.1} />
      ))}

      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 36, opacity: out > 0.01 ? 1 : out * 100}}>
        {/* Tagline and the colour dots as one centred group, so the dots sit right under the words. */}
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 44, opacity: frame < CRASH - 14 ? 1 : interpolate(frame, [CRASH - 14, CRASH - 6], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
            {TAGLINE.map((line, i) => {
              const p = interpolate(frame, [20 + i * 18, 36 + i * 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
              return (
                <div key={i} style={{fontSize: 96, fontWeight: 800, letterSpacing: -2, color: i === 2 ? theme.accent : C.ink, opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>
                  {line}
                </div>
              );
            })}
          </div>

          {/* Theme dots cycling: "make it yours". Their space is always kept so the words do not jump. */}
          <div style={{display: 'flex', gap: 22, height: 120, alignItems: 'center', opacity: showCycle ? 1 : 0}}>
            {THEMES.map((t, i) => (
              <div key={i} style={{width: 84, height: 84, borderRadius: 42, background: t.accent, border: `5px solid ${i === idx ? C.ink : 'transparent'}`, transform: `scale(${i === idx ? 1.25 : 0.9})`, opacity: i === idx ? 1 : 0.55, boxShadow: i === idx ? `0 0 50px ${t.accent}` : 'none'}} />
            ))}
          </div>
        </div>

        {/* The finale: logo bursts in on the crash */}
        {frame >= CRASH - 6 && (
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, transform: `scale(${0.4 + burst * 0.6})`, opacity: burst}}>
            <Img src={staticFile('logos/mic-midnight.png')} width={260} height={260} />
            <div style={{fontSize: 92, fontWeight: 800, letterSpacing: -2}}>Videokehan</div>
            {festive ? (
              <div style={{fontSize: 34, color: C.muted, fontWeight: 700, textAlign: 'center', lineHeight: 1.4}}>
                <div>Maligayang Pasko at Manigong Bagong Taon!</div>
                <div>videokehan.com</div>
              </div>
            ) : (
              <div style={{fontSize: 34, color: C.muted, fontWeight: 700}}>Free · No sign-up · videokehan.com</div>
            )}
          </div>
        )}
      </div>
      <div style={{position: 'absolute', inset: 0, background: C.accent, opacity: flash, pointerEvents: 'none'}} />
    </Backdrop>
  );
};
