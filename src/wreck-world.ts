export function paintWreck(ctx: CanvasRenderingContext2D): void {
  const width = 1280, height = 720;
  let seed = 0x4c414e54;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  type Stops = readonly (readonly [number, string])[];
  const stops = (g: CanvasGradient, colors: Stops) => {
    for (const [at, color] of colors) g.addColorStop(at, color);
    return g;
  };
  const vertical = (top: number, bottom: number, colors: Stops) =>
    stops(ctx.createLinearGradient(0, top, 0, bottom), colors);
  const fill = (d: string, style: string | CanvasGradient) => {
    ctx.fillStyle = style;
    ctx.fill(new Path2D(d));
  };
  const stroke = (d: string, style: string | CanvasGradient, weight = 1) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = weight;
    ctx.stroke(new Path2D(d));
  };
  const oval = (x: number, y: number, rx: number, ry: number, style: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = style;
    ctx.fill();
  };
  const haze = (x: number, y: number, rx: number, ry: number, colors: Stops) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    oval(0, 0, 1, 1, stops(ctx.createRadialGradient(0, 0, 0, 0, 0, 1), colors));
    ctx.restore();
  };

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = vertical(0, height, [[0, '#133b49'], [.33, '#205666'], [.67, '#123440'], [1, '#07171c']]);
  ctx.fillRect(0, 0, width, height);
  haze(370, -42, 620, 550, [[0, '#9ed3c6b8'], [.28, '#62a8a393'], [.64, '#4f9ea448'], [1, '#4f9ea400']]);
  haze(807, 415, 518, 225, [[0, '#7ab4ae4f'], [.47, '#4c949c37'], [1, '#4c949c00']]);

  for (let i = 0; i < 29; i++) {
    const x = 70 + random() * 680, w = 3 + random() * 34;
    const end = 290 + random() * 325, lean = (x - 295) * .67 + 122;
    fill(`M${x} -10 L${x + w} -10 L${x + lean + w * 4} ${end} L${x + lean - w * 2} ${end}Z`,
      vertical(0, end, [[0, '#bcebdd1d'], [.35, '#aee8dd0b'], [1, '#73becc00']]));
  }
  for (let i = 0; i < 80; i++) {
    const x = random() * width, y = random() ** 2 * 91, w = 12 + random() * 125;
    stroke(`M${x} ${y} q${w * .22} -3 ${w * .46} 0 t${w * .54} 1`, '#c4f1d612', .5 + random());
  }

  fill('M0 415 Q39 395 85 406 L142 385 206 410 284 378 357 417 480 455 Q590 406 655 436 Q757 408 857 430 L927 402 974 413 1069 367 1128 384 1191 350 1280 382 V720 H0Z', '#17404b');
  fill('M0 466 L77 432 132 440 187 417 273 448 389 467 563 476 697 456 831 481 948 449 1030 428 1094 446 1178 411 1280 442 V720 H0Z', '#143640');
  stroke('M877 491 Q950 435 1090 463 M991 458 L987 395 984 350 M961 405 L1027 390 M1055 463 L1049 420 M1091 492 Q1129 472 1145 432', '#193943', 3);
  fill('M879 477 L934 481 943 469 964 481 1008 482 1012 472 1035 490 1088 487 1120 473 1103 499 Q1034 524 922 506Z', '#17313a');
  haze(796, 480, 615, 104, [[0, '#629b9c68'], [1, '#629b9c00']]);

  fill('M0 501 Q119 475 257 499 Q465 526 625 510 T975 507 Q1145 481 1280 502 V720 H0Z',
    vertical(487, 720, [[0, '#355357'], [.22, '#495b55'], [.49, '#535e50'], [.76, '#353e34'], [1, '#101f22']]));
  haze(425, 590, 649, 102, [[0, '#c7ab703c'], [.55, '#9a956126'], [1, '#9a956100']]);
  haze(704, 562, 500, 35, [[0, '#121d1dd9'], [.55, '#151e1c83'], [1, '#151e1c00']]);
  for (let i = 0; i < 1600; i++) {
    const x = random() * width, y = 505 + random() ** .89 * 215;
    const depth = (y - 500) / 220, w = random() ** 3 * (2 + 46 * depth);
    if (i < 300) {
      const bend = 1 + depth * 2.5;
      stroke(`M${x} ${y} q${w * .33} ${-bend} ${w} 0`, i % 3 ? '#c2af7b26' : '#101e2280', .4 + depth);
    } else {
      oval(x, y, .2 + random() * (1.3 + depth), .23 + random() * depth, i % 2 ? '#c4ae7f30' : '#1023266c');
    }
  }
  haze(555, 568, 294, 19, [[0, '#151c1cbb'], [.61, '#151c1c70'], [1, '#151c1c00']]);

  // The farther rail and exposed ribs sit behind the surviving near-side shell.
  const oldWood = vertical(177, 560, [[0, '#615843'], [.3, '#4d483a'], [.7, '#492f28'], [1, '#202629']]);
  fill('M415 412 Q420 304 415 213 L409 169 415 179 418 162 421 180 428 173 426 223 Q432 301 438 417Z', oldWood);
  stroke('M415 182 Q422 290 423 389 M425 226 L430 323', '#c08e6263', 1.4);
  fill('M320 262 L465 235 476 226 474 235 482 233 482 240 328 273 316 271 322 268Z', oldWood);
  stroke('M327 264 L467 238 M329 270 Q320 316 250 389 M469 240 Q483 301 522 341 Q544 367 581 380 M414 196 Q392 293 316 362 M425 218 Q448 313 497 353', '#433e34', 1.6);
  stroke('M470 241 Q488 295 476 315 Q455 337 473 341', '#786148', 1.2);
  fill('M340 270 L400 256 Q386 272 392 288 L380 285 363 307 364 289 350 297 Q354 286 340 270Z', '#6b5b4657');
  fill('M425 252 L454 246 Q449 280 460 291 L445 281 438 291 Q425 271 425 252Z', '#73614755');
  const ribs = [
    [476, 339, 507, 479], [518, 315, 545, 491], [562, 300, 589, 510],
    [615, 307, 639, 519], [667, 325, 688, 529], [713, 354, 730, 541], [757, 384, 771, 543],
  ] as const;
  for (const [x, y, end, bed] of ribs) {
    fill(`M${x} ${y} l8 10 5 -4 5 17 C${x + 31} ${y + 60} ${end + 39} ${bed - 53} ${end} ${bed} l-16 -5 C${end + 16} ${bed - 46} ${x + 18} ${y + 54} ${x} ${y}Z`, oldWood);
    stroke(`M${x + 4} ${y + 8} Q${x + 46} ${y + 85} ${end - 10} ${bed - 5}`, '#b37b5073', 1.6);
  }
  fill('M457 372 Q580 362 672 390 L721 417 704 421 Q592 386 466 389Z', '#48342b');
  stroke('M460 374 Q596 364 707 414', '#a16e4b85', 2);
  fill('M467 392 L572 412 578 422 647 438 657 451 593 445 581 438 532 434 512 419 475 413Z', '#724d35');
  fill('M618 406 L684 430 710 429 753 445 761 455 691 444 688 440 655 431Z', '#684833');
  stroke('M473 395 L568 415 M621 409 L682 433 M650 451 L739 458', '#c894607a', 1.4);

  const hull = new Path2D('M202 349 L222 351 219 335 229 343 243 336 254 352 Q327 350 391 366 L452 369 469 384 456 389 497 402 486 411 516 421 515 432 545 441 539 452 570 459 588 468 605 452 617 474 638 481 651 467 661 485 694 494 705 479 721 505 745 502 756 483 769 503 803 477 829 436 838 439 849 422 846 442 869 438 Q836 521 772 549 Q738 566 674 572 Q446 579 306 517 Q238 483 220 426Z');
  ctx.fillStyle = vertical(338, 575, [[0, '#88583d'], [.2, '#694632'], [.52, '#503226'], [.79, '#432e29'], [1, '#212426']]);
  ctx.fill(hull);
  ctx.save();
  ctx.clip(hull);
  haze(302, 342, 264, 172, [[0, '#c5875659'], [.58, '#ad604338'], [1, '#ad604300']]);
  for (let i = 0; i < 14; i++) {
    const y = 356 + i * 15;
    const seam = `M188 ${y} C349 ${y - 19} 590 ${y + 153 - i * 6} 767 ${y + 127 - i * 7} Q834 ${y + 108 - i * 7} 894 ${y + 24 - i * 4}`;
    ctx.save();
    ctx.translate(0, 2);
    stroke(seam, i % 2 ? '#d69c6947' : '#bd885437', 1.4);
    ctx.restore();
    stroke(seam, '#241a1bdc', i % 4 === 1 ? 3.5 : 1.6);
  }
  for (let i = 0; i < 1400; i++) {
    const x = 205 + random() * 664, y = 343 + random() * 228, dx = 1 + random() ** 3 * 30;
    stroke(`M${x} ${y} q${dx * .5} ${dx * .06} ${dx} ${dx * (x < 725 ? .17 : -.5)}`,
      i % 2 ? '#d3a0752a' : '#211b2059', .3 + random() * .85);
  }
  haze(662, 527, 241, 53, [[0, '#1b1b20a3'], [1, '#1b1b2000']]);
  ctx.restore();
  stroke('M228 344 L254 352 Q329 350 391 366 L452 369 467 382 M224 375 Q333 361 469 398 M551 453 L570 459 588 468 605 452 M724 504 L745 502 756 483 M772 501 L803 477 829 436', '#bb82566e', 2);
  fill('M220 359 Q254 448 300 488 L329 514 309 508 Q235 467 216 395 L203 357Z', '#533d34');
  stroke('M213 357 Q237 444 297 489 L316 503', '#bf86555c', 2.3);

  for (const [x, y, r] of [[255, 386, 11], [298, 396, 12], [347, 412, 12], [401, 426, 11], [457, 445, 10], [512, 468, 9]] as const) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(.27);
    oval(1, 2, r + 2, r + 2, '#261e1d');
    oval(0, 0, r, r, vertical(-r, r, [[0, '#9b7a56'], [.48, '#5d4b37'], [1, '#362822']]));
    oval(0, 0, r - 3, r - 3, '#111d20');
    for (let j = 0; j < 5; j++) {
      const angle = j * Math.PI * .4;
      oval(Math.cos(angle) * (r - 1.5), Math.sin(angle) * (r - 1.5), .7, .7, '#c29c68');
    }
    ctx.restore();
  }
  fill('M86 547 L139 526 145 514 174 516 190 527 236 520 259 530 228 539 192 541 197 548 118 553Z', '#4b3b31');
  stroke('M96 545 L139 529 147 520 174 520 191 530 233 524 M141 541 L186 533', '#95745170', 1.7);
  fill('M812 566 L880 537 891 539 884 545 898 546 857 570 834 571 829 579 793 579Z', '#513d30');
  stroke('M813 571 L881 542 M798 576 L844 564', '#b48f6159', 1.4);
  fill('M357 594 L392 579 431 584 447 577 469 591 450 597 416 595 383 603Z', '#473a31');

  for (const [x, y, size, hook] of [[315, 366, 1.07, 344], [617, 431, .9, 397], [778, 528, .73, 505], [181, 544, .57, 537]] as const) {
    stroke(`M${x - 5} ${hook} Q${x + 1} ${hook + 7} ${x} ${y - 12 * size}`, '#262828', 2);
    haze(x, y, 92 * size, 76 * size, [[0, '#ffd17c67'], [.22, '#ffb55c38'], [.55, '#eab26b1c'], [1, '#eab26b00']]);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    stroke('M-3 -10 C-5 -19 5 -19 3 -10', '#ad834f', 1.5);
    fill('M-10 -7 L-5 -12 H4 L10 -7 L7 8 10 11 6 14 H-6 L-9 11 -7 8Z', '#362c25');
    fill('M-7 -6 L7 -6 5 8 -5 8Z', vertical(-7, 9, [[0, '#8e603b'], [.55, '#f0bc65'], [1, '#ad6c3e']]));
    stroke('M-3 8 L-2 4', '#46332b', 1.6);
    oval(-3.2, -1.6, 1.45, 1.35, '#fff0af');
    oval(3.6, 3.2, .95, .95, '#ffe2a0');
    oval(4.5, -3.2, .67, .67, '#fff3ba');
    stroke('M-8 -7 H8 M-8 9 H8 M-7 -6 L-5 8 M1 -6 V8 M7 -6 L5 8', '#60422b', 1.2);
    stroke('M-7 -8 L-4 -11 H4 M-6 12 H4', '#d2a468', 1);
    ctx.restore();
    haze(x, y + 1, 23 * size, 26 * size, [[0, '#ffdc9375'], [.41, '#ffbe6234'], [1, '#ffbe6200']]);
    for (let i = 0; i < 36; i++) {
      const angle = random() * Math.PI * 2, radius = 8 + random() ** 2 * 69;
      const r = .28 + random() ** 2 * 1.25;
      oval(x + Math.cos(angle) * radius * size, y + Math.sin(angle) * radius * size * .82, r, r, i % 5 ? '#f5bc7863' : '#ffda96a0');
    }
  }

  haze(669, 573, 467, 58, [[0, '#b3b49830'], [.56, '#929f8d16'], [1, '#929f8d00']]);
  haze(116, 511, 201, 60, [[0, '#76a39a3c'], [1, '#76a39a00']]);
  for (let i = 0; i < 640; i++) {
    const x = random() * width, y = random() * height;
    const r = .2 + random() ** 5 * 2.3;
    oval(x, y, r * (y > 502 ? 1.5 : 1), r, i % 9 === 0 ? '#e5cc9a53' : '#b5dacf35');
  }

  fill('M0 601 L39 611 67 644 106 648 148 672 195 684 206 701 254 720 H0Z',
    vertical(599, 720, [[0, '#304346'], [.45, '#17282d'], [1, '#0c181d']]));
  fill('M0 603 L39 611 67 644 106 648 148 672 92 661 53 659 23 639 0 640Z', '#42575567');
  fill('M944 720 L991 694 1033 689 1084 660 1134 669 1178 651 1233 576 1280 563 V720Z',
    vertical(568, 720, [[0, '#283d40'], [.49, '#192d32'], [1, '#0b191e']]));
  fill('M1020 701 L1084 660 1134 669 1178 651 1233 576 1280 563 1280 592 1240 600 1198 666 1141 687 1092 675Z', '#45606145');
  for (const [x, y, scale] of [[28, 667, 1.12], [118, 683, .53], [1117, 711, .68], [1246, 679, 1.1]] as const) {
    for (let i = 0; i < 8; i++) {
      const dx = (random() - .52) * 112 * scale, h = (32 + random() * 139) * scale;
      fill(`M${x + i * 3} ${y} q${dx * .18} ${-h * .31} ${dx * .63} ${-h * .62} q${dx * .29} ${-h * .23} ${dx * .37} ${-h * .38} q${dx * .17} ${h * .24} ${-dx * .24 + 6} ${h * .45} Q${x + dx * .26} ${y - h * .21} ${x + i * 3 + 5} ${y}Z`,
        vertical(y - h, y, [[0, '#395551b5'], [.5, '#263f3e'], [1, '#101f25']]));
    }
  }
  const vignette = stops(ctx.createRadialGradient(531, 347, 237, 587, 349, 803),
    [[0, '#05111b00'], [.55, '#05111b0a'], [.83, '#04111b59'], [1, '#030c16bb']]);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
