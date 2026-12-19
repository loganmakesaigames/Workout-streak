/* Six small exercise sketches drawn for this routine. */
const Moves = (() => {
  const ink = '#171314',
    orange = '#ff6527',
    white = '#ffefce',
    grey = '#818290';
  function line(d, color, width) {
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width + '"/>';
  }
  function limb(d, w, color) {
    return line(d, ink, w + 3.6) + line(d, color, w);
  }
  function vest(d, w = 12) {
    return limb(d, w, orange);
  }
  function head(x, y, r = 6) {
    return (
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      r +
      '" fill="' +
      white +
      '" stroke="' +
      ink +
      '" stroke-width="2.3"/>'
    );
  }
  function weight(x, y, angle = 0) {
    return `<g transform="translate(${x} ${y}) rotate(${angle})" fill="#b7b8c5" stroke="${ink}" stroke-width="1.8"><rect x="-8" y="-2" width="16" height="4" rx="1"/><rect x="-8" y="-6" width="5" height="12" rx="2"/><rect x="3" y="-6" width="5" height="12" rx="2"/></g>`;
  }
  const squat =
    limb('M40 39L26 38L33 54H28', 6, grey) +
    limb('M40 38L20 40L26 55H18', 7, white) +
    limb('M41 37L29 39', 9, grey) +
    vest('M40 34L32 19', 14) +
    head(27, 10) +
    weight(19, 24, 80) +
    limb('M31 21L29 31L20 24', 5.6, white);
  const push =
    limb('M31 33H44L58 31L55 37', 6, white) +
    limb('M36 33L42 33', 8, grey) +
    vest('M17 29L34 33', 10) +
    head(7, 27, 5.4) +
    limb('M19 29L27 24L22 38H16', 4.3, white);
  const press =
    limb('M32 37L25 56H21M32 37L39 56H43', 5, white) +
    limb('M27 42L31 37H33L37 42', 7, grey) +
    limb('M24 21L14 20V9M40 21L50 20V9', 5, white) +
    weight(14, 8, -6) +
    weight(50, 8, 6) +
    vest('M32 32V21', 14) +
    head(32, 9);
  const curl =
    limb('M32 40L28 56H23M35 40L40 56H45', 5.5, white) +
    limb('M30 43L32 37H36L39 43', 7, grey) +
    limb('M39 20L46 37', 5, white) +
    weight(46, 38) +
    vest('M33 33L30 20', 14) +
    head(27, 9) +
    weight(13, 22, -16) +
    limb('M30 21L26 34L14 24', 5.5, white);
  const sit =
    limb('M32 47L20 30L9 47H4', 6, white) +
    limb('M32 47L26 40', 9, grey) +
    vest('M35 44L47 28', 12) +
    head(51, 17) +
    limb('M46 27L36 20L44 15', 5, white);
  const run =
    limb('M28 34L38 47L55 43M26 36L15 45L12 56H8M32 19L45 20L48 31', 6, white) +
    limb('M19 41L28 34L35 41', 8, grey) +
    vest('M28 31L37 19', 12) +
    head(43, 9) +
    limb('M34 21L22 27L14 20', 5, white);
  const drawings = { squat, push, press, curl, sit, run };
  return (name) =>
    `<svg viewBox="0 0 64 64" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${drawings[name] || weight(32, 32, -30)}</svg>`;
})();
