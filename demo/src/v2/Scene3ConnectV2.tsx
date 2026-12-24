import React from 'react';
import {Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {C} from '../theme';
import {Backdrop, Caption, FakeQr, Logo, Phone, Sfx, Tv, useLayout, useSpring} from '../ui';
import {VOICE_V2} from './voice';

/** The new way to connect a screen: the TV shows a QR, the phone scans it, and the TV starts by itself. */
export const SCENE3_V2_FRAMES = 200;

const CODE = 'K7M2QX';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const Scene3ConnectV2: React.FC = () => {
  const frame = useCurrentFrame();
  const {p} = useLayout();
  const phone = useSpring(0);
  const tv = useSpring(10);

  // Phone: checklist -> camera -> "connect my room" page -> checklist with step 1 done.
  const camera = interpolate(frame, [60, 74, 112, 118], [0, 1, 1, 0], clamp);
  const pairPage = interpolate(frame, [118, 128, 150, 158], [0, 1, 1, 0], clamp);
  const done = interpolate(frame, [162, 174], [0, 1], clamp);
  const press = interpolate(frame, [142, 146, 152], [1, 0.94, 1], clamp);
  const scan = interpolate(frame, [76, 108], [0, 1], clamp);
  const found = interpolate(frame, [106, 114], [0, 1], clamp);

  // TV: landing with the QR -> connected, the room's own display.
  // The home page fades fully out before the connected screen fades in, so their text never overlaps.
  const connected = interpolate(frame, [154, 164], [0, 1], clamp);
  const homeOut = interpolate(frame, [148, 154], [1, 0], clamp);
  const burst = interpolate(frame, [154, 190], [0, 1], clamp);
  const exit = interpolate(frame, [SCENE3_V2_FRAMES - 8, SCENE3_V2_FRAMES], [1, 0], {extrapolateLeft: 'clamp'});
  // The checklist is hidden while the camera and the connect page are up, and returns only after they are gone.
  const base = frame < 100 ? 1 - camera : interpolate(frame, [158, 166], [0, 1], clamp);
  const stepDone = (i: number) => i === 0 && done > 0.5;

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE_V2.connect.file)} startFrom={0} />
      <Sfx at={0} name="whoosh-in" volume={0.51} />
      <Sfx at={10} name="whoosh-in" volume={0.48} />
      <Sfx at={60} name="whoosh-up" volume={0.51} />
      <Sfx at={110} name="pop" volume={0.45} />
      <Sfx at={118} name="whoosh-up" volume={0.45} />
      <Sfx at={144} name="click" volume={0.55} />
      <Sfx at={150} name="chime" volume={0.5} />
      <Sfx at={166} name="pop" volume={0.4} />
      <div style={{position: 'absolute', inset: 0, opacity: exit}}>
        {/* The phone */}
        <div style={{position: 'absolute', left: p ? 345 : 250, top: p ? 790 : 80, opacity: phone, transform: `translateX(${(1 - phone) * -200}px)`}}>
          <Phone scale={p ? 1.0 : 0.92}>
            {/* The room's checklist underneath */}
            <div style={{display: 'flex', flexDirection: 'column', gap: 16, opacity: base}}>
            <div style={{fontSize: 17, color: C.muted}}>Ana's Videokehan</div>
            <div style={{fontSize: 28, fontWeight: 800}}>Get your room ready</div>
            {['Connect a screen', 'Invite your friends', 'Add the first song'].map((label, i) => (
              <div key={i} style={{display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, background: C.surface, border: `2px solid ${i === 0 ? C.accent : C.line}`, opacity: stepDone(i) ? 0.6 : 1}}>
                <div style={{width: 36, height: 36, borderRadius: 18, background: stepDone(i) ? C.accentSoft : C.accent, color: stepDone(i) ? C.accent : C.accentInk, fontWeight: 800, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  {stepDone(i) ? '✓' : i + 1}
                </div>
                <div style={{fontWeight: 700, fontSize: 19}}>{label}</div>
              </div>
            ))}
            </div>

            {/* The camera, pointed at the TV's QR */}
            <div style={{position: 'absolute', inset: 0, background: '#050607', opacity: camera, transform: `translateY(${(1 - camera) * 80}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, zIndex: 3}}>
              <div style={{fontSize: 20, fontWeight: 700, color: C.muted}}>Point at the QR on the screen</div>
              <div style={{position: 'relative', width: 270, height: 270, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <div style={{padding: 10, borderRadius: 12, background: '#fff', transform: `scale(${0.7 + scan * 0.3})`}}>
                  <FakeQr size={190} seed={11} />
                </div>
                {/* Corner brackets that settle when the code is found */}
                {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], i) => (
                  <div key={i} style={{position: 'absolute', [x ? 'right' : 'left']: 0, [y ? 'bottom' : 'top']: 0, width: 46, height: 46, borderColor: C.accent, borderStyle: 'solid', borderWidth: 0, [x ? 'borderRightWidth' : 'borderLeftWidth']: 6, [y ? 'borderBottomWidth' : 'borderTopWidth']: 6, borderRadius: 10, opacity: 0.6 + found * 0.4}} />
                ))}
                <div style={{position: 'absolute', left: 14, right: 14, top: 14 + scan * 242, height: 3, borderRadius: 2, background: C.accent, boxShadow: `0 0 16px ${C.accent}`, opacity: 1 - found}} />
                <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: C.accent, opacity: interpolate(found, [0, 0.3, 1], [0, 0.35, 0])}} />
              </div>
            </div>

            {/* The page the link opens */}
            <div style={{position: 'absolute', inset: 0, padding: '70px 22px 22px', background: C.bg, opacity: pairPage, transform: `translateY(${(1 - pairPage) * 60}px)`, display: 'flex', flexDirection: 'column', gap: 14, zIndex: 4}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                <Logo size={34} />
                <span style={{fontWeight: 800, fontSize: 24}}>Videokehan</span>
              </div>
              <div style={{padding: 16, borderRadius: 18, background: C.surface}}>
                <div style={{fontSize: 23, fontWeight: 800}}>Play the videos on that screen</div>
                <div style={{fontSize: 16, color: C.muted, marginTop: 6, lineHeight: 1.35}}>Your room “Ana's Videokehan” is open. Connect it to the screen you scanned?</div>
              </div>
              <div style={{marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12}}>
                <div style={{height: 60, borderRadius: 18, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${press})`}}>Connect my room to that screen</div>
                <div style={{height: 60, borderRadius: 18, background: C.surface2, fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Start a new room instead</div>
              </div>
            </div>
          </Phone>
        </div>

        {/* The TV */}
        <div style={{position: 'absolute', left: p ? 72 : 860, top: p ? 130 : 230, opacity: tv, transform: `translateX(${(1 - tv) * 300}px)`}}>
          <Tv scale={p ? 0.95 : 0.9}>
            {/* Before: the home page with a QR for the phone */}
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 44, opacity: homeOut}}>
              <div style={{display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 360}}>
                <Logo size={64} />
                <div style={{fontSize: 44, fontWeight: 800, lineHeight: 1.05}}><span style={{color: C.accent}}>Birit</span> starts here.</div>
                <div style={{fontSize: 21, color: C.muted, lineHeight: 1.3}}>Scan with your phone, add your name, and this screen plays the videos.</div>
              </div>
              <div style={{padding: 14, borderRadius: 16, background: '#fff', boxShadow: `0 0 24px ${C.accent}55`}}><FakeQr size={220} seed={11} /></div>
            </div>
            {/* After: this screen belongs to the room */}
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 56, opacity: connected, transform: `scale(${0.96 + connected * 0.04})`}}>
              <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
                <div style={{fontSize: 24, fontWeight: 800, color: C.accent}}>Videokehan</div>
                <div style={{fontSize: 48, fontWeight: 800, lineHeight: 1.05}}>The mic is<br />for everyone.</div>
                <div style={{fontSize: 22, color: C.muted}}>videokehan.com · {CODE}</div>
              </div>
              <div style={{padding: 14, borderRadius: 16, background: '#fff'}}><FakeQr size={230} /></div>
            </div>
            <div style={{position: 'absolute', top: 24, right: 24, padding: '10px 22px', borderRadius: 30, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 24, opacity: connected, transform: `scale(${0.6 + connected * 0.4})`}}>✓ Connected</div>
            <div style={{position: 'absolute', inset: 0, background: C.accent, opacity: interpolate(burst, [0, 0.15, 1], [0, 0.22, 0])}} />
          </Tv>
        </div>
      </div>
      <Caption text="On your TV or laptop, open Videokehan, and scan the QR with your phone. That's your screen." start={8} frames={VOICE_V2.connect.frames - 8} />
    </Backdrop>
  );
};
