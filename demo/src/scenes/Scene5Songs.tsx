import React from 'react';
import {Audio, staticFile, useCurrentFrame} from 'remotion';
import {Avatar, exitFade, pop, ramp} from '../helpers';
import {C, VOICE} from '../theme';
import {Backdrop, Caption, Phone, Sfx, useLayout, useSpring} from '../ui';

export const SCENE5_FRAMES = 160;

const SONGS = [
  {title: 'Ligaya', artist: 'Eraserheads', by: 'Ana', tap: 52},
  {title: 'Pare Ko', artist: 'Eraserheads', by: 'Jane', tap: 78},
  {title: 'Torete', artist: 'Moonstar88', by: 'Jun', tap: 104},
];

export const Scene5Songs: React.FC = () => {
  const frame = useCurrentFrame();
  const {p} = useLayout();
  const phone = useSpring(0);
  const panel = useSpring(14);
  const query = 'karaoke opm';
  const typed = query.slice(0, Math.max(0, Math.floor((frame - 8) / 2.2)));
  const showResults = ramp(frame, 36, 48);
  const added = SONGS.filter((s) => frame >= s.tap).length;

  return (
    <Backdrop>
      <Audio src={staticFile(VOICE.songs.file)} startFrom={0} />
      <Sfx at={0} name="whoosh-in" volume={0.51} />
      <Sfx at={14} name="whoosh-in" volume={0.48} />
      {SONGS.map((s, i) => (
        <React.Fragment key={i}>
          <Sfx at={s.tap} name="click" volume={0.55} />
          <Sfx at={s.tap + 8} name="pop" volume={0.4} rate={1 + i * 0.12} />
        </React.Fragment>
      ))}
      <div style={{position: 'absolute', inset: 0, opacity: exitFade(frame, SCENE5_FRAMES)}}>
        {/* A phone searching and tapping + */}
        <div style={{position: 'absolute', left: p ? 380 : 300, top: p ? 80 : 80, opacity: phone, transform: `translateX(${(1 - phone) * -260}px)`}}>
          <Phone scale={p ? 0.82 : 0.92}>
            <div style={{fontSize: 26, fontWeight: 800}}>Find a song</div>
            <div style={{height: 52, borderRadius: 16, background: C.surface, border: `2px solid ${C.accent}`, display: 'flex', alignItems: 'center', padding: '0 14px', fontSize: 19}}>
              <span style={{marginRight: 10, color: C.accent}}>⌕</span>
              {typed}
              {frame < 40 && <span style={{width: 2, height: 24, background: C.accent, marginLeft: 2}} />}
            </div>
            <div style={{display: 'flex', flexDirection: 'column', gap: 12, opacity: showResults, transform: `translateY(${(1 - showResults) * 20}px)`}}>
              {SONGS.map((s, i) => {
                const on = frame >= s.tap;
                const press = frame >= s.tap && frame < s.tap + 8 ? 0.85 : 1;
                return (
                  <div key={i} style={{display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, background: C.surface}}>
                    <div style={{width: 62, height: 46, borderRadius: 10, background: `linear-gradient(135deg, ${C.lilac}, ${C.peach})`}} />
                    <div style={{flex: 1, minWidth: 0}}>
                      <div style={{fontWeight: 700, fontSize: 18}}>{s.title}</div>
                      <div style={{fontSize: 14, color: C.muted}}>{s.artist}</div>
                    </div>
                    <div style={{width: 42, height: 42, borderRadius: 21, background: on ? C.accentSoft : C.accent, color: on ? C.accent : C.accentInk, fontWeight: 800, fontSize: on ? 22 : 28, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${press})`}}>
                      {on ? '✓' : '+'}
                    </div>
                  </div>
                );
              })}
            </div>
          </Phone>
        </div>

        {/* The shared queue filling up */}
        <div style={{position: 'absolute', left: p ? 90 : 960, top: p ? 810 : 190, width: p ? 900 : 700, opacity: panel, transform: `translateX(${(1 - panel) * 260}px)`}}>
          <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 20}}>
            <div style={{fontSize: 40, fontWeight: 800}}>Shared queue</div>
            <div style={{fontSize: 24, color: C.accent, fontWeight: 700}}>{added} {added === 1 ? 'song' : 'songs'} waiting</div>
          </div>
          <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
            {SONGS.map((s, i) => {
              const p = pop(frame, s.tap + 8);
              return (
                <div key={i} style={{display: 'flex', alignItems: 'center', gap: 20, padding: '18px 22px', borderRadius: 24, background: C.surface, border: `2px solid ${i === 0 ? C.accent : C.line}`, opacity: Math.min(1, p * 2), transform: `translateX(${(1 - Math.min(1, p)) * 80}px) scale(${0.9 + Math.min(1, p) * 0.1})`}}>
                  <div style={{fontSize: 30, fontWeight: 800, color: C.muted, width: 34}}>{i + 1}</div>
                  <div style={{flex: 1}}>
                    <div style={{fontSize: 30, fontWeight: 800}}>{s.title}</div>
                    <div style={{fontSize: 21, color: C.muted}}>{s.artist}</div>
                  </div>
                  <Avatar name={s.by} index={i} size={54} />
                  <div style={{fontSize: 22, fontWeight: 700, width: 70}}>{s.by}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <Caption text="Everyone adds songs from their own phone, and they line up in one shared queue." start={8} frames={VOICE.songs.frames - 8} />
    </Backdrop>
  );
};
