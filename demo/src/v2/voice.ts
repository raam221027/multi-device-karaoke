import {VOICE} from '../theme';

/**
 * Narration for the "updated system" cut. Only the connect line is new (scan the QR instead of typing a code);
 * every other clip is the one the first cut already uses, so the voice stays exactly the same.
 * The new line: ElevenLabs, the same clone, Multilingual v2, stability 75%, similarity 100%, style 0.
 */
export const VOICE_V2 = {
  ...VOICE,
  connect: {file: 'voice-v2/03-connect.mp3', frames: 173},
};
