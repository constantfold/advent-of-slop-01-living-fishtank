const WIDTH = 256;
const HEIGHT = 160;
const INK = '#173f43';

type Paint = string | CanvasGradient;

function paint(
  ctx: CanvasRenderingContext2D,
  shape: Path2D,
  fill: Paint,
  ink = INK,
  width = 1.35,
) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.fill(shape);
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.13;
  ctx.lineWidth = width + 1.8;
  ctx.stroke(shape);
  ctx.globalAlpha = 0.88;
  ctx.lineWidth = width;
  ctx.stroke(shape);
  ctx.restore();
}

function sketch(
  ctx: CanvasRenderingContext2D,
  shape: Path2D,
  color = INK,
  width = 1.05,
  alpha = 0.62,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = alpha;
  ctx.stroke(shape);
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const shape = new Path2D();
  shape.arc(x, y, radius, 0, Math.PI * 2);
  ctx.save();
  ctx.fillStyle = color;
  ctx.fill(shape);
  ctx.restore();
}

function eye(ctx: CanvasRenderingContext2D, x: number, y: number, iris: string, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const white = new Path2D();
  white.ellipse(0, 0, 6.4, 5.8, -0.12, 0, Math.PI * 2);
  paint(ctx, white, '#fff4d7', INK, 1.15);
  dot(ctx, 0.8, 0.1, 3.55, iris);
  dot(ctx, 1.25, 0.35, 2.25, '#142e33');
  dot(ctx, 2.05, -1.45, 1.15, '#ffffff');
  dot(ctx, -0.15, 1.75, 0.55, '#d8f1df');

  const lowerLid = new Path2D();
  lowerLid.moveTo(-4.8, 2.6);
  lowerLid.quadraticCurveTo(-0.8, 6.1, 4.2, 3.25);
  sketch(ctx, lowerLid, INK, 0.65, 0.5);
  ctx.restore();
}

function goldFantail(ctx: CanvasRenderingContext2D) {
  const gold = ctx.createLinearGradient(0, 40, 0, 128);
  gold.addColorStop(0, '#ffe49a');
  gold.addColorStop(0.46, '#efb94f');
  gold.addColorStop(1, '#ce762c');
  const finGold = ctx.createLinearGradient(25, 25, 110, 125);
  finGold.addColorStop(0, 'rgba(255, 222, 132, 0.82)');
  finGold.addColorStop(1, 'rgba(218, 127, 43, 0.9)');

  const tail = new Path2D();
  tail.moveTo(102, 79);
  tail.bezierCurveTo(83, 61, 72, 34, 40, 23);
  tail.bezierCurveTo(29, 19, 23, 25, 28, 36);
  tail.bezierCurveTo(36, 52, 43, 63, 50, 75);
  tail.bezierCurveTo(39, 91, 27, 105, 25, 122);
  tail.bezierCurveTo(24, 132, 33, 135, 43, 129);
  tail.bezierCurveTo(70, 113, 81, 97, 102, 88);
  tail.bezierCurveTo(96, 85, 96, 82, 102, 79);
  tail.closePath();
  paint(ctx, tail, finGold, '#80502d', 1.4);

  const tailRays = new Path2D();
  tailRays.moveTo(96, 81);
  tailRays.bezierCurveTo(74, 61, 57, 39, 34, 29);
  tailRays.moveTo(96, 83);
  tailRays.bezierCurveTo(76, 75, 61, 73, 50, 75);
  tailRays.moveTo(96, 85);
  tailRays.bezierCurveTo(70, 91, 52, 112, 32, 125);
  tailRays.moveTo(77, 66);
  tailRays.bezierCurveTo(62, 53, 50, 44, 38, 40);
  tailRays.moveTo(73, 99);
  tailRays.bezierCurveTo(59, 108, 48, 116, 39, 120);
  sketch(ctx, tailRays, '#9d672f', 1, 0.52);

  const dorsal = new Path2D();
  dorsal.moveTo(108, 58);
  dorsal.bezierCurveTo(113, 38, 132, 22, 161, 28);
  dorsal.bezierCurveTo(151, 36, 158, 46, 178, 53);
  dorsal.bezierCurveTo(150, 49, 130, 52, 108, 58);
  dorsal.closePath();
  paint(ctx, dorsal, finGold, '#80502d', 1.2);

  const ventral = new Path2D();
  ventral.moveTo(124, 111);
  ventral.bezierCurveTo(127, 127, 115, 141, 99, 140);
  ventral.bezierCurveTo(110, 130, 108, 119, 105, 108);
  ventral.closePath();
  paint(ctx, ventral, 'rgba(232, 153, 56, 0.82)', '#80502d', 1.15);

  const body = new Path2D();
  body.moveTo(91, 82);
  body.bezierCurveTo(95, 57, 124, 43, 157, 44);
  body.bezierCurveTo(190, 44, 220, 55, 232, 75);
  body.bezierCurveTo(240, 88, 229, 103, 211, 113);
  body.bezierCurveTo(181, 130, 137, 126, 108, 108);
  body.bezierCurveTo(96, 101, 88, 92, 91, 82);
  body.closePath();
  paint(ctx, body, gold, '#694a31', 1.55);

  const highlight = new Path2D();
  highlight.moveTo(111, 64);
  highlight.bezierCurveTo(134, 50, 169, 49, 195, 58);
  sketch(ctx, highlight, '#fff1b5', 3.1, 0.52);
  const belly = new Path2D();
  belly.moveTo(112, 105);
  belly.bezierCurveTo(139, 119, 177, 121, 202, 109);
  sketch(ctx, belly, '#9f5c2c', 1.05, 0.35);

  const scales = new Path2D();
  scales.moveTo(124, 72);
  scales.quadraticCurveTo(132, 78, 125, 85);
  scales.moveTo(139, 66);
  scales.quadraticCurveTo(148, 74, 140, 82);
  scales.moveTo(153, 78);
  scales.quadraticCurveTo(161, 85, 154, 92);
  scales.moveTo(130, 92);
  scales.quadraticCurveTo(137, 98, 132, 104);
  sketch(ctx, scales, '#9a672f', 0.9, 0.43);

  const pectoral = new Path2D();
  pectoral.moveTo(166, 86);
  pectoral.bezierCurveTo(150, 84, 133, 95, 136, 112);
  pectoral.bezierCurveTo(151, 108, 162, 100, 169, 90);
  pectoral.closePath();
  paint(ctx, pectoral, 'rgba(235, 145, 49, 0.72)', '#83522e', 1.05);
  const finCrease = new Path2D();
  finCrease.moveTo(162, 90);
  finCrease.quadraticCurveTo(150, 98, 141, 106);
  sketch(ctx, finCrease, '#9c622e', 0.8, 0.55);

  const gill = new Path2D();
  gill.moveTo(188, 59);
  gill.bezierCurveTo(177, 72, 178, 94, 191, 106);
  sketch(ctx, gill, '#765037', 1.35, 0.74);
  const gillLight = new Path2D();
  gillLight.moveTo(192, 63);
  gillLight.bezierCurveTo(185, 76, 186, 91, 194, 99);
  sketch(ctx, gillLight, '#ffe6a0', 1, 0.55);

  eye(ctx, 208, 70, '#9a622c');
  const mouth = new Path2D();
  mouth.moveTo(228, 88);
  mouth.quadraticCurveTo(233, 92, 237, 87);
  sketch(ctx, mouth, '#694a31', 1.2, 0.85);
  dot(ctx, 224, 80, 0.85, '#765037');
}

function stripedCoral(ctx: CanvasRenderingContext2D) {
  const coral = ctx.createLinearGradient(0, 42, 0, 124);
  coral.addColorStop(0, '#d78770');
  coral.addColorStop(0.5, '#b75f58');
  coral.addColorStop(1, '#813e49');
  const darkInk = '#3c3542';

  const tail = new Path2D();
  tail.moveTo(75, 75);
  tail.bezierCurveTo(54, 61, 39, 42, 20, 39);
  tail.bezierCurveTo(24, 57, 29, 70, 40, 80);
  tail.bezierCurveTo(28, 91, 24, 107, 20, 122);
  tail.bezierCurveTo(43, 117, 59, 100, 75, 88);
  tail.closePath();
  paint(ctx, tail, '#9d5154', darkInk, 1.45);

  const tailLines = new Path2D();
  tailLines.moveTo(68, 79);
  tailLines.lineTo(27, 46);
  tailLines.moveTo(67, 83);
  tailLines.lineTo(40, 80);
  tailLines.moveTo(68, 87);
  tailLines.lineTo(27, 114);
  sketch(ctx, tailLines, '#e49a7b', 1.05, 0.42);

  const dorsal = new Path2D();
  dorsal.moveTo(75, 59);
  dorsal.bezierCurveTo(82, 42, 88, 27, 96, 31);
  dorsal.lineTo(104, 43);
  dorsal.lineTo(112, 27);
  dorsal.lineTo(121, 42);
  dorsal.lineTo(132, 25);
  dorsal.lineTo(141, 41);
  dorsal.lineTo(153, 29);
  dorsal.lineTo(161, 45);
  dorsal.lineTo(176, 35);
  dorsal.lineTo(184, 55);
  dorsal.closePath();
  paint(ctx, dorsal, '#a85354', darkInk, 1.25);

  const anal = new Path2D();
  anal.moveTo(91, 106);
  anal.lineTo(104, 132);
  anal.lineTo(117, 117);
  anal.lineTo(130, 137);
  anal.lineTo(141, 118);
  anal.lineTo(154, 132);
  anal.lineTo(168, 112);
  anal.closePath();
  paint(ctx, anal, '#91464e', darkInk, 1.2);

  const body = new Path2D();
  body.moveTo(64, 80);
  body.bezierCurveTo(73, 52, 114, 39, 160, 43);
  body.bezierCurveTo(197, 45, 225, 58, 238, 76);
  body.bezierCurveTo(244, 85, 237, 95, 224, 103);
  body.bezierCurveTo(194, 122, 145, 127, 103, 112);
  body.bezierCurveTo(80, 104, 66, 94, 64, 80);
  body.closePath();
  ctx.save();
  ctx.fillStyle = coral;
  ctx.fill(body);
  ctx.clip(body);

  const stripes = new Path2D();
  stripes.moveTo(88, 35);
  stripes.bezierCurveTo(103, 57, 88, 91, 105, 121);
  stripes.lineTo(123, 127);
  stripes.bezierCurveTo(106, 91, 122, 59, 107, 37);
  stripes.closePath();
  stripes.moveTo(130, 34);
  stripes.bezierCurveTo(144, 57, 126, 94, 142, 127);
  stripes.lineTo(160, 126);
  stripes.bezierCurveTo(143, 91, 161, 57, 148, 36);
  stripes.closePath();
  stripes.moveTo(172, 39);
  stripes.bezierCurveTo(184, 59, 165, 91, 179, 119);
  stripes.lineTo(195, 113);
  stripes.bezierCurveTo(181, 85, 199, 64, 188, 44);
  stripes.closePath();
  ctx.fillStyle = 'rgba(65, 48, 61, 0.78)';
  ctx.fill(stripes);

  const stripeEdges = new Path2D();
  stripeEdges.moveTo(108, 42);
  stripeEdges.bezierCurveTo(119, 64, 105, 91, 119, 116);
  stripeEdges.moveTo(149, 43);
  stripeEdges.bezierCurveTo(158, 64, 143, 91, 156, 116);
  stripeEdges.moveTo(188, 50);
  stripeEdges.bezierCurveTo(195, 67, 181, 88, 190, 105);
  sketch(ctx, stripeEdges, '#f1b187', 1.25, 0.44);
  ctx.restore();
  paint(ctx, body, 'rgba(0, 0, 0, 0)', darkInk, 1.55);

  const lateral = new Path2D();
  lateral.moveTo(79, 84);
  lateral.bezierCurveTo(119, 72, 169, 75, 217, 84);
  sketch(ctx, lateral, '#f3b393', 1.1, 0.45);

  const pectoral = new Path2D();
  pectoral.moveTo(176, 85);
  pectoral.bezierCurveTo(158, 82, 143, 94, 146, 109);
  pectoral.bezierCurveTo(161, 106, 173, 98, 180, 89);
  pectoral.closePath();
  paint(ctx, pectoral, 'rgba(222, 130, 103, 0.84)', darkInk, 1.1);
  const finLine = new Path2D();
  finLine.moveTo(172, 89);
  finLine.quadraticCurveTo(160, 98, 151, 103);
  sketch(ctx, finLine, darkInk, 0.85, 0.55);

  const gill = new Path2D();
  gill.moveTo(202, 58);
  gill.bezierCurveTo(190, 72, 191, 94, 204, 105);
  sketch(ctx, gill, darkInk, 1.4, 0.8);
  const brow = new Path2D();
  brow.moveTo(207, 60);
  brow.quadraticCurveTo(215, 56, 222, 62);
  sketch(ctx, brow, '#f2b18e', 1.1, 0.52);

  eye(ctx, 216, 70, '#633b42', 0.95);
  const mouth = new Path2D();
  mouth.moveTo(231, 87);
  mouth.quadraticCurveTo(236, 90, 240, 85);
  sketch(ctx, mouth, darkInk, 1.2, 0.9);
  dot(ctx, 227, 79, 0.8, darkInk);
}

function mintLongfin(ctx: CanvasRenderingContext2D) {
  const mint = ctx.createLinearGradient(0, 50, 0, 116);
  mint.addColorStop(0, '#e2f4d9');
  mint.addColorStop(0.48, '#b8dfc4');
  mint.addColorStop(1, '#72b7a7');
  const mintInk = '#285b58';
  const finMint = 'rgba(176, 222, 198, 0.7)';

  const tail = new Path2D();
  tail.moveTo(85, 74);
  tail.bezierCurveTo(63, 55, 47, 33, 22, 27);
  tail.bezierCurveTo(32, 48, 28, 63, 13, 76);
  tail.bezierCurveTo(30, 82, 39, 94, 26, 116);
  tail.bezierCurveTo(52, 110, 69, 95, 86, 86);
  tail.closePath();
  paint(ctx, tail, finMint, mintInk, 1.25);

  const tailRays = new Path2D();
  tailRays.moveTo(80, 79);
  tailRays.bezierCurveTo(58, 58, 41, 39, 26, 32);
  tailRays.moveTo(79, 82);
  tailRays.bezierCurveTo(55, 75, 36, 75, 18, 76);
  tailRays.moveTo(80, 85);
  tailRays.bezierCurveTo(57, 94, 43, 105, 31, 111);
  tailRays.moveTo(57, 61);
  tailRays.quadraticCurveTo(45, 51, 36, 47);
  sketch(ctx, tailRays, '#4f9485', 0.95, 0.58);

  const dorsal = new Path2D();
  dorsal.moveTo(94, 64);
  dorsal.bezierCurveTo(88, 45, 69, 33, 49, 29);
  dorsal.bezierCurveTo(79, 18, 109, 26, 137, 47);
  dorsal.bezierCurveTo(159, 34, 181, 35, 202, 47);
  dorsal.bezierCurveTo(177, 45, 158, 55, 148, 62);
  dorsal.closePath();
  paint(ctx, dorsal, 'rgba(190, 229, 204, 0.66)', mintInk, 1.15);
  const dorsalRays = new Path2D();
  dorsalRays.moveTo(105, 55);
  dorsalRays.quadraticCurveTo(85, 31, 58, 28);
  dorsalRays.moveTo(128, 52);
  dorsalRays.quadraticCurveTo(112, 33, 91, 28);
  dorsalRays.moveTo(148, 53);
  dorsalRays.quadraticCurveTo(168, 42, 190, 46);
  sketch(ctx, dorsalRays, '#57998a', 0.9, 0.5);

  const ventralBack = new Path2D();
  ventralBack.moveTo(119, 103);
  ventralBack.bezierCurveTo(116, 123, 97, 141, 73, 143);
  ventralBack.bezierCurveTo(90, 130, 94, 116, 89, 107);
  ventralBack.closePath();
  paint(ctx, ventralBack, 'rgba(153, 211, 188, 0.7)', mintInk, 1.1);
  const ventralFront = new Path2D();
  ventralFront.moveTo(151, 108);
  ventralFront.bezierCurveTo(149, 129, 132, 145, 111, 147);
  ventralFront.bezierCurveTo(126, 132, 128, 118, 123, 109);
  ventralFront.closePath();
  paint(ctx, ventralFront, 'rgba(186, 227, 202, 0.74)', mintInk, 1.1);

  const body = new Path2D();
  body.moveTo(76, 80);
  body.bezierCurveTo(90, 59, 126, 51, 165, 53);
  body.bezierCurveTo(199, 54, 225, 63, 238, 77);
  body.bezierCurveTo(245, 84, 237, 94, 225, 100);
  body.bezierCurveTo(197, 114, 154, 116, 116, 107);
  body.bezierCurveTo(93, 102, 78, 92, 76, 80);
  body.closePath();
  paint(ctx, body, mint, mintInk, 1.45);

  const backLight = new Path2D();
  backLight.moveTo(98, 67);
  backLight.bezierCurveTo(132, 54, 178, 57, 208, 65);
  sketch(ctx, backLight, '#f4f8df', 2.7, 0.65);
  const lateral = new Path2D();
  lateral.moveTo(89, 84);
  lateral.bezierCurveTo(127, 78, 169, 82, 215, 88);
  sketch(ctx, lateral, '#4b9182', 0.95, 0.5);

  const scales = new Path2D();
  scales.moveTo(117, 70);
  scales.quadraticCurveTo(125, 76, 119, 83);
  scales.moveTo(134, 67);
  scales.quadraticCurveTo(142, 74, 135, 81);
  scales.moveTo(151, 72);
  scales.quadraticCurveTo(158, 78, 152, 85);
  scales.moveTo(127, 89);
  scales.quadraticCurveTo(134, 95, 129, 101);
  sketch(ctx, scales, '#4f8f7e', 0.8, 0.4);

  const pectoral = new Path2D();
  pectoral.moveTo(176, 83);
  pectoral.bezierCurveTo(158, 86, 145, 105, 127, 119);
  pectoral.bezierCurveTo(151, 116, 171, 103, 180, 88);
  pectoral.closePath();
  paint(ctx, pectoral, 'rgba(218, 239, 207, 0.66)', mintInk, 1);
  const pectoralLine = new Path2D();
  pectoralLine.moveTo(172, 88);
  pectoralLine.quadraticCurveTo(154, 103, 135, 114);
  sketch(ctx, pectoralLine, '#569584', 0.85, 0.55);

  const gill = new Path2D();
  gill.moveTo(201, 61);
  gill.bezierCurveTo(192, 73, 192, 92, 204, 101);
  sketch(ctx, gill, mintInk, 1.25, 0.72);
  eye(ctx, 216, 71, '#4d8d78', 0.92);
  const mouth = new Path2D();
  mouth.moveTo(232, 85);
  mouth.quadraticCurveTo(237, 89, 241, 84);
  sketch(ctx, mouth, mintInk, 1.1, 0.82);
  dot(ctx, 228, 78, 0.75, mintInk);

  const feeler = new Path2D();
  feeler.moveTo(226, 96);
  feeler.bezierCurveTo(229, 108, 220, 119, 209, 124);
  sketch(ctx, feeler, '#82b9a0', 0.8, 0.58);
}

function lavenderRound(ctx: CanvasRenderingContext2D) {
  const lavender = ctx.createLinearGradient(0, 31, 0, 134);
  lavender.addColorStop(0, '#e4d5ed');
  lavender.addColorStop(0.5, '#c0a7d3');
  lavender.addColorStop(1, '#8e77aa');
  const violetInk = '#49415f';
  const orange = '#e9955f';

  const tail = new Path2D();
  tail.moveTo(104, 73);
  tail.bezierCurveTo(83, 58, 53, 45, 30, 52);
  tail.bezierCurveTo(43, 65, 44, 74, 28, 82);
  tail.bezierCurveTo(43, 90, 45, 101, 33, 113);
  tail.bezierCurveTo(60, 112, 85, 99, 104, 88);
  tail.closePath();
  paint(ctx, tail, orange, violetInk, 1.35);
  const tailLines = new Path2D();
  tailLines.moveTo(96, 79);
  tailLines.quadraticCurveTo(64, 61, 36, 56);
  tailLines.moveTo(95, 83);
  tailLines.quadraticCurveTo(61, 81, 34, 82);
  tailLines.moveTo(96, 87);
  tailLines.quadraticCurveTo(65, 101, 39, 108);
  sketch(ctx, tailLines, '#9d5f51', 0.95, 0.52);

  const dorsal = new Path2D();
  dorsal.moveTo(124, 47);
  dorsal.bezierCurveTo(130, 29, 147, 18, 165, 25);
  dorsal.bezierCurveTo(157, 33, 165, 40, 179, 43);
  dorsal.closePath();
  paint(ctx, dorsal, '#e8a06d', violetInk, 1.15);
  const dorsalLine = new Path2D();
  dorsalLine.moveTo(137, 40);
  dorsalLine.quadraticCurveTo(145, 28, 158, 27);
  sketch(ctx, dorsalLine, '#a46258', 0.9, 0.5);

  const pelvic = new Path2D();
  pelvic.moveTo(150, 123);
  pelvic.bezierCurveTo(147, 139, 132, 146, 118, 140);
  pelvic.bezierCurveTo(129, 133, 129, 126, 126, 120);
  pelvic.closePath();
  paint(ctx, pelvic, '#e98d5d', violetInk, 1.1);

  const body = new Path2D();
  body.moveTo(96, 80);
  body.bezierCurveTo(96, 53, 120, 33, 153, 31);
  body.bezierCurveTo(187, 28, 219, 44, 230, 69);
  body.bezierCurveTo(242, 96, 222, 121, 192, 131);
  body.bezierCurveTo(160, 142, 124, 130, 106, 108);
  body.bezierCurveTo(99, 99, 95, 89, 96, 80);
  body.closePath();
  ctx.save();
  ctx.fillStyle = lavender;
  ctx.fill(body);
  ctx.clip(body);

  const facePatch = new Path2D();
  facePatch.moveTo(196, 36);
  facePatch.bezierCurveTo(221, 44, 237, 66, 234, 91);
  facePatch.bezierCurveTo(219, 81, 205, 79, 193, 87);
  facePatch.bezierCurveTo(187, 67, 189, 49, 196, 36);
  facePatch.closePath();
  ctx.fillStyle = 'rgba(235, 145, 91, 0.9)';
  ctx.fill(facePatch);

  const bellyWash = new Path2D();
  bellyWash.moveTo(105, 103);
  bellyWash.bezierCurveTo(137, 119, 177, 114, 207, 96);
  bellyWash.bezierCurveTo(207, 124, 179, 141, 143, 134);
  bellyWash.bezierCurveTo(124, 130, 111, 118, 105, 103);
  bellyWash.closePath();
  ctx.fillStyle = 'rgba(235, 218, 235, 0.3)';
  ctx.fill(bellyWash);
  ctx.restore();
  paint(ctx, body, 'rgba(0, 0, 0, 0)', violetInk, 1.5);

  const patchEdge = new Path2D();
  patchEdge.moveTo(196, 42);
  patchEdge.bezierCurveTo(188, 57, 189, 74, 194, 85);
  sketch(ctx, patchEdge, '#9b675f', 1, 0.52);
  const backLight = new Path2D();
  backLight.moveTo(116, 52);
  backLight.bezierCurveTo(134, 37, 160, 35, 178, 40);
  sketch(ctx, backLight, '#f6e9f2', 2.8, 0.55);

  const scales = new Path2D();
  scales.moveTo(121, 65);
  scales.quadraticCurveTo(130, 71, 123, 79);
  scales.moveTo(139, 55);
  scales.quadraticCurveTo(148, 63, 140, 71);
  scales.moveTo(151, 76);
  scales.quadraticCurveTo(160, 83, 152, 91);
  scales.moveTo(125, 91);
  scales.quadraticCurveTo(133, 98, 127, 105);
  sketch(ctx, scales, '#756286', 0.9, 0.45);
  dot(ctx, 113, 83, 1.25, '#8e729f');
  dot(ctx, 144, 102, 1.05, '#8e729f');
  dot(ctx, 164, 54, 1.1, '#9b80aa');

  const pectoral = new Path2D();
  pectoral.moveTo(175, 85);
  pectoral.bezierCurveTo(156, 82, 141, 95, 144, 111);
  pectoral.bezierCurveTo(159, 110, 174, 100, 181, 89);
  pectoral.closePath();
  paint(ctx, pectoral, 'rgba(238, 151, 94, 0.88)', violetInk, 1.1);
  const finLine = new Path2D();
  finLine.moveTo(172, 90);
  finLine.quadraticCurveTo(159, 100, 150, 105);
  sketch(ctx, finLine, '#9c6058', 0.85, 0.58);

  const gill = new Path2D();
  gill.moveTo(190, 52);
  gill.bezierCurveTo(179, 69, 181, 98, 195, 112);
  sketch(ctx, gill, violetInk, 1.25, 0.67);
  eye(ctx, 211, 65, '#a75f51', 0.95);
  dot(ctx, 207, 88, 2.2, 'rgba(200, 103, 86, 0.35)');
  const mouth = new Path2D();
  mouth.moveTo(226, 86);
  mouth.quadraticCurveTo(231, 91, 236, 85);
  sketch(ctx, mouth, violetInk, 1.2, 0.88);
  dot(ctx, 224, 77, 0.8, violetInk);
}

/** A transparent, hand-inked fish plate; indices cycle through the four species. */
export function specimen(index: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('Canvas 2D is not available');

  switch (index % 4) {
    case 0:
      goldFantail(ctx);
      break;
    case 1:
      stripedCoral(ctx);
      break;
    case 2:
      mintLongfin(ctx);
      break;
    case 3:
      lavenderRound(ctx);
      break;
  }

  return canvas;
}
