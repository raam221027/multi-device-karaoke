import React from 'react';
import {Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {C, VOICE} from '../theme';
import {Backdrop, Caption, Logo, Sfx, useLayout, useSpring} from '../ui';
import {SceneShell, StagePhone, StageTv, useSlots} from './stage';

const TITLE = ['Karaoke', 'night,', 'made', 'easy.'];

export const SCENE1_V4_FRAMES = 210;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);

/**
 * The first scene: the title, then the phone and the TV appear and, at the end, glide into the places
 * they keep for the rest of the video (phone on the left, TV on the right; in the tall version the TV on top).
 */
export const Scene1IntroV4: React.FC = () => {
  const frame = useCurrentFrame();
  const {p} = useLayout();
  const slots = useSlots();
  const logo = useSpring(0);
  const phone = useSpring(60);
  const tv = useSpring(72);
  const link = interpolate(frame, [110, 150], [0, 1], clamp);
  const pulse = (Math.sin(frame / 6) + 1) / 2;

  // Gliding into the slots over the last second.
  const g = ramp(frame, 168, 200);
  const e = g * g * (3 - 2 * g);
  const mix = (a: number, b: number) => a + (b - a) * e;
  const start = p
    ? {phone: {left: 150, top: 1170, scale: 0.5}, tv: {left: 122, top: 560, scale: 0.85}}
    : {phone: {left: 330, top: 340, scale: 0.56}, tv: {left: 790, top: 350, scale: 0.7}};
  const phonePlace = {left: mix(start.phone.left, slots.phone.left), top: mix(start.phone.top, slots.phone.top), scale: mix(start.phone.scale, slots.phone.scale)};
  const tvPlace = {left: mix(start.tv.left, slots.tv.left), top: mix(start.tv.top, slots.tv.top), scale: mix(start.tv.scale, slots.tv.scale)};
  const extras = 1 - ramp(frame, 150, 176); // the title and the labels step aside

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE.intro.file)} startFrom={0} />
      <Sfx at={1} name="pop" volume={0.45} />
      <Sfx at={60} name="whoosh-in" volume={0.51} />
      <Sfx at={72} name="whoosh-in" volume={0.51} />
      <Sfx at={170} name="whoosh-in" volume={0.4} />
      <SceneShell frames={SCENE1_V4_FRAMES} first>
        {/* Logo and title */}
        <div style={{position: 'absolute', top: p ? 70 : 50, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, opacity: extras}}>
          <Logo size={p ? 140 : 110} style={{transform: `scale(${logo})`, opacity: logo}} />
          <div style={{display: 'flex', flexWrap: p ? 'wrap' : 'nowrap', justifyContent: 'center', maxWidth: p ? 980 : undefined, gap: p ? '0 26px' : 22, fontSize: p ? 112 : 96, fontWeight: 800, letterSpacing: -2}}>
            {TITLE.map((w, i) => {
              const k = useSpring(14 + i * 7, {damping: 18});
              return (
                <span key={i} style={{opacity: k, transform: `translateY(${(1 - k) * 40}px)`, color: i === TITLE.length - 1 ? C.accent : C.ink}}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>

        {/* Phone (remote) */}
        <StagePhone place={phonePlace} style={{opacity: phone, transform: `translateX(${(1 - phone) * -300}px)`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
            <Logo size={30} />
            <span style={{fontWeight: 800, fontSize: 22}}>Videokehan</span>
          </div>
          <div style={{marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12}}>
            <div style={{height: 54, borderRadius: 16, border: `1px solid ${C.line}`, background: C.surface, display: 'flex', alignItems: 'center', padding: '0 16px', color: C.muted, fontSize: 18}}>Your name</div>
            <div style={{height: 54, borderRadius: 16, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Create room</div>
          </div>
        </StagePhone>
        <div style={{position: 'absolute', opacity: extras * phone, ...(p ? {left: 385, top: 1330, width: 560, textAlign: 'left', fontSize: 38} : {left: 330, top: 806, width: 218, textAlign: 'center', fontSize: 24}), fontWeight: 700, color: C.muted}}>Your phone is the remote</div>

        {/* TV (screen) */}
        <StageTv place={tvPlace} style={{opacity: tv, transform: `translateX(${(1 - tv) * 400}px)`}}>
          <div style={{position: 'absolute', inset: 0, background: `radial-gradient(500px 300px at 50% 40%, ${C.accentSoft}, transparent 70%)`}} />
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20}}>
            <Logo size={80} />
            <div style={{fontSize: 44, fontWeight: 800}}>Videokehan</div>
            <div style={{fontSize: 24, color: C.muted}}>videokehan.com/display</div>
          </div>
        </StageTv>
        <div style={{position: 'absolute', opacity: extras * tv, textAlign: 'center', fontWeight: 700, color: C.muted, ...(p ? {left: 122, top: 1088, width: 836, fontSize: 32} : {left: 790, top: 788, width: 689, fontSize: 24})}}>Any TV or laptop plays the videos</div>

        {/* Dotted link, remote to screen, with a travelling dot */}
        <svg style={{position: 'absolute', left: 0, top: 0, display: p ? 'none' : 'block', opacity: extras}} width={1920} height={1080}>
          <path d="M 566 560 C 620 500 700 500 780 560" stroke={C.accent} strokeOpacity={0.5} strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" fill="none" pathLength={1} style={{strokeDashoffset: 1 - link}} opacity={link} />
          <circle cx={566 + 214 * ((frame % 60) / 60)} cy={560 - Math.sin(((frame % 60) / 60) * Math.PI) * 40} r={9} fill={C.accent} opacity={link * (0.6 + pulse * 0.4)} />
        </svg>
      </SceneShell>
      <Caption text="Karaoke night, made easy. With Videokehan, your phone is the remote, and any TV or laptop plays the videos." start={6} frames={VOICE.intro.frames - 6} />
    </Backdrop>
  );
};
