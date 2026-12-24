import React from 'react';
import {Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {C, VOICE} from '../theme';
import {Backdrop, Caption, FakeQr, Logo, Phone, Sfx, Tv, useLayout, useSpring} from '../ui';

export const SCENE3_FRAMES = 170;

const CODE = 'K7M2QX';

export const Scene3Connect: React.FC = () => {
  const frame = useCurrentFrame();
  const {p} = useLayout();
  const phone = useSpring(0);
  const tv = useSpring(10);
  const sheet = interpolate(frame, [14, 34, 104, 124], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const typedCount = Math.max(0, Math.min(6, Math.floor((frame - 46) / 6)));
  const connected = interpolate(frame, [90, 104], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const done = interpolate(frame, [118, 130], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const exit = interpolate(frame, [SCENE3_FRAMES - 8, SCENE3_FRAMES], [1, 0], {extrapolateLeft: 'clamp'});
  const burst = interpolate(frame, [92, 130], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE.connect.file)} startFrom={0} />
      <Sfx at={0} name="whoosh-in" volume={0.51} />
      <Sfx at={10} name="whoosh-in" volume={0.48} />
      <Sfx at={14} name="whoosh-up" volume={0.51} />
      <Sfx at={90} name="chime" volume={0.5} />
      <Sfx at={104} name="whoosh-down" volume={0.48} />
      <Sfx at={120} name="pop" volume={0.4} />
      <div style={{position: 'absolute', inset: 0, opacity: exit}}>
        {/* Phone with the Connect-a-screen sheet */}
        <div style={{position: 'absolute', left: p ? 345 : 250, top: p ? 790 : 80, opacity: phone, transform: `translateX(${(1 - phone) * -200}px)`}}>
          <Phone scale={p ? 1.0 : 0.92}>
            <div style={{fontSize: 17, color: C.muted}}>Ana's Videokehan</div>
            <div style={{fontSize: 28, fontWeight: 800}}>Get your room ready</div>
            {['Connect a screen', 'Invite your friends', 'Add the first song'].map((label, i) => (
              <div key={i} style={{display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, background: C.surface, border: `2px solid ${i === 0 ? C.accent : C.line}`, opacity: i === 0 && done ? 0.6 : 1}}>
                <div style={{width: 36, height: 36, borderRadius: 18, background: i === 0 && done ? C.accentSoft : C.accent, color: i === 0 && done ? C.accent : C.accentInk, fontWeight: 800, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  {i === 0 && done ? '✓' : i + 1}
                </div>
                <div style={{fontWeight: 700, fontSize: 19}}>{label}</div>
              </div>
            ))}

            {/* The bottom sheet */}
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 470, background: C.surface, borderRadius: '28px 28px 0 0', padding: '12px 20px', transform: `translateY(${(1 - sheet) * 480}px)`, boxShadow: '0 -20px 60px rgba(0,0,0,0.5)'}}>
              <div style={{width: 44, height: 5, borderRadius: 3, background: C.line, margin: '0 auto 16px'}} />
              <div style={{textAlign: 'center', fontSize: 25, fontWeight: 800}}>Connect a screen</div>
              <div style={{textAlign: 'center', fontSize: 14, color: C.muted, marginTop: 4}}>Videos play on a TV or laptop.</div>
              <div style={{marginTop: 14, padding: 12, borderRadius: 16, background: C.surface2, textAlign: 'center'}}>
                <div style={{fontSize: 12, color: C.muted}}>1. On the TV or laptop, go to</div>
                <div style={{fontSize: 18, fontWeight: 800, color: C.accent, marginTop: 4}}>videokehan.com/display</div>
              </div>
              <div style={{marginTop: 10, padding: 12, borderRadius: 16, background: C.surface2, textAlign: 'center'}}>
                <div style={{fontSize: 12, color: C.muted}}>2. Type this code</div>
                <div style={{display: 'flex', gap: 6, justifyContent: 'center', marginTop: 8}}>
                  {CODE.split('').map((c, i) => (
                    <span key={i} style={{width: 40, height: 50, borderRadius: 10, background: C.bg, fontSize: 26, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{c}</span>
                  ))}
                </div>
              </div>
              <div style={{marginTop: 12, height: 50, borderRadius: 16, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Done</div>
            </div>
          </Phone>
        </div>

        {/* TV */}
        <div style={{position: 'absolute', left: p ? 72 : 860, top: p ? 130 : 230, opacity: tv, transform: `translateX(${(1 - tv) * 300}px)`}}>
          <Tv scale={p ? 0.95 : 0.9}>
            {/* Connect screen with the code being typed */}
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: 1 - connected}}>
              <Logo size={70} />
              <div style={{fontSize: 34, fontWeight: 800}}>Enter the room code</div>
              <div style={{display: 'flex', gap: 12}}>
                {CODE.split('').map((c, i) => (
                  <span key={i} style={{width: 72, height: 88, borderRadius: 16, background: C.surface, border: `2px solid ${i === typedCount ? C.accent : C.line}`, fontSize: 52, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    {i < typedCount ? c : ''}
                  </span>
                ))}
              </div>
              <div style={{width: 260, height: 60, borderRadius: 18, background: typedCount === 6 ? C.accent : C.surface2, color: typedCount === 6 ? C.accentInk : C.muted, fontWeight: 800, fontSize: 26, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Connect</div>
            </div>
            {/* Connected: invite QR between songs */}
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 56, opacity: connected, transform: `scale(${0.96 + connected * 0.04})`}}>
              <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
                <div style={{fontSize: 24, fontWeight: 800, color: C.accent}}>Videokehan</div>
                <div style={{fontSize: 48, fontWeight: 800, lineHeight: 1.05}}>The mic is<br />for everyone.</div>
                <div style={{fontSize: 22, color: C.muted}}>videokehan.com · {CODE}</div>
              </div>
              <div style={{padding: 14, borderRadius: 16, background: '#fff'}}><FakeQr size={230} /></div>
            </div>
            {/* Connected badge */}
            <div style={{position: 'absolute', top: 24, right: 24, padding: '10px 22px', borderRadius: 30, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 24, opacity: connected, transform: `scale(${0.6 + connected * 0.4})`}}>✓ Connected</div>
            {/* Soft flash on connect */}
            <div style={{position: 'absolute', inset: 0, background: C.accent, opacity: interpolate(burst, [0, 0.15, 1], [0, 0.22, 0])}} />
          </Tv>
        </div>
      </div>
      <Caption text="On your TV or laptop, open Videokehan and type the code. That's your screen." start={8} frames={VOICE.connect.frames - 8} />
    </Backdrop>
  );
};
