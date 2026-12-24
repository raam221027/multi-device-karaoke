import React from 'react';
import {Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {C, VOICE} from '../theme';
import {Backdrop, Caption, Logo, Phone, Sfx, useLayout, useSpring} from '../ui';

export const SCENE2_V2_FRAMES = 120;

const NAME = 'Ana';
const STEPS = [
  {label: 'Connect a screen', hint: 'Play the videos on a TV or laptop'},
  {label: 'Invite your friends', hint: 'Optional. Share the QR or code'},
  {label: 'Add the first song', hint: 'Pick a song to start'},
];

export const Scene2CreateV2: React.FC = () => {
  const frame = useCurrentFrame();
  const {p} = useLayout();
  const enter = useSpring(0);
  const typed = NAME.slice(0, Math.max(0, Math.floor((frame - 14) / 9)));
  const cursor = Math.floor(frame / 12) % 2 === 0;
  const press = interpolate(frame, [52, 56, 62], [1, 0.94, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ready = frame >= 44;
  const toLive = interpolate(frame, [64, 84], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // Each screen fades fully out before the next fades in, so their text never overlaps.
  const formOpacity = interpolate(frame, [62, 72], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const liveOpacity = interpolate(frame, [74, 84], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const exit = interpolate(frame, [SCENE2_V2_FRAMES - 8, SCENE2_V2_FRAMES], [1, 0], {extrapolateLeft: 'clamp'});
  const ripple = interpolate(frame, [54, 74], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE.create.file)} startFrom={0} />
      <Sfx at={0} name="whoosh-in" volume={0.51} />
      <Sfx at={52} name="click" volume={0.55} />
      <Sfx at={78} name="pop" volume={0.35} />
      <Sfx at={86} name="pop" volume={0.35} rate={1.1} />
      <Sfx at={94} name="pop" volume={0.35} rate={1.2} />
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: exit}}>
        <div style={{opacity: enter, transform: `translateY(${(1 - enter) * 120}px) scale(${0.92 + enter * 0.08})`, marginTop: p ? -160 : -70}}>
          <Phone scale={p ? 1.45 : 0.88}>
            {/* Screen 1: the landing form */}
            <div style={{position: 'absolute', inset: 0, padding: '58px 22px 22px', display: 'flex', flexDirection: 'column', gap: 16, opacity: formOpacity, transform: `translateX(${-toLive * 60}px)`}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                <Logo size={36} />
                <span style={{fontWeight: 800, fontSize: 26}}>Videokehan</span>
              </div>
              <div style={{marginTop: 40, fontSize: 34, fontWeight: 800, lineHeight: 1.1}}><span style={{color: C.accent}}>Birit</span> starts here.</div>
              <div style={{marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 14}}>
                <div style={{height: 62, borderRadius: 18, border: `2px solid ${typed || cursor ? C.accent : C.line}`, background: C.surface, display: 'flex', alignItems: 'center', padding: '0 18px', fontSize: 22}}>
                  {typed ? <span>{typed}</span> : <span style={{color: C.muted}}>Your name</span>}
                  {frame >= 12 && frame < 50 && <span style={{width: 2, height: 28, background: C.accent, marginLeft: 3, opacity: cursor ? 1 : 0}} />}
                </div>
                <div style={{position: 'relative', height: 62, borderRadius: 18, background: ready ? C.accent : C.surface2, color: ready ? C.accentInk : C.muted, fontWeight: 800, fontSize: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${press})`, overflow: 'hidden'}}>
                  Create room
                  <span style={{position: 'absolute', width: 600 * ripple, height: 600 * ripple, borderRadius: '50%', background: 'rgba(255,255,255,0.35)', opacity: 1 - ripple, left: '50%', top: '50%', transform: 'translate(-50%,-50%)'}} />
                </div>
              </div>
            </div>

            {/* Screen 2: the room's setup checklist */}
            <div style={{position: 'absolute', inset: 0, padding: '58px 22px 22px', display: 'flex', flexDirection: 'column', gap: 14, opacity: liveOpacity, transform: `translateX(${(1 - toLive) * 60}px)`}}>
              <div style={{fontSize: 17, color: C.muted}}>{NAME}'s Videokehan</div>
              <div style={{fontSize: 30, fontWeight: 800}}>Get your room ready</div>
              {STEPS.map((s, i) => {
                const p = interpolate(frame, [76 + i * 8, 90 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
                return (
                  <div key={i} style={{display: 'flex', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, background: C.surface, border: `2px solid ${i === 0 ? C.accent : C.line}`, opacity: p, transform: `translateY(${(1 - p) * 30}px)`}}>
                    <div style={{width: 40, height: 40, borderRadius: 20, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{i + 1}</div>
                    <div>
                      <div style={{fontWeight: 700, fontSize: 21}}>{s.label}</div>
                      <div style={{fontSize: 15, color: C.muted, marginTop: 2}}>{s.hint}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Phone>
        </div>
      </div>
      <Caption text="Type your name, and tap Create room." start={8} frames={VOICE.create.frames - 8} />
    </Backdrop>
  );
};
