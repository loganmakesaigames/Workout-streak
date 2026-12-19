/* Exercise pictograms and their names. Each row has a stable icon ID. */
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
  // Draw on the same 64-unit grid as the original six sketches.
  // Side views use head, shoulder and hip anchors. Limbs run from the body
  // through the elbow or knee, then the hand or foot. Equipment can sit on
  // either side of the figure so hands stay visible at small sizes.
  const art = Object.create(null),
    items = [];
  let category, kind, part;
  function group(section, type, muscle = section) {
    category = section;
    kind = type;
    part = muscle;
  }
  function add(id, names, drawing, label = part, type = kind) {
    const [name, ...aliases] = names.split('|');
    if (!drawing || art[id]) throw Error('Invalid pose ' + id);
    art[id] = drawing;
    items.push({ id, name, aliases, category, type, label });
  }
  const path = (p) => 'M' + p.join(' ');
  const steel = (d, w = 3.4) => limb(d, w, grey);
  const cord = (d) => line(d, '#c4c4cc', 1.9);
  const accent = (d) => line(d, orange, 2.6);
  const disk = (x, y, r = 5, fill = grey) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="2.1"/>`;
  const plate = (x, y, r = 7) => disk(x, y, r) + disk(x, y, 2.2, white);
  const ball = (x, y, r = 7) =>
    disk(x, y, r, '#ffae45') + line(`M${x - r + 1} ${y}q${r} 4 ${2 * r - 2} 0`, ink, 1.7);
  const bell = (x, y) => limb(`M${x - 4} ${y + 6}v-5q4 -4 8 0v5`, 2.3, grey) + disk(x, y + 9, 6, '#a5a6b5');
  const db = (x, y, a = 0) => `<g transform="translate(${x} ${y}) scale(.8)">${weight(0, 0, a)}</g>`;
  const bar = (y, x = 32, b = 25) =>
    steel(`M${x - b - 3} ${y}h${2 * b + 6}`, 2.6) +
    [x - b, x + b].map((t) => limb(`M${t} ${y - 6}v12`, 5, '#b5b8c5')).join('');
  const bench = (x = 8, y = 40, w = 36) =>
    steel(`M${x + 4} ${y}V57M${x + w - 4} ${y}V57`) + steel(`M${x} ${y}h${w}`, 5);
  const box = (x, y, w = 18) => steel(`M${x} 57V${y}h${w}V57Z`, 3);
  const cable = (x, y, u, v) => steel(`M${x} 6V57`) + cord(`M${x} ${y}L${u} ${v}`) + disk(x, y, 3);
  const mat = steel('M5 56H59', 2.4);
  const flip = (p) => p.map((v, i) => (i % 2 ? v : 64 - v));
  const leg = (x, y, p, far = false) =>
    !p
      ? ''
      : limb(path([x, y, ...p]), 5.5, far ? '#c99e7b' : white) +
        limb(path([x, y, x + (p[0] - x) * 0.55, y + (p[1] - y) * 0.55]), 7.4, grey);
  const arm = (x, y, p, far = false) => (p ? limb(path([x, y, ...p]), 4.8, far ? '#e0b991' : white) : '');
  function figure([hx, hy, sx, sy, x, y], legs, arms, farLeg, farArm, back = '', front = '') {
    return (
      back +
      arm(sx, sy, farArm, true) +
      leg(x, y, farLeg, true) +
      leg(x, y, legs) +
      vest(path([x, y, sx, sy]), 11.8) +
      head(hx, hy, 5.9) +
      arm(sx, sy, arms) +
      front
    );
  }
  const stand = [26, 9, 29, 20, 32, 36],
    feet = [25, 46, 24, 56, 18, 56],
    rear = [38, 46, 40, 56, 45, 56];
  const tall = [26, 47, 26, 56, 21, 56];
  const armsDown = [29, 29, 27, 39];
  function standing(arms, other = null, back = '', front = '', legs = feet, farLeg = rear) {
    return figure(stand, legs, arms, farLeg, other, back, front);
  }
  const wide = [24, 46, 21, 56, 16, 56];
  function facing(
    arms,
    back = '',
    front = '',
    legs = wide,
    body = [32, 9, 19, 36],
    second = flip(arms),
    otherLeg = flip(legs),
  ) {
    const [x, h, s, y] = body;
    return (
      back +
      leg(30, y, legs) +
      leg(34, y, otherLeg) +
      arm(27, s, arms) +
      arm(37, s, second) +
      vest(path([32, y, 32, s]), 13) +
      head(x, h, 5.9) +
      front
    );
  }
  const rack = [17, 22, 17, 13],
    low = [19, 27, 16, 39],
    raised = [20, 17, 16, 7];
  const seated = [21, 40, 20, 55, 15, 55],
    stool = bench(28, 43, 23);
  const onBack = [55, 45, 44, 47, 27, 47],
    bent = [17, 33, 10, 51, 5, 51];
  const floorPose = (legs, arms, farLeg = null, farArm = null, base = onBack, props = '') =>
    figure(base, legs, arms, farLeg, farArm, mat, props);
  const sport = (x, y) => disk(x, y, 4.3, '#f5b749');

  group('Legs', 'legs');
  const squatBody = [26, 10, 30, 21, 41, 38],
    squatFoot = [19, 39, 26, 55, 19, 55],
    rearSquat = [29, 36, 35, 53, 30, 53];
  const squatPose = (p, other, back = '', front = '') =>
    figure(squatBody, squatFoot, p, rearSquat, other, back, front);
  add('squat', 'Goblet squats|goblet squat|dumbbell goblet squats|kettlebell goblet squat|goblets', squat);
  add(
    'air',
    'Squats|bodyweight squats|air squats|body weight squats|free squats|deep squats',
    squatPose([18, 22, 6, 20], [20, 17, 10, 16]),
  );
  add(
    'backSquat',
    'Barbell squats|back squats|barbell back squat|high bar squat|low bar squat',
    facing([11, 24, 15, 16], bar(16), '', [15, 37, 18, 55, 12, 55], [32, 10, 21, 38]),
  );
  add(
    'frontSquat',
    'Front squats|barbell front squat|zombie squat',
    squatPose([17, 22, 29, 19], null, '', plate(32, 20)),
  );
  add(
    'sumo',
    'Sumo squats|wide stance squat|plié squats|sumo goblet squat',
    facing([24, 28, 29, 35], '', bell(32, 36), [12, 38, 10, 54, 5, 54], [32, 11, 22, 38]),
  );
  add(
    'dbSquat',
    'Dumbbell squats|db squats|weighted squats',
    squatPose([31, 32, 32, 44], null, '', db(32, 45)),
  );
  add(
    'ohSquat',
    'Overhead squats|overhead barbell squats',
    facing([21, 22, 12, 9], bar(9), '', [16, 43, 16, 56, 10, 56], [32, 16, 28, 45]),
  );
  add(
    'boxSquat',
    'Box squats|chair squat|sit to stand',
    squatPose([20, 25, 10, 23], null, bench(36, 45, 21)),
  );
  add(
    'pistol',
    'Pistol squats|single leg squats|one leg squats|pistols',
    figure([28, 14, 32, 25, 44, 41], [26, 42, 32, 55, 25, 55], [19, 25, 9, 22], [22, 36, 5, 33, 5, 28]),
  );
  add(
    'hack',
    'Hack squats|hack squat machine|machine squat',
    figure(
      [40, 13, 39, 23, 33, 39],
      [17, 31, 12, 49, 6, 46],
      [31, 33, 32, 20],
      null,
      null,
      steel('M54 7L32 55M44 21L36 41', 5) + steel('M4 47L22 55'),
      plate(50, 22),
    ),
  );
  add(
    'wall',
    'Wall sits|wall squat|wall chair|wall sit hold',
    figure(
      [39, 11, 40, 22, 40, 39],
      [21, 39, 21, 55, 14, 55],
      [32, 34, 21, 37],
      null,
      null,
      steel('M49 6V57'),
    ),
  );
  const lungeFront = [14, 37, 14, 55, 7, 55],
    lungeBack = [42, 51, 56, 50, 55, 56],
    lungeBody = [25, 10, 29, 21, 31, 37];
  const lunge = (arms, backLeg = lungeBack, bg = '', fg = '') =>
    figure(lungeBody, lungeFront, arms, backLeg, null, bg, fg);
  add('lunge', 'Lunges|forward lunges|split squat|static lunge|bodyweight lunges', lunge([38, 30, 30, 35]));
  add('walkLunge', 'Walking lunges|alternating lunges', lunge([18, 30, 13, 20], [43, 44, 55, 53, 51, 56]));
  add(
    'reverse',
    'Reverse lunges|backward lunges|step back lunges',
    lunge([20, 29, 17, 21], [43, 50, 57, 46, 58, 53]),
  );
  add(
    'dbLunge',
    'Dumbbell lunges|weighted lunges|dumbbell split squat',
    lunge([30, 31, 32, 42], lungeBack, '', db(32, 43)),
  );
  add(
    'bulgarian',
    'Bulgarian split squats|rear foot elevated split squats|bulgarian squats|bulgarian lunges|bss|rfess',
    lunge([20, 29, 19, 20], [43, 49, 54, 35, 59, 35], bench(48, 40, 12)),
  );
  add(
    'sideLunge',
    'Side lunges|lateral lunges|cossack squat|side squat',
    figure([18, 12, 22, 23, 25, 39], [10, 38, 13, 55, 7, 55], [13, 30, 12, 22], [39, 45, 53, 55, 59, 55]),
  );
  add(
    'curtsy',
    'Curtsy lunges|curtsy squats',
    facing(
      [17, 30, 28, 24],
      '',
      '',
      [30, 46, 24, 56, 18, 56],
      [32, 9, 19, 34],
      [46, 27, 34, 24],
      [23, 49, 9, 51, 10, 57],
    ),
  );
  add(
    'stepUp',
    'Step-ups|box step ups|bench step ups|step up',
    figure(
      [30, 8, 33, 19, 34, 34],
      [16, 25, 16, 38, 10, 38],
      [23, 27, 16, 18],
      [39, 44, 39, 56, 33, 56],
      [44, 23, 47, 33],
      box(5, 42, 20),
    ),
  );
  add(
    'deadlift',
    'Deadlifts|conventional deadlift|barbell deadlift|dead lift|trap bar deadlift|hex bar deadlift',
    figure(
      [17, 18, 27, 23, 43, 34],
      [25, 39, 30, 55, 24, 55],
      [24, 34, 23, 46],
      [33, 41, 41, 55, 36, 55],
      null,
      steel('M11 47H35'),
      plate(22, 47, 9),
    ),
  );
  add(
    'rdl',
    'Romanian deadlifts|romanian deadlift|rdl|rdls|barbell rdl|stiff leg deadlift|stiff legged deadlift',
    figure(
      [12, 22, 22, 26, 42, 29],
      [35, 43, 36, 55, 29, 55],
      [22, 36, 22, 46],
      null,
      null,
      '',
      plate(22, 46),
    ),
  );
  add(
    'dbRdl',
    'Dumbbell Romanian deadlifts|dumbbell rdl|db rdl|dumbbell deadlift|db deadlifts',
    figure(
      [17, 14, 26, 21, 42, 30],
      [36, 42, 38, 55, 31, 55],
      [25, 32, 25, 43],
      [41, 43, 46, 55, 42, 55],
      [35, 33, 34, 41],
      db(35, 42),
      db(24, 44),
    ),
  );
  add(
    'singleRdl',
    'Single-leg deadlifts|single leg rdl|one leg rdl|single leg romanian deadlift',
    figure(
      [8, 22, 18, 26, 34, 30],
      [29, 42, 30, 55, 23, 55],
      [18, 35, 19, 45],
      [47, 25, 58, 20, 58, 26],
      null,
      '',
      db(19, 45),
    ),
  );
  add(
    'sumoDead',
    'Sumo deadlifts|sumo barbell deadlift',
    facing([23, 33, 23, 46], '', bar(47), [15, 40, 12, 55, 6, 55], [32, 13, 24, 38]),
  );
  add(
    'goodMorning',
    'Good mornings|barbell good morning|hip hinge',
    figure(
      [13, 19, 23, 24, 42, 30],
      [35, 43, 37, 55, 30, 55],
      [36, 23, 29, 17],
      null,
      null,
      '',
      plate(28, 18),
    ),
  );
  add(
    'legPress',
    'Leg press|seated leg press|incline leg press|leg press machine|single leg press',
    figure(
      [53, 31, 46, 41, 33, 51],
      [22, 33, 12, 18, 17, 15],
      [46, 52, 32, 52],
      null,
      null,
      steel('M58 32L39 58H24M6 24L23 7', 5) + steel('M10 26L28 53'),
      plate(10, 12),
    ),
  );
  add(
    'extend',
    'Leg extensions|leg extension machine|quad extensions|seated leg extensions',
    figure(
      [41, 11, 40, 22, 38, 40],
      [21, 40, 7, 35, 8, 29],
      [46, 32, 40, 41],
      null,
      null,
      stool + steel('M26 42L9 39'),
      disk(9, 40, 4),
    ),
  );
  add(
    'legCurl',
    'Leg curls|hamstring curls|lying leg curls|prone leg curl|hamstring curl machine',
    figure(
      [55, 30, 44, 34, 26, 34],
      [12, 34, 19, 17, 13, 16],
      [49, 43, 57, 40],
      null,
      null,
      bench(9, 41, 44),
      disk(22, 19, 4),
    ),
  );
  add(
    'seatCurl',
    'Seated leg curls|seated hamstring curls',
    figure(
      [41, 10, 40, 21, 38, 38],
      [20, 38, 23, 54, 18, 54],
      [48, 30, 42, 40],
      null,
      null,
      stool + steel('M24 39V52'),
      disk(18, 50, 4),
    ),
  );
  add(
    'nordic',
    'Nordic curls|nordic hamstring curl|glute ham raise',
    figure(
      [14, 21, 23, 28, 35, 39],
      [42, 52, 57, 52, 57, 46],
      [14, 37, 11, 29],
      null,
      null,
      mat,
      disk(53, 47, 4),
    ),
  );
  add(
    'calf',
    'Calf raises|standing calf raise|calves|toe raises|heel raises',
    standing(
      armsDown,
      null,
      steel('M12 59H28'),
      accent('M47 47V34M42 39L47 34L52 39'),
      [31, 43, 30, 51, 23, 56],
      [26, 41, 26, 50, 21, 56],
    ),
    'Calves',
    'iso',
  );
  add(
    'seatedCalf',
    'Seated calf raises|seated heel raise',
    figure(
      [34, 8, 36, 19, 38, 36],
      [21, 36, 20, 50, 13, 56],
      [26, 26, 21, 32],
      null,
      null,
      stool,
      db(21, 32),
    ),
    'Calves',
    'iso',
  );
  group('Legs', 'legs', 'Glutes');
  add(
    'bridge',
    'Glute bridges|hip bridge|glute bridge|bridges|pelvic lifts',
    floorPose([18, 28, 12, 50, 5, 50], [39, 50, 27, 51], null, null, [54, 48, 44, 46, 28, 36]),
  );
  add(
    'singleBridge',
    'Single-leg glute bridges|single leg bridges|one leg bridge',
    floorPose(
      [19, 30, 13, 50, 7, 50],
      [40, 50, 30, 51],
      [21, 20, 16, 8, 21, 8],
      null,
      [54, 48, 44, 46, 29, 34],
    ),
  );
  add(
    'hipThrust',
    'Hip thrusts|barbell hip thrust|weighted hip thrusts|hip thrusters',
    figure(
      [55, 28, 46, 35, 29, 34],
      [13, 34, 12, 54, 6, 54],
      [38, 29, 28, 32],
      null,
      null,
      bench(42, 42, 17),
      plate(28, 33),
    ),
  );
  const allFours = [11, 25, 20, 30, 39, 32],
    quadLeg = [36, 48, 51, 49, 53, 45],
    quadArm = [19, 40, 18, 51, 12, 51];
  add(
    'donkey',
    'Donkey kicks|glute kickbacks|glute kicks|quadruped kickback',
    figure(allFours, [53, 25, 49, 10, 54, 10], quadArm, quadLeg),
  );
  add(
    'hydrant',
    'Fire hydrants|bent knee hip abduction',
    figure(allFours, [46, 17, 58, 24, 57, 28], quadArm, quadLeg),
  );
  add(
    'cableKick',
    'Cable kickbacks|standing glute kickback|cable glute kickback',
    figure(
      [18, 15, 27, 21, 33, 36],
      [44, 35, 57, 29, 58, 34],
      [16, 26, 6, 20],
      [31, 46, 30, 55, 24, 55],
      null,
      cable(5, 53, 55, 32),
    ),
  );
  add(
    'hipAbduct',
    'Hip abductions|abductor machine|hip abductor|seated hip abduction',
    facing(
      [19, 31, 24, 38],
      bench(20, 44, 24),
      steel('M7 32V42M57 32V42', 4),
      [12, 39, 13, 54, 8, 54],
      [32, 10, 21, 38],
    ),
  );
  add(
    'hipAdduct',
    'Hip adductions|adductor machine|hip adductor|seated hip adduction',
    facing(
      [17, 28, 20, 37],
      bench(18, 44, 28),
      steel('M32 35V43', 3),
      [23, 40, 20, 55, 15, 55],
      [32, 10, 21, 38],
    ),
  );
  add(
    'clamshell',
    'Clamshells|clam shells|banded clamshells',
    floorPose(
      [40, 25, 56, 46, 60, 46],
      [17, 47, 10, 36],
      [42, 48, 56, 46, 59, 49],
      null,
      [9, 31, 17, 39, 31, 47],
    ),
  );
  add(
    'sideLeg',
    'Side leg raises|side lying leg lift|lying hip abduction',
    floorPose(
      [42, 31, 55, 17, 58, 20],
      [14, 49, 8, 38],
      [43, 47, 56, 48, 57, 43],
      null,
      [8, 30, 15, 38, 29, 45],
    ),
  );
  add(
    'bandWalk',
    'Lateral band walks|monster walks|banded side steps|crab walks',
    facing([18, 28, 30, 23], '', accent('M17 42H47M17 46H47'), [19, 37, 16, 55, 10, 55], [32, 12, 23, 36]),
  );

  group('Chest', 'push');
  const lowBody = [8, 33, 18, 35, 37, 38],
    highBody = [8, 20, 18, 24, 37, 32],
    flatLeg = [47, 40, 58, 42, 56, 48],
    straight = [17, 36, 16, 47, 11, 47];
  add('push', 'Push-ups|press ups|pushup|standard push up|regular push ups', push);
  add(
    'widePush',
    'Wide push-ups|wide grip push ups',
    facing([11, 32, 6, 49], mat, '', [28, 23, 24, 11, 21, 11], [32, 43, 34, 23], [53, 32, 58, 49]),
  );
  add(
    'kneePush',
    'Knee push-ups|kneeling push ups|modified pushups',
    figure(highBody, [45, 46, 56, 30, 60, 32], straight),
  );
  add(
    'diamond',
    'Diamond push-ups|close grip pushup|tricep push ups|narrow pushups',
    facing([14, 36, 29, 52], mat, '', [30, 20, 27, 10, 23, 10], [32, 41, 32, 21], [50, 36, 35, 52]),
  );
  add(
    'inclinePush',
    'Incline push-ups|bench pushups|elevated pushups',
    figure(
      [8, 14, 16, 19, 35, 30],
      [47, 40, 58, 50, 53, 55],
      [18, 28, 14, 36, 9, 36],
      null,
      null,
      box(4, 40, 17),
    ),
  );
  add(
    'declinePush',
    'Decline push-ups|feet elevated pushups',
    figure(
      [8, 33, 17, 35, 35, 31],
      [45, 28, 57, 25, 57, 30],
      [23, 44, 16, 53, 9, 53],
      null,
      null,
      box(46, 33, 14),
    ),
  );
  add(
    'archerPush',
    'Archer push-ups|one arm push ups|single arm push up',
    figure(
      [14, 39, 21, 30, 38, 23],
      [42, 14, 52, 9, 56, 11],
      [9, 33, 11, 47],
      [48, 19, 55, 16, 57, 20],
      [38, 39, 57, 47],
    ),
  );
  add(
    'wallPush',
    'Wall push-ups|wall press ups',
    figure(
      [22, 9, 28, 19, 37, 36],
      [42, 47, 48, 56, 42, 56],
      [17, 25, 6, 15, 6, 11],
      null,
      null,
      steel('M5 5V56'),
    ),
  );
  const benchBody = [54, 33, 44, 35, 25, 35],
    benchLeg = [12, 36, 12, 55, 7, 55],
    flatBench = bench(19, 42, 39);
  const benchMove = (arms, front, second, back = flatBench, body = benchBody) =>
    figure(body, benchLeg, arms, null, second, back, front);
  add(
    'bench',
    'Bench press|flat bench press|barbell bench press|chest press|bench|flat barbell bench press|close grip bench press',
    benchMove([35, 24, 40, 12], plate(40, 12), [43, 24, 44, 12]),
  );
  add(
    'dbBench',
    'Dumbbell bench press|dumbbell chest press|db bench press|db bench|flat db press|dumbbell press',
    benchMove([35, 25, 33, 14], db(33, 13) + db(49, 14), [48, 25, 49, 15]),
  );
  const inclineBench = bench(18, 45, 17) + steel('M32 44L57 24', 5);
  add(
    'incline',
    'Incline bench press|incline barbell press|incline press|incline barbell bench press',
    benchMove([31, 22, 30, 11], plate(29, 11), null, inclineBench, [47, 16, 40, 26, 25, 38]),
  );
  add(
    'dbIncline',
    'Incline dumbbell press|incline db bench|incline db press|incline dumbbell bench press|dumbbell incline press',
    benchMove(
      [31, 24, 25, 12],
      db(25, 11, 8) + db(44, 10),
      [43, 21, 44, 10],
      inclineBench,
      [50, 17, 40, 26, 25, 38],
    ),
  );
  add(
    'decline',
    'Decline bench press|decline dumbbell press|decline press',
    benchMove(
      [38, 28, 43, 16],
      plate(43, 16),
      null,
      steel('M17 34L58 48M25 37V55M53 46V55', 4),
      [55, 43, 44, 38, 25, 31],
    ),
  );
  add(
    'floorPress',
    'Floor press|dumbbell floor press|barbell floor press',
    floorPose(bent, [41, 36, 40, 23], null, [48, 35, 51, 24], onBack, db(40, 23) + db(52, 23)),
  );
  add(
    'fly',
    'Chest fly|dumbbell flyes|dumbbell fly|chest flies|pec fly|bench fly|flys|dumbbell chest fly',
    benchMove([34, 27, 23, 22], db(23, 21, -20) + db(56, 16, 25), [52, 26, 56, 17]),
  );
  add(
    'crossover',
    'Cable crossovers|cable fly|standing chest fly|cable chest fly|cable flies',
    facing(
      [14, 27, 32, 36],
      cable(5, 7, 32, 36) + cable(59, 7, 32, 35),
      '',
      wide,
      [32, 9, 20, 37],
      [50, 27, 32, 36],
    ),
  );
  add(
    'pecDeck',
    'Pec deck|machine chest fly|butterfly machine',
    facing(
      [19, 22, 20, 11],
      bench(19, 43, 26) + steel('M7 12V29H17M57 12V29H47'),
      steel('M15 10V20M49 10V20'),
      [18, 42, 18, 55, 13, 55],
    ),
  );
  add(
    'machinePress',
    'Machine chest press|seated chest press|chest press machine',
    figure(
      [44, 11, 43, 22, 41, 39],
      seated,
      [31, 25, 17, 21],
      null,
      null,
      stool + steel('M52 15V41M15 10V31L6 51', 4),
    ),
  );
  add(
    'dip',
    'Dips|chest dips|parallel bar dips|weighted dips|ring dips',
    figure(
      [21, 8, 26, 19, 32, 35],
      [35, 48, 50, 44, 54, 48],
      [39, 24, 30, 34],
      [30, 47, 41, 50, 42, 55],
      null,
      steel('M10 56V35H46V56', 3),
    ),
  );
  add(
    'pullover',
    'Dumbbell pullovers|pullovers|bench pullover',
    figure(
      [46, 33, 36, 35, 22, 35],
      benchLeg,
      [45, 22, 55, 17],
      null,
      null,
      bench(15, 42, 38),
      db(56, 16, 72),
    ),
    'Back',
    'iso',
  );

  group('Back', 'pull');
  const pullBar = steel('M5 6H59', 3.6),
    hangLeg = [29, 45, 31, 55, 26, 56];
  const hang = (p, legs = hangLeg, base = [32, 11, 22, 36], other = flip(p), otherLeg = flip(legs)) =>
    facing(p, pullBar, '', legs, base, other, otherLeg);
  add(
    'pullUp',
    'Pull-ups|overhand pull ups|pullups|strict pull up|weighted pullups|assisted pull up',
    hang([12, 23, 15, 6]),
  );
  add(
    'chinUp',
    'Chin-ups|underhand pull ups|close grip chin ups|chinup',
    hang([17, 25, 23, 6], [28, 43, 24, 55, 20, 56]),
  );
  add(
    'widePull',
    'Wide-grip pull-ups|wide pull ups',
    hang([10, 21, 7, 6], [30, 46, 26, 55, 21, 55], [32, 12, 23, 38]),
  );
  add(
    'hang',
    'Dead hangs|bar hang|active hang|passive hang|scapular pull ups',
    hang([22, 16, 20, 6], hangLeg, [32, 15, 26, 40]),
  );
  add(
    'muscleUp',
    'Muscle-ups|bar muscle up|ring muscle ups',
    facing([15, 22, 20, 32], steel('M4 32H60'), '', hangLeg, [32, 9, 20, 35]),
  );
  add(
    'inverted',
    'Inverted rows|bodyweight rows|australian pull ups|trx rows|ring rows',
    figure(
      [52, 28, 43, 32, 28, 41],
      [17, 49, 7, 55, 5, 51],
      [39, 19, 36, 8],
      null,
      null,
      steel('M56 56V7H25'),
    ),
  );
  const rowBody = [16, 14, 25, 21, 41, 31],
    rowFeet = [32, 42, 36, 55, 29, 55];
  add(
    'row',
    'Bent-over rows|barbell rows|bent over barbell row|pendlay row|rows|barbell bent over row',
    figure(rowBody, rowFeet, [36, 21, 30, 33], null, null, '', plate(29, 34)),
  );
  add(
    'dbRow',
    'Dumbbell rows|one arm dumbbell row|db row|single arm row|single arm dumbbell row|kroc rows|dumbbell row left|dumbbell row right|dumbbell bent over row',
    figure(
      [15, 17, 25, 22, 42, 26],
      [44, 40, 51, 55, 45, 55],
      [37, 14, 35, 29],
      [35, 40, 42, 41, 44, 38],
      [19, 30, 14, 41],
      bench(9, 45, 32),
      db(35, 29),
    ),
  );
  add(
    'renegade',
    'Renegade rows|plank rows',
    figure([9, 23, 18, 28, 37, 34], flatLeg, [31, 19, 29, 33], null, straight, db(15, 49), db(29, 34)),
    'Back',
    'pull',
  );
  add(
    'tBar',
    'T-bar rows|landmine row|chest supported row|incline dumbbell row',
    figure(
      [19, 13, 27, 21, 41, 34],
      [36, 45, 42, 56, 36, 56],
      [39, 24, 27, 34],
      null,
      null,
      steel('M55 55L17 33'),
      plate(16, 33),
    ),
  );
  add(
    'seatedRow',
    'Seated rows|cable row|seated cable row|low row|machine row|banded rows|resistance band row',
    figure(
      [49, 13, 47, 24, 44, 42],
      [27, 36, 13, 49, 12, 43],
      [51, 33, 35, 33],
      null,
      null,
      bench(34, 49, 23) + cable(5, 33, 35, 33),
    ),
  );
  const machine = bench(18, 44, 28) + steel('M6 54V5H58V54') + cord('M32 5V11');
  add(
    'latPull',
    'Lat pulldowns|lat pull down|wide grip pulldown|lat pulldown machine|pull downs|pulldowns|wide grip lat pulldown',
    facing([12, 25, 15, 12], machine + steel('M11 12H53'), '', wide, [32, 15, 26, 38]),
  );
  add(
    'closeLat',
    'Close-grip lat pulldowns|v bar pulldown|reverse grip lat pulldown',
    figure(
      [44, 15, 42, 25, 36, 40],
      seated,
      [29, 31, 26, 18],
      null,
      null,
      bench(25, 46, 26) + cable(8, 5, 26, 18) + steel('M19 18H32'),
    ),
  );
  add(
    'straightPull',
    'Straight-arm pulldowns|cable pullover|straight arm lat pulldown',
    figure([25, 15, 34, 21, 41, 36], rear, [26, 31, 26, 42], feet, null, cable(6, 6, 26, 42)),
  );
  add(
    'face',
    'Face pulls|cable face pulls|band face pull|rope face pulls',
    figure(
      [36, 10, 40, 21, 41, 37],
      [29, 46, 22, 55, 16, 55],
      [52, 19, 32, 13],
      rear,
      null,
      cable(5, 14, 30, 13),
    ),
    'Rear delts',
  );
  add(
    'backExt',
    'Back extensions|hyperextensions|reverse hyper|roman chair extensions',
    figure(
      [13, 11, 22, 18, 36, 31],
      [46, 43, 55, 54, 49, 56],
      [18, 30, 13, 18],
      null,
      null,
      steel('M28 57L38 39L49 57M32 34L45 43', 4) + steel('M42 57H59'),
    ),
  );
  add(
    'shrug',
    'Shrugs|dumbbell shrugs|barbell shrug|shoulder shrugs|trap shrugs',
    facing([22, 25, 20, 35], '', db(20, 36) + db(44, 36), wide, [32, 10, 17, 34]),
    'Traps',
    'iso',
  );

  group('Shoulders', 'shoulders');
  add(
    'press',
    'Shoulder presses|dumbbell shoulder press|overhead dumbbell press|db shoulder press|overhead press|ohp|standing shoulder press',
    press,
  );
  add(
    'military',
    'Military press|barbell overhead press|barbell shoulder press|strict press|standing overhead press|barbell press',
    facing([20, 18, 16, 7], bar(7, 32, 23), '', wide, [32, 17, 28, 42]),
  );
  add(
    'seatPress',
    'Seated shoulder press|seated dumbbell press|seated overhead press|machine shoulder press',
    facing(raised, bench(18, 45, 28), db(16, 7) + db(48, 7), [18, 44, 18, 55, 12, 55], [32, 13, 23, 39]),
  );
  add(
    'arnold',
    'Arnold press|dumbbell arnold press',
    facing([19, 30, 23, 18], '', db(22, 16, 85) + db(42, 16, 95)),
  );
  add(
    'landmine',
    'Landmine press|half kneeling landmine press',
    figure(
      [35, 15, 38, 26, 39, 41],
      [20, 39, 20, 54, 14, 54],
      [24, 23, 16, 10],
      [43, 55, 56, 55, 57, 50],
      null,
      steel('M4 56L16 9'),
      plate(16, 9),
    ),
  );
  add(
    'pike',
    'Pike push-ups|pike presses',
    figure([12, 37, 21, 31, 36, 12], [47, 28, 56, 47, 51, 48], [26, 45, 16, 50, 10, 50]),
  );
  add(
    'handstand',
    'Handstand push-ups|handstand|wall handstand',
    figure(
      [31, 53, 32, 43, 32, 28],
      [26, 16, 26, 5, 20, 5],
      [20, 44, 18, 57, 13, 57],
      [38, 16, 38, 5, 43, 5],
      [44, 44, 46, 57, 51, 57],
    ),
  );
  add(
    'latRaise',
    'Lateral raises|side raises|dumbbell lateral raise|side lateral raises|lateral dumbbell raises|lateral raise machine',
    facing([16, 19, 7, 21], '', db(7, 21, -10) + db(57, 21, 10)),
    part,
    'iso',
  );
  add(
    'cableRaise',
    'Cable lateral raises|single arm lateral raise|one arm lateral raise',
    facing([16, 19, 7, 18], cable(58, 55, 7, 18), '', wide, [32, 9, 20, 36], [45, 27, 37, 34]),
    part,
    'iso',
  );
  add(
    'frontRaise',
    'Front raises|dumbbell front raise|front delt raise|plate raise',
    standing([18, 21, 7, 21], armsDown, '', db(7, 21, 90)),
    part,
    'iso',
  );
  add(
    'reverseFly',
    'Reverse flyes|reverse flies|rear delt fly|rear delt raises|bent over lateral raise|reverse pec deck',
    figure([15, 16, 25, 24, 40, 33], rowFeet, [36, 16, 47, 8], null, [17, 30, 8, 37], db(8, 37), db(47, 8)),
    'Rear delts',
    'iso',
  );
  add(
    'upright',
    'Upright rows|barbell upright row|dumbbell upright row',
    facing([10, 19, 23, 26], bar(26, 32, 19)),
    part,
    'iso',
  );
  add(
    'pullApart',
    'Band pull-aparts|band pull apart|resistance band pull apart',
    facing([15, 20, 7, 25], '', accent('M7 25H57')),
    part,
    'iso',
  );

  group('Arms', 'iso', 'Biceps');
  add('curl', 'Bicep curls|biceps curls|curls|standing curls|alternating curls', curl);
  add(
    'dbCurl',
    'Dumbbell curls|dumbbell bicep curls|dumbbell biceps curl|db curl|db bicep curl|alternating dumbbell curl',
    facing([16, 31, 12, 18], '', db(11, 17, 18) + db(49, 36, -14), wide, [32, 9, 20, 36], [46, 28, 49, 36]),
  );
  add(
    'hammer',
    'Hammer curls|dumbbell hammer curls|neutral grip curl|cross body hammer curls',
    standing([30, 32, 19, 23], [41, 27, 48, 38], db(48, 38, 75), db(18, 23, 88)),
  );
  add(
    'bbCurl',
    'Barbell curls|ez bar curls|barbell bicep curls|ez curl|straight bar curls',
    facing([13, 34, 18, 23], bar(23)),
  );
  add(
    'preacher',
    'Preacher curls|dumbbell preacher curl|ez bar preacher curl|machine curls',
    figure(
      [39, 10, 38, 20, 43, 37],
      seated,
      [24, 34, 14, 22],
      null,
      null,
      stool + steel('M35 27L17 43M26 38V55', 5),
      db(14, 21),
    ),
  );
  add(
    'concentration',
    'Concentration curls|seated dumbbell curls',
    figure(
      [24, 13, 30, 22, 42, 39],
      [15, 38, 18, 55, 12, 55],
      [27, 36, 14, 29],
      [33, 40, 32, 55, 37, 55],
      null,
      stool,
      db(13, 28, 17),
    ),
  );
  add(
    'inclineCurl',
    'Incline curls|incline dumbbell curls|incline bicep curl',
    figure(
      [48, 9, 41, 19, 32, 36],
      seated,
      [42, 34, 30, 26],
      null,
      null,
      stool + steel('M36 41L54 17', 4),
      db(28, 26),
    ),
  );
  add(
    'cableCurl',
    'Cable curls|rope curls|cable bicep curls|bayesian curls|band curls',
    figure(
      [32, 9, 36, 20, 39, 36],
      tall,
      [35, 34, 23, 22],
      rear,
      null,
      cable(6, 54, 23, 22),
      steel('M20 19L26 25'),
    ),
  );
  add(
    'reverseCurl',
    'Reverse curls|reverse barbell curl|zottman curls',
    facing([14, 32, 14, 27], '', db(14, 26) + db(50, 26)),
    'Forearms',
  );
  add(
    'wristCurl',
    'Wrist curls|reverse wrist curl|forearm curls',
    figure([29, 10, 35, 21, 41, 39], seated, [27, 35, 12, 34], null, null, stool, db(10, 35)),
    'Forearms',
  );
  group('Arms', 'iso', 'Triceps');
  add(
    'tricep',
    'Tricep extensions|triceps extensions|overhead tricep extension|dumbbell tricep extension|overhead extensions|overhead triceps extensions',
    figure([24, 15, 29, 25, 32, 39], wide, [34, 8, 46, 17], rear, null, '', db(46, 16, 65)),
  );
  add(
    'pushdown',
    'Tricep pushdowns|triceps pushdowns|cable pushdowns|rope pushdowns|triceps push down|cable tricep extensions|tricep rope pushdown|pressdowns',
    figure(
      [28, 12, 36, 21, 40, 36],
      feet,
      [32, 33, 24, 42],
      rear,
      null,
      cable(5, 6, 24, 42),
      steel('M19 43L28 41'),
    ),
  );
  add(
    'kickback',
    'Tricep kickbacks|triceps kickback|dumbbell kickback|kickbacks',
    figure(rowBody, rowFeet, [40, 17, 54, 13], null, [17, 30, 14, 42], bench(6, 46, 17), db(54, 13)),
  );
  add(
    'skull',
    'Skull crushers|skullcrushers|lying triceps extension|french press|ez bar skull crusher',
    benchMove([42, 20, 55, 25], plate(55, 23, 6)),
  );
  add(
    'benchDip',
    'Bench dips|tricep dips|triceps dips|chair dips',
    figure([39, 11, 38, 23, 36, 42], [19, 47, 8, 55, 5, 50], [49, 26, 53, 37], null, null, bench(44, 41, 16)),
  );

  group('Core', 'core');
  add('sit', 'Sit-ups|situps|ab sit ups|weighted sit ups', sit);
  add(
    'crunch',
    'Crunches|ab crunches|abdominal crunch|floor crunches|basic crunches',
    floorPose(bent, [36, 31, 51, 29], null, null, [53, 30, 42, 39, 29, 48]),
  );
  add(
    'reverseCrunch',
    'Reverse crunches|reverse ab crunches|knee tucks',
    floorPose([35, 23, 18, 22, 16, 17], [42, 50, 28, 50], null, null, [55, 46, 45, 47, 28, 39]),
  );
  add(
    'bikeCrunch',
    'Bicycle crunches|bicycle kicks|bicycle abs|air bike crunches|bicycle ab crunches',
    floorPose(
      [32, 26, 15, 22, 14, 16],
      [33, 23, 48, 24],
      [17, 41, 5, 36, 5, 31],
      null,
      [52, 26, 42, 34, 30, 46],
    ),
  );
  add(
    'vUp',
    'V-ups|v sit ups|jackknife sit ups|v sits|boat pose',
    floorPose([20, 32, 10, 14, 15, 13], [32, 24, 20, 18], null, null, [54, 19, 44, 29, 31, 45]),
  );
  add(
    'twist',
    'Russian twists|seated twists|weighted russian twist|ab twists',
    figure(
      [48, 15, 43, 26, 30, 44],
      [15, 30, 9, 42, 4, 42],
      [35, 35, 27, 25],
      [21, 34, 12, 46, 7, 47],
      [38, 20, 26, 24],
      mat,
      ball(23, 22),
    ),
  );
  add(
    'legRaise',
    'Leg raises|lying leg raises|leg lifts|straight leg raises|lying leg lifts',
    floorPose([23, 27, 23, 9, 29, 9], [36, 50, 23, 51]),
  );
  add(
    'kneeHang',
    'Hanging knee raises|captains chair|knee raises|hanging knee tucks',
    figure(
      [38, 15, 37, 25, 37, 41],
      [20, 38, 20, 52, 14, 52],
      [28, 15, 27, 6],
      null,
      [46, 15, 47, 6],
      pullBar,
    ),
  );
  add(
    'legHang',
    'Hanging leg raises|hanging leg lifts|toes to bar',
    figure([46, 15, 44, 25, 42, 43], [24, 41, 9, 39, 9, 33], [34, 16, 33, 6], null, [52, 17, 51, 6], pullBar),
  );
  add(
    'flutter',
    'Flutter kicks|scissor kicks|scissors|flutter kicks abs',
    floorPose(
      [17, 35, 8, 22, 13, 22],
      [35, 49, 23, 50],
      [16, 45, 5, 40, 6, 36],
      null,
      [54, 35, 44, 42, 29, 47],
    ),
  );
  add(
    'toeTouch',
    'Toe touches|toe touch crunches|toe taps|toe reach',
    floorPose([26, 26, 22, 8, 27, 8], [35, 27, 26, 17], null, null, [53, 28, 43, 35, 31, 47]),
  );
  add(
    'hollow',
    'Hollow holds|hollow body hold|hollow rocks|hollow body rocks',
    floorPose([17, 39, 6, 29, 7, 24], [51, 29, 57, 18], null, null, [51, 32, 42, 40, 28, 47]),
  );
  add(
    'bug',
    'Dead bugs|deadbug|dead bug exercise',
    floorPose([28, 30, 16, 28, 16, 22], [40, 32, 40, 19], [16, 39, 5, 32, 8, 27], [52, 37, 59, 28]),
  );
  add(
    'heelTaps',
    'Heel touches|heel taps|alternating heel touches',
    floorPose([20, 33, 13, 50, 7, 50], [33, 46, 18, 49], null, null, [54, 33, 44, 41, 30, 47]),
  );
  add(
    'plank',
    'Plank|forearm plank|low plank|elbow plank|front plank|weighted plank',
    figure([9, 23, 19, 27, 37, 33], [47, 38, 58, 41, 55, 47], [19, 46, 6, 46], null, null, mat),
  );
  add(
    'highPlank',
    'High plank|straight arm plank|push up hold|plank up downs|commando plank',
    figure(highBody, flatLeg, straight, null, null, mat),
  );
  add(
    'sidePlank',
    'Side plank|side plank dips|side bridge',
    figure(
      [12, 21, 19, 30, 35, 37],
      [47, 45, 58, 49, 58, 55],
      [13, 42, 9, 54, 5, 54],
      null,
      [24, 19, 27, 6],
      mat,
    ),
  );
  add(
    'plankTap',
    'Shoulder taps|plank shoulder taps|plank taps|alternating shoulder taps',
    figure(highBody, flatLeg, [29, 37, 18, 28], [48, 34, 58, 32, 58, 37], straight, mat),
  );
  add(
    'climber',
    'Mountain climbers|mountain climber|cross body mountain climbers',
    figure(highBody, [24, 42, 38, 48, 38, 52], straight, flatLeg, null, mat),
  );
  add(
    'birdDog',
    'Bird dogs|birddog|quadruped reach',
    figure(
      [13, 22, 23, 27, 39, 29],
      [48, 28, 59, 26, 59, 21],
      [15, 29, 4, 27],
      quadLeg,
      [21, 40, 20, 51, 15, 51],
      mat,
    ),
  );
  add(
    'superman',
    'Supermans|superman hold|back raises',
    floorPose([44, 41, 57, 29, 59, 34], [12, 30, 5, 22], null, null, [10, 31, 20, 39, 33, 46]),
  );
  add(
    'wheel',
    'Ab wheel rollouts|ab rollouts|ab roller|rollouts|ab wheel',
    figure(
      [22, 30, 29, 35, 43, 33],
      [40, 50, 55, 51, 57, 46],
      [18, 42, 8, 48],
      null,
      null,
      mat,
      plate(8, 48, 6),
    ),
  );
  add(
    'lSit',
    'L-sit|l sit hold|parallel bar l sit',
    figure(
      [46, 11, 45, 22, 44, 42],
      [26, 42, 8, 40, 8, 35],
      [48, 34, 48, 49],
      null,
      null,
      steel('M36 57V50H56V57'),
    ),
  );
  add(
    'sideBend',
    'Side bends|dumbbell side bend|oblique bends',
    figure([17, 13, 24, 21, 33, 37], wide, [17, 30, 11, 41], rear, [35, 13, 23, 7], '', db(10, 42)),
  );
  add(
    'chop',
    'Wood chops|woodchoppers|cable wood chop|cable rotations',
    facing([34, 16, 47, 10], cable(59, 6, 47, 10), '', wide, [28, 10, 21, 38], [45, 18, 47, 10]),
  );
  add(
    'pallof',
    'Pallof press|anti rotation press',
    facing([18, 29, 10, 26], cable(5, 24, 10, 26), '', wide, [32, 9, 20, 36], [24, 24, 10, 26]),
  );
  add(
    'cableCrunch',
    'Cable crunches|kneeling cable crunch|rope crunches|machine crunches',
    figure(
      [21, 30, 30, 27, 40, 36],
      [31, 51, 48, 52, 52, 47],
      [21, 40, 16, 27],
      null,
      null,
      cable(6, 6, 16, 27),
    ),
  );
  add(
    'bear',
    'Bear crawls|bear plank|bear walks',
    figure(
      [12, 23, 20, 28, 39, 25],
      [29, 40, 44, 47, 41, 51],
      [23, 39, 20, 51, 15, 51],
      [49, 38, 58, 46, 56, 51],
      [11, 37, 6, 49],
      mat,
    ),
  );

  group('Power', 'power', 'Full body');
  const jumper = [25, 16, 32, 23, 36, 38];
  add(
    'boxJump',
    'Box jumps|plyometric box jump|broad box jump',
    figure(jumper, [20, 26, 18, 39, 12, 39], [21, 17, 12, 8], [28, 32, 33, 40, 27, 40], null, box(4, 46, 22)),
  );
  add(
    'jumpSquat',
    'Jump squats|squat jumps|jumping squats',
    facing(
      raised,
      '',
      accent('M18 58l-3 -5M32 60v-6M46 58l3 -5'),
      [22, 35, 21, 45, 15, 47],
      [32, 12, 22, 32],
    ),
  );
  add(
    'broad',
    'Broad jumps|standing long jump|long jump',
    figure(
      [22, 14, 30, 21, 43, 30],
      [27, 39, 20, 49, 13, 46],
      [18, 20, 6, 16],
      [35, 41, 39, 50, 33, 51],
      null,
      accent('M46 44h10M49 37h12'),
    ),
  );
  add(
    'tuck',
    'Tuck jumps|knee tuck jumps',
    figure(
      [32, 11, 34, 22, 40, 37],
      [17, 27, 23, 42, 16, 43],
      [25, 28, 12, 28],
      [26, 33, 33, 43, 28, 46],
      null,
      accent('M20 56v-5M33 58v-6M46 56v-5'),
    ),
  );
  add(
    'jumpLunge',
    'Jumping lunges|split jumps|jump lunges',
    figure(
      [27, 10, 31, 21, 32, 34],
      [13, 27, 14, 45, 7, 46],
      [19, 23, 12, 12],
      [42, 45, 56, 42, 57, 49],
      [44, 29, 53, 25],
      accent('M26 57l-3 -6M34 57l1 -6'),
    ),
  );
  add(
    'skater',
    'Skaters|speed skaters|skater jumps|lateral bounds',
    figure(
      [18, 14, 26, 22, 39, 33],
      [20, 37, 23, 53, 17, 53],
      [16, 31, 9, 19],
      [49, 42, 59, 44, 58, 50],
      [42, 20, 51, 12],
    ),
  );
  add(
    'swing',
    'Kettlebell swings|kb swing|kettle bell swings|swings|russian kettlebell swings',
    figure([41, 8, 43, 20, 43, 35], [32, 43, 34, 55, 29, 55], [28, 21, 13, 21], rear, null, '', bell(12, 20)),
  );
  add(
    'clean',
    'Power cleans|cleans|hang cleans|barbell clean|clean and jerk',
    facing([14, 31, 17, 19], bar(17), '', [19, 41, 17, 55, 10, 55], [32, 9, 21, 36]),
  );
  add(
    'snatch',
    'Snatches|power snatch|barbell snatch|hang snatch',
    facing([15, 17, 8, 7], bar(7, 32, 25), '', [21, 44, 17, 55, 10, 55], [32, 15, 25, 40]),
  );
  add(
    'dbSnatch',
    'Dumbbell snatches|kettlebell snatches|single arm snatch|db snatch|kettlebell clean and press',
    facing([20, 17, 18, 6], '', db(18, 7), wide, [32, 13, 24, 39], [44, 29, 49, 36]),
  );
  add(
    'thruster',
    'Thrusters|dumbbell thrusters|push press|squat to press|barbell thrusters',
    facing([17, 23, 15, 12], '', db(15, 12) + db(49, 12), [14, 43, 19, 56, 12, 56], [32, 13, 23, 41]),
  );
  add(
    'slam',
    'Medicine ball slams|med ball slams|slam ball|ball slams|wall balls|medicine ball throws',
    figure([38, 16, 37, 27, 34, 39], wide, [23, 22, 25, 9], rear, null, '', ball(24, 8, 8)),
  );
  add(
    'clap',
    'Clap push-ups|explosive push ups|plyo push ups',
    figure(
      [9, 18, 18, 22, 36, 30],
      flatLeg,
      [29, 32, 20, 39],
      null,
      [9, 31, 19, 39],
      accent('M11 42L7 45M19 45V51M26 42L32 46'),
    ),
  );
  add(
    'sled',
    'Sled pushes|prowler push|sled drags',
    figure(
      [24, 17, 32, 25, 44, 36],
      [49, 46, 59, 54, 54, 56],
      [22, 26, 9, 25],
      [36, 48, 44, 54, 39, 56],
      null,
      steel('M5 55H26M9 55V15M16 48H22M16 43H22', 4),
    ),
  );
  add(
    'carry',
    'Farmer’s carries|farmers walk|farmer walks|farmers carry|suitcase carry|weighted carries',
    figure(
      [32, 9, 32, 20, 32, 36],
      [41, 42, 49, 55, 54, 55],
      [43, 29, 45, 38],
      [24, 45, 18, 56, 23, 56],
      [22, 27, 18, 39],
      bell(17, 38),
      bell(45, 38),
    ),
    'Full body',
    'other',
  );
  group('Cardio', 'cardio');
  add('run', 'Running|run|jogging|jog|distance run|mile run|5k run|trail running', run);
  add(
    'sprint',
    'Sprints|sprinting|shuttle runs|hill sprints|interval sprints',
    figure(
      [47, 12, 39, 20, 26, 34],
      [41, 32, 43, 48, 48, 47],
      [33, 14, 24, 21],
      [19, 47, 6, 46, 6, 40],
      [51, 26, 58, 17],
      accent('M5 24h14M9 30h9'),
    ),
  );
  add(
    'walk',
    'Walking|walks|steps|brisk walking|power walking|hiking|rucking',
    figure(
      [36, 9, 34, 20, 31, 36],
      [39, 46, 45, 55, 51, 55],
      [23, 27, 19, 37],
      [27, 47, 16, 53, 20, 57],
      [43, 29, 50, 22],
    ),
  );
  add(
    'tread',
    'Treadmill|treadmill run|treadmill walking|incline walking|incline walk|treadmill jogging',
    figure(
      [37, 9, 34, 20, 29, 34],
      [40, 39, 46, 50, 50, 50],
      [24, 30, 15, 30],
      [23, 43, 11, 40, 8, 35],
      [42, 31, 51, 25],
      steel('M6 56H58L56 19H48', 4),
    ),
  );
  add(
    'stairs',
    'Stair climber|stairmaster|stairs|stair stepper|stair climbing|stair machine',
    figure(
      [37, 9, 32, 19, 26, 35],
      [41, 34, 41, 44, 46, 44],
      [25, 27, 14, 29],
      [23, 45, 14, 52, 19, 52],
      [42, 24, 50, 15],
      steel('M6 58H29V49H52V38H60'),
    ),
  );
  add(
    'jacks',
    'Jumping jacks|star jumps|jumping jack|side straddle hops',
    facing([15, 16, 7, 6], '', '', [19, 44, 10, 55, 5, 55], [32, 11, 22, 36]),
  );
  add('seal', 'Seal jacks|step jacks|half jacks', facing([17, 20, 5, 21], '', '', [19, 46, 12, 56, 7, 56]));
  add(
    'highKnees',
    'High knees|running in place|marching in place|knees up',
    figure(
      [31, 9, 32, 20, 33, 37],
      [16, 28, 15, 43, 10, 43],
      [19, 24, 14, 12],
      [34, 47, 35, 56, 30, 56],
      [46, 28, 54, 22],
    ),
  );
  add(
    'butt',
    'Butt kicks|heel kicks|butt kickers',
    figure(
      [26, 8, 28, 19, 31, 36],
      [37, 46, 51, 34, 55, 40],
      [40, 28, 49, 34],
      [29, 45, 27, 55, 21, 55],
      [16, 29, 10, 20],
    ),
  );
  add(
    'rope',
    'Jump rope|skipping rope|rope skipping|double unders|skipping|jumping rope',
    facing([19, 27, 11, 34], cord('M10 34C-8 -7 72 -7 54 34'), accent('M24 58H39'), [27, 42, 23, 48, 20, 45]),
  );
  add(
    'burpee',
    'Burpees|half burpees|squat thrusts|sprawls',
    figure(
      [12, 24, 23, 26, 39, 23],
      [24, 41, 44, 49, 39, 54],
      [17, 38, 13, 52, 7, 52],
      [51, 34, 58, 46, 55, 51],
      [27, 41, 25, 52],
      accent('M32 15V4M26 9L32 4L38 9'),
    ),
  );
  const wheels =
    disk(15, 47, 12, ink) +
    disk(49, 47, 12, ink) +
    disk(15, 47, 9, '#27282d') +
    disk(49, 47, 9, '#27282d') +
    steel('M15 47L24 30L31 47H15M31 47L43 30H24M49 47L41 23H46', 2.4);
  const pedaling = [44, 36, 34, 50, 40, 50];
  add(
    'bike',
    'Cycling|bike|biking|bicycle|bike ride|mountain biking|road cycling',
    figure([40, 9, 34, 17, 24, 29], pedaling, [37, 27, 45, 23], [26, 41, 29, 43, 34, 43], null, wheels),
  );
  add(
    'spin',
    'Stationary bike|exercise bike|spin bike|spinning|indoor cycling|air bike|assault bike|peloton',
    figure(
      [34, 9, 29, 18, 24, 32],
      pedaling,
      [39, 23, 48, 19],
      [21, 42, 31, 44, 35, 44],
      null,
      steel('M12 58H56M20 57L25 30H16M42 58L50 19H43') + plate(39, 46, 10),
    ),
  );
  add(
    'rowing',
    'Rowing|rowing machine|indoor rowing|ergometer|row erg|rowing erg',
    figure(
      [49, 13, 44, 24, 33, 42],
      [19, 33, 11, 49, 8, 44],
      [48, 30, 33, 31],
      null,
      null,
      steel('M5 54H58M30 49H41') + plate(11, 32, 8) + cord('M11 31H32'),
    ),
  );
  add(
    'elliptical',
    'Elliptical|cross trainer|elliptical trainer',
    figure(
      [34, 8, 31, 19, 28, 34],
      [38, 41, 40, 51, 44, 51],
      [43, 25, 50, 16],
      [23, 46, 17, 51, 22, 51],
      null,
      steel('M8 56H51M42 55L53 9M14 52L30 13') + plate(12, 48),
    ),
  );
  const waves = cord('M4 42q7 -6 14 0t14 0t14 0t14 0M9 51q6 -5 12 0t12 0t12 0');
  add(
    'swim',
    'Swimming|swim|freestyle|front crawl|swimming laps|backstroke|breaststroke',
    figure(
      [49, 27, 39, 31, 23, 35],
      [14, 36, 6, 31, 5, 35],
      [26, 13, 42, 11],
      null,
      [50, 36, 59, 31],
      '',
      waves,
    ),
  );
  add(
    'battle',
    'Battle ropes|rope waves|battling ropes',
    figure(
      [38, 11, 44, 21, 48, 36],
      [33, 41, 28, 55, 22, 55],
      [36, 31, 24, 29],
      [46, 43, 55, 55, 59, 55],
      [38, 26, 27, 40],
      steel('M5 47Q12 48 14 34T24 29M5 55Q16 57 18 45T27 40', 3),
    ),
  );
  add(
    'boxing',
    'Boxing|shadow boxing|shadowboxing|punches|jab cross|kickboxing',
    figure(
      [35, 10, 35, 21, 34, 36],
      [21, 43, 16, 55, 11, 55],
      [22, 19, 8, 19],
      rear,
      [43, 27, 45, 14],
      '',
      disk(8, 19, 6, orange) + disk(44, 14, 6, orange),
    ),
  );
  add(
    'punchBag',
    'Heavy bag|punching bag|bag work',
    figure(
      [43, 12, 41, 23, 42, 36],
      [32, 45, 27, 56, 22, 56],
      [27, 25, 16, 21],
      [48, 46, 55, 56, 59, 56],
      [50, 25, 37, 19],
      cord('M9 2V12') + steel('M9 15V41', 12),
      disk(20, 20, 6, orange),
    ),
  );
  add(
    'kick',
    'Front kicks|high kicks|karate kicks|roundhouse kick',
    figure(
      [47, 12, 41, 22, 31, 37],
      [22, 21, 6, 16, 8, 10],
      [50, 28, 57, 18],
      [32, 46, 35, 57, 29, 57],
      [28, 25, 24, 14],
    ),
  );
  add(
    'dance',
    'Dancing|dance|zumba|aerobics|dance cardio',
    figure(
      [37, 10, 31, 19, 34, 36],
      [19, 34, 21, 45, 25, 47],
      [46, 24, 55, 17],
      [36, 46, 41, 56, 45, 56],
      [20, 14, 13, 5],
    ),
  );
  group('Sports', 'cardio');
  add(
    'basket',
    'Basketball|shooting hoops|basketball drills',
    figure(
      [26, 13, 28, 25, 30, 39],
      [40, 43, 42, 55, 47, 55],
      [38, 23, 45, 11],
      [24, 49, 13, 47, 14, 41],
      [26, 14, 37, 8],
      '',
      ball(47, 8, 8),
    ),
  );
  add(
    'soccer',
    'Soccer|football|football drills|soccer practice',
    figure(
      [23, 9, 26, 20, 34, 35],
      [44, 42, 54, 39, 57, 34],
      [15, 24, 6, 21],
      [25, 45, 22, 56, 28, 56],
      [39, 19, 48, 13],
      '',
      disk(54, 51, 7, white) + disk(54, 51, 2.2, ink),
    ),
  );
  add(
    'tennis',
    'Tennis|badminton|pickleball|racquetball|squash',
    figure(
      [24, 10, 29, 21, 30, 36],
      [43, 40, 52, 54, 57, 54],
      [39, 23, 48, 28],
      [22, 47, 12, 56, 7, 56],
      [18, 30, 9, 27],
      steel('M48 28L52 12') + disk(53, 10, 7, '#e4b15a'),
      sport(8, 16),
    ),
  );
  add(
    'climb',
    'Rock climbing|climbing|bouldering|wall climbing',
    figure(
      [32, 16, 31, 26, 32, 39],
      [17, 35, 16, 47, 11, 47],
      [21, 16, 14, 8],
      [40, 46, 45, 56, 50, 56],
      [42, 25, 52, 15],
      sport(13, 6) + sport(53, 13) + sport(11, 51) + sport(49, 59),
    ),
  );
  add(
    'ski',
    'Skiing|cross country skiing|ski erg|skierg',
    figure(
      [40, 10, 33, 18, 23, 32],
      [39, 40, 31, 54, 39, 54],
      [25, 28, 14, 30],
      [34, 40, 21, 50, 26, 50],
      [45, 26, 52, 21],
      cord('M14 26L6 54M53 19L44 51') + steel('M7 58H52L58 54'),
    ),
  );
  add(
    'paddle',
    'Kayaking|canoeing|paddling|paddle boarding',
    figure(
      [28, 14, 30, 25, 33, 43],
      [45, 37, 56, 46, 57, 42],
      [20, 34, 17, 25],
      null,
      [43, 26, 44, 39],
      steel('M6 41L16 52H51L60 43', 5),
      steel('M7 18L55 46', 2) + steel('M48 42L55 46', 6),
    ),
  );

  group('Mobility', 'other', 'Mobility');
  add(
    'stretch',
    'Stretching|stretch|full body stretch|warm up|cool down',
    facing([15, 11, 8, 5], '', '', [28, 47, 28, 56, 23, 56], [32, 13, 23, 38]),
  );
  add(
    'quadStretch',
    'Quad stretch|standing quad stretch|quadriceps stretch',
    figure([26, 9, 29, 20, 31, 36], tall, [40, 30, 48, 35], [35, 47, 48, 34, 53, 39], [18, 26, 8, 21]),
  );
  add(
    'hamStretch',
    'Hamstring stretch|seated forward bend|seated toe touch|seated forward fold',
    floorPose([24, 49, 10, 49, 10, 42], [15, 38, 9, 45], null, null, [13, 26, 24, 31, 41, 48]),
  );
  add(
    'calfStretch',
    'Calf stretch|wall calf stretch',
    figure(
      [20, 11, 26, 20, 34, 36],
      [19, 39, 20, 54, 14, 54],
      [15, 20, 5, 17],
      [46, 45, 55, 55, 49, 55],
      null,
      steel('M5 6V56'),
    ),
  );
  add(
    'hipStretch',
    'Hip flexor stretch|kneeling lunge stretch|low lunge|lizard pose',
    figure(
      [27, 12, 28, 24, 29, 39],
      lungeFront,
      [21, 14, 22, 5],
      [45, 53, 57, 52, 57, 47],
      [35, 15, 35, 5],
      mat,
    ),
  );
  add(
    'butterfly',
    'Butterfly stretch|bound angle pose',
    facing([23, 35, 30, 49], mat, '', [10, 41, 26, 51, 31, 50], [32, 14, 25, 42]),
  );
  add(
    'shoulderStretch',
    'Shoulder stretch|cross body stretch|cross arm stretch',
    facing([34, 26, 51, 21], '', limb('M39 27L42 17', 5, white), wide, [32, 9, 20, 36], [43, 32, 39, 27]),
  );
  add(
    'triStretch',
    'Tricep stretch|triceps stretch|overhead stretch',
    facing([23, 4, 33, 19], '', '', [27, 46, 27, 56, 22, 56], [32, 14, 25, 39], [46, 11, 24, 5]),
  );
  add(
    'circles',
    'Arm circles|shoulder rolls|arm swings|shoulder mobility',
    facing(
      [16, 20, 9, 20],
      cord('M7 11C-2 18 3 30 12 30M56 29C66 21 60 11 51 11'),
      accent('M9 7L7 12L12 14M57 33L57 28L52 28'),
    ),
  );
  add(
    'legSwing',
    'Leg swings|dynamic leg swings',
    figure(
      stand,
      [38, 38, 53, 25, 58, 28],
      [17, 28, 9, 19],
      tall,
      [41, 26, 48, 17],
      accent('M45 52Q55 48 56 37M51 42L56 37L59 43'),
    ),
  );
  add(
    'spinal',
    'Spinal twist|seated spinal twist|seated spinal rotation',
    figure(
      [41, 13, 38, 23, 38, 46],
      [24, 28, 15, 51, 10, 51],
      [43, 36, 54, 50],
      [22, 47, 32, 52, 36, 52],
      [25, 26, 18, 33],
      mat,
    ),
  );
  add(
    'figureFour',
    'Figure four stretch|figure 4 stretch|piriformis stretch',
    floorPose(
      [22, 22, 9, 30, 12, 34],
      [40, 33, 29, 25],
      [37, 28, 21, 21, 17, 24],
      null,
      [55, 44, 44, 47, 29, 47],
    ),
  );
  add(
    'roll',
    'Foam rolling|foam roller|foam roll',
    figure(
      [48, 16, 42, 25, 32, 42],
      [20, 44, 6, 40, 5, 34],
      [53, 38, 55, 52, 60, 52],
      null,
      null,
      mat,
      plate(26, 49, 8),
    ),
  );
  add(
    'hangStretch',
    'Forward fold|standing forward bend|standing toe touch',
    figure([15, 34, 22, 26, 38, 22], [37, 37, 35, 54, 29, 54], [22, 39, 24, 54], null, null, mat),
  );
  group('Yoga', 'other', 'Yoga');
  add(
    'yoga',
    'Yoga|meditation|lotus pose|easy pose|breathing|breathing exercises',
    facing([18, 38, 11, 44], mat, '', [14, 47, 36, 50, 41, 46], [32, 12, 24, 43]),
  );
  add(
    'dog',
    'Downward dog|downward facing dog|down dog',
    figure([21, 35, 22, 26, 36, 13], [46, 31, 53, 52, 47, 52], [14, 38, 8, 52, 4, 52], null, null, mat),
  );
  add(
    'cobra',
    'Cobra pose|upward dog|upward facing dog|back stretch|cobra stretch',
    figure([15, 13, 19, 24, 27, 42], [43, 48, 56, 51, 60, 49], [16, 39, 15, 52, 9, 52], null, null, mat),
  );
  add(
    'child',
    'Child’s pose|childs pose|child pose|prayer stretch',
    figure([14, 42, 23, 35, 43, 38], [31, 48, 51, 51, 58, 51], [14, 47, 5, 51], null, null, mat),
  );
  add(
    'cat',
    'Cat cow|cat stretch|cat pose|cat and cow',
    figure(
      [14, 33, 21, 25, 42, 27],
      [41, 50, 54, 50, 56, 46],
      [18, 37, 17, 51, 11, 51],
      null,
      null,
      mat,
      vest('M21 25Q32 14 42 27', 10),
    ),
  );
  add(
    'tree',
    'Tree pose|single leg balance|balance pose',
    facing(
      [17, 32, 31, 22],
      mat,
      '',
      [12, 36, 29, 43, 29, 39],
      [32, 8, 19, 34],
      [47, 32, 33, 22],
      [32, 43, 32, 52, 38, 52],
    ),
  );
  add(
    'warrior',
    'Warrior II|warrior 2|warrior pose|warrior two',
    facing(
      [17, 23, 5, 23],
      mat,
      '',
      [12, 37, 12, 52, 6, 52],
      [29, 12, 23, 39],
      [47, 23, 59, 23],
      [46, 44, 55, 52, 60, 52],
    ),
  );
  add(
    'warriorOne',
    'Warrior I|warrior 1|warrior one',
    figure(
      [25, 14, 28, 25, 29, 40],
      [12, 39, 12, 52, 6, 52],
      [18, 14, 15, 5],
      [43, 46, 55, 52, 59, 52],
      [36, 14, 38, 5],
      mat,
    ),
  );
  add(
    'warriorThree',
    'Warrior III|warrior 3|warrior three',
    figure(
      [14, 22, 22, 29, 37, 29],
      [37, 41, 37, 52, 31, 52],
      [12, 32, 4, 31],
      [48, 29, 59, 29, 59, 24],
      null,
      mat,
    ),
  );
  add(
    'triangle',
    'Triangle pose|triangle stretch|windmills',
    figure(
      [12, 21, 19, 29, 37, 35],
      [23, 43, 13, 52, 7, 52],
      [16, 40, 14, 51],
      [48, 43, 55, 52, 60, 52],
      [21, 17, 22, 5],
      mat,
    ),
  );
  add(
    'pigeon',
    'Pigeon pose|pigeon stretch|half pigeon',
    figure(
      [18, 14, 25, 26, 32, 44],
      [14, 47, 27, 52, 33, 52],
      [18, 38, 10, 52],
      [45, 48, 55, 52, 60, 52],
      null,
      mat,
    ),
  );
  add(
    'chair',
    'Chair pose|yoga squat',
    figure([26, 14, 32, 24, 41, 39], [22, 37, 30, 52, 24, 52], [19, 17, 8, 7], null, null, mat),
  );
  add(
    'bridgePose',
    'Wheel pose|full bridge|backbend',
    figure([10, 38, 17, 29, 34, 24], [48, 30, 54, 52, 49, 52], [6, 31, 6, 51, 12, 51], null, null, mat),
  );
  add(
    'bow',
    'Bow pose|locust pose',
    figure([12, 23, 18, 34, 31, 46], [49, 38, 41, 20, 46, 17], [32, 27, 42, 21], null, null, mat),
  );
  add('corpse', 'Corpse pose|savasana|rest|recovery', floorPose([16, 47, 5, 47, 5, 40], [39, 50, 24, 51]));
  const neutral = facing([20, 28, 25, 35], '', '', [26, 45, 25, 56, 20, 56]);
  function draw(id) {
    return `<svg viewBox="-3 -3 70 70" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${art[id] || neutral}</svg>`;
  }
  return Object.assign(draw, { items, has: (id) => Object.hasOwn(art, id) });
})();
