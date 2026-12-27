import type { ThemeName } from '@tiles-kit/themes';

export interface ThemeNotes {
  about: string;
  look: string;
  issues: readonly string[];
}

export const THEME_NOTES: Record<ThemeName, ThemeNotes> = {
  masonry: {
    about: 'Tiles with cuts, squircle corners, springy stretch.',
    look: 'A guest tile sits in a cut in its host. There are no shadows and no rims, so only color shows the shape.',
    issues: [],
  },
  pearl: {
    about: 'The color depends on the viewing angle. The shimmer follows the pointer.',
    look: 'The tile body is a conic gradient. Its angle comes from the scene variables `--tk-mx` and `--tk-my`, so the theme needs `scene()`. Without it the gradient stays still.',
    issues: [],
  },
  noon: {
    about: 'Walls in direct sun. The pointer is the sun, and a hard shadow falls the opposite way.',
    look: 'The whole wall has one shadow, so it never falls on neighboring tiles. Its offset comes from the scene variables.',
    issues: [],
  },
  device: {
    about: 'Raised panels, screens, stiff motion without bounce.',
    look: 'Guest tiles lie on top of the host like buttons on a panel. Tone `a` is a screen: numbers on it have their own color.',
    issues: [
      'In the dark version, the check mark of a completed task has the same color as that of an open one. Only the struck-through text shows the state.',
    ],
  },
  porcelain: {
    about: 'A single white mass. Only light shows the shape; cobalt marks actions.',
    look: 'Tones `c` and `d` are raised, tone `a` is sunken: dark top edge, light bottom edge.',
    issues: [],
  },
  silicone: {
    about: 'A soft matte body with inset buttons. The motion is rubbery.',
    look: 'Damping is low, so tiles visibly wobble after a rearrangement.',
    issues: [],
  },
  tickets: {
    about: 'Colored paper with punched notches. A guest tile is a tear-off stub.',
    look: 'The notches are painted in the page color, so on any other background they show up as spots. The theme sets the paper color with its own variable `--tk-paper`.',
    issues: [],
  },
  remote: {
    about: 'A matte body and raised round buttons.',
    look: 'A guest is always round, whatever the corners of the body. Guests have their own body for tones `a`, `b` and `c`.',
    issues: [],
  },
  paper: {
    about: 'Ink and halftone, no shadows. Motion goes in 12 px steps, like a screen refresh.',
    look: 'The whole theme is built from two colors of its own: `--tk-sheet` and `--tk-carbon`.',
    issues: [],
  },
  keys: {
    about: 'Tall caps with a side wall. A pressed tile goes down.',
    look: 'The side wall is a hard shadow in the `--tk-side` color. To see the press, press a button tile.',
    issues: [],
  },
  silence: {
    about: 'Plain tiles without shadows or rims. One black, one signal color.',
    look: 'Tiles differ only in their shade of gray.',
    issues: [],
  },
  flaps: {
    about: 'The flaps of a station departure board. Plain tiles, a hinge in the middle, cascading motion.',
    look: 'Only the large dark flaps have a hinge: on the others it would cross the text. A tile that travels far folds up and unfolds in its new place.',
    issues: [],
  },
  tone: {
    about: 'The whole theme from one number. `--tk-hue` sets the hue, the rest is computed in oklch.',
    look: 'In the demo, the volume slider changes `--tk-hue`. Every third tile of tone `c` has a slightly different color, as in a fan of paint samples.',
    issues: [],
  },
};
