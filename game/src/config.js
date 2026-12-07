// Coral Coast Cup — match configuration: pitch geometry, teams, formations.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PITCH = {
  left: 70,
  top: 96,
  right: 1210,
  bottom: 664,
  goalWidth: 132,      // mouth of each goal along the touchline axis
  goalDepth: 26,
  boxDepth: 118,
  boxWidth: 330,
  spotDist: 84,
};

export const MATCH_SECONDS = 120;
export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;

export const TEAMS = [
  {
    id: 'lagoon',
    name: 'LAGOON',
    fullName: 'Lagoon Turtles',
    shirt: '#0fb5a8',
    shorts: '#07332f',
    trim: '#eafffb',
    dir: 1, // attacks to the right
  },
  {
    id: 'ember',
    name: 'EMBER',
    fullName: 'Ember Crabs',
    shirt: '#ff7a3c',
    shorts: '#4a1e08',
    trim: '#fff3e8',
    dir: -1, // attacks to the left
  },
];

// Formation spots as fractions of pitch width/height, from each team's own
// goal line. Roles: gk, df, df, mf, fw — five a side, keeper included.
export const FORMATION = [
  { role: 'gk', x: 0.045, y: 0.50 },
  { role: 'df', x: 0.22, y: 0.28 },
  { role: 'df', x: 0.22, y: 0.72 },
  { role: 'mf', x: 0.42, y: 0.50 },
  { role: 'fw', x: 0.60, y: 0.44 },
];

export const CONTROLS_TEXT =
  'Move WASD / arrows · Pass SPACE or click a team-mate · Shoot J · Sprint SHIFT (stamina) · Switch player K';
