import React from 'react';
import {Audio, Sequence, Series, interpolate, staticFile} from 'remotion';
import {CornerParols, FestiveContext, LightsLayer, SnowLayer} from '../festive';
import {Scene1IntroV4, SCENE1_V4_FRAMES} from './Scene1IntroV4';
import {Scene4InviteV4, SCENE4_V4_FRAMES} from './Scene4InviteV4';
import {Scene5SongsV4, SCENE5_V4_FRAMES} from './Scene5SongsV4';
import {Scene6SingV4, SCENE6_V4_FRAMES} from './Scene6SingV4';
import {Scene7ScoreV4, SCENE7_V4_FRAMES} from './Scene7ScoreV4';
import {Scene9Closing, SCENE9_FRAMES} from '../scenes/Scene9Closing';
import {SceneSetupV4, SCENE_SETUP_V4_FRAMES, SCENE_SETUP_V4_VOICE} from './SceneSetupV4';
import {Scene8ThemeV4, SCENE8_V4_FRAMES} from './Scene8ThemeV4';
import {VOICE_V3} from '../v3/voice';

/**
 * The third cut: the old story and order, updated for the new app. Scenes 2 and 3 are one continuous scene
 * (make a room, then connect a screen by typing the code OR by scanning the TV's QR), the room checklist shows the
 * "Singing solo? Skip" card, and Paskong Pinoy carries the "Seasonal" tag. Nothing here is shared with the first cut except
 * the scenes it did not need to change, so the first cut renders exactly as before.
 */
const SCENES: [React.FC, number][] = [
  [Scene1IntroV4, SCENE1_V4_FRAMES],
  [SceneSetupV4, SCENE_SETUP_V4_FRAMES],
  [Scene4InviteV4, SCENE4_V4_FRAMES],
  [Scene5SongsV4, SCENE5_V4_FRAMES],
  [Scene6SingV4, SCENE6_V4_FRAMES],
  [Scene7ScoreV4, SCENE7_V4_FRAMES],
  [Scene8ThemeV4, SCENE8_V4_FRAMES],
  [Scene9Closing, SCENE9_FRAMES],
];
export const FULL_V4_FRAMES = SCENES.reduce((sum, [, n]) => sum + n, 0);

// Scene 2 now holds both the create and the connect narration, back to back.
const VOICE_FRAMES = [VOICE_V3.intro.frames, SCENE_SETUP_V4_VOICE, VOICE_V3.invite.frames, VOICE_V3.songs.frames, VOICE_V3.sing.frames, VOICE_V3.score.frames, VOICE_V3.theme.frames, 0];
const SCENE_STARTS = SCENES.map((_, i) => SCENES.slice(0, i).reduce((sum, [, n]) => sum + n, 0));
const CLOSING_START = SCENE_STARTS[SCENE_STARTS.length - 1];
const THEME_START = SCENE_STARTS[SCENE_STARTS.length - 2];
/** The lofi is completely gone this many frames before the closing, so the scoring sound starts alone. */
const BGM_END = CLOSING_START - 8;
/** The beat comes back up when the "pick a color" narration ends, then fades out over about 2.4 s. */
const THEME_VOICE_END = THEME_START + VOICE_FRAMES[VOICE_FRAMES.length - 2] + 4;
const FADE_FROM = THEME_VOICE_END + 20;

const BGM_IN = 46;
const BGM_LOW = 0.24; // while the voice speaks
const BGM_GAP = 0.5; // between lines
function bgmVolume(f: number): number {
  let level = BGM_GAP;
  SCENE_STARTS.forEach((start, i) => {
    const end = start + VOICE_FRAMES[i] + 4;
    const near = interpolate(f, [start - 8, start + 2, end, end + 14], [BGM_GAP, BGM_LOW, BGM_LOW, BGM_GAP], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    level = Math.min(level, near);
  });
  const fadeIn = interpolate(f, [BGM_IN, BGM_IN + 36], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // A smooth fade: the gain falls with the square of the remaining time, which sounds even to the ear.
  const t = interpolate(f, [FADE_FROM, BGM_END], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fadeOut = (1 - t) * (1 - t);
  return level * fadeIn * fadeOut;
}

export const FullV4: React.FC = () => (
  <>
    <Sequence durationInFrames={BGM_END}>
      {/* The track is 40.9 s and loops. 'extend' keeps the volume curve running across the loop; by default it restarts at each loop and the fade-out never lines up. */}
      <Audio src={staticFile('bgm-lofi.mp3')} loop loopVolumeCurveBehavior="extend" volume={bgmVolume} />
    </Sequence>
    <Series>
      {SCENES.map(([Scene, frames], i) => (
        <Series.Sequence key={i} durationInFrames={frames}>
          <Scene />
        </Series.Sequence>
      ))}
    </Series>
  </>
);

export const FullV4Christmas: React.FC = () => (
  <FestiveContext.Provider value={true}>
    <FullV4 />
    <SnowLayer />
    <LightsLayer />
    <CornerParols />
  </FestiveContext.Provider>
);
