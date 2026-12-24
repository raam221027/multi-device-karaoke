import React from 'react';
import {Img, staticFile} from 'remotion';
import {C} from './theme';
import {Backdrop} from './ui';

/**
 * The picture shown when the Videokehan link is shared (share sheets, chat apps).
 * The logo and name sit in the middle, so a square crop of the card still reads well.
 */
export const OgCard: React.FC = () => (
  <Backdrop>
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18}}>
      <Img src={staticFile('logos/mic-midnight.png')} width={360} height={360} />
      <div style={{fontSize: 92, fontWeight: 800, letterSpacing: -2}}>Videokehan</div>
      <div style={{fontSize: 32, fontWeight: 700, color: C.accent}}>Karaoke with your barkada</div>
    </div>
  </Backdrop>
);
