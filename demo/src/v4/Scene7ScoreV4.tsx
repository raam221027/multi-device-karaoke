import React from 'react';
import {Audio, staticFile, useCurrentFrame} from 'remotion';
import {ramp} from '../helpers';
import {C, VOICE} from '../theme';
import {GOLD, Parol, useFestive} from '../festive';
import {Backdrop, Caption, Logo, Sfx} from '../ui';
import {SceneShell, StagePhone, StageTv} from './stage';

export const SCENE7_V4_FRAMES = 150;

const RING_R = 44;
const RING_C = 2 * Math.PI * RING_R;

export const Scene7ScoreV4: React.FC = () => {
  const frame = useCurrentFrame();
  // Christmas edition: a perfect 99, gold instead of lime, parols, and the star message.
  const festive = useFestive();
  const SCORE = festive ? 99 : 96;
  const A = festive ? GOLD : C.accent;
  const soft = festive ? '#3a2e10' : C.accentSoft;
  const CONFETTI = festive ? [C.danger, '#3fbf7f', GOLD, C.ink] : [C.accent, C.lilac, C.peach, C.ink];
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
      <Sfx at={92} name="party" volume={0.5} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Sfx key={i} at={98 + i * 5} name="ding" volume={0.35} rate={1 + i * 0.12} />
      ))}
      <SceneShell frames={SCENE7_V4_FRAMES}>
        {/* The phone waits while the TV shows the score */}
        <StagePhone>
          <div style={{fontSize: 17, color: C.muted}}>Ana's Videokehan</div>
          <div style={{padding: 18, borderRadius: 22, background: C.surface, border: `2px solid ${C.line}`}}>
            <div style={{fontSize: 14, color: C.muted, fontWeight: 800, letterSpacing: 1.5}}>SONG DONE</div>
            <div style={{fontSize: 26, fontWeight: 800, marginTop: 6}}>Ligaya</div>
            <div style={{fontSize: 17, color: C.muted}}>Jane · Eraserheads</div>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, background: C.surface}}>
            <Logo size={34} />
            <div>
              <div style={{fontSize: 14, color: C.accent, fontWeight: 800, letterSpacing: 1.5}}>UP NEXT</div>
              <div style={{fontSize: 20, fontWeight: 700}}>Pare Ko · Jane</div>
            </div>
          </div>
        </StagePhone>
        <StageTv>
            {festive && (
              <>
                <Parol x={20} y={-22} w={118} color="red" phase={0} glow={revealed ? 26 : 14} />
                <Parol x={168} y={-44} w={84} color="gold" phase={0.8} glow={revealed ? 22 : 12} />
                <Parol x={960 - 20 - 118} y={-18} w={118} color="red" phase={0.4} glow={revealed ? 26 : 14} />
                <Parol x={960 - 168 - 84} y={-40} w={84} color="green" phase={1.2} glow={revealed ? 22 : 12} />
              </>
            )}
            <div style={{position: 'absolute', inset: 0, background: `radial-gradient(60% 55% at 50% 46%, ${soft}, transparent 70%)`, opacity: revealed ? 1 : 0.4}} />
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10}}>
              <div style={{fontSize: 17, fontWeight: 800, letterSpacing: 5, color: A}}>YOUR SCORE</div>
              <div style={{fontSize: 34, fontWeight: 800}}>Jane</div>
              <div style={{fontSize: 18, color: C.muted, marginBottom: 6}}>Ligaya · Eraserheads</div>

              <div style={{position: 'relative', width: ringSize * 0.78, height: ringSize * 0.78, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'none'}}>
                <svg viewBox="0 0 100 100" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)'}}>
                  <circle cx="50" cy="50" r={RING_R} fill="none" stroke={C.line} strokeWidth="5" />
                  <circle cx="50" cy="50" r={RING_R} fill="none" stroke={A} strokeWidth="5" strokeLinecap="round" strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - shown / 100)} style={{filter: revealed ? `drop-shadow(0 0 5px ${A})` : 'none'}} />
                </svg>
                <div style={{fontSize: 92, fontWeight: 800, lineHeight: 1, color: revealed ? A : C.ink, transform: `scale(${revealed ? 1 + Math.sin(reveal * Math.PI) * 0.18 : 1})`}}>{shown}</div>
              </div>

              <div style={{display: 'flex', gap: 10, marginTop: 6, opacity: revealed ? 1 : 0}}>
                {Array.from({length: 5}, (_, i) => {
                  const s = ramp(frame, 98 + i * 5, 108 + i * 5);
                  return (
                    <span key={i} style={{fontSize: 44, color: i < stars ? A : C.line, transform: `scale(${0.2 + s * 0.8}) rotate(${(1 - s) * -40}deg)`, opacity: s, filter: `drop-shadow(0 0 8px ${A})`}}>★</span>
                  );
                })}
              </div>
              <div style={{fontSize: 30, fontWeight: 800, opacity: reveal, transform: `translateY(${(1 - reveal) * 16}px)`}}>{festive ? <><span style={{color: GOLD}}>★</span> Ikaw ang Star ng Pasko! <span style={{color: GOLD}}>★</span></> : 'Perfect! Ang galing!'}</div>
            </div>

            {/* Confetti on the reveal */}
            {revealed &&
              Array.from({length: festive ? 50 : 34}, (_, i) => {
                const t = (frame - 92 - ((i * 53) % 18)) / 50;
                if (t < 0 || t > 1) return null;
                return (
                  <div key={i} style={{position: 'absolute', left: `${(i * 37) % 100}%`, top: -20 + t * 620, width: 10, height: 16, borderRadius: 2, background: CONFETTI[i % 4], transform: `rotate(${t * 540 + i * 30}deg) translateX(${Math.sin(t * 6 + i) * 24}px)`, opacity: 1 - t * 0.6}} />
                );
              })}
          </StageTv>
      </SceneShell>
      <Caption text="When the song ends, you get your score, with stars and confetti." start={8} frames={VOICE.score.frames - 8} />
    </Backdrop>
  );
};
