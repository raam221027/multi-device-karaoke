import React from 'react';
import {Audio, Sequence, Series, interpolate, staticFile} from 'remotion';
import {CornerParols, FestiveContext, LightsLayer, SnowLayer} from '../festive';
import {Scene1Intro, SCENE1_FRAMES} from '../scenes/Scene1Intro';
import {Scene4Invite, SCENE4_FRAMES} from '../scenes/Scene4Invite';
import {Scene5Songs, SCENE5_FRAMES} from '../scenes/Scene5Songs';
import {Scene6Sing, SCENE6_FRAMES} from '../scenes/Scene6Sing';
import {Scene7Score, SCENE7_FRAMES} from '../scenes/Scene7Score';
import {Scene9Closing, SCENE9_FRAMES} from '../scenes/Scene9Closing';
import {Scene2CreateV2, SCENE2_V2_FRAMES} from './Scene2CreateV2';
import {Scene3ConnectV2, SCENE3_V2_FRAMES} from './Scene3ConnectV2';
import {Scene8ThemeV2, SCENE8_V2_FRAMES} from './Scene8ThemeV2';
import {VOICE_V2} from './voice';

/**
 * The "updated system" cut of the full walkthrough. Same story, same voice, same music as the first cut.
 * Changed: the connect scene (scan the TV's QR instead of typing a code), the checklist wording and
 * landing line, and the "Seasonal" tag on Paskong Pinoy. Nothing here is shared with the first cut except
 * the scenes it did not need to change, so the first cut renders exactly as before.
 */
const SCENES: [React.FC, number][] = [
  [Scene1Intro, SCENE1_FRAMES],
  [Scene2CreateV2, SCENE2_V2_FRAMES],
  [Scene3ConnectV2, SCENE3_V2_FRAMES],
  [Scene4Invite, SCENE4_FRAMES],
  [Scene5Songs, SCENE5_FRAMES],
  [Scene6Sing, SCENE6_FRAMES],
  [Scene7Score, SCENE7_FRAMES],
  [Scene8ThemeV2, SCENE8_V2_FRAMES],
  [Scene9Closing, SCENE9_FRAMES],
];
export const FULL_V2_FRAMES = SCENES.reduce((sum, [, n]) => sum + n, 0);

const VOICE_FRAMES = [VOICE_V2.intro, VOICE_V2.create, VOICE_V2.connect, VOICE_V2.invite, VOICE_V2.songs, VOICE_V2.sing, VOICE_V2.score, VOICE_V2.theme].map((v) => v.frames).concat(0);
const SCENE_STARTS = SCENES.map((_, i) => SCENES.slice(0, i).reduce((sum, [, n]) => sum + n, 0));
const CLOSING_START = SCENE_STARTS[SCENE_STARTS.length - 1];
const THEME_START = SCENE_STARTS[SCENE_STARTS.length - 2];
/** The lofi is completely gone this many frames before the closing, so the scoring sound starts alone. */
const BGM_END = CLOSING_START - 30;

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
  const fadeOut = interpolate(f, [THEME_START, BGM_END], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return level * fadeIn * fadeOut;
}

export const FullV2: React.FC = () => (
  <>
    <Sequence durationInFrames={BGM_END}>
      <Audio src={staticFile('bgm-lofi.mp3')} loop volume={bgmVolume} />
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

export const FullV2Christmas: React.FC = () => (
  <FestiveContext.Provider value={true}>
    <FullV2 />
    <SnowLayer />
    <LightsLayer />
    <CornerParols />
  </FestiveContext.Provider>
);
