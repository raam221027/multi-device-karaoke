import React from 'react';
import {Audio, Img, staticFile, useCurrentFrame} from 'remotion';
import {exitFade} from '../helpers';
import {C, VOICE} from '../theme';
import {useThemes} from '../festive';
import {Backdrop, Caption, Phone, Sfx, Tv, useLayout, useSpring} from '../ui';

/** 215 frames: the narration ends around frame 115, which leaves about 3 s for the beat to return and fade out before the closing. */
export const SCENE8_V3_FRAMES = 215;

/** Each theme gets about this many frames; the tap lands a bit before the colours change. */
const STEP = 28;
const FIRST = 24;

export const Scene8ThemeV3: React.FC = () => {
  const frame = useCurrentFrame();
  const THEMES = useThemes();
  const {p} = useLayout();
  const phone = useSpring(0);
  const tv = useSpring(8);
  const idx = frame < FIRST ? 0 : Math.min(THEMES.length - 1, Math.floor((frame - FIRST) / STEP) + 1);
  const t = THEMES[idx];
  const tapped = (i: number) => frame >= FIRST + (i - 1) * STEP - 4 && frame < FIRST + (i - 1) * STEP + 4;

  return (
    <Backdrop glow={t.accent}>
      <Audio src={staticFile(VOICE.theme.file)} startFrom={0} />
      <Sfx at={0} name="whoosh-in" volume={0.51} />
      <Sfx at={8} name="whoosh-in" volume={0.48} />
      {THEMES.slice(1).map((_, k) => FIRST - 4 + k * STEP).map((f) => (
        <React.Fragment key={f}>
          <Sfx at={f} name="click" volume={0.5} />
          <Sfx at={f + 4} name="shimmer" volume={0.28} />
        </React.Fragment>
      ))}
      <div style={{position: 'absolute', inset: 0, opacity: exitFade(frame, SCENE8_V3_FRAMES)}}>
        {/* Phone with the colour sheet */}
        <div style={{position: 'absolute', left: p ? 374 : 250, top: p ? 70 : 70, opacity: phone, transform: `translateX(${(1 - phone) * -240}px)`}}>
          <Phone scale={p ? 0.9 : 0.96}>
            <div style={{fontSize: 17, color: C.muted, textAlign: 'center'}}>Color theme</div>
            <div style={{fontSize: 28, fontWeight: 800, textAlign: 'center'}}>Pick a color</div>
            {THEMES.map((th, i) => {
              const on = i === idx;
              return (
                <div key={i} style={{display: 'flex', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, background: C.surface, border: `2px solid ${on ? th.accent : C.line}`, transform: `scale(${tapped(i) ? 0.96 : 1})`}}>
                  <div style={{width: 40, height: 40, borderRadius: 20, background: th.bg, border: `2px solid ${C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <div style={{width: 18, height: 18, borderRadius: 9, background: th.accent}} />
                  </div>
                  <div style={{flex: 1, fontWeight: 700, fontSize: 19, display: 'flex', alignItems: 'center', gap: 10}}>
                    {th.name}
                    {th.name === 'Paskong Pinoy' && (
                      <span style={{padding: '3px 10px', borderRadius: 12, background: `${th.accent}33`, color: th.accent, fontSize: 12, fontWeight: 800, letterSpacing: 0.6}}>SEASONAL</span>
                    )}
                  </div>
                  {on && <div style={{color: th.accent, fontWeight: 800, fontSize: 22}}>✓</div>}
                </div>
              );
            })}
            <div style={{marginTop: 'auto', height: 54, borderRadius: 16, background: t.accent, color: '#101115', fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Done</div>
          </Phone>
        </div>

        {/* The room's screen changes colour with it */}
        <div style={{position: 'absolute', left: p ? 72 : 800, top: p ? 880 : 190, opacity: tv, transform: `translateX(${(1 - tv) * 300}px)`}}>
          <Tv scale={p ? 0.95 : 0.9}>
            <div style={{position: 'absolute', inset: 0, background: t.bg}} />
            <div style={{position: 'absolute', inset: 0, background: `radial-gradient(520px 320px at 50% 45%, ${t.accent}33, transparent 70%)`}} />
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 64}}>
              <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
                <Img src={staticFile(`logos/${t.logo}`)} width={110} height={110} />
                <div style={{fontSize: 24, fontWeight: 800, color: t.accent}}>Videokehan</div>
                <div style={{fontSize: 46, fontWeight: 800, lineHeight: 1.05}}>The mic is<br />for everyone.</div>
              </div>
              <div style={{display: 'flex', flexDirection: 'column', gap: 12, width: 250}}>
                {['Ligaya', 'Pare Ko', 'Torete'].map((s, i) => (
                  <div key={i} style={{display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 16, background: 'rgba(255,255,255,0.07)', border: `2px solid ${i === 0 ? t.accent : 'transparent'}`}}>
                    <div style={{width: 34, height: 34, borderRadius: 17, background: t.accent, color: '#101115', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{i + 1}</div>
                    <div style={{fontSize: 22, fontWeight: 700}}>{s}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{position: 'absolute', top: 22, right: 22, padding: '8px 18px', borderRadius: 26, background: t.accent, color: '#101115', fontWeight: 800, fontSize: 20}}>{t.name}</div>
          </Tv>
        </div>
      </div>
      <Caption text="Make it yours. Pick a color, and the whole room changes with it." start={8} frames={VOICE.theme.frames - 8} />
    </Backdrop>
  );
};
