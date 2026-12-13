/* Geometry strand: 13 modules. Each gen() returns { html, answer, dp, tip }. A few questions carry a sharp SVG diagram drawn by code. */
(function (root) {
  'use strict';
  const I = root.ITEMS, { ri, pick, round, fmt, gcd, fracAns } = I, R = I.R;
  const SK = (id, level, name, gen) => ({ id, level, name, gen });
  const M = I.MODULES;
  const nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(lo, hi); return v; };
  const par = n => n < 0 ? '(' + fmt(n) + ')' : fmt(n);
  const PI = Math.PI, rad = d => d * PI / 180, deg = r => r * 180 / PI;
  const NTS = '<small>Not drawn to scale.</small>';
  const S = I.S;   // guided step builders, in items.js
  // A step answer worked from a value rounded to 4 decimal places must round the same way as the exact one: skip draws that sit near a rounding edge.
  const ok1 = v => Math.abs(Math.abs(v * 10) % 1 - 0.5) > 0.1;
  const r4 = v => round(v, 4);

  /* ---------- diagrams: plain lines and text, coloured by the page ---------- */
  const T = (x, y, s, a) => `<text x="${x}" y="${y}"${a ? ` text-anchor="${a}"` : ''}>${s}</text>`;
  const svg = (w, h, body, label) => `<svg class="dg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${body}</svg>`;
  // A triangle with a label inside each corner.
  function triAngles(a, b, c) {
    const P = [[30, 150], [270, 150], [110, 30]];
    return svg(300, 170, `<polygon points="${P.map(p => p.join(',')).join(' ')}"/>` + T(62, 141, a) + T(238, 141, b, 'end') + T(112, 62, c, 'middle'), 'Triangle with its three angles labelled');
  }
  // Two parallel lines cut by a transversal; labels in corner positions TL, TR, BL, BR at the top (0) or bottom (1) crossing.
  function parallel(marks) {
    const X = [[150, 55], [190, 135]], off = { TL: [-34, -10], TR: [30, -10], BL: [-30, 26], BR: [36, 26] };
    let body = '<line x1="20" y1="55" x2="300" y2="55"/><line x1="20" y1="135" x2="300" y2="135"/><line x1="122" y1="0" x2="218" y2="190"/>' +
      '<polyline class="thin" points="60,49 68,55 60,61"/><polyline class="thin" points="60,129 68,135 60,141"/>';
    for (const m of marks) { const [cx, cy] = X[m.at], [dx, dy] = off[m.pos]; body += T(cx + dx, cy + dy, m.text, 'middle'); }
    return svg(320, 190, body, 'Two parallel lines crossed by a third line');
  }
  // A right-angled triangle: right angle bottom left, angle θ at the bottom right; labels for base, height, hypotenuse and angle.
  function rightTri(L) {
    const body = '<polygon points="80,160 300,160 80,40"/><polyline class="thin" points="80,146 94,146 94,160"/>' +
      (L.base ? T(190, 182, L.base, 'middle') : '') + (L.height ? T(70, 106, L.height, 'end') : '') + (L.hyp ? T(200, 92, L.hyp, 'start') : '') + (L.ang ? T(255, 156, L.ang, 'end') : '');
    return svg(330, 190, body, 'Right-angled triangle');
  }
  // A general triangle with side labels a, b, c (opposite A, B, C) and an angle label at C.
  function triSides(L) {
    const body = '<polygon points="30,160 290,160 120,30"/>' + T(22, 168, 'A', 'end') + T(298, 168, 'B') + T(120, 22, 'C', 'middle') +
      (L.c ? T(160, 182, L.c, 'middle') : '') + (L.b ? T(62, 92, L.b, 'end') : '') + (L.a ? T(214, 92, L.a) : '') +
      (L.A ? T(64, 152, L.A) : '') + (L.B ? T(250, 152, L.B, 'end') : '') + (L.C ? T(124, 80, L.C, 'middle') : '');
    return svg(320, 190, body, 'Triangle ABC');
  }

  M['g-units'] = [
    SK('length', 'S7', 'Convert units of length, mass and capacity', () => { const [f, t, k] = pick([['m', 'cm', 100], ['cm', 'mm', 10], ['km', 'm', 1000], ['kg', 'g', 1000], ['l', 'ml', 1000]]), x = pick([ri(2, 95) / 10, ri(101, 999) / 100, ri(2, 40)]), up = R.rnd() < 0.5;
      return up ? { html: `Change ${x} ${f} to ${t}.`, answer: round(x * k, 4), dp: 4, tip: `1 ${f} = ${k} ${t}, so multiply by ${k}.` }
        : { html: `Change ${round(x * k, 4)} ${t} to ${f}.`, answer: x, dp: 4, tip: `1 ${f} = ${k} ${t}, so divide by ${k}.` }; }),
    SK('time', 'S7', 'Time', () => { const h = ri(1, 4), m = pick([15, 30, 45, 6, 12, 24, 36, 48]), t = R.rnd() < 0.5;
      return t ? { html: `Write ${h} hours ${m} minutes in hours, as a decimal.`, answer: round(h + m / 60, 2), dp: 2, tip: `${m} minutes is ${m}/60 of an hour.` }
        : { html: `How many minutes are there in ${round(h + m / 60, 2)} hours?`, answer: h * 60 + m, dp: 0, tip: 'Multiply the hours by 60.' }; }),
    SK('area-units', 'S8', 'Area and volume units', () => { const t = pick(['m2', 'cm2', 'cm3']), x = ri(2, 9) + pick([0, 0.5]);
      if (t === 'm2') return { html: `Change ${x} m² to cm².`, answer: x * 10000, dp: 2, tip: '1 m = 100 cm, so 1 m² = 100 × 100 = 10,000 cm².' };
      if (t === 'cm2') return { html: `Change ${x} cm² to mm².`, answer: x * 100, dp: 2, tip: '1 cm = 10 mm, so 1 cm² = 10 × 10 = 100 mm².' };
      return { html: `Change ${x * 1000} cm³ to litres.`, answer: x, dp: 2, tip: '1 litre = 1000 cm³.' }; }),
    SK('speed-units', 'C', 'Compound units: speed', () => { const v = pick([18, 36, 54, 72, 90, 108]), t = R.rnd() < 0.5, s = v / 3.6;
      return t ? { html: `Change ${v} km/h to m/s.`, answer: s, dp: 2, tip: 'Multiply by 1000 for metres, divide by 3600 for seconds: divide by 3.6.', steps: [
          S.num(`In one hour it goes ${v} km. How many metres is that?`, v * 1000, [v * 100, v * 60, v * 3600]),
          S.dec(`There are 3600 seconds in an hour. ${v * 1000} ÷ 3600 =`, s, 2, [v * 1000 / 60, v * 3.6, v / 60])] }
        : { html: `Change ${fmt(s)} m/s to km/h.`, answer: v, dp: 2, tip: 'Multiply by 3.6.', steps: [
          S.num(`In one hour (3600 seconds) it goes ${fmt(s)} × 3600 metres =`, s * 3600, [s * 60, s * 1000, s * 360]),
          S.dec(`Change metres to km: ${fmt(s * 3600)} ÷ 1000 =`, v, 2, [s * 3600 / 100, s * 36, v * 10])] }; }),
    SK('density', 'C', 'Density and pressure', () => { const d = pick([2, 2.5, 7.8, 8, 11.3, 0.9]), v = ri(5, 60), k = pick(['m', 'd', 'v']);
      if (k === 'm') return { html: `A metal has density ${d} g/cm³. Find the mass of ${v} cm³, in grams.`, answer: round(d * v, 2), dp: 2, tip: 'Mass = density × volume.' };
      if (k === 'd') return { html: `A block has mass ${round(d * v, 2)} g and volume ${v} cm³. Find its density in g/cm³.`, answer: d, dp: 2, tip: 'Density = mass ÷ volume.' };
      return { html: `A block of density ${d} g/cm³ has mass ${round(d * v, 2)} g. Find its volume in cm³.`, answer: v, dp: 2, tip: 'Volume = mass ÷ density.' }; })
  ];

  M['g-angles'] = [
    SK('line-point', 'S7', 'Angles on a line and round a point', () => { const t = R.rnd() < 0.5;
      if (t) { const a = ri(20, 150); return { html: `Two angles on a straight line are ${a}° and x°. Find x.`, answer: 180 - a, dp: 0, tip: 'Angles on a straight line add up to 180°.' }; }
      const a = ri(40, 140), b = ri(40, 140); return { html: `Three angles round a point are ${a}°, ${b}° and x°. Find x.`, answer: 360 - a - b, dp: 0, tip: 'Angles round a point add up to 360°.' }; }),
    SK('triangle', 'S7', 'Angles in a triangle', () => { const a = ri(25, 90), b = ri(25, 150 - a);
      return { html: `Find x.<br>${triAngles(a + '°', b + '°', 'x')}${NTS}`, answer: 180 - a - b, dp: 0, tip: 'Angles in a triangle add up to 180°.' }; }),
    SK('isosceles', 'S8', 'Isosceles triangles', () => { const top = ri(10, 80) * 2, t = R.rnd() < 0.5;
      return t ? { html: `An isosceles triangle has one angle of ${top}° between its two equal sides. Find one of the other angles.`, answer: (180 - top) / 2, dp: 1, tip: `The other two angles are equal: (180 − ${top}) ÷ 2.` }
        : { html: `An isosceles triangle has two equal angles of ${(180 - top) / 2}°. Find the third angle.`, answer: top, dp: 1, tip: `180 − 2 × ${(180 - top) / 2}.` }; }),
    SK('parallel', 'S8', 'Angles and parallel lines', () => { const P = ['TL', 'TR', 'BL', 'BR'], cls = p => (p === 'TL' || p === 'BR') ? 0 : 1;
      // TL and BR are one size, TR and BL the other, at both crossings.
      // In the drawing TL and BR are the acute angles, so the given size matches how it looks.
      const p1 = pick(P), p2 = pick(P), same = cls(p1) === cls(p2), a = cls(p1) === 0 ? ri(35, 80) : ri(100, 145);
      return { html: `The two horizontal lines are parallel. Find x.<br>${parallel([{ at: 0, pos: p1, text: a + '°' }, { at: 1, pos: p2, text: 'x' }])}${NTS}`, answer: same ? a : 180 - a, dp: 0, tip: same ? (p1 === p2 ? 'These are corresponding angles, so they are equal.' : 'These angles are equal: use corresponding, alternate or vertically opposite angles.') : 'These two angles add up to 180°: use corresponding angles, then angles on a straight line.' }; }),
    SK('polygon-sum', 'S9', 'Interior angles of polygons', () => { const n = ri(5, 12), t = R.rnd() < 0.5, e = 360 / n;
      return t ? { html: `Find the sum of the interior angles of a polygon with ${n} sides.`, answer: (n - 2) * 180, dp: 0, tip: `Sum = (n − 2) × 180 = (${n} − 2) × 180.`, steps: [
          S.num(`A polygon with ${n} sides splits into how many triangles from one corner?`, n - 2, [n, n - 1, n - 3]),
          S.num(`Each triangle holds 180°. ${n - 2} × 180 =`, (n - 2) * 180, [n * 180, (n - 1) * 180, (n - 2) * 360])] }
        : { html: `Find one interior angle of a regular polygon with ${n} sides${360 % n ? ', to 1 decimal place' : ''}.`, answer: round(180 - e, 1), dp: 1, tip: `Each exterior angle is 360 ÷ ${n}. Interior = 180 − exterior.`, steps: [
          S.dec(`Exterior angle = 360 ÷ ${n}${360 % n ? ', to 1 decimal place' : ''} =`, e, 1, [180 / n, 360 - n, (n - 2) * 180]),
          S.dec(`Interior angle = 180 − ${fmt(round(e, 1))} =`, 180 - e, 1, [e, 360 - e, 180 + e])] }; }),
    SK('exterior', 'C', 'Exterior angles', () => { const n = pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]), t = R.rnd() < 0.5, e = 360 / n;
      return t ? { html: `A regular polygon has exterior angles of ${e}°. How many sides does it have?`, answer: n, dp: 0, tip: `Exterior angles add up to 360°, so 360 ÷ ${e}.` }
        : { html: `A regular polygon has interior angles of ${180 - e}°. How many sides does it have?`, answer: n, dp: 0, tip: `The exterior angle is 180 − ${180 - e} = ${e}°. Then 360 ÷ ${e}.`, steps: [
          S.num(`Exterior angle = 180 − ${180 - e} =`, e, [360 - (180 - e), 180 + e, e + 10]),
          S.num(`The exterior angles add up to 360°. Number of sides = 360 ÷ ${e} =`, n, [180 / e, n + 2, n - 2])] }; }),
    SK('algebra-angles', 'E', 'Angle problems with algebra', () => { const x = ri(10, 30), a = ri(2, 4), b = ri(1, 3), c = 180 - (a + b) * x; if (c < 15) return null; const bx = (b > 1 ? b : '') + 'x';
      return { html: `The angles of a triangle are ${a}x°, ${bx}° and ${c}°. Find x.`, answer: x, dp: 0, tip: `${a}x + ${bx} + ${c} = 180, so ${a + b}x = ${180 - c}.`, steps: [
        S.eq(`Collect the x terms. The angles add up to 180°, so`, `${a + b}x + ${c} = 180`, [`${a * b}x + ${c} = 180`, `${a + b}x = 180`, `${a + b}x + ${c} = 360`]),
        S.eq(`Subtract ${c} from both sides.`, `${a + b}x = ${180 - c}`, [`${a + b}x = ${180 + c}`, `${a + b}x = ${360 - c}`]),
        S.num(`x = ${180 - c} ÷ ${a + b} =`, x, [(180 - c) * (a + b), 180 - c - (a + b), x + 1])] }; })
  ];

  M['g-shapes'] = [
    SK('symmetry', 'S7', 'Line and rotational symmetry', () => { const [n, s] = pick([[3, 'an equilateral triangle'], [4, 'a square'], [5, 'a regular pentagon'], [6, 'a regular hexagon'], [8, 'a regular octagon'], [2, 'a rectangle'], [2, 'a rhombus'], [0, 'a parallelogram']]), t = R.rnd() < 0.5;
      if (t) return { html: `How many lines of symmetry does ${s} have?`, answer: n, dp: 0, tip: 'Picture folding the shape so both halves match exactly.' };
      return { html: `What is the order of rotational symmetry of ${s}?`, answer: n || 2, dp: 0, tip: 'Count how many times it looks the same in one full turn.' }; }),
    SK('quad-angles', 'S7', 'Angles in quadrilaterals', () => { const a = ri(50, 130), b = ri(50, 130), c = ri(50, 130); if (a + b + c >= 330) return null;
      return { html: `A quadrilateral has angles ${a}°, ${b}°, ${c}° and x°. Find x.`, answer: 360 - a - b - c, dp: 0, tip: 'Angles in a quadrilateral add up to 360°.' }; }),
    SK('solids', 'S8', 'Faces, edges and vertices', () => { const n = ri(3, 8), t = pick(['prism', 'pyramid']), k = pick(['faces', 'edges', 'vertices']);
      const v = t === 'prism' ? { faces: n + 2, edges: 3 * n, vertices: 2 * n } : { faces: n + 1, edges: 2 * n, vertices: n + 1 };
      const base = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon' }[n];
      return { html: `How many ${k} does a ${base}-based ${t} have?`, answer: v[k], dp: 0, tip: t === 'prism' ? `A prism has two ${base} ends joined by ${n} rectangles.` : `A pyramid has a ${base} base and ${n} triangles meeting at the top.` }; }),
    SK('properties', 'S9', 'Properties of quadrilaterals', () => { const [q, a] = pick([['How many pairs of parallel sides does a trapezium have?', 1], ['How many pairs of parallel sides does a parallelogram have?', 2], ['How many lines of symmetry does a kite have?', 1], ['How many right angles does a rectangle have?', 4], ['How many pairs of equal sides does a kite have?', 2], ['How many lines of symmetry does an isosceles trapezium have?', 1]]);
      return { html: q, answer: a, dp: 0, tip: 'Picture the shape and check each property in turn.' }; }),
    SK('planes', 'C', 'Planes of symmetry', () => { const [s, n] = pick([['a cuboid with all edges different lengths', 3], ['a cube', 9], ['a square-based pyramid', 4], ['a cylinder', 'many'], ['a triangular prism with an equilateral cross-section', 4]]); if (n === 'many') return null;
      return { html: `How many planes of symmetry does ${s} have?`, answer: n, dp: 0, tip: 'A plane of symmetry cuts the solid into two mirror-image halves.' }; })
  ];

  M['g-constructions'] = [
    SK('map-scale', 'S7', 'Map scales', () => { const s = pick([25000, 50000, 100000, 200000]), cm = ri(2, 15), t = R.rnd() < 0.5;
      return t ? { html: `A map has scale 1 : ${s.toLocaleString('en-GB')}. Two towns are ${cm} cm apart on the map. How far apart are they in real life, in km?`, answer: cm * s / 100000, dp: 2, tip: `${cm} × ${s.toLocaleString('en-GB')} cm, then divide by 100,000 to get km.` }
        : { html: `A map has scale 1 : ${s.toLocaleString('en-GB')}. A road is ${cm * s / 100000} km long. How long is it on the map, in cm?`, answer: cm, dp: 2, tip: `Change ${cm * s / 100000} km to cm (× 100,000), then divide by ${s.toLocaleString('en-GB')}.` }; }),
    SK('scale-drawing', 'S8', 'Scale drawings', () => { const k = pick([20, 50, 100, 200]), cm = ri(3, 12), t = R.rnd() < 0.5;
      return t ? { html: `A plan is drawn with 1 cm to ${k} cm. A wall is ${cm} cm long on the plan. How long is the real wall, in metres?`, answer: cm * k / 100, dp: 2, tip: `${cm} × ${k} cm, then divide by 100 for metres.` }
        : { html: `A plan is drawn with 1 cm to ${k} cm. A real wall is ${cm * k / 100} m long. How long is it on the plan, in cm?`, answer: cm, dp: 2, tip: `Change to cm (× 100), then divide by ${k}.` }; }),
    SK('back-bearing', 'S9', 'Bearings', () => { const b = ri(10, 350);
      return { html: `The bearing of B from A is ${String(b).padStart(3, '0')}°. Find the bearing of A from B.`, answer: (b + 180) % 360, dp: 0, tip: b < 180 ? 'Add 180°.' : 'Take away 180°.' }; }),
    SK('bearing-angle', 'C', 'Bearings from directions', () => { const [s, a] = pick([['north-east', 45], ['south-east', 135], ['south-west', 225], ['north-west', 315], ['east', 90], ['south', 180], ['west', 270]]);
      return { html: `What is the three-figure bearing of ${s}? Type the number of degrees.`, answer: a, dp: 0, tip: 'Measure clockwise from north. East is 090°, south 180°, west 270°.' }; }),
    SK('loci', 'C', 'Loci', () => { const r = ri(2, 9);
      return pick([{ html: `The points exactly ${r} cm from a point P form a circle. What is its diameter, in cm?`, answer: 2 * r, dp: 0, tip: 'The circle has radius ' + r + ' cm.' },
        { html: `How many points are both ${r} cm from A and ${r} cm from B, when A and B are ${r} cm apart?`, answer: 2, dp: 0, tip: 'Draw both circles: they cross at two points.' }]); })
  ];

  M['g-area'] = [
    SK('rect-tri', 'S7', 'Area of rectangles and triangles', () => { const b = ri(3, 20), h = ri(2, 15), t = R.rnd() < 0.5;
      return t ? { html: `Find the area of a rectangle ${b} cm by ${h} cm, in cm².`, answer: b * h, dp: 1, tip: 'Area = length × width.' }
        : { html: `Find the area of a triangle with base ${b} cm and height ${h} cm, in cm².`, answer: b * h / 2, dp: 1, tip: 'Area = ½ × base × height.' }; }),
    SK('perimeter', 'S7', 'Perimeter', () => { const l = ri(4, 25), w = ri(2, 15), t = R.rnd() < 0.5;
      return t ? { html: `Find the perimeter of a rectangle ${l} cm by ${w} cm.`, answer: 2 * (l + w), dp: 0, tip: 'Add all four sides.' }
        : { html: `A rectangle has perimeter ${2 * (l + w)} cm and length ${l} cm. Find its width.`, answer: w, dp: 1, tip: `Half the perimeter is length + width = ${l + w}.` }; }),
    SK('para-trap', 'S8', 'Parallelograms and trapezia', () => { const a = ri(3, 14), b = ri(4, 18), h = ri(2, 12), t = R.rnd() < 0.5;
      return t ? { html: `Find the area of a parallelogram with base ${b} cm and perpendicular height ${h} cm, in cm².`, answer: b * h, dp: 1, tip: 'Area = base × perpendicular height.' }
        : { html: `A trapezium has parallel sides ${a} cm and ${b} cm, ${h} cm apart. Find its area, in cm².`, answer: (a + b) * h / 2, dp: 1, tip: 'Area = ½ × (a + b) × h.' }; }),
    SK('compound', 'S9', 'Compound shapes', () => { const W = ri(8, 16), H = ri(8, 16), w = ri(2, W - 3), h = ri(2, H - 3);
      return { html: `An L-shape is made by cutting a rectangle ${w} cm by ${h} cm from one corner of a rectangle ${W} cm by ${H} cm. Find its area, in cm².`, answer: W * H - w * h, dp: 0, tip: `Big rectangle minus the corner: ${W} × ${H} − ${w} × ${h}.`, steps: [
        S.num(`Area of the big rectangle, ${W} × ${H} =`, W * H, [2 * (W + H), W + H, W * H - 1]),
        S.num(`Area of the corner cut out, ${w} × ${h} =`, w * h, [2 * (w + h), w + h, w * h + 1]),
        S.num(`Area of the L-shape = ${W * H} − ${w * h} =`, W * H - w * h, [W * H + w * h, (W - w) * (H - h), W * H - w * h - 1])] }; }),
    SK('missing', 'C', 'Missing lengths from areas', () => { const b = ri(4, 20), h = ri(3, 16), t = R.rnd() < 0.5;
      return t ? { html: `A triangle has area ${b * h / 2} cm² and base ${b} cm. Find its height, in cm.`, answer: h, dp: 2, tip: 'Height = 2 × area ÷ base.' }
        : { html: `A square has area ${b * b} cm². Find its perimeter, in cm.`, answer: 4 * b, dp: 0, tip: `Each side is √${b * b} = ${b} cm.` }; }),
    SK('half-ab-sin', 'E', 'Area = ½ab sin C', () => { const a = ri(5, 15), b = ri(5, 15), C = ri(25, 150), sC = Math.sin(rad(C)), ans = 0.5 * a * b * sC; if (!ok1(ans)) return null;
      return { html: `Find the area of triangle ABC, in cm², to 1 decimal place.<br>${triSides({ a: a + ' cm', b: b + ' cm', C: C + '°' })}${NTS}`, answer: round(ans, 1), dp: 1, tip: `Area = ½ × ${a} × ${b} × sin ${C}°.`, steps: [
        S.dec(`sin ${C}°, to 4 decimal places =`, sC, 4, [Math.cos(rad(C)), Math.tan(rad(C)), Math.sin(C)]),
        S.dec(`Area = ½ × ${a} × ${b} × ${fmt(r4(sC))}. To 1 decimal place:`, ans, 1, [a * b * sC, 0.5 * a * b, 0.5 * a * b * Math.cos(rad(C))])] }; })
  ];

  M['g-circles'] = [
    SK('circumference', 'S8', 'Circumference', () => { const r = ri(2, 20), d = R.rnd() < 0.5;
      return { html: `Find the circumference of a circle with ${d ? 'diameter ' + 2 * r : 'radius ' + r} cm, to 1 decimal place.`, answer: round(2 * PI * r, 1), dp: 1, tip: d ? 'C = π × diameter.' : 'C = 2 × π × radius.' }; }),
    SK('area', 'S8', 'Area of a circle', () => { const r = ri(2, 20), d = R.rnd() < 0.4, A = PI * r * r;
      return { html: `Find the area of a circle with ${d ? 'diameter ' + 2 * r : 'radius ' + r} cm, in cm² to 1 decimal place.`, answer: round(A, 1), dp: 1, tip: d ? `Halve the diameter first (r = ${r}), then A = πr².` : 'A = π × r².', steps: d ? [
        S.num(`The radius is half the diameter. r = ${2 * r} ÷ 2 =`, r, [2 * r, 4 * r, r + 2]),
        S.dec(`A = π × ${r}². To 1 decimal place, A =`, A, 1, [2 * PI * r, PI * 4 * r * r, PI * r])] : [
        S.num(`${r}² =`, r * r, [2 * r, r + r + 1, r * r + r]),
        S.dec(`A = π × ${r * r}. To 1 decimal place, A =`, A, 1, [2 * PI * r, PI * r, r * r * 3])] }; }),
    SK('reverse', 'S9', 'Radius from circumference or area', () => { const r = ri(3, 15), t = R.rnd() < 0.5, C = round(2 * PI * r, 2), A = round(PI * r * r, 2);
      return t ? { html: `A circle has circumference ${C} cm. Find its radius, to 1 decimal place.`, answer: r, dp: 1, tip: 'r = C ÷ (2π).', steps: [
          S.dec(`C = π × diameter, so diameter = ${C} ÷ π. To 1 decimal place:`, C / PI, 1, [C * PI, C / 2, C / (2 * PI) / 2]),
          S.dec(`Radius = ${fmt(round(C / PI, 1))} ÷ 2 =`, r, 1, [2 * r, r * r, r + 1])] }
        : { html: `A circle has area ${A} cm². Find its radius, to 1 decimal place.`, answer: r, dp: 1, tip: 'r = √(A ÷ π).', steps: [
          S.dec(`A = πr², so r² = ${A} ÷ π. To 1 decimal place:`, A / PI, 1, [A * PI, A / 2, Math.sqrt(A)]),
          S.dec(`r = √${fmt(round(A / PI, 1))} =`, r, 1, [r * r / 2, 2 * r, r + 1])] }; }),
    SK('arc', 'C', 'Arc length and sector area', () => { const r = ri(4, 15), a = pick([30, 40, 45, 60, 72, 80, 90, 120, 135, 150, 240]), t = R.rnd() < 0.5, full = t ? 2 * PI * r : PI * r * r, ans = a / 360 * full;
      if (!ok1(ans)) return null;
      return t ? { html: `A sector has radius ${r} cm and angle ${a}°. Find its arc length, to 1 decimal place.`, answer: round(ans, 1), dp: 1, tip: `Arc = ${a}/360 × 2πr.`, steps: [
          S.dec(`The whole circumference is 2 × π × ${r}. To 2 decimal places:`, full, 2, [PI * r * r, PI * r, 2 * PI * r * r]),
          S.dec(`The sector is ${a}/360 of the circle. Arc = ${a}/360 × ${fmt(round(full, 2))}. To 1 decimal place:`, ans, 1, [full * 360 / a, a / 360 * PI * r * r, full - ans])] }
        : { html: `A sector has radius ${r} cm and angle ${a}°. Find its area, in cm² to 1 decimal place.`, answer: round(ans, 1), dp: 1, tip: `Sector = ${a}/360 × πr².`, steps: [
          S.dec(`The whole circle's area is π × ${r}². To 2 decimal places:`, full, 2, [2 * PI * r, PI * r, PI * 2 * r * 2 * r]),
          S.dec(`The sector is ${a}/360 of the circle. Area = ${a}/360 × ${fmt(round(full, 2))}. To 1 decimal place:`, ans, 1, [full * 360 / a, a / 360 * 2 * PI * r, full - ans])] }; }),
    SK('sector-reverse', 'E', 'Find the angle of a sector', () => { const r = ri(4, 12), a = pick([30, 40, 45, 60, 72, 80, 90, 120, 135, 150]), t = R.rnd() < 0.5;
      const full = t ? 2 * PI * r : PI * r * r, g = round(a / 360 * full, 2), w = t ? 'arc length' : 'area';
      if (round(g / round(full, 2) * 360, 0) !== a) return null;
      return { html: `A sector of radius ${r} cm has ${w} ${g} ${t ? 'cm' : 'cm²'}. Find its angle, to the nearest degree.`, answer: a, dp: 0, tip: t ? 'Angle = arc ÷ (2πr) × 360.' : 'Angle = area ÷ (πr²) × 360.', steps: [
        S.dec(t ? `The whole circumference is 2 × π × ${r}. To 2 decimal places:` : `The whole circle's area is π × ${r}². To 2 decimal places:`, full, 2, t ? [PI * r * r, PI * r, 2 * r] : [2 * PI * r, PI * r, r * r]),
        S.num(`Angle = ${g} ÷ ${fmt(round(full, 2))} × 360. To the nearest degree:`, a, [round(g / round(full, 2) * 180, 0), round(g / round(full, 2) * 100, 0), 360 - a])] }; }),
    SK('perimeter-sector', 'E', 'Perimeter of a sector', () => { const r = ri(4, 12), a = pick([45, 60, 90, 120, 150]), arc = a / 360 * 2 * PI * r, ans = arc + 2 * r;
      if (round(round(arc, 2) + 2 * r, 1) !== round(ans, 1)) return null;
      return { html: `Find the perimeter of a sector with radius ${r} cm and angle ${a}°, to 1 decimal place.`, answer: round(ans, 1), dp: 1, tip: `Arc length plus two radii: ${a}/360 × 2π × ${r} + 2 × ${r}.`, steps: [
        S.dec(`Arc length = ${a}/360 × 2 × π × ${r}. To 2 decimal places:`, arc, 2, [a / 360 * PI * r * r, 2 * PI * r, arc + r]),
        S.dec(`Add the two straight edges: ${fmt(round(arc, 2))} + ${r} + ${r}. To 1 decimal place:`, ans, 1, [arc + r, arc, arc + 4 * r])] }; })
  ];

  M['g-volume'] = [
    SK('cuboid', 'S8', 'Volume of a cuboid', () => { const a = ri(2, 12), b = ri(2, 12), c = ri(2, 12);
      return { html: `Find the volume of a cuboid ${a} cm by ${b} cm by ${c} cm, in cm³.`, answer: a * b * c, dp: 0, tip: 'Volume = length × width × height.' }; }),
    SK('cuboid-sa', 'S8', 'Surface area of a cuboid', () => { const a = ri(2, 10), b = ri(2, 10), c = ri(2, 10), s = a * b + b * c + a * c;
      return { html: `Find the surface area of a cuboid ${a} cm by ${b} cm by ${c} cm, in cm².`, answer: 2 * s, dp: 0, tip: `Three pairs of faces: 2 × (${a}×${b} + ${b}×${c} + ${a}×${c}).`, steps: [
        S.num(`Area of one of each kind of face: ${a}×${b} + ${b}×${c} + ${a}×${c} =`, s, [a * b * c, a + b + c, s + a]),
        S.num(`Each face has a matching one opposite. Total = 2 × ${s} =`, 2 * s, [s, 6 * s, a * b * c])] }; }),
    SK('prism', 'S9', 'Volume of a prism', () => { const b = ri(3, 12), h = ri(2, 10), l = ri(5, 20), x = b * h / 2;
      return { html: `A prism has a triangular cross-section with base ${b} cm and height ${h} cm. It is ${l} cm long. Find its volume, in cm³.`, answer: x * l, dp: 1, tip: `Volume = area of cross-section × length = ½ × ${b} × ${h} × ${l}.`, steps: [
        S.dec(`Area of the triangle = ½ × ${b} × ${h} =`, x, 1, [b * h, b + h, (b + h) / 2]),
        S.dec(`Volume = ${fmt(x)} × ${l} =`, x * l, 1, [b * h * l, x + l, x * l / 2])] }; }),
    SK('cylinder', 'C', 'Cylinders', () => { const r = ri(2, 10), h = ri(3, 20), t = R.rnd() < 0.5;
      if (t) { const V = PI * r * r * h; return { html: `Find the volume of a cylinder with radius ${r} cm and height ${h} cm, in cm³ to 1 decimal place.`, answer: round(V, 1), dp: 1, tip: 'V = πr²h.', steps: [
          S.num(`${r}² × ${h} =`, r * r * h, [2 * r * h, r * h, r * r + h]),
          S.dec(`V = π × ${r * r * h}. To 1 decimal place:`, V, 1, [2 * PI * r * h, PI * r * h, r * r * h * 3])] }; }
      const e = 2 * PI * r * r, c = 2 * PI * r * h; if (round(round(e, 2) + round(c, 2), 1) !== round(e + c, 1)) return null;
      return { html: `Find the total surface area of a closed cylinder with radius ${r} cm and height ${h} cm, in cm² to 1 decimal place.`, answer: round(e + c, 1), dp: 1, tip: 'Two circles plus the curved side: 2πr² + 2πrh.', steps: [
        S.dec(`The two circles: 2 × π × ${r}². To 2 decimal places:`, e, 2, [PI * r * r, 2 * PI * r, 4 * PI * r * r]),
        S.dec(`The curved side: 2 × π × ${r} × ${h}. To 2 decimal places:`, c, 2, [PI * r * h, PI * r * r * h, 2 * PI * h]),
        S.dec(`Total = ${fmt(round(e, 2))} + ${fmt(round(c, 2))}. To 1 decimal place:`, e + c, 1, [e / 2 + c, PI * r * r * h, e + c / 2])] }; }),
    SK('cone-sphere', 'E', 'Cones, pyramids and spheres', () => { const r = ri(2, 10), h = ri(3, 15), t = pick(['cone', 'sphere', 'pyramid', 'sphere-sa']);
      if (t === 'cone') { const V = PI * r * r * h / 3; return { html: `Find the volume of a cone with radius ${r} cm and height ${h} cm, in cm³ to 1 decimal place.`, answer: round(V, 1), dp: 1, tip: 'V = ⅓πr²h.', steps: [
          S.num(`${r}² × ${h} =`, r * r * h, [2 * r * h, r * h, r * r + h]),
          S.dec(`V = ⅓ × π × ${r * r * h}. To 1 decimal place:`, V, 1, [PI * r * r * h, V / 3, r * r * h / 3])] }; }
      if (t === 'sphere') { const V = 4 / 3 * PI * r ** 3; return { html: `Find the volume of a sphere with radius ${r} cm, in cm³ to 1 decimal place.`, answer: round(V, 1), dp: 1, tip: 'V = ⁴⁄₃πr³.', steps: [
          S.num(`${r}³ =`, r ** 3, [3 * r, r * r, r ** 3 + r]),
          S.dec(`V = ⁴⁄₃ × π × ${r ** 3}. To 1 decimal place:`, V, 1, [PI * r ** 3, 4 * PI * r * r, 4 / 3 * PI * r * r])] }; }
      if (t === 'pyramid') return { html: `A pyramid has a square base of side ${r} cm and height ${h} cm. Find its volume, in cm³ to 1 decimal place.`, answer: round(r * r * h / 3, 1), dp: 1, tip: 'V = ⅓ × base area × height.', steps: [
          S.num(`Base area = ${r} × ${r} =`, r * r, [2 * r, 4 * r, r * r + r]),
          S.dec(`V = ⅓ × ${r * r} × ${h}. To 1 decimal place:`, r * r * h / 3, 1, [r * r * h, r * r * h / 2, r * h / 3])] };
      return { html: `Find the surface area of a sphere with radius ${r} cm, in cm² to 1 decimal place.`, answer: round(4 * PI * r * r, 1), dp: 1, tip: 'A = 4πr².', steps: [
          S.num(`${r}² =`, r * r, [2 * r, r ** 3, r * r + r]),
          S.dec(`A = 4 × π × ${r * r}. To 1 decimal place:`, 4 * PI * r * r, 1, [PI * r * r, 2 * PI * r * r, 4 / 3 * PI * r ** 3])] }; }),
    SK('reverse-volume', 'E', 'Work backwards from a volume', () => { const r = ri(2, 9), h = ri(3, 12), V = round(PI * r * r * h, 2);
      return { html: `A cylinder has volume ${V} cm³ and height ${h} cm. Find its radius, to 1 decimal place.`, answer: r, dp: 1, tip: 'r = √(V ÷ (πh)).', steps: [
        S.dec(`V = πr²h, so r² = ${V} ÷ (π × ${h}). To 1 decimal place:`, V / (PI * h), 1, [V / h, V / PI, V / (2 * PI * h)]),
        S.dec(`r = √${r * r} =`, r, 1, [r * r / 2, 2 * r, r + 1])] }; })
  ];

  M['g-pythagoras'] = [
    SK('hyp', 'S9', 'Find the longest side', () => { const [a, b] = pick([[3, 4], [5, 12], [8, 15], [6, 8], [7, 24], [9, 12], [ri(3, 12), ri(3, 12)]]);
      return { html: `Find the length of the longest side, to 1 decimal place.<br>${rightTri({ base: b + ' cm', height: a + ' cm', hyp: 'x' })}${NTS}`, answer: round(Math.hypot(a, b), 1), dp: 1, tip: `x² = ${a}² + ${b}², then square root.`, steps: [
        S.num(`x² = ${a}² + ${b}² =`, a * a + b * b, [(a + b) ** 2, a + b, b * b - a * a]),
        S.dec(`x = √${a * a + b * b}. To 1 decimal place, x =`, Math.hypot(a, b), 1, [(a * a + b * b) / 2, a + b, Math.sqrt(Math.abs(b * b - a * a))])] }; }),
    SK('short', 'S9', 'Find a shorter side', () => { const a = ri(3, 12), c = a + ri(2, 10);
      return { html: `Find x, to 1 decimal place.<br>${rightTri({ base: 'x', height: a + ' cm', hyp: c + ' cm' })}${NTS}`, answer: round(Math.sqrt(c * c - a * a), 1), dp: 1, tip: `x² = ${c}² − ${a}², then square root.`, steps: [
        S.num(`${c} cm is the longest side, so x² = ${c}² − ${a}² =`, c * c - a * a, [c * c + a * a, (c - a) ** 2, c - a]),
        S.dec(`x = √${c * c - a * a}. To 1 decimal place, x =`, Math.sqrt(c * c - a * a), 1, [(c * c - a * a) / 2, Math.hypot(a, c), c - a])] }; }),
    SK('distance', 'C', 'Distance between two points', () => { const x1 = ri(-6, 6), y1 = ri(-6, 6), dx = nz(-8, 8), dy = nz(-8, 8), X = Math.abs(dx), Y = Math.abs(dy);
      return { html: `Find the distance between (${fmt(x1)}, ${fmt(y1)}) and (${fmt(x1 + dx)}, ${fmt(y1 + dy)}), to 1 decimal place.`, answer: round(Math.hypot(dx, dy), 1), dp: 1, tip: `Across ${X}, up or down ${Y}: √(${X}² + ${Y}²).`, steps: [
        S.num('How far across is it?', X, [Math.abs(x1 + dx + x1), X + 1, Y]),
        S.num('How far up or down is it?', Y, [Math.abs(y1 + dy + y1), Y + 1, X]),
        S.num(`${X}² + ${Y}² =`, X * X + Y * Y, [(X + Y) ** 2, X + Y, Math.abs(X * X - Y * Y)]),
        S.dec(`Distance = √${X * X + Y * Y}. To 1 decimal place:`, Math.hypot(dx, dy), 1, [(X * X + Y * Y) / 2, X + Y, Math.sqrt(Math.abs(X * X - Y * Y))])] }; }),
    SK('context', 'C', 'Pythagoras in context', () => { const l = ri(4, 12), d = ri(1, l - 2);
      return { html: `A ${l} m ladder leans against a wall with its foot ${d} m from the wall. How high up the wall does it reach, to 2 decimal places?`, answer: round(Math.sqrt(l * l - d * d), 2), dp: 2, tip: `The ladder is the longest side: √(${l}² − ${d}²).`, steps: [
        S.num(`The ladder is the longest side. Height² = ${l}² − ${d}² =`, l * l - d * d, [l * l + d * d, (l - d) ** 2, l - d]),
        S.dec(`Height = √${l * l - d * d}. To 2 decimal places:`, Math.sqrt(l * l - d * d), 2, [(l * l - d * d) / 2, Math.hypot(l, d), l - d])] }; }),
    SK('3d', 'E', 'Pythagoras in 3D', () => { const a = ri(2, 10), b = ri(2, 10), c = ri(2, 10), s = a * a + b * b + c * c;
      return { html: `Find the length of the space diagonal of a cuboid ${a} cm by ${b} cm by ${c} cm, to 1 decimal place.`, answer: round(Math.sqrt(s), 1), dp: 1, tip: `d = √(${a}² + ${b}² + ${c}²).`, steps: [
        S.num(`d² = ${a}² + ${b}² + ${c}² =`, s, [(a + b + c) ** 2, a + b + c, a * a + b * b]),
        S.dec(`d = √${s}. To 1 decimal place:`, Math.sqrt(s), 1, [s / 2, a + b + c, Math.hypot(a, b)])] }; })
  ];

  M['g-trig'] = [
    SK('find-side', 'C', 'Find a side with SOH CAH TOA', () => { const ang = ri(20, 70), k = pick(['opp-hyp', 'adj-hyp', 'opp-adj']), s = ri(5, 20);
      const fn = k === 'opp-hyp' ? 'sin' : k === 'adj-hyp' ? 'cos' : 'tan', v = Math[fn](rad(ang)), ans = s * v; if (!ok1(ans)) return null;
      const lab = k === 'opp-hyp' ? { hyp: s + ' cm', height: 'x', ang: ang + '°' } : k === 'adj-hyp' ? { hyp: s + ' cm', base: 'x', ang: ang + '°' } : { base: s + ' cm', height: 'x', ang: ang + '°' };
      const why = k === 'opp-hyp' ? `x is opposite the angle and ${s} is the hypotenuse` : k === 'adj-hyp' ? `x is next to the angle and ${s} is the hypotenuse` : `x is opposite, ${s} is adjacent`;
      const other = { sin: 'cos', cos: 'sin', tan: 'sin' }[fn];
      return { html: `Find x, to 1 decimal place.<br>${rightTri(lab)}${NTS}`, answer: round(ans, 1), dp: 1, tip: `${why}: x = ${s} × ${fn} ${ang}°.`, steps: [
        S.dec(`${why}, so use ${fn}. ${fn} ${ang}°, to 4 decimal places =`, v, 4, [Math[other](rad(ang)), Math[fn](ang), 1 / v]),
        S.dec(`x = ${s} × ${fmt(r4(v))}. To 1 decimal place, x =`, ans, 1, [s / v, s * Math[other](rad(ang)), s + v])] }; }),
    SK('find-hyp', 'C', 'Find the hypotenuse', () => { const ang = ri(20, 70), s = ri(4, 18), v = Math.sin(rad(ang)), ans = s / v; if (!ok1(ans)) return null;
      return { html: `Find x, to 1 decimal place.<br>${rightTri({ height: s + ' cm', hyp: 'x', ang: ang + '°' })}${NTS}`, answer: round(ans, 1), dp: 1, tip: `sin ${ang}° = ${s} ÷ x, so x = ${s} ÷ sin ${ang}°.`, steps: [
        S.dec(`${s} is opposite the angle and x is the hypotenuse, so use sin. sin ${ang}°, to 4 decimal places =`, v, 4, [Math.cos(rad(ang)), Math.tan(rad(ang)), 1 / v]),
        S.dec(`x = ${s} ÷ ${fmt(r4(v))}. To 1 decimal place, x =`, ans, 1, [s * v, s / Math.cos(rad(ang)), s + v])] }; }),
    SK('find-angle', 'C', 'Find an angle', () => { const a = ri(3, 12), b = ri(4, 15), k = pick(['tan', 'sin', 'cos']), h = Math.max(a, b) + ri(1, 6);
      const [p, q, lab] = k === 'tan' ? [a, b, { base: b + ' cm', height: a + ' cm', ang: 'θ' }] : k === 'sin' ? [a, h, { hyp: h + ' cm', height: a + ' cm', ang: 'θ' }] : [b, h, { hyp: h + ' cm', base: b + ' cm', ang: 'θ' }];
      const inv = { tan: Math.atan, sin: Math.asin, cos: Math.acos }[k], th = deg(inv(p / q)), th4 = deg(inv(r4(p / q))); if (!ok1(th) || round(th4, 1) !== round(th, 1)) return null;
      return { html: `Find θ, to 1 decimal place.<br>${rightTri(lab)}${NTS}`, answer: round(th, 1), dp: 1, tip: `${k} θ = ${p} ÷ ${q}, so θ = ${k}⁻¹(${p} ÷ ${q}).`, steps: [
        S.dec(`${k} θ = ${p} ÷ ${q}. To 4 decimal places, that is`, p / q, 4, [q / p, p * q, (p + 1) / q]),
        S.dec(`θ = ${k}⁻¹(${fmt(r4(p / q))}). To 1 decimal place, θ =`, th, 1, [90 - th, p / q * 90, th + 1])] }; }),
    SK('elevation', 'C', 'Angles of elevation', () => { const d = ri(10, 60), ang = ri(15, 60), v = Math.tan(rad(ang)), ans = d * v; if (!ok1(ans)) return null;
      return { html: `From ${d} m away, the angle of elevation to the top of a tower is ${ang}°. How tall is the tower, to 1 decimal place?`, answer: round(ans, 1), dp: 1, tip: `Height = ${d} × tan ${ang}°.`, steps: [
        S.dec(`The height is opposite the angle and ${d} m is adjacent, so use tan. tan ${ang}°, to 4 decimal places =`, v, 4, [Math.sin(rad(ang)), Math.cos(rad(ang)), 1 / v]),
        S.dec(`Height = ${d} × ${fmt(r4(v))}. To 1 decimal place:`, ans, 1, [d / v, d * Math.sin(rad(ang)), d + v])] }; }),
    SK('sine-rule', 'E', 'The sine rule', () => { const A = ri(30, 80), B = ri(30, 80), a = ri(5, 15), sA = Math.sin(rad(A)), sB = Math.sin(rad(B)), ans = a * sB / sA; if (!ok1(ans)) return null;
      return { html: `Find side b, to 1 decimal place.<br>${triSides({ a: a + ' cm', b: 'b', A: A + '°', B: B + '°' })}${NTS}`, answer: round(ans, 1), dp: 1, tip: `b ÷ sin ${B}° = ${a} ÷ sin ${A}°.`, steps: [
        S.dec(`sin ${B}°, to 4 decimal places =`, sB, 4, [Math.cos(rad(B)), sA, 1 / sB]),
        S.dec(`sin ${A}°, to 4 decimal places =`, sA, 4, [Math.cos(rad(A)), sB, 1 / sA]),
        S.dec(`b ÷ ${fmt(r4(sB))} = ${a} ÷ ${fmt(r4(sA))}, so b = ${a} × ${fmt(r4(sB))} ÷ ${fmt(r4(sA))}. To 1 decimal place, b =`, ans, 1, [a * sA / sB, a * sB * sA, a / sB])] }; }),
    SK('cosine-side', 'E', 'The cosine rule: a side', () => { const a = ri(5, 15), b = ri(5, 15), C = ri(30, 130), cC = Math.cos(rad(C)), ans = Math.sqrt(a * a + b * b - 2 * a * b * cC);
      const c2 = round(a * a + b * b - 2 * a * b * r4(cC), 2); if (!ok1(ans) || round(Math.sqrt(c2), 1) !== round(ans, 1)) return null;
      return { html: `Find side c, to 1 decimal place.<br>${triSides({ a: a + ' cm', b: b + ' cm', c: 'c', C: C + '°' })}${NTS}`, answer: round(ans, 1), dp: 1, tip: `c² = ${a}² + ${b}² − 2 × ${a} × ${b} × cos ${C}°.`, steps: [
        S.dec(`cos ${C}°, to 4 decimal places =`, cC, 4, [Math.sin(rad(C)), -cC, 1 / cC]),
        S.dec(`c² = ${a}² + ${b}² − 2 × ${a} × ${b} × ${fmt(r4(cC))}. To 2 decimal places, c² =`, c2, 2, [a * a + b * b + 2 * a * b * r4(cC), a * a + b * b, (a * a + b * b) * (1 - r4(cC))]),
        S.dec(`c = √${fmt(c2)}. To 1 decimal place, c =`, Math.sqrt(c2), 1, [c2 / 2, Math.sqrt(a * a + b * b), ans + 1])] }; }),
    SK('cosine-angle', 'E', 'The cosine rule: an angle', () => { const a = ri(5, 12), b = ri(5, 12), c = ri(Math.abs(a - b) + 1, a + b - 1), n = a * a + b * b - c * c, d = 2 * a * b, Cd = deg(Math.acos(n / d)); if (Cd < 25 || Cd > 140) return null;
      return { html: `Find angle C, to 1 decimal place.<br>${triSides({ a: a + ' cm', b: b + ' cm', c: c + ' cm', C: 'C?' })}${NTS}`.replace('>C?<', '>?<'), answer: round(Cd, 1), dp: 1, tip: `cos C = (${a}² + ${b}² − ${c}²) ÷ (2 × ${a} × ${b}).`, steps: [
        S.num(`Top: ${a}² + ${b}² − ${c}² =`, n, [a * a + b * b + c * c, a + b - c, c * c - a * a - b * b]),
        S.num(`Bottom: 2 × ${a} × ${b} =`, d, [a * b, 2 * (a + b), d + 2]),
        S.dec(`cos C = ${fmt(n)} ÷ ${d}, so C = cos⁻¹(${fmt(n)} ÷ ${d}). To 1 decimal place, C =`, Cd, 1, [180 - Cd, 90 - Cd, deg(Math.asin(Math.max(-1, Math.min(1, n / d))))])] }; })
  ];

  M['g-transformations'] = [
    SK('translate', 'S7', 'Translations', () => { const x = ri(-6, 6), y = ri(-6, 6), a = nz(-5, 5), b = nz(-5, 5), ask = pick(['x', 'y']);
      return { html: `The point (${fmt(x)}, ${fmt(y)}) is moved ${Math.abs(a)} ${a > 0 ? 'right' : 'left'} and ${Math.abs(b)} ${b > 0 ? 'up' : 'down'}. Find the new ${ask}-coordinate.`, answer: ask === 'x' ? x + a : y + b, dp: 0, tip: ask === 'x' ? 'Right adds, left takes away.' : 'Up adds, down takes away.' }; }),
    SK('reflect', 'S8', 'Reflections', () => { const x = nz(-7, 7), y = nz(-7, 7), [line, f] = pick([['the x-axis', p => [p[0], -p[1]]], ['the y-axis', p => [-p[0], p[1]]], ['the line y = x', p => [p[1], p[0]]], ['the line y = −x', p => [-p[1], -p[0]]]]), ask = pick([0, 1]);
      const img = f([x, y]);
      return { html: `Reflect (${fmt(x)}, ${fmt(y)}) in ${line}. Find the ${ask ? 'y' : 'x'}-coordinate of the image.`, answer: img[ask], dp: 0, tip: line === 'the x-axis' ? 'x stays the same, y changes sign.' : line === 'the y-axis' ? 'y stays the same, x changes sign.' : line === 'the line y = x' ? 'Swap the coordinates.' : 'Swap the coordinates and change both signs.' }; }),
    SK('rotate', 'S9', 'Rotations about the origin', () => { const x = nz(-7, 7), y = nz(-7, 7), [d, f] = pick([['90° clockwise', p => [p[1], -p[0]]], ['90° anticlockwise', p => [-p[1], p[0]]], ['180°', p => [-p[0], -p[1]]]]), ask = pick([0, 1]);
      return { html: `Rotate (${fmt(x)}, ${fmt(y)}) ${d} about the origin. Find the ${ask ? 'y' : 'x'}-coordinate of the image.`, answer: f([x, y])[ask], dp: 0, tip: d === '180°' ? 'Both coordinates change sign.' : d === '90° clockwise' ? '(x, y) goes to (y, −x).' : '(x, y) goes to (−y, x).' }; }),
    SK('enlarge', 'S9', 'Enlargements', () => { const k = pick([2, 3, 0.5]), x = ri(-4, 4) * 2, y = ri(-4, 4) * 2, ask = pick([0, 1]);
      return { html: `Enlarge (${fmt(x)}, ${fmt(y)}) by scale factor ${k} from the origin. Find the ${ask ? 'y' : 'x'}-coordinate of the image.`, answer: [x, y][ask] * k, dp: 1, tip: `Multiply each coordinate by ${k}.` }; }),
    SK('enlarge-area', 'C', 'Enlargement and area', () => { const k = pick([2, 3, 4, 5, 1.5]), A = ri(3, 20);
      return { html: `A shape of area ${A} cm² is enlarged by scale factor ${k}. Find the new area, in cm².`, answer: A * k * k, dp: 2, tip: `Area is multiplied by the scale factor squared: ${k}² = ${k * k}.` }; }),
    SK('negative-sf', 'E', 'Negative scale factors', () => { const k = pick([-2, -3, -0.5]), x = ri(-4, 4) * 2, y = nz(-4, 4) * 2, ask = pick([0, 1]);
      return { html: `Enlarge (${fmt(x)}, ${fmt(y)}) by scale factor ${fmt(k)} from the origin. Find the ${ask ? 'y' : 'x'}-coordinate of the image.`, answer: [x, y][ask] * k, dp: 1, tip: 'A negative scale factor puts the image on the other side of the centre: multiply each coordinate by ' + fmt(k) + '.' }; })
  ];

  M['g-similarity'] = [
    SK('scale-factor', 'S9', 'Similar shapes: lengths', () => { const k = pick([2, 3, 1.5, 2.5, 4]), a = ri(2, 10), b = ri(2, 12); if (b === a) return null;
      return { html: `Two shapes are similar. A side of ${a} cm on the small shape is ${fmt(a * k)} cm on the large shape. Another side is ${b} cm on the small shape. How long is it on the large shape?`, answer: b * k, dp: 2, tip: `Scale factor = ${fmt(a * k)} ÷ ${a} = ${k}.`, steps: [
        S.dec(`Scale factor = ${fmt(a * k)} ÷ ${a} =`, k, 2, [a * k - a, a / (a * k), k + 1]),
        S.dec(`Large side = ${b} × ${fmt(k)} =`, b * k, 2, [b + k, b / k, b + a * k - a])] }; }),
    SK('reverse-sf', 'C', 'Similar shapes: going smaller', () => { const k = pick([2, 3, 4, 1.5]), a = ri(2, 9), b = ri(2, 12); if (b === a) return null;
      return { html: `Two shapes are similar. A side of ${fmt(a * k)} cm on the large shape is ${a} cm on the small shape. Another side is ${fmt(b * k)} cm on the large shape. How long is it on the small shape?`, answer: b, dp: 2, tip: `Divide by the scale factor, ${k}.`, steps: [
        S.dec(`Scale factor from small to large = ${fmt(a * k)} ÷ ${a} =`, k, 2, [a * k - a, a / (a * k), k + 1]),
        S.dec(`Going smaller, divide: ${fmt(b * k)} ÷ ${fmt(k)} =`, b, 2, [b * k * k, b * k - k, b + 1])] }; }),
    SK('area-factor', 'C', 'Similar shapes: area', () => { const k = pick([2, 3, 4, 5]), A = ri(3, 30);
      return { html: `Two similar shapes have lengths in the ratio 1 : ${k}. The small one has area ${A} cm². Find the area of the large one, in cm².`, answer: A * k * k, dp: 0, tip: `Area scale factor = ${k}² = ${k * k}.`, steps: [
        S.num(`Lengths are multiplied by ${k}, so areas are multiplied by ${k}² =`, k * k, [2 * k, k, k ** 3]),
        S.num(`Large area = ${A} × ${k * k} =`, A * k * k, [A * k, A * k ** 3, A + k * k])] }; }),
    SK('volume-factor', 'E', 'Similar solids: volume', () => { const k = pick([2, 3, 4]), V = ri(5, 40), t = R.rnd() < 0.5;
      return t ? { html: `Two similar solids have lengths in the ratio 1 : ${k}. The small one has volume ${V} cm³. Find the volume of the large one, in cm³.`, answer: V * k ** 3, dp: 0, tip: `Volume scale factor = ${k}³ = ${k ** 3}.`, steps: [
          S.num(`Lengths are multiplied by ${k}, so volumes are multiplied by ${k}³ =`, k ** 3, [3 * k, k * k, k]),
          S.num(`Large volume = ${V} × ${k ** 3} =`, V * k ** 3, [V * k * k, V * k, V + k ** 3])] }
        : { html: `Two similar solids have areas in the ratio 1 : ${k * k}. What is the ratio of their volumes, 1 : ?`, answer: k ** 3, dp: 0, tip: `Length factor = √${k * k} = ${k}. Volume factor = ${k}³.`, steps: [
          S.num(`Areas go up by the length factor squared. Length factor = √${k * k} =`, k, [k * k / 2, k * k, k + 1]),
          S.num(`Volumes go up by the length factor cubed: ${k}³ =`, k ** 3, [k ** 4, 3 * k, k * k * 2])] }; })
  ];

  M['g-circle-theorems'] = [
    SK('centre', 'C', 'Angle at the centre', () => { const a = ri(20, 85), t = R.rnd() < 0.5;
      return t ? { html: `An angle at the circumference is ${a}°. The angle at the centre stands on the same arc. Find it.`, answer: 2 * a, dp: 0, tip: 'The angle at the centre is twice the angle at the circumference.' }
        : { html: `An angle at the centre is ${2 * a}°. Find the angle at the circumference standing on the same arc.`, answer: a, dp: 0, tip: 'The angle at the circumference is half the angle at the centre.' }; }),
    SK('semicircle', 'C', 'Angle in a semicircle', () => { const a = ri(20, 70);
      return { html: `AB is a diameter and C is on the circle. Angle CAB = ${a}°. Find angle CBA.`, answer: 90 - a, dp: 0, tip: 'The angle in a semicircle (at C) is 90°. Then use angles in a triangle.' }; }),
    SK('cyclic', 'C', 'Cyclic quadrilaterals', () => { const a = ri(50, 130);
      return { html: `ABCD is a cyclic quadrilateral. Angle A = ${a}°. Find angle C.`, answer: 180 - a, dp: 0, tip: 'Opposite angles of a cyclic quadrilateral add up to 180°.' }; }),
    SK('tangent', 'C', 'Tangents and radii', () => { const a = ri(20, 70);
      return { html: `A tangent touches a circle at T. O is the centre. A line from O makes an angle of ${a}° with OT and meets the tangent at P. Find angle OPT.`, answer: 90 - a, dp: 0, tip: 'A tangent meets the radius at 90°, so angle OTP = 90°. Then use angles in a triangle.' }; }),
    SK('same-segment', 'C', 'Angles in the same segment', () => { const a = ri(20, 80);
      return { html: `Angles ACB and ADB stand on the same arc AB, with C and D on the same side. Angle ACB = ${a}°. Find angle ADB.`, answer: a, dp: 0, tip: 'Angles in the same segment are equal.' }; }),
    SK('alt-segment', 'E', 'The alternate segment theorem', () => { const a = ri(30, 80);
      return { html: `A tangent at A makes an angle of ${a}° with the chord AB. C is on the circle, in the other segment. Find angle ACB.`, answer: a, dp: 0, tip: 'The angle between a tangent and a chord equals the angle in the alternate segment.' }; }),
    SK('two-tangents', 'E', 'Two tangents from a point', () => { const a = ri(30, 120);
      return { html: `Tangents from P touch a circle, centre O, at A and B. Angle APB = ${a}°. Find angle AOB.`, answer: 180 - a, dp: 0, tip: 'OAPB has two right angles (at A and B), and its angles add up to 360°.' }; })
  ];

  M['g-vectors'] = [
    SK('add', 'C', 'Add and subtract column vectors', () => { const a = [nz(-6, 6), nz(-6, 6)], b = [nz(-6, 6), nz(-6, 6)], k = pick([1, 2, 3]), op = pick(['+', '−']), ask = pick([0, 1]);
      const r = [0, 1].map(i => op === '+' ? k * a[i] + b[i] : k * a[i] - b[i]);
      return { html: `<b>a</b> = (${fmt(a[0])}, ${fmt(a[1])}) and <b>b</b> = (${fmt(b[0])}, ${fmt(b[1])}), written as (x, y). Find the ${ask ? 'y' : 'x'}-part of ${k > 1 ? k : ''}<b>a</b> ${op} <b>b</b>.`, answer: r[ask], dp: 0, tip: `Work on the ${ask ? 'y' : 'x'}-parts only: ${k > 1 ? k + ' × ' : ''}${par(a[ask])} ${op} ${par(b[ask])}.` }; }),
    SK('magnitude', 'C', 'Magnitude of a vector', () => { const [x, y] = pick([[3, 4], [5, 12], [6, 8], [8, 15], [nz(-9, 9), nz(-9, 9)]]);
      return { html: `Find the magnitude of the vector (${fmt(x)}, ${fmt(y)}), to 2 decimal places.`, answer: round(Math.hypot(x, y), 2), dp: 2, tip: `|v| = √(${par(x)}² + ${par(y)}²).` }; }),
    SK('ab', 'C', 'Vector from two points', () => { const A = [ri(-6, 6), ri(-6, 6)], B = [ri(-6, 6), ri(-6, 6)], ask = pick([0, 1]);
      return { html: `A is (${fmt(A[0])}, ${fmt(A[1])}) and B is (${fmt(B[0])}, ${fmt(B[1])}). Find the ${ask ? 'y' : 'x'}-part of the vector AB.`, answer: B[ask] - A[ask], dp: 0, tip: 'AB = B − A, part by part.' }; }),
    SK('midpoint-vec', 'E', 'Position vectors and midpoints', () => { const a = [ri(-8, 8), ri(-8, 8)], b = [ri(-8, 8), ri(-8, 8)], ask = pick([0, 1]);
      return { html: `OA = (${fmt(a[0])}, ${fmt(a[1])}) and OB = (${fmt(b[0])}, ${fmt(b[1])}). M is the midpoint of AB. Find the ${ask ? 'y' : 'x'}-part of OM.`, answer: (a[ask] + b[ask]) / 2, dp: 1, tip: 'OM = ½(OA + OB).' }; }),
    SK('parallel-vec', 'E', 'Parallel vectors', () => { const a = [nz(-5, 5), nz(-5, 5)], k = pick([2, 3, -2, 4]);
      return { html: `The vector (${fmt(k * a[0])}, y) is parallel to (${fmt(a[0])}, ${fmt(a[1])}). Find y.`, answer: k * a[1], dp: 0, tip: `Parallel vectors are multiples of each other. ${fmt(k * a[0])} ÷ ${par(a[0])} = ${fmt(k)}.` }; })
  ];

  const wrap = sk => { const g = sk.gen; sk.gen = () => { for (let i = 0; i < 50; i++) { const q = g(); if (q && Number.isFinite(q.answer)) { q.html = q.html.replace(/(^|[\s(,=>])-(\d)/g, '$1−$2'); q.tip = q.tip.replace(/(^|[\s(,=>])-(\d)/g, '$1−$2'); return q; } } throw new Error('generator ' + sk.id); }; return sk; };
  for (const k of Object.keys(M)) if (/^g-/.test(k)) M[k] = M[k].map(wrap);
  I.timeSteps(/^g-/);
  for (const m of I.CATALOGUE) if (I.MODULES[m.id] && I.MODULES[m.id].length && !m.built) { m.built = true; m.href = 'module.html?m=' + m.id; }
})(typeof window !== 'undefined' ? window : globalThis);
