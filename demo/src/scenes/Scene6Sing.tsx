import React from 'react';
import {Audio, staticFile, useCurrentFrame} from 'remotion';
import {exitFade, ramp} from '../helpers';
import {C, VOICE} from '../theme';
import {Backdrop, Caption, Phone, Sfx, Tv, useLayout, useSpring} from '../ui';

export const SCENE6_FRAMES = 170;

const press = (frame: number, at: number) => (frame >= at && frame < at + 8 ? 0.9 : 1);

export const Scene6Sing: React.FC = () => {
  const frame = useCurrentFrame();
  const {p} = useLayout();
  const tv = useSpring(0);
  const phone = useSpring(10);
  const paused = frame >= 66 && frame < 100;
  const skipped = frame >= 128;
  const song = skipped ? {title: 'Pare Ko', by: 'Jane'} : {title: 'Ligaya', by: 'Ana'};
  const sweep = ((frame * 2.4) % 1000) / 1000; // lyric highlight sweeping along
  const progress = skipped ? ramp(frame, 128, 170) * 0.2 : Math.min(0.55, frame / 170);
  const swap = ramp(frame, 128, 140);

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE.sing.file)} startFrom={0} />
      <Sfx at={0} name="whoosh-in" volume={0.51} />
      <Sfx at={10} name="whoosh-in" volume={0.48} />
      <Sfx at={62} name="click" volume={0.55} />
      <Sfx at={100} name="click" volume={0.5} />
      <Sfx at={124} name="click" volume={0.55} />
      <Sfx at={128} name="whoosh-in" volume={0.42} />
      <div style={{position: 'absolute', inset: 0, opacity: exitFade(frame, SCENE6_FRAMES)}}>
        {/* The TV playing a karaoke video */}
        <div style={{position: 'absolute', left: p ? 72 : 150, top: p ? 120 : 150, opacity: tv, transform: `translateX(${(1 - tv) * -260}px)`}}>
          <Tv scale={p ? 0.95 : 0.9}>
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #2a1b4d, #4a2a6e 45%, #7a3a6a)'}} />
            <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(500px 300px at 50% 60%, rgba(255,180,120,0.25), transparent 70%)'}} />
            {/* Lyric lines (abstract bars, so no real lyrics) with a karaoke sweep */}
            {[0, 1].map((row) => (
              <div key={row} style={{position: 'absolute', left: 80, right: 80, top: 250 + row * 90, height: 44, borderRadius: 22, background: 'rgba(255,255,255,0.28)', overflow: 'hidden', opacity: 1 - swap * 0.5}}>
                <div style={{width: `${(row === 0 ? Math.min(1, sweep * 2) : Math.max(0, sweep * 2 - 1)) * 100}%`, height: '100%', background: C.accent, opacity: paused ? 0.6 : 1}} />
              </div>
            ))}
            {/* Now singing chip */}
            <div style={{position: 'absolute', left: 36, top: 32, padding: '14px 22px', borderRadius: 20, background: 'rgba(9,10,13,0.72)', display: 'flex', flexDirection: 'column', gap: 2}}>
              <div style={{fontSize: 16, color: C.accent, fontWeight: 800, letterSpacing: 2}}>NOW SINGING</div>
              <div style={{fontSize: 30, fontWeight: 800}}>{song.by}</div>
              <div style={{fontSize: 20, color: C.muted}}>{song.title}</div>
            </div>
            {/* Pause overlay */}
            <div style={{position: 'absolute', inset: 0, background: 'rgba(9,10,13,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: ramp(frame, 66, 72) * (1 - ramp(frame, 94, 100))}}>
              <div style={{padding: '18px 40px', borderRadius: 40, background: C.surface, fontSize: 36, fontWeight: 800}}>⏸ Paused</div>
            </div>
          </Tv>
        </div>

        {/* The phone remote: pause and skip */}
        <div style={{position: 'absolute', left: p ? 364 : 1180, top: p ? 790 : 130, opacity: phone, transform: `translateX(${(1 - phone) * 300}px)`}}>
          <Phone scale={p ? 0.88 : 0.86}>
            <div style={{fontSize: 17, color: C.muted}}>Ana's Videokehan</div>
            <div style={{padding: 18, borderRadius: 22, background: C.surface, border: `2px solid ${C.accent}`}}>
              <div style={{fontSize: 14, color: C.accent, fontWeight: 800, letterSpacing: 1.5}}>NOW SINGING</div>
              <div style={{fontSize: 26, fontWeight: 800, marginTop: 6}}>{song.title}</div>
              <div style={{fontSize: 17, color: C.muted}}>{song.by}</div>
              <div style={{height: 6, borderRadius: 3, background: C.line, marginTop: 16}}>
                <div style={{width: `${progress * 100}%`, height: '100%', borderRadius: 3, background: C.accent}} />
              </div>
            </div>
            <div style={{display: 'flex', gap: 12, marginTop: 6}}>
              <div style={{flex: 1, height: 60, borderRadius: 18, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${press(frame, 62)})`}}>
                {paused ? '▶ Play' : '⏸ Pause'}
              </div>
              <div style={{flex: 1, height: 60, borderRadius: 18, background: C.surface2, fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${press(frame, 124)})`}}>
                ⏭ Skip
              </div>
            </div>
            <div style={{fontSize: 16, color: C.muted, marginTop: 8}}>Next: Torete</div>
          </Phone>
        </div>
      </div>
      <Caption text="Grab the mic. The video plays on the big screen, and you can pause or skip from your phone." start={8} frames={VOICE.sing.frames - 8} />
    </Backdrop>
  );
};
