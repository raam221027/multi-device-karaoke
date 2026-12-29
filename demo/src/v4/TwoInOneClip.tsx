import React from 'react';
import {Audio, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ramp} from '../helpers';
import {C} from '../theme';
import {Backdrop, Caption, Logo, Phone, Sfx, useLayout} from '../ui';

/**
 * "Using only one phone? No problem." A short clip for the 2 in 1 mode: one phone, no TV. It walks through the real flow:
 * type a name, choose "2 in 1", create the room, pick a song, and the video plays right on the phone.
 * The narration is the cloned voice (ElevenLabs, same settings as the main demo), spelled for a clear Filipino S.
 */
export const TWO_IN_ONE_FRAMES = 490;

/** What the narrator says, in order. The captions below show the same words. */
export const TWO_IN_ONE_LINES = [
  'Using only one phone? No problem.',
  'Type your name, and choose two in one.',
  'Pick a song, and it plays right on your phone.',
  'Your phone is the remote and the screen. Friends can still join and add songs.',
];

/** Each narration clip: the file, the frame it starts on, and its length (from the 128 kbps mp3). */
const VOICE_2IN1 = [
  {file: 'voice-2in1/01-notv.mp3', at: 6, frames: 77},
  {file: 'voice-2in1/02-name.mp3', at: 90, frames: 62},
  {file: 'voice-2in1/03-pick.mp3', at: 192, frames: 72},
  {file: 'voice-2in1/04-both.mp3', at: 304, frames: 134},
];

/** TikTok, Reels and Shorts draw the account name, caption and buttons over the bottom of the video: keep ours above. */
const SAFE_BOTTOM = 300;

const NAME = 'Joemar';
const SONG = {title: 'Bakit Nga Ba Mahal Kita', by: NAME};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Card: React.FC<{title: string; tag: string; detail: string; at: number; picked: number; frame: number; icons: string}> = ({title, tag, detail, at, picked, frame, icons}) => {
  const a = ramp(frame, at, at + 12);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, border: `2px solid ${picked > 0.5 ? C.accent : C.line}`, background: picked > 0.5 ? C.accentSoft : C.surface, opacity: a, transform: `translateY(${(1 - a) * 24}px)`}}>
      <div style={{width: 24, height: 24, borderRadius: 12, border: `2px solid ${picked > 0.5 ? C.accent : '#666a78'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
        {picked > 0.5 && <div style={{width: 12, height: 12, borderRadius: 6, background: C.accent}} />}
      </div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 3}}>
        <div style={{alignSelf: 'flex-start', padding: '2px 10px', borderRadius: 20, background: C.surface2, color: C.muted, fontSize: 13, fontWeight: 700}}>{tag}</div>
        <div style={{fontSize: 20, fontWeight: 800}}>{icons} {title}</div>
        <div style={{fontSize: 14, color: C.muted, lineHeight: 1.3}}>{detail}</div>
      </div>
    </div>
  );
};

export const TwoInOneClip: React.FC = () => {
  const frame = useCurrentFrame();
  const {p} = useLayout();

  // ---- part 1 (0 to 130): the name, then the two cards, then Create room
  const typed = NAME.slice(0, Math.max(0, Math.floor((frame - 34) / 6)));
  const cursor = Math.floor(frame / 12) % 2 === 0;
  const cardsAt = 78;
  const pickTwoInOne = ramp(frame, 114, 120);
  const ready = frame >= 120;
  const press = interpolate(frame, [148, 152, 158], [1, 0.94, 1], clamp);
  const part1 = 1 - ramp(frame, 154, 162);

  // ---- part 2 (136 to 232): the room is ready, the screen is this phone; pick a song
  const room = ramp(frame, 160, 170) * (1 - ramp(frame, 250, 258));
  const songTap = interpolate(frame, [230, 234, 240], [1, 0.95, 1], clamp);

  // ---- part 3 (230 on): the video plays on the phone itself
  const video = ramp(frame, 256, 268);
  const sweep = ramp(frame, 274, 424);
  const barsA = Math.min(1, sweep * 2);
  const barsB = Math.max(0, sweep * 2 - 1);
  const progress = ramp(frame, 268, 454) * 0.62;

  // ---- the headline beside (above, in the tall cut) the phone
  const headA = ramp(frame, 0, 14);
  const headB = ramp(frame, 26, 40);
  const end = ramp(frame, 420, 434);

  const phoneScale = p ? 1.0 : 0.98;
  const phoneLeft = p ? (1080 - 390 * phoneScale) / 2 : 360;
  const phoneTop = p ? 640 : 48;

  return (
    <Backdrop>
      <Audio src={staticFile('bgm-lofi.mp3')} volume={0.2} loop />
      {VOICE_2IN1.map((v) => (
        <Sequence key={v.file} from={v.at} durationInFrames={v.frames + 6} layout="none">
          <Audio src={staticFile(v.file)} />
        </Sequence>
      ))}
      <Sfx at={152} name="click" volume={0.55} />
      <Sfx at={116} name="pop" volume={0.45} />
      <Sfx at={164} name="whoosh-up" volume={0.45} />
      <Sfx at={234} name="click" volume={0.5} />
      <Sfx at={260} name="whoosh-in" volume={0.45} />
      <Sfx at={422} name="chime" volume={0.5} />

      {/* The headline */}
      <div style={{position: 'absolute', left: p ? 80 : 1010, right: p ? 80 : 80, top: p ? 170 : 230, textAlign: p ? 'center' : 'left'}}>
        <div style={{fontSize: p ? 76 : 104, fontWeight: 800, lineHeight: 1.05, opacity: headA, transform: `translateY(${(1 - headA) * 30}px)`}}>Using only one phone?</div>
        <div style={{fontSize: p ? 96 : 112, fontWeight: 800, lineHeight: 1.1, color: C.accent, marginTop: 8, opacity: headB, transform: `translateY(${(1 - headB) * 30}px)`}}>No problem.</div>
        <div style={{marginTop: p ? 18 : 36, fontSize: p ? 38 : 44, fontWeight: 700, color: C.muted, opacity: end, transform: `translateY(${(1 - end) * 20}px)`}}>
          Choose <span style={{color: C.ink}}>“2 in 1”</span> when you create a room.
        </div>
        <div style={{marginTop: p ? 6 : 18, fontSize: p ? 66 : 40, fontWeight: 800, color: C.accent, opacity: end}}>videokehan.com</div>
      </div>

      {/* The phone: the only device */}
      <div style={{position: 'absolute', left: phoneLeft, top: phoneTop}}>
        <Phone scale={phoneScale}>
          <div style={{position: 'relative', flex: 1, minHeight: 0}}>
            {/* Create room */}
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', gap: 12, opacity: part1}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                <Logo size={32} />
                <span style={{fontWeight: 800, fontSize: 24}}>Videokehan</span>
              </div>
              <div style={{marginTop: 6, fontSize: 30, fontWeight: 800}}><span style={{color: C.accent}}>Birit</span> starts here.</div>
              <div style={{fontSize: 16, fontWeight: 700, color: C.muted}}>1 · Your name</div>
              <div style={{height: 54, borderRadius: 16, border: `2px solid ${typed || cursor ? C.accent : C.line}`, background: C.surface, display: 'flex', alignItems: 'center', padding: '0 16px', fontSize: 21}}>
                {typed ? <span>{typed}</span> : <span style={{color: C.muted}}>Your name</span>}
                {frame >= 32 && frame < 80 && <span style={{width: 2, height: 26, background: C.accent, marginLeft: 3, opacity: cursor ? 1 : 0}} />}
              </div>
              <div style={{fontSize: 16, fontWeight: 700, color: C.muted, opacity: ramp(frame, cardsAt - 6, cardsAt + 6)}}>2 · How many devices will you use?</div>
              <Card title="Remote + Screen" tag="2 devices" detail="This phone is the remote. A TV or another device shows the videos." at={cardsAt} picked={0} frame={frame} icons="📱🖥" />
              <Card title="2 in 1" tag="1 device" detail="This phone is the remote and the screen. Just one phone to sing." at={cardsAt + 8} picked={pickTwoInOne} frame={frame} icons="📱" />
              <div style={{marginTop: 'auto', height: 56, borderRadius: 18, background: ready ? C.accent : C.surface2, color: ready ? C.accentInk : C.muted, fontWeight: 800, fontSize: 21, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${press})`}}>
                {ready ? 'Create room' : 'Choose how many devices'}
              </div>
            </div>

            {/* The room: the screen step is already done, because this phone is the screen */}
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', gap: 12, opacity: room}}>
              <div style={{fontSize: 16, color: C.muted}}>{NAME}'s Videokehan</div>
              <div style={{fontSize: 26, fontWeight: 800}}>Get your room ready</div>
              <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, background: C.surface, border: `2px solid ${C.line}`, opacity: 0.75}}>
                <div style={{width: 36, height: 36, borderRadius: 18, background: C.accentSoft, color: C.accent, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>✓</div>
                <div>
                  <div style={{fontWeight: 700, fontSize: 19}}>This phone (2 in 1)</div>
                  <div style={{fontSize: 14, color: C.muted}}>Remote and screen in one</div>
                </div>
              </div>
              <div style={{fontSize: 14, fontWeight: 800, letterSpacing: 1.5, color: C.accent, marginTop: 6}}>PICK A SONG</div>
              {['Bakit Nga Ba Mahal Kita', 'Torete', 'Ikaw Lang'].map((t, i) => (
                <div key={t} style={{display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, background: i === 0 && frame >= 228 ? C.accentSoft : C.surface, border: `2px solid ${i === 0 && frame >= 228 ? C.accent : C.line}`, transform: `scale(${i === 0 ? songTap : 1})`}}>
                  <div style={{width: 64, height: 40, borderRadius: 8, background: ['#4a2a6e', '#2a4d6e', '#6e4a2a'][i]}} />
                  <div style={{fontWeight: 700, fontSize: 17}}>{t}</div>
                </div>
              ))}
            </div>

            {/* The video, on the phone itself */}
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', gap: 12, opacity: video}}>
              <div style={{position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: 14, overflow: 'hidden', background: 'linear-gradient(135deg, #2a1b4d, #4a2a6e 45%, #7a3a6a)'}}>
                <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(240px 140px at 50% 65%, rgba(255,180,120,0.28), transparent 70%)'}} />
                {[0, 1].map((row) => (
                  <div key={row} style={{position: 'absolute', left: 22, right: 22, top: 62 + row * 42, height: 20, borderRadius: 10, background: 'rgba(255,255,255,0.28)', overflow: 'hidden'}}>
                    <div style={{width: `${(row === 0 ? barsA : barsB) * 100}%`, height: '100%', background: C.accent}} />
                  </div>
                ))}
              </div>
              <div style={{padding: 14, borderRadius: 18, background: C.surface, border: `2px solid ${C.accent}`}}>
                <div style={{fontSize: 12, color: C.accent, fontWeight: 800, letterSpacing: 1.5}}>NOW SINGING</div>
                <div style={{fontSize: 21, fontWeight: 800, marginTop: 4}}>{SONG.title}</div>
                <div style={{fontSize: 15, color: C.muted}}>{SONG.by}</div>
                <div style={{height: 5, borderRadius: 3, background: C.line, marginTop: 12}}>
                  <div style={{width: `${progress * 100}%`, height: '100%', borderRadius: 3, background: C.accent}} />
                </div>
              </div>
              <div style={{display: 'flex', gap: 10}}>
                <div style={{flex: 1, height: 50, borderRadius: 16, background: C.accent, color: C.accentInk, fontWeight: 800, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>⏸ Pause</div>
                <div style={{flex: 1, height: 50, borderRadius: 16, background: C.surface2, fontWeight: 800, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>⏭ Skip</div>
              </div>
              <div style={{alignSelf: 'center', padding: '6px 16px', borderRadius: 20, background: C.accentSoft, color: C.accent, fontWeight: 800, fontSize: 14}}>Remote and screen, in one phone</div>
            </div>
          </div>
        </Phone>
      </div>

      {frame < 86 && <Caption text={TWO_IN_ONE_LINES[0]} start={VOICE_2IN1[0].at} frames={VOICE_2IN1[0].frames} bottom={p ? SAFE_BOTTOM : undefined} />}
      {frame >= 86 && frame < 184 && <Caption text={TWO_IN_ONE_LINES[1].replace('two in one', '“2 in 1”')} start={VOICE_2IN1[1].at} frames={VOICE_2IN1[1].frames} bottom={p ? SAFE_BOTTOM : undefined} />}
      {frame >= 184 && frame < 300 && <Caption text={TWO_IN_ONE_LINES[2]} start={VOICE_2IN1[2].at} frames={VOICE_2IN1[2].frames} bottom={p ? SAFE_BOTTOM : undefined} />}
      {frame >= 300 && <Caption text={TWO_IN_ONE_LINES[3]} start={VOICE_2IN1[3].at} frames={VOICE_2IN1[3].frames} bottom={p ? SAFE_BOTTOM : undefined} />}
    </Backdrop>
  );
};
