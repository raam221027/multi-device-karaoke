import React, {createContext, useContext} from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {Phone, Tv, useLayout} from '../ui';

/**
 * One fixed place for each device, for the whole video, so the viewer never has to look for them:
 *   wide:     the phone on the LEFT, the TV on the RIGHT
 *   portrait: the TV on TOP, the phone at the BOTTOM
 * Scenes put their devices in these slots and do not animate them in or out. Only what is shown inside
 * a device changes from scene to scene (a quick fade of the content), so the devices seem to stay put.
 */
export function useSlots() {
  const {p} = useLayout();
  return p
    ? {phone: {left: 345, top: 730, scale: 1.0}, tv: {left: 72, top: 110, scale: 0.95}}
    : {phone: {left: 250, top: 80, scale: 0.92}, tv: {left: 860, top: 230, scale: 0.9}};
}

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);

type Fade = {content: number; devices: number};
const FadeContext = createContext<Fade>({content: 1, devices: 1});

/**
 * Wraps a scene. The content of the devices fades in and out for a few frames at the scene's edges;
 * the devices themselves stay. `last` also fades the devices out (the scene before one without any).
 */
export const SceneShell: React.FC<{frames: number; first?: boolean; last?: boolean; children: React.ReactNode}> = ({frames, first, last, children}) => {
  const frame = useCurrentFrame();
  const inn = first ? 1 : ramp(frame, 0, 6);
  const out = 1 - ramp(frame, frames - 6, frames);
  const content = last ? inn : Math.min(inn, out);
  const devices = last ? 1 - ramp(frame, frames - 10, frames) : 1;
  return <FadeContext.Provider value={{content, devices}}>{children}</FadeContext.Provider>;
};

type Place = {left: number; top: number; scale: number};

/** The phone's slot. `place` overrides it (used while devices glide into their slots). */
export const StagePhone: React.FC<{children: React.ReactNode; place?: Place; style?: React.CSSProperties}> = ({children, place, style}) => {
  const slot = useSlots().phone;
  const {content, devices} = useContext(FadeContext);
  const at = place ?? slot;
  return (
    <div style={{position: 'absolute', left: at.left, top: at.top, opacity: devices, ...style}}>
      <Phone scale={at.scale}>
        <div style={{display: 'flex', flexDirection: 'column', gap: 16, flex: 1, minHeight: 0, opacity: content}}>{children}</div>
      </Phone>
    </div>
  );
};

/** The TV's slot. */
export const StageTv: React.FC<{children: React.ReactNode; place?: Place; style?: React.CSSProperties}> = ({children, place, style}) => {
  const slot = useSlots().tv;
  const {content, devices} = useContext(FadeContext);
  const at = place ?? slot;
  return (
    <div style={{position: 'absolute', left: at.left, top: at.top, opacity: devices, ...style}}>
      <Tv scale={at.scale}>
        <div style={{opacity: content}}>{children}</div>
      </Tv>
    </div>
  );
};
