// 暖木寝室。家具、镜头与碰撞都沿用 v26 底图坐标，移动和交互由场景控制器负责。
const columns = { down: 0, left: 3, right: 6, up: 9 };
const bunks = [313, 515, 716];
const chairs = [432, 634, 837];
const lamps = [[389, 222], [1057, 222], [364, 398], [1082, 398],
  [364, 601], [1082, 601], [364, 803], [1082, 803]];
const clamp = value => Math.max(0, Math.min(1, value));

export function setPose(room, player, pose, spot, label = '') {
  if (!spot || !player) return;
  const [x, y, w] = spot.hit;
  const left = x + w / 2 < room.crop[0] + room.crop[2] / 2;
  const row = room.rows.findIndex(([top, , bottom]) => y >= top && y < bottom);
  player.pose = pose;
  player.poseSide = left ? 'left' : 'right';
  player.poseLabel = label;
  if (pose === 'sleep' || pose === 'lie') {
    player.poseAnchor = [left ? 370 : 1076, bunks[row]];
    player.direction = 'down';
  } else if (pose === 'sit' && spot.kind === 'desk') {
    player.poseAnchor = [left ? 399 : 1047, chairs[row] + 13];
    player.direction = 'up';
  } else if (pose === 'sit') {
    // 坐在靠过道的圆凳上，脸朝向茶桌。
    const west = player.position[0] <= 723;
    player.poseAnchor = [west ? 612 : 835, 789];
    player.poseSide = 'center';
    player.direction = west ? 'right' : 'left';
  } else {
    player.poseAnchor = null;
  }
}

function drawBunk(ctx, art, player, sprite, now) {
  const [x, y] = player.poseAnchor;
  const left = player.poseSide === 'left';
  const lift = Math.round(Math.sin(now * 2.2));
  ctx.save();
  ctx.translate(x, y);
  ctx.save();
  ctx.rotate(left ? -Math.PI / 2 : Math.PI / 2);
  ctx.drawImage(sprite, 0, 0, 16, 32, -20, -40, 40, 80);
  if (player.pose === 'sleep') {
    // 正面帧第 10、11 行为眼睛。取鼻梁处的本色，不写死角色肤色。
    ctx.drawImage(sprite, 8, 12, 1, 1, -10, -15, 20, 5);
    ctx.fillStyle = '#372536';
    ctx.fillRect(-8, -12, 5, 2);
    ctx.fillRect(3, -12, 5, 2);
  }
  ctx.restore();
  // 从这张床自己的被面取纹样。盖住身体，枕头处保留头像。
  const start = left ? 0 : -43;
  ctx.drawImage(art, left ? 406 : 997, y - 18, 43, 36, start, -18 - lift, 43, 36 + lift);
  ctx.fillStyle = '#723b25';
  ctx.fillRect(left ? -3 : -5, -18 - lift, 8, 36 + lift);
  ctx.fillStyle = '#f4c991';
  ctx.fillRect(left ? -2 : -4, -17 - lift, 6, 34 + lift);
  ctx.fillStyle = '#fff1cb';
  ctx.fillRect(-1, -16 - lift, 2, 22);
  if (player.pose === 'sleep') {
    ctx.font = '16px Valley, sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const f = (now * .47 + i / 3) % 1;
      const px = (left ? -18 : 18) + Math.round(4 * Math.sin(f * 6 + i));
      const py = -16 - Math.round(f * 38);
      ctx.globalAlpha = Math.sin(f * Math.PI);
      ctx.fillStyle = '#402439';
      ctx.fillText('Z', px + 1, py + 2);
      ctx.fillStyle = '#fff3c6';
      ctx.fillText('Z', px, py);
    }
  }
  ctx.restore();
}

function drawSeat(ctx, art, player, sprite, now) {
  const [x, y] = player.poseAnchor;
  const bob = Math.round(Math.sin(now * 3.3));
  ctx.fillStyle = '#32192870';
  ctx.fillRect(x - 15, y - 6, 30, 8);
  ctx.drawImage(sprite, 16 * columns[player.direction], 0, 16, 23, x - 21, y - 64 + bob, 42, 58);
  if (player.poseSide === 'center') {
    const left = player.direction === 'left';
    ctx.fillStyle = '#333b4d';
    ctx.fillRect(x + (left ? -20 : -2), y - 11, 22, 8);
    ctx.fillRect(x + (left ? -22 : 12), y - 5, 10, 7);
    ctx.fillStyle = '#24192a';
    ctx.fillRect(x + (left ? -24 : 12), y + 1, 12, 5);
  } else {
    // 书桌前角色的下身由原图的椅背自然遮挡。
    ctx.drawImage(art, x - 22, y - 13, 44, 41, x - 22, y - 13, 44, 41);
  }
}

function seatLabel(ctx, player, now) {
  const [x, y] = player.poseAnchor;
  const by = y - 93 + Math.round(Math.sin(now * 2.8) * 2);
  ctx.font = '16px Valley, "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const half = Math.ceil(ctx.measureText(player.poseLabel).width * .5) + 10;
  ctx.fillStyle = '#361827ef';
  ctx.fillRect(x - half - 2, by - 2, half * 2 + 4, 28);
  ctx.strokeStyle = '#efbe81';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - half, by, half * 2, 24);
  ctx.fillStyle = '#ffe9bb';
  ctx.fillText(player.poseLabel, x, by + 12);
}

function drawAvatar(ctx, player, art, sprite, now, moving, distanceWalked) {
  if (player.poseAnchor && (player.pose === 'sleep' || player.pose === 'lie')) {
    drawBunk(ctx, art, player, sprite, now);
  } else if (player.poseAnchor && player.pose === 'sit') {
    drawSeat(ctx, art, player, sprite, now);
  } else {
    const [x, y] = player.position.map(Math.round);
    const walk = moving ? 1 + Math.floor(distanceWalked / 27) % 2 : 0;
    const col = (columns[player.direction] ?? 0) + walk;
    ctx.drawImage(sprite, 16 * col, 0, 16, 32, x - 21, y - 81, 42, 84);
  }
}

function polygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  ctx.closePath();
}

// 仅裁出八块玻璃。上排最外侧两格避开垂下的窗帘。
function clipPanes(ctx) {
  ctx.beginPath();
  ctx.moveTo(661, 195);
  ctx.lineTo(675, 195);
  ctx.lineTo(675, 225);
  ctx.lineTo(649, 225);
  ctx.lineTo(657, 210);
  ctx.closePath();
  ctx.rect(683, 195, 32, 30);
  ctx.rect(730, 195, 32, 30);
  ctx.moveTo(770, 195);
  ctx.lineTo(785, 195);
  ctx.lineTo(789, 210);
  ctx.lineTo(797, 225);
  ctx.lineTo(770, 225);
  ctx.closePath();
  for (const x of [642, 683, 730, 771]) ctx.rect(x, 233, 32, 31);
  ctx.clip();
}

function windowView(ctx, mode, now, minute, night, sun) {
  ctx.save();
  clipPanes(ctx);
  const rain = mode === 'rain', snow = mode === 'snow';
  // 透过薄色层保留原图的云朵、枝叶和远景。
  if (night || rain || snow || sun) {
    ctx.fillStyle = rain ? '#34568986' : snow ? '#e3f3ff9c' : 'rgba(255,148,68,' + sun * .43 + ')';
    ctx.fillRect(640, 193, 164, 74);
    if (night) {
      ctx.fillStyle = 'rgba(12,22,63,' + night * .81 + ')';
      ctx.fillRect(640, 193, 164, 74);
    }
  }
  if (rain || snow) {
    for (let i = 0; i < (rain ? 56 : 26); i++) {
      const v = (i * 61 + now * (rain ? 132 + i % 5 * 16 : 14 + i % 5 * 3)) % 83;
      const u = (i * 97 + 164 + (rain ? -v * .18 : 5 * Math.sin(now + i))) % 164;
      const x = 640 + Math.round(u), y = 186 + Math.round(v);
      ctx.fillStyle = snow ? '#ffffffed' : '#d5f1ffab';
      if (snow) {
        ctx.fillRect(x, y, 2 + i % 2, 2 + i % 2);
      } else {
        ctx.fillRect(x, y, 1, 4);
        ctx.fillRect(x - 1, y + 4, 1, 3);
      }
    }
  } else if (night > .58) {
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = 'rgba(235,246,255,' + (.53 + .43 * Math.sin(now * 1.9 + i * 19)) + ')';
      ctx.fillRect(653 + i * 37 % 137, 197 + i * 17 % 26, 2, 2);
    }
    ctx.fillStyle = '#fff6ca';
    for (const [x, y, w] of [[743, 201, 6], [741, 203, 5], [739, 205, 5], [739, 207, 5],
      [739, 209, 7], [741, 211, 11], [743, 213, 7]]) ctx.fillRect(x, y, w, 2);
  } else {
    const x = minute < 720 ? 698 : 747;
    const y = 203 + Math.round(sun * 13);
    ctx.fillStyle = '#fff4b446';
    ctx.fillRect(x - 10, y - 10, 20, 20);
    ctx.fillStyle = '#fffbd8';
    ctx.fillRect(x - 4, y - 6, 8, 12);
    ctx.fillRect(x - 6, y - 4, 12, 8);
    ctx.fillStyle = '#fff9e496';
    for (let i = 0; i < 4; i++) {
      const cx = 614 + Math.floor((i * 57 + now * 3) % 190);
      ctx.fillRect(cx, 202 + i * 6, 26, 2);
      ctx.fillRect(cx + 5, 200 + i * 6, 11, 2);
    }
  }
  ctx.restore();
}

function glow(ctx, x, y, radius, intensity) {
  const light = ctx.createRadialGradient(x, y, 6, x, y, radius);
  light.addColorStop(0, 'rgba(255,215,128,' + intensity + ')');
  light.addColorStop(.45, 'rgba(255,168,72,' + intensity * .35 + ')');
  light.addColorStop(1, '#ff913000');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function lighting(ctx, room, mode, minute, now) {
  const overcast = mode === 'rain' || mode === 'snow';
  const night = mode === 'night' ? 1 : clamp(Math.max((390 - minute) / 75, (minute - 1110) / 90));
  const sun = overcast ? 0 : (1 - night) * (mode === 'after' || mode === 'dusk'
    ? 1 : clamp(Math.max((510 - minute) / 120, (minute - 980) / 110)));
  windowView(ctx, mode, now, minute, night, sun);
  ctx.save();
  if (sun > .03) {
    // 斜射的晨光、雨后夕阳在木墙上随时间换向。
    const dx = minute < 720 ? 94 : -94;
    const light = ctx.createLinearGradient(0, 265, 0, 670);
    light.addColorStop(0, 'rgba(255,221,141,' + sun * .29 + ')');
    light.addColorStop(1, '#ffc15b00');
    ctx.fillStyle = light;
    for (const x of [642, 683, 730, 771]) {
      polygon(ctx, [[x, 266], [x + 32, 266], [x + dx + 40, 670], [x + dx, 670]]);
      ctx.fill();
    }
  }
  const dim = night * .53 + (mode === 'rain' ? .19 : mode === 'snow' ? .09 : 0);
  if (dim > 0) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(61,85,155,' + dim + ')';
    ctx.fillRect(...room.crop);
    ctx.globalCompositeOperation = 'screen';
    for (const [x, y] of lamps) glow(ctx, x, y, 125, dim * .9);
    glow(ctx, 723, 666, 204, dim * .26);
    glow(ctx, 852, 477, 121, dim * (.8 + .07 * Math.sin(now * 3)));
  }
  ctx.restore();
}

function exitHint(ctx, [x, y], now) {
  // 门垫上的小金色折角，避开出生点的鞋子。
  const py = y + 9 + Math.round(2 * Math.sin(now * 3));
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const px = x + side * (9 - 3 * k);
      ctx.fillStyle = '#874529';
      ctx.fillRect(px - 3, py + k * 2 - 1, 6, 6);
      ctx.fillStyle = '#fff4c6';
      ctx.fillRect(px - 2, py + k * 2, 4, 3);
    }
  }
}

function highlight(ctx, spot) {
  const [x, y, w, h] = spot.hit;
  const length = Math.min(14, w / 6, h / 6);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffedbcd9';
  ctx.beginPath();
  for (const [px, py, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.moveTo(px + dx * length, py);
    ctx.lineTo(px, py);
    ctx.lineTo(px, py + dy * length);
  }
  ctx.stroke();
}

export function paintDorm({ctx, room, player, art, sprite, minute = 720, mode = 'day',
  now = 0, moving = false, distanceWalked = 0, destination, hovered, selected, people}) {
  if (!room || !player || !art || !sprite) return;
  const [left, top, width, height] = room.crop;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, -left, -top);
  ctx.clearRect(left, top, width, height);
  polygon(ctx, room.outline);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, 0, 0);
  if(people)people(ctx,(p,img,walk,steps,t)=>drawAvatar(ctx,p,art,img,t,walk,steps),player,sprite,moving,distanceWalked,now);
  else drawAvatar(ctx, player, art, sprite, now, moving, distanceWalked);
  lighting(ctx, room, mode, minute, now);
  exitHint(ctx, room.spawn, now);
  if (destination) {
    const [x, y] = destination;
    ctx.strokeStyle = '#fff0bdb8';
    ctx.lineWidth = 2;
    polygon(ctx, [[x, y - 9], [x + 11, y], [x, y + 9], [x - 11, y]]);
    ctx.stroke();
  }
  const active = hovered || selected;
  if (active?.hit) highlight(ctx, active);
  if (player.pose === 'sit' && player.poseAnchor && player.poseLabel) seatLabel(ctx, player, now);
  ctx.restore();
}
