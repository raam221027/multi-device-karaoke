import React from 'react';
import {Audio, staticFile, useCurrentFrame} from 'remotion';
import {exitFade, ramp} from '../helpers';
import {C, VOICE} from '../theme';
import {Backdrop, Caption, Sfx, Tv, useLayout, useSpring} from '../ui';

export const SCENE7_FRAMES = 150;

const SCORE = 96;
const RING_R = 44;
const RING_C = 2 * Math.PI * RING_R;
const CONFETTI = [C.accent, C.lilac, C.peach, C.ink];

export const Scene7Score: React.FC = () => {
  const frame = useCurrentFrame();
  const {p} = useLayout();
  const tv = useSpring(0, {damping: 18});
  const count = ramp(frame, 14, 92);
  const shown = Math.round(SCORE * (1 - (1 - count) ** 1.6));
  const revealed = frame >= 92;
  const digits = Math.min(3, String(shown).length);
  const ringSize = [0, 190, 220, 260][digits];
  const reveal = ramp(frame, 92, 104);
  const stars = 5;

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE.score.file)} startFrom={0} />
      <Sfx at={0} name="whoosh-in" volume={0.51} />
      <Sfx at={92} name="party" volume={0.5} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Sfx key={i} at={98 + i * 5} name="ding" volume={0.35} rate={1 + i * 0.12} />
      ))}
      <div style={{position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', opacity: exitFade(frame, SCENE7_FRAMES)}}>
        <div style={{marginTop: p ? 600 : 70, opacity: tv, transform: `scale(${0.9 + tv * 0.1})`}}>
          <Tv scale={p ? 1.0 : 1.12}>
            <div style={{position: 'absolute', inset: 0, background: `radial-gradient(60% 55% at 50% 46%, ${C.accentSoft}, transparent 70%)`, opacity: revealed ? 1 : 0.4}} />
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10}}>
              <div style={{fontSize: 17, fontWeight: 800, letterSpacing: 5, color: C.accent}}>YOUR SCORE</div>
              <div style={{fontSize: 34, fontWeight: 800}}>Jane</div>
              <div style={{fontSize: 18, color: C.muted, marginBottom: 6}}>Ligaya · Eraserheads</div>

              <div style={{position: 'relative', width: ringSize * 0.78, height: ringSize * 0.78, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'none'}}>
                <svg viewBox="0 0 100 100" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)'}}>
                  <circle cx="50" cy="50" r={RING_R} fill="none" stroke={C.line} strokeWidth="5" />
                  <circle cx="50" cy="50" r={RING_R} fill="none" stroke={C.accent} strokeWidth="5" strokeLinecap="round" strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - shown / 100)} style={{filter: revealed ? `drop-shadow(0 0 5px ${C.accent})` : 'none'}} />
                </svg>
                <div style={{fontSize: 92, fontWeight: 800, lineHeight: 1, color: revealed ? C.accent : C.ink, transform: `scale(${revealed ? 1 + Math.sin(reveal * Math.PI) * 0.18 : 1})`}}>{shown}</div>
              </div>

              <div style={{display: 'flex', gap: 10, marginTop: 6, opacity: revealed ? 1 : 0}}>
                {Array.from({length: 5}, (_, i) => {
                  const s = ramp(frame, 98 + i * 5, 108 + i * 5);
                  return (
                    <span key={i} style={{fontSize: 44, color: i < stars ? C.accent : C.line, transform: `scale(${0.2 + s * 0.8}) rotate(${(1 - s) * -40}deg)`, opacity: s, filter: `drop-shadow(0 0 8px ${C.accent})`}}>★</span>
                  );
                })}
              </div>
              <div style={{fontSize: 30, fontWeight: 800, opacity: reveal, transform: `translateY(${(1 - reveal) * 16}px)`}}>Perfect! Ang galing!</div>
            </div>

            {/* Confetti on the reveal */}
            {revealed &&
              Array.from({length: 34}, (_, i) => {
                const t = (frame - 92 - ((i * 53) % 18)) / 50;
                if (t < 0 || t > 1) return null;
                return (
                  <div key={i} style={{position: 'absolute', left: `${(i * 37) % 100}%`, top: -20 + t * 620, width: 10, height: 16, borderRadius: 2, background: CONFETTI[i % 4], transform: `rotate(${t * 540 + i * 30}deg) translateX(${Math.sin(t * 6 + i) * 24}px)`, opacity: 1 - t * 0.6}} />
                );
              })}
          </Tv>
        </div>
      </div>
      <Caption text="When the song ends, you get your score, with stars and confetti." start={8} frames={VOICE.score.frames - 8} />
    </Backdrop>
  );
};
