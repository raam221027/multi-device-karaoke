import React from 'react';
import {Audio, staticFile, useCurrentFrame} from 'remotion';
import {Avatar, pop, ramp} from '../helpers';
import {C, VOICE} from '../theme';
import {Backdrop, Caption, FakeQr, Sfx} from '../ui';
import {SceneShell, StagePhone, StageTv} from './stage';

export const SCENE4_V4_FRAMES = 170;
const CODE = 'K7M2QX';
const GUESTS = [
  {name: 'Ana', note: 'Host', at: 0},
  {name: 'Jane', note: 'Joined', at: 112},
  {name: 'Jun', note: 'Joined', at: 128},
  {name: 'Liza', note: 'Joined', at: 144},
];

export const Scene4InviteV4: React.FC = () => {
  const frame = useCurrentFrame();
  const NAME = 'Jane';
  const scanning = frame < 56;
  const typed = NAME.slice(0, Math.max(0, Math.floor((frame - 62) / 8)));
  const press = frame >= 100 && frame < 108 ? 0.94 : 1;
  const joined = ramp(frame, 108, 120);
  const form = ramp(frame, 52, 60) * (1 - joined);
  const scanY = 40 + ((frame % 40) / 40) * 280;

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE.invite.file)} startFrom={0} />
      <Sfx at={100} name="click" volume={0.55} />
      <Sfx at={110} name="chime" volume={0.5} />
      <Sfx at={112} name="pop" volume={0.45} />
      <Sfx at={128} name="pop" volume={0.45} rate={1.12} />
      <Sfx at={144} name="pop" volume={0.45} rate={1.25} />
      <SceneShell frames={SCENE4_V4_FRAMES}>
        {/* A friend's phone: scan, type a name, join */}
        <StagePhone>
          {scanning ? (
            <>
              <div style={{fontSize: 24, fontWeight: 800, textAlign: 'center'}}>Scan to join</div>
              <div style={{position: 'relative', flex: 1, borderRadius: 24, background: '#0a0b0e', border: `2px solid ${C.line}`, overflow: 'hidden'}}>
                <div style={{position: 'absolute', left: 50, top: 50, width: 230, height: 230, borderRadius: 24, border: `4px solid ${C.accent}`, opacity: 0.9}} />
                <div style={{position: 'absolute', left: 60, right: 60, top: scanY, height: 3, background: C.accent, boxShadow: `0 0 14px ${C.accent}`}} />
                <div style={{position: 'absolute', left: 85, top: 85, opacity: 0.8}}><FakeQr size={160} /></div>
              </div>
            </>
          ) : joined < 0.5 ? (
            <div style={{display: 'flex', flexDirection: 'column', gap: 16, flex: 1, opacity: form}}>
              <div style={{fontSize: 14, color: C.muted}}>Ana's Videokehan</div>
              <div style={{fontSize: 30, fontWeight: 800}}>What should we call you?</div>
              <div style={{marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 14}}>
                <div style={{height: 58, borderRadius: 16, border: `2px solid ${C.accent}`, background: C.surface, display: 'flex', alignItems: 'center', padding: '0 16px', fontSize: 22}}>
                  {typed || <span style={{color: C.muted}}>Your name</span>}
                </div>
                <div style={{height: 58, borderRadius: 16, background: typed ? C.accent : C.surface2, color: typed ? C.accentInk : C.muted, fontWeight: 800, fontSize: 21, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${press})`}}>Join room</div>
              </div>
            </div>
          ) : (
            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, flex: 1, opacity: joined, transform: `scale(${0.9 + joined * 0.1})`}}>
              <div style={{width: 88, height: 88, borderRadius: 44, background: C.accent, color: C.accentInk, fontSize: 52, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>✓</div>
              <div style={{fontSize: 30, fontWeight: 800}}>You're in!</div>
              <div style={{fontSize: 17, color: C.muted}}>Ana's Videokehan</div>
            </div>
          )}
        </StagePhone>

        {/* The host's screen: the invite QR, and who is in the room */}
        <StageTv>
          <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 112, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 56}}>
            <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
              <div style={{fontSize: 24, fontWeight: 800, color: C.accent}}>Videokehan</div>
              <div style={{fontSize: 48, fontWeight: 800, lineHeight: 1.05}}>The mic is<br />for everyone.</div>
              <div style={{fontSize: 22, color: C.muted}}>videokehan.com · {CODE}</div>
            </div>
            <div style={{padding: 12, borderRadius: 16, background: '#fff'}}><FakeQr size={200} /></div>
          </div>
          <div style={{position: 'absolute', left: 40, right: 40, bottom: 22, height: 80, display: 'flex', alignItems: 'center', gap: 22, borderTop: `1px solid ${C.line}`, paddingTop: 10}}>
            <div style={{fontSize: 20, fontWeight: 700, color: C.muted, width: 130}}>In the room</div>
            {GUESTS.map((g, i) => {
              const s = g.at === 0 ? 1 : pop(frame, g.at);
              return (
                <div key={i} style={{display: 'flex', alignItems: 'center', gap: 10, transform: `scale(${s})`, opacity: Math.min(1, s * 2)}}>
                  <Avatar name={g.name} index={i} size={46} ring={g.at ? C.accent : undefined} />
                  <div style={{display: 'flex', flexDirection: 'column'}}>
                    <div style={{fontSize: 18, fontWeight: 700}}>{g.name}</div>
                    <div style={{fontSize: 13, color: g.at ? C.accent : C.muted}}>{g.note}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </StageTv>
      </SceneShell>
      <Caption text="Now invite your barkada. They scan the QR, type a name, and they're in. No sign-up." start={8} frames={VOICE.invite.frames - 8} />
    </Backdrop>
  );
};
