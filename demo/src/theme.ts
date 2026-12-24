import {loadFont} from '@remotion/google-fonts/Inter';

export const {fontFamily} = loadFont('normal', {weights: ['500', '700', '800'], subsets: ['latin']});

export const FPS = 30;
export const W = 1920;
export const H = 1080;

/** Same tokens as the app's Midnight Lime theme. */
export const C = {
  bg: '#101115',
  surface: '#1b1d24',
  surface2: '#252831',
  screen: '#090a0d',
  line: '#333641',
  ink: '#f7f7fa',
  muted: '#a6a9b7',
  accent: '#d4f578',
  accentInk: '#171d0e',
  accentSoft: '#28331c',
  lilac: '#b7a8ea',
  peach: '#e9b899',
  danger: '#ff9999',
};

/** The five room themes, for the colour-change scene. */
export const THEMES = [
  {name: 'Midnight Lime', bg: '#101115', accent: '#d4f578', logo: 'mic-midnight.png'},
  {name: 'Neon Magenta', bg: '#130d17', accent: '#ff4fa3', logo: 'mic-magenta.png'},
  {name: 'Ocean Blue', bg: '#0c1119', accent: '#5ab0ff', logo: 'mic-ocean.png'},
  {name: 'Sunset Orange', bg: '#16110d', accent: '#ffa94d', logo: 'mic-sunset.png'},
];

/** Length of each narration clip in frames (from the files: 128 kbps mp3), plus a short lead-in. */
export const VOICE = {
  intro: {file: 'voice/01-intro.mp3', frames: 188},
  create: {file: 'voice/02-create.mp3', frames: 63},
  connect: {file: 'voice/03-connect.mp3', frames: 134},
  invite: {file: 'voice/04-invite.mp3', frames: 143},
  songs: {file: 'voice/05-songs.mp3', frames: 128},
  sing: {file: 'voice/06-sing.mp3', frames: 143},
  score: {file: 'voice/07-score.mp3', frames: 114},
  theme: {file: 'voice/08-theme.mp3', frames: 111},
  closing: {file: 'voice/09-closing.mp3', frames: 71},
};
