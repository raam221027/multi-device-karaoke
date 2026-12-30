import React from 'react';
import {Audio, Composition, Sequence, Series, interpolate, staticFile} from 'remotion';
import {OgCard} from './OgCard';
import {CornerParols, FestiveContext, LightsLayer, SnowLayer} from './festive';
import {Scene1Intro, SCENE1_FRAMES} from './scenes/Scene1Intro';
import {Scene2Create, SCENE2_FRAMES} from './scenes/Scene2Create';
import {Scene3Connect, SCENE3_FRAMES} from './scenes/Scene3Connect';
import {Scene4Invite, SCENE4_FRAMES} from './scenes/Scene4Invite';
import {Scene5Songs, SCENE5_FRAMES} from './scenes/Scene5Songs';
import {Scene6Sing, SCENE6_FRAMES} from './scenes/Scene6Sing';
import {Scene7Score, SCENE7_FRAMES} from './scenes/Scene7Score';
import {Scene8Theme, SCENE8_FRAMES} from './scenes/Scene8Theme';
import {Scene9Closing, SCENE9_FRAMES} from './scenes/Scene9Closing';
import {FPS, H, VOICE, W} from './theme';
import {FullV2, FullV2Christmas, FULL_V2_FRAMES} from './v2/FullV2';
import {FullV3, FullV3Christmas, FULL_V3_FRAMES} from './v3/FullV3';
import {FullV4, FullV4Christmas, FULL_V4_FRAMES} from './v4/FullV4';
import {TwoInOneClip, TWO_IN_ONE_FRAMES} from './v4/TwoInOneClip';

/** Storyboard preview: scenes 1 to 3. The rest follow once the look is approved. */
const Storyboard: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={SCENE1_FRAMES}>
      <Scene1Intro />
    </Series.Sequence>
    <Series.Sequence durationInFrames={SCENE2_FRAMES}>
      <Scene2Create />
    </Series.Sequence>
    <Series.Sequence durationInFrames={SCENE3_FRAMES}>
      <Scene3Connect />
    </Series.Sequence>
  </Series>
);

const SCENES: [React.FC, number][] = [
  [Scene1Intro, SCENE1_FRAMES],
  [Scene2Create, SCENE2_FRAMES],
  [Scene3Connect, SCENE3_FRAMES],
  [Scene4Invite, SCENE4_FRAMES],
  [Scene5Songs, SCENE5_FRAMES],
  [Scene6Sing, SCENE6_FRAMES],
  [Scene7Score, SCENE7_FRAMES],
  [Scene8Theme, SCENE8_FRAMES],
  [Scene9Closing, SCENE9_FRAMES],
];
const FULL_FRAMES = SCENES.reduce((sum, [, n]) => sum + n, 0);

/** Where each scene starts, and how long its narration runs (the voice starts with the scene). */
const VOICE_FRAMES = [VOICE.intro, VOICE.create, VOICE.connect, VOICE.invite, VOICE.songs, VOICE.sing, VOICE.score, VOICE.theme].map((v) => v.frames).concat(0); // the closing has no narration
const SCENE_STARTS = SCENES.map((_, i) => SCENES.slice(0, i).reduce((sum, [, n]) => sum + n, 0));
const CLOSING_START = SCENE_STARTS[SCENE_STARTS.length - 1];
const THEME_START = SCENE_STARTS[SCENE_STARTS.length - 2];
/** The lofi is completely gone this many frames before the closing, so the scoring sound starts alone. */
const BGM_END = CLOSING_START - 30;

/** Lofi music enters right after "Karaoke night, made easy." (about 1.45 s) and dips under every voice line. */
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
  // A slow fade across the "pick a color" scene, silent a second before the closing's scoring sound begins.
  const fadeOut = interpolate(f, [THEME_START, BGM_END], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return level * fadeIn * fadeOut;
}

/** The whole walkthrough: all nine scenes, with narration and lofi music. */
const Full: React.FC = () => (
  <>
  {/* The music track ends here for good: nothing of it plays in the closing. */}
  <Sequence durationInFrames={BGM_END}>
    <Audio src={staticFile('bgm-lofi.mp3')} loop volume={bgmVolume} />
  </Sequence>
  <Series>
    {SCENES.map(([Scene, frames], i) => (
      <Series.Sequence
        key={i}
        durationInFrames={frames}
        style={{
          scale: 0.976
        }}
      >
        <Scene />
      </Series.Sequence>
    ))}
  </Series>
  </>
);

/** The Christmas edition: the same video with snow, parols, a festive score and Paskong Pinoy. */
const FullChristmas: React.FC = () => (
  <FestiveContext.Provider value={true}>
    <Full />
    <SnowLayer />
    <LightsLayer />
    <CornerParols />
  </FestiveContext.Provider>
);

export const Root: React.FC = () => (
  <>
    <Composition id="Full" component={Full} durationInFrames={FULL_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FullChristmas" component={FullChristmas} durationInFrames={FULL_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FullChristmasPortrait" component={FullChristmas} durationInFrames={FULL_FRAMES} fps={FPS} width={1080} height={1920} />
    {/* The updated-system cut, kept beside the first one for comparison. */}
    <Composition id="FullV2" component={FullV2} durationInFrames={FULL_V2_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FullV2Portrait" component={FullV2} durationInFrames={FULL_V2_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="FullV2Christmas" component={FullV2Christmas} durationInFrames={FULL_V2_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FullV2ChristmasPortrait" component={FullV2Christmas} durationInFrames={FULL_V2_FRAMES} fps={FPS} width={1080} height={1920} />
    {/* The third cut: the old order, updated for the new app (two ways to connect a screen, the solo card). */}
    <Composition id="FullV3" component={FullV3} durationInFrames={FULL_V3_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FullV3Portrait" component={FullV3} durationInFrames={FULL_V3_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="FullV3Christmas" component={FullV3Christmas} durationInFrames={FULL_V3_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FullV3ChristmasPortrait" component={FullV3Christmas} durationInFrames={FULL_V3_FRAMES} fps={FPS} width={1080} height={1920} />
    {/* The fourth cut: the phone and the TV keep one place for the whole video. */}
    <Composition id="FullV4" component={FullV4} durationInFrames={FULL_V4_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FullV4Portrait" component={FullV4} durationInFrames={FULL_V4_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="FullV4Christmas" component={FullV4Christmas} durationInFrames={FULL_V4_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FullV4ChristmasPortrait" component={FullV4Christmas} durationInFrames={FULL_V4_FRAMES} fps={FPS} width={1080} height={1920} />
    {/* A short clip for the just-this-phone mode: no TV, just a phone. */}
    <Composition id="TwoInOne" component={TwoInOneClip} durationInFrames={TWO_IN_ONE_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="TwoInOnePortrait" component={TwoInOneClip} durationInFrames={TWO_IN_ONE_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="OgCard" component={OgCard} durationInFrames={1} fps={FPS} width={1200} height={630} />
    <Composition id="FullPortrait" component={Full} durationInFrames={FULL_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="Storyboard" component={Storyboard} durationInFrames={SCENE1_FRAMES + SCENE2_FRAMES + SCENE3_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="Closing" component={Scene9Closing} durationInFrames={SCENE9_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
