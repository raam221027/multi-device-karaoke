import React from 'react';
import {Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {C} from '../theme';
import {Backdrop, Caption, FakeQr, Logo, Phone, Sfx, Tv, useLayout, useSpring} from '../ui';
import {VOICE_V3} from './voice';

/**
 * One continuous scene: make a room, then connect a screen two ways. The phone is the same phone all the way:
 * it starts in the middle, slides to the left when the TV arrives, and never disappears.
 *   way 1: the phone shows a code, you type it on the TV
 *   way 2: the TV's home page shows a QR, the phone scans it
 */
const CONNECT_AT = 132; // when the connect narration starts
export const SCENE_SETUP_V3_FRAMES = CONNECT_AT + 322;
/** How long the narration of this scene runs (for the music ducking). */
export const SCENE_SETUP_V3_VOICE = CONNECT_AT + VOICE_V3.connect.frames;

const NAME = 'Ana';
const CODE = 'K7M2QX';
const STEPS = [
  {label: 'Connect a screen', hint: 'Play the videos on a TV or laptop'},
  {label: 'Invite your friends', hint: 'Optional. Share the QR or code'},
  {label: 'Add the first song', hint: 'Pick a song to start'},
];
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);

const Chip: React.FC<{text: string; opacity: number; top: number}> = ({text, opacity, top}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', opacity, transform: `translateY(${(1 - opacity) * -14}px)`}}>
    <div style={{padding: '10px 28px', borderRadius: 30, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 28}}>{text}</div>
  </div>
);

export const SceneSetupV3: React.FC = () => {
  const frame = useCurrentFrame();
  const {p} = useLayout();
  const ct = frame - CONNECT_AT; // time inside the connect narration

  // ---- the phone: enters in the middle, slides left, stays
  const enter = useSpring(0);
  const slide = useSpring(CONNECT_AT - 8);
  const mix = (a: number, b: number) => a + (b - a) * slide;
  const phoneLeft = p ? mix(257, 345) : mix(788, 250);
  const phoneTop = p ? mix(300, 730) : mix(153, 80);
  const phoneScale = p ? mix(1.45, 1.0) : mix(0.88, 0.92);
  const tv = useSpring(CONNECT_AT);

  // ---- part 1: the name form and the room checklist
  const typed = NAME.slice(0, Math.max(0, Math.floor((frame - 10) / 9)));
  const cursor = Math.floor(frame / 12) % 2 === 0;
  const ready = frame >= 40;
  const press = interpolate(frame, [52, 56, 62], [1, 0.94, 1], clamp);
  const ripple = ramp(frame, 54, 74);
  const form = 1 - ramp(frame, 56, 64);
  const live = ramp(frame, 66, 76);
  const soloPop = ramp(frame, 80, 92);
  const skipPulse = frame > 96 && frame < 126 ? 1 + Math.sin((frame - 96) / 4) * 0.05 : 1;

  // ---- way 1: the code
  const sheet = interpolate(ct, [14, 34, 122, 136], [0, 1, 1, 0], clamp);
  const typedCount = Math.max(0, Math.min(6, Math.floor((ct - 74) / 6)));
  const stepDone = (i: number) => i === 0 && ((ct >= 128 && ct < 152) || ct >= 284);

  // ---- way 2: the QR (the camera covers the phone, so the checklist never flickers underneath)
  // The camera and the connect page are solid panels that slide up over the phone, like iPhone sheets.
  const camera = interpolate(ct, [142, 154, 236, 237], [0, 1, 1, 0], clamp);
  const scan = ramp(ct, 164, 208);
  const found = ramp(ct, 206, 214);
  const pairPage = interpolate(ct, [226, 236, 276, 284], [0, 1, 1, 0], clamp);
  const pressPair = interpolate(ct, [262, 266, 272], [1, 0.94, 1], clamp);
  const base = ct < 154 ? 1 : ct < 276 ? 0 : ramp(ct, 276, 284);

  // ---- the TV, in four looks that fade one after another
  const tvCode = 1 - ramp(ct, 108, 114);
  const tvOn1 = ramp(ct, 114, 122) * (1 - ramp(ct, 130, 136));
  const tvHome = ramp(ct, 138, 146) * (1 - ramp(ct, 268, 274));
  const tvOn2 = ramp(ct, 274, 282);
  const burst1 = ramp(ct, 114, 146);
  const burst2 = ramp(ct, 274, 310);
  const exit = interpolate(frame, [SCENE_SETUP_V3_FRAMES - 8, SCENE_SETUP_V3_FRAMES], [1, 0], {extrapolateLeft: 'clamp'});

  const connectedLook = (opacity: number, burst: number) => (
    <>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 56, opacity, transform: `scale(${0.96 + opacity * 0.04})`}}>
        <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          <div style={{fontSize: 24, fontWeight: 800, color: C.accent}}>Videokehan</div>
          <div style={{fontSize: 48, fontWeight: 800, lineHeight: 1.05}}>The mic is<br />for everyone.</div>
          <div style={{fontSize: 22, color: C.muted}}>videokehan.com · {CODE}</div>
        </div>
        <div style={{padding: 14, borderRadius: 16, background: '#fff'}}><FakeQr size={230} /></div>
      </div>
      <div style={{position: 'absolute', top: 24, right: 24, padding: '10px 22px', borderRadius: 30, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 24, opacity, transform: `scale(${0.6 + opacity * 0.4})`}}>✓ Connected</div>
      <div style={{position: 'absolute', inset: 0, background: C.accent, opacity: interpolate(burst, [0, 0.15, 1], [0, 0.22, 0])}} />
    </>
  );

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE_V3.create.file)} startFrom={0} />
      <Sequence from={CONNECT_AT}>
        <Audio src={staticFile(VOICE_V3.connect.file)} startFrom={0} />
      </Sequence>
      <Sfx at={0} name="whoosh-in" volume={0.51} />
      <Sfx at={52} name="click" volume={0.55} />
      <Sfx at={68} name="pop" volume={0.35} />
      <Sfx at={74} name="pop" volume={0.35} rate={1.1} />
      <Sfx at={80} name="pop" volume={0.35} rate={1.2} />
      <Sfx at={88} name="pop" volume={0.4} rate={1.3} />
      <Sfx at={CONNECT_AT - 8} name="whoosh-in" volume={0.48} />
      <Sfx at={CONNECT_AT} name="whoosh-in" volume={0.48} />
      <Sfx at={CONNECT_AT + 14} name="whoosh-up" volume={0.51} />
      <Sfx at={CONNECT_AT + 114} name="chime" volume={0.5} />
      <Sfx at={CONNECT_AT + 122} name="whoosh-down" volume={0.48} />
      <Sfx at={CONNECT_AT + 142} name="whoosh-up" volume={0.45} />
      <Sfx at={CONNECT_AT + 208} name="pop" volume={0.45} />
      <Sfx at={CONNECT_AT + 228} name="whoosh-up" volume={0.45} />
      <Sfx at={CONNECT_AT + 264} name="click" volume={0.55} />
      <Sfx at={CONNECT_AT + 274} name="chime" volume={0.5} />
      <Sfx at={CONNECT_AT + 286} name="pop" volume={0.4} />
      <div style={{position: 'absolute', inset: 0, opacity: exit}}>
        {/* The phone */}
        <div style={{position: 'absolute', left: phoneLeft, top: phoneTop, opacity: enter, transform: `translateY(${(1 - enter) * 120}px)`}}>
          <Phone scale={phoneScale}>
            {/* Name form */}
            <div style={{position: 'absolute', inset: 0, padding: '58px 22px 22px', display: 'flex', flexDirection: 'column', gap: 16, opacity: form}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                <Logo size={36} />
                <span style={{fontWeight: 800, fontSize: 26}}>Videokehan</span>
              </div>
              <div style={{marginTop: 40, fontSize: 34, fontWeight: 800, lineHeight: 1.1}}><span style={{color: C.accent}}>Birit</span> starts here.</div>
              <div style={{marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 14}}>
                <div style={{height: 62, borderRadius: 18, border: `2px solid ${typed || cursor ? C.accent : C.line}`, background: C.surface, display: 'flex', alignItems: 'center', padding: '0 18px', fontSize: 22}}>
                  {typed ? <span>{typed}</span> : <span style={{color: C.muted}}>Your name</span>}
                  {frame >= 8 && frame < 50 && <span style={{width: 2, height: 28, background: C.accent, marginLeft: 3, opacity: cursor ? 1 : 0}} />}
                </div>
                <div style={{position: 'relative', height: 62, borderRadius: 18, background: ready ? C.accent : C.surface2, color: ready ? C.accentInk : C.muted, fontWeight: 800, fontSize: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${press})`, overflow: 'hidden'}}>
                  Create room
                  <span style={{position: 'absolute', width: 600 * ripple, height: 600 * ripple, borderRadius: '50%', background: 'rgba(255,255,255,0.35)', opacity: 1 - ripple, left: '50%', top: '50%', transform: 'translate(-50%,-50%)'}} />
                </div>
                <div style={{textAlign: 'center', fontSize: 15, color: C.muted}}>Free. No sign-up.</div>
              </div>
            </div>

            {/* The room's checklist: the same screen all the way through */}
            <div style={{position: 'absolute', inset: 0, padding: '58px 22px 22px', display: 'flex', flexDirection: 'column', gap: 14, opacity: live * base}}>
              <div style={{fontSize: 17, color: C.muted}}>{NAME}'s Videokehan</div>
              <div style={{fontSize: 30, fontWeight: 800}}>Get your room ready</div>
              {STEPS.map((s, i) => {
                const a = ramp(frame, 66 + i * 6, 80 + i * 6);
                const done = stepDone(i);
                return (
                  <React.Fragment key={i}>
                    <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, background: C.surface, border: `2px solid ${i === 0 ? C.accent : C.line}`, opacity: a * (done ? 0.6 : 1), transform: `translateY(${(1 - a) * 30}px)`}}>
                      <div style={{width: 40, height: 40, borderRadius: 20, background: done ? C.accentSoft : C.accent, color: done ? C.accent : C.accentInk, fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{done ? '✓' : i + 1}</div>
                      <div>
                        <div style={{fontWeight: 700, fontSize: 21}}>{s.label}</div>
                        {!done && <div style={{fontSize: 15, color: C.muted, marginTop: 2}}>{s.hint}</div>}
                      </div>
                    </div>
                    {/* New in the app: a quick way out of inviting, for someone singing alone */}
                    {i === 1 && (
                      <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, border: `2px dashed ${C.accent}99`, background: C.accentSoft, opacity: soloPop, transform: `scale(${0.94 + soloPop * 0.06})`}}>
                        <div style={{width: 44, height: 44, borderRadius: 22, background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Logo size={30} /></div>
                        <div style={{flex: 1}}>
                          <div style={{fontWeight: 800, fontSize: 19}}>Singing solo?</div>
                          <div style={{fontSize: 14, color: C.muted, lineHeight: 1.3}}>No friends needed. You can skip inviting.</div>
                        </div>
                        <div style={{padding: '10px 18px', borderRadius: 14, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 17, transform: `scale(${skipPulse})`, boxShadow: skipPulse > 1.02 ? `0 0 18px ${C.accent}88` : 'none'}}>Skip</div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {/* Way 1: the bottom sheet with the code */}
              <div style={{position: 'absolute', left: -22, right: -22, bottom: -22, height: 470, background: C.surface, borderRadius: '28px 28px 0 0', padding: '12px 20px', transform: `translateY(${(1 - sheet) * 480}px)`, boxShadow: '0 -20px 60px rgba(0,0,0,0.5)'}}>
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
            </div>

            {/* Way 2: the camera, pointed at the TV's QR */}
            <div style={{position: 'absolute', inset: 0, background: '#050607', opacity: camera > 0.001 ? 1 : 0, transform: `translateY(${(1 - Math.min(1, camera * (camera < 1 ? 1 : 1))) * 820}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, zIndex: 3}}>
              <div style={{fontSize: 20, fontWeight: 700, color: C.muted}}>Point at the QR on the screen</div>
              <div style={{position: 'relative', width: 270, height: 270, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <div style={{padding: 10, borderRadius: 12, background: '#fff', transform: `scale(${0.7 + scan * 0.3})`}}>
                  <FakeQr size={190} seed={11} />
                </div>
                {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], i) => (
                  <div key={i} style={{position: 'absolute', [x ? 'right' : 'left']: 0, [y ? 'bottom' : 'top']: 0, width: 46, height: 46, borderColor: C.accent, borderStyle: 'solid', borderWidth: 0, [x ? 'borderRightWidth' : 'borderLeftWidth']: 6, [y ? 'borderBottomWidth' : 'borderTopWidth']: 6, borderRadius: 10, opacity: 0.6 + found * 0.4}} />
                ))}
                <div style={{position: 'absolute', left: 14, right: 14, top: 14 + scan * 242, height: 3, borderRadius: 2, background: C.accent, boxShadow: `0 0 16px ${C.accent}`, opacity: 1 - found}} />
                <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: C.accent, opacity: interpolate(found, [0, 0.3, 1], [0, 0.35, 0])}} />
              </div>
            </div>

            {/* The page the scan opens */}
            <div style={{position: 'absolute', inset: 0, padding: '70px 22px 22px', background: C.bg, opacity: pairPage > 0.001 ? 1 : 0, transform: `translateY(${(1 - pairPage) * 820}px)`, display: 'flex', flexDirection: 'column', gap: 14, zIndex: 4}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                <Logo size={34} />
                <span style={{fontWeight: 800, fontSize: 24}}>Videokehan</span>
              </div>
              <div style={{padding: 16, borderRadius: 18, background: C.surface}}>
                <div style={{fontSize: 23, fontWeight: 800}}>Play the videos on that screen</div>
                <div style={{fontSize: 16, color: C.muted, marginTop: 6, lineHeight: 1.35}}>Your room “{NAME}'s Videokehan” is open. Connect it to the screen you scanned?</div>
              </div>
              <div style={{marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12}}>
                <div style={{height: 60, borderRadius: 18, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${pressPair})`}}>Connect my room to that screen</div>
                <div style={{height: 60, borderRadius: 18, background: C.surface2, fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Start a new room instead</div>
              </div>
            </div>
          </Phone>
        </div>

        {/* The TV arrives after the phone has slid left */}
        <div style={{position: 'absolute', left: p ? 72 : 860, top: p ? 110 : 230, opacity: tv, transform: `translateX(${(1 - tv) * 300}px)`}}>
          <Tv scale={p ? 0.95 : 0.9}>
            {/* Way 1: type the code */}
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: tvCode}}>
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
            {connectedLook(tvOn1, burst1)}
            {/* Way 2: the home page with a QR for the phone */}
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 44, opacity: tvHome}}>
              <div style={{display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 360}}>
                <Logo size={64} />
                <div style={{fontSize: 44, fontWeight: 800, lineHeight: 1.05}}><span style={{color: C.accent}}>Birit</span> starts here.</div>
                <div style={{fontSize: 21, color: C.muted, lineHeight: 1.3}}>Scan with your phone, add your name, and this screen plays the videos.</div>
              </div>
              <div style={{padding: 14, borderRadius: 16, background: '#fff', boxShadow: `0 0 24px ${C.accent}55`}}><FakeQr size={220} seed={11} /></div>
            </div>
            {connectedLook(tvOn2, burst2)}
          </Tv>
        </div>

        {/* Which way we are showing */}
        <Chip text="Way 1 · Type the code" opacity={ramp(ct, 6, 14) * (1 - ramp(ct, 108, 114))} top={p ? 34 : 24} />
        <Chip text="Way 2 · Or scan the QR" opacity={ramp(ct, 136, 144) * (1 - ramp(ct, 288, 296))} top={p ? 34 : 24} />
      </div>
      {frame < CONNECT_AT - 6 && <Caption text="Type your name, and tap Create room. Singing solo? Just skip the invite." start={8} frames={VOICE_V3.create.frames - 8} />}
      {/* The connect narration has a pause between its sentences, so each sentence gets its own caption. */}
      {frame >= CONNECT_AT - 6 && ct < 132 && (
        <Caption text="On your TV or laptop, open Videokehan and type the code." start={CONNECT_AT + 8} frames={106} />
      )}
      {ct >= 132 && ct < 232 && (
        <Caption text="Or scan the QR on its home page with your phone." start={CONNECT_AT + 141} frames={86} />
      )}
      {ct >= 232 && (
        <Caption text="Either way, that's your screen." start={CONNECT_AT + 241} frames={60} />
      )}
    </Backdrop>
  );
};
