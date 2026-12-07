// Island commentary desk: one live line naming the last event, plus the
// rolling ticker of earlier calls.
export function makeCommentary() {
  return { lines: ['Welcome to the lagoon — Reef Rovers in teal, Atoll Athletic in coral.'] };
}

export function pushCommentary(desk, line) {
  if (desk.lines[desk.lines.length - 1] === line) return;
  desk.lines.push(line);
  if (desk.lines.length > 6) desk.lines.shift();
}

export function latestLine(desk) {
  return desk.lines[desk.lines.length - 1] || '';
}

export const CALLS = {
  kickoff: (team) => team + ' get us under way under the floodlights.',
  switchPlay: (name) => name + ' switches play — the press has to slide across!',
  throughBall: (name) => 'Through-ball from ' + name + ' — that splits the last line!',
  pass: (name) => name + ' keeps it moving, one touch at a time.',
  shot: (name) => name + ' lets fly — the shot is rising!',
  save: (name) => 'What a stop from ' + name + '! Fingertips on it!',
  tackle: (name) => name + ' wins it back with the press!',
  goal: (name, team) => 'GOAL! ' + name + ' buries it for ' + team + ' — the lagoon erupts!',
  post: () => 'Off the post! So close the crowd felt it!',
  corner: (team) => 'Corner to ' + team + ' — bodies in the box.',
  throwIn: (team) => 'Throw-in to ' + team + ', quick restart.',
  goalKick: (team) => 'Goal kick for ' + team + ' to reset.',
  halfTime: () => 'Half-time on the lagoon. Coaches earning their coconut water.',
  fullTime: () => 'Full-time! Handshakes all round on the island.',
  sprint: (name) => name + ' opens the legs down the channel!',
};
