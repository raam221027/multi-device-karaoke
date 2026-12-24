import React from 'react';
import {Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {C, VOICE} from '../theme';
import {Backdrop, Caption, Logo, Phone, Sfx, Tv, useSpring} from '../ui';

const TITLE = ['Karaoke', 'night,', 'made', 'easy.'];

export const SCENE1_FRAMES = 210;

export const Scene1Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const logo = useSpring(0);
  const phone = useSpring(60);
  const tv = useSpring(72);
  const link = interpolate(frame, [110, 150], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const pulse = (Math.sin(frame / 6) + 1) / 2;
  const exit = interpolate(frame, [SCENE1_FRAMES - 10, SCENE1_FRAMES], [1, 0], {extrapolateLeft: 'clamp'});

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE.intro.file)} startFrom={0} />
      <Sfx at={1} name="pop" volume={0.45} />
      <Sfx at={60} name="whoosh-in" volume={0.51} />
      <Sfx at={72} name="whoosh-in" volume={0.51} />
      <div style={{opacity: exit}}>
        {/* Logo and title */}
        <div style={{position: 'absolute', top: 50, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
          <Logo size={110} style={{transform: `scale(${logo})`, opacity: logo}} />
          <div style={{display: 'flex', gap: 22, fontSize: 96, fontWeight: 800, letterSpacing: -2}}>
            {TITLE.map((w, i) => {
              const p = useSpring(14 + i * 7, {damping: 18});
              return (
                <span key={i} style={{opacity: p, transform: `translateY(${(1 - p) * 40}px)`, color: i === TITLE.length - 1 ? C.accent : C.ink}}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>

        {/* Phone (remote) and TV (screen) */}
        <div style={{position: 'absolute', left: 330, top: 340, opacity: phone, transform: `translateX(${(1 - phone) * -300}px)`}}>
          <Phone scale={0.56}>
            <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
              <Logo size={30} />
              <span style={{fontWeight: 800, fontSize: 22}}>Videokehan</span>
            </div>
            <div style={{marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12}}>
              <div style={{height: 54, borderRadius: 16, border: `1px solid ${C.line}`, background: C.surface, display: 'flex', alignItems: 'center', padding: '0 16px', color: C.muted, fontSize: 18}}>Your name</div>
              <div style={{height: 54, borderRadius: 16, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Create room</div>
            </div>
          </Phone>
          <div style={{width: 218, textAlign: 'center', marginTop: 18, fontSize: 24, fontWeight: 700, color: C.muted}}>Your phone is the remote</div>
        </div>

        <div style={{position: 'absolute', left: 790, top: 350, opacity: tv, transform: `translateX(${(1 - tv) * 400}px)`}}>
          <Tv scale={0.7}>
            <div style={{position: 'absolute', inset: 0, background: `radial-gradient(500px 300px at 50% 40%, ${C.accentSoft}, transparent 70%)`}} />
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20}}>
              <Logo size={80} />
              <div style={{fontSize: 44, fontWeight: 800}}>Videokehan</div>
              <div style={{fontSize: 24, color: C.muted}}>videokehan.com/display</div>
            </div>
          </Tv>
          <div style={{textAlign: 'center', marginTop: 18, width: 689, fontSize: 24, fontWeight: 700, color: C.muted}}>Any TV or laptop plays the videos</div>
        </div>

        {/* Dotted link, remote to screen, with a travelling dot */}
        <svg style={{position: 'absolute', left: 0, top: 0}} width={1920} height={1080}>
          <path d="M 566 560 C 620 500 700 500 780 560" stroke={C.accent} strokeOpacity={0.5} strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" fill="none" pathLength={1} style={{strokeDashoffset: 1 - link}} opacity={link} />
          <circle cx={566 + 214 * ((frame % 60) / 60)} cy={560 - Math.sin(((frame % 60) / 60) * Math.PI) * 40} r={9} fill={C.accent} opacity={link * (0.6 + pulse * 0.4)} />
        </svg>
      </div>
      <Caption text="Karaoke night, made easy. With Videokehan, your phone is the remote, and any TV or laptop plays the videos." start={6} frames={VOICE.intro.frames - 6} />
    </Backdrop>
  );
};
