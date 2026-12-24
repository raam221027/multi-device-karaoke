import {VOICE} from '../theme';

/**
 * Narration for the third cut. Two clips are new (the create line now ends with "Singing solo? Just skip the invite",
 * and the connect line covers both ways to connect a screen, with a pause before "Or scan the QR"); every other clip is the original recording.
 * New clips: ElevenLabs, the same clone, Multilingual v2, stability 75%, similarity 100%, style 0.
 */
export const VOICE_V3 = {
  ...VOICE,
  create: {file: 'voice-v3/02-create.mp3', frames: 125},
  connect: {file: 'voice-v3/03-connect.mp3', frames: 300},
};
