// Turkey Trot — every pixel the player sees: the farmyard, the barn, the kitchen,
// the turkey, the farmer, the oven, the carving knife, the HUD and every screen.
// All art is drawn in code; no image files.

import { ESCAPE_DISTANCE, GROUND_Y, VIEW_HEIGHT, VIEW_WIDTH, ZONES } from './config.js';
import { PX_PER_METRE, screenXOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#2b1a10';
const CREAM = '#fff3d6';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(ctx, x, y, scale, colour) {
  ctx.fillStyle = colour;
  ellipse(ctx, x, y, 42 * scale, 20 * scale);
  ellipse(ctx, x + 30 * scale, y + 6 * scale, 34 * scale, 16 * scale);
  ellipse(ctx, x - 32 * scale, y + 8 * scale, 30 * scale, 14 * scale);
}

function drawTurkeyShape(ctx, x, y, scale, cycle, ducking, hidden) {
  // y is the ground line under the feet; the bird stands scale-sized.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (ducking || hidden) ctx.scale(1.25, 0.62);
  const legSwing = Math.sin(cycle) * 10;
  const legSwing2 = Math.sin(cycle + Math.PI) * 10;

  // Tail feathers, fanned behind.
  ctx.fillStyle = '#8a4b1f';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(-26, -46);
    ctx.rotate(i * 0.34);
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#c97e2e';
  for (let i = -1; i <= 1; i += 1) {
    ctx.save();
    ctx.translate(-26, -46);
    ctx.rotate(i * 0.3);
    ctx.beginPath();
    ctx.ellipse(0, -20, 6, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs, running.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -16);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -16);
  ctx.lineTo(6 + legSwing2, 0);
  ctx.stroke();

  // Body.
  ctx.fillStyle = '#6b4423';
  ellipse(ctx, 0, -38, 30, 26);
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, 4, -34, 24, 20);

  // Wing, flapping a little as it runs.
  const flap = Math.sin(cycle * 2) * 4;
  ctx.fillStyle = '#5d3a1a';
  ctx.save();
  ctx.translate(-4, -40);
  ctx.rotate(-0.5 + flap * 0.02);
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(14, -72, 12, 34);
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, 22, -76, 15, 14);
  // Beak and wattle.
  ctx.fillStyle = '#f6a821';
  ctx.beginPath();
  ctx.moveTo(34, -80);
  ctx.lineTo(48, -74);
  ctx.lineTo(34, -70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9382b';
  ellipse(ctx, 30, -64, 5, 9);
  // Eye, wide with panic.
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, 26, -80, 5, 6);
  ctx.fillStyle = '#1a0f08';
  ellipse(ctx, 28, -80, 2.5, 3.5);
  ctx.restore();
}

function drawFarmerShape(ctx, x, y, scale, stride, state) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const swing = Math.sin(stride) * 12;
  const swing2 = Math.sin(stride + Math.PI) * 12;

  // Legs in overalls, mid-stride.
  ctx.strokeStyle = '#3a4a6b';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.lineTo(-8 + swing, 0);
  ctx.moveTo(8, -52);
  ctx.lineTo(8 + swing2, 0);
  ctx.stroke();

  // Body: checked shirt and denim overalls.
  ctx.fillStyle = '#b8322a';
  roundRect(ctx, -24, -108, 48, 60, 10);
  ctx.fill();
  ctx.fillStyle = '#3a4a6b';
  ctx.fillRect(-20, -78, 40, 30);
  ctx.fillStyle = '#e8b64c';
  ctx.fillRect(-20, -78, 40, 6);

  // Arms pumping; one hand grips a pitchfork.
  ctx.strokeStyle = '#b8322a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-20, -96);
  ctx.lineTo(-34, -66 + swing * 0.5);
  ctx.moveTo(20, -96);
  ctx.lineTo(34, -70 + swing2 * 0.5);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(34, -118);
  ctx.lineTo(34, -60);
  ctx.stroke();
  ctx.strokeStyle = '#c8c8c8';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(34 + i * 6, -118);
    ctx.lineTo(34 + i * 6, -132);
    ctx.stroke();
  }

  // Head with a straw hat and a moustache.
  ctx.fillStyle = '#e8b48a';
  ellipse(ctx, 0, -122, 16, 15);
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, 0, -132, 26, 7);
  ctx.fillStyle = '#d9b84a';
  ellipse(ctx, 0, -138, 15, 8);
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(-10, -126, 20, 4);
  // Angry eyes and moustache.
  ctx.fillStyle = '#1a0f08';
  ellipse(ctx, -6, -124, 2.5, 3);
  ellipse(ctx, 6, -124, 2.5, 3);
  ctx.strokeStyle = '#4a2c14';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, -116);
  ctx.lineTo(-4, -114);
  ctx.moveTo(12, -116);
  ctx.lineTo(4, -114);
  ctx.stroke();
  ctx.restore();

  if (state === 'search') {
    ctx.fillStyle = '#d9382b';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + 30, y - 168);
  } else if (state === 'lost') {
    ctx.fillStyle = '#2b1a10';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', x + 30, y - 168);
  }
}

function drawCornCob(ctx, x, y, golden, time) {
  const bob = Math.sin(time * 3 + x * 0.05) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  if (golden) {
    ctx.fillStyle = 'rgba(255, 214, 64, 0.35)';
    ellipse(ctx, 0, 0, 26, 26);
  }
  ctx.fillStyle = golden ? '#ffd640' : '#f6c945';
  ctx.save();
  ctx.rotate(-0.5);
  roundRect(ctx, -9, -22, 18, 40, 9);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = golden ? '#e8a91c' : '#d9a41c';
  for (let row = -14; row <= 10; row += 8) {
    ctx.fillRect(-7, row, 14, 2);
  }
  ctx.fillStyle = '#5da24a';
  ctx.beginPath();
  ctx.moveTo(-9, 14);
  ctx.lineTo(-16, 30);
  ctx.lineTo(-2, 22);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(9, 14);
  ctx.lineTo(16, 30);
  ctx.lineTo(2, 22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawObstacleShape(ctx, obstacle, x, time) {
  const top = GROUND_Y - obstacle.height;
  if (obstacle.kind === 'fence') {
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(x, top + 14, obstacle.width, 8);
    ctx.fillRect(x, top + 44, obstacle.width, 8);
    ctx.fillStyle = '#8a5a2b';
    for (let px = x + 4; px < x + obstacle.width; px += 16) {
      ctx.fillRect(px, top, 7, obstacle.height);
    }
  } else if (obstacle.kind === 'mud') {
    ctx.fillStyle = '#5d3a1a';
    ellipse(ctx, x + obstacle.width / 2, GROUND_Y - 6, obstacle.width / 2, 12);
    ctx.fillStyle = '#7a4a22';
    ellipse(ctx, x + obstacle.width / 2 - 18, GROUND_Y - 8, 22, 6);
    ellipse(ctx, x + obstacle.width / 2 + 24, GROUND_Y - 7, 16, 5);
  } else if (obstacle.kind === 'haybale') {
    ctx.fillStyle = '#d9a441';
    roundRect(ctx, x, top, obstacle.width, obstacle.height, 12);
    ctx.fill();
    ctx.strokeStyle = '#a87a1c';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 8, top + 18 + i * 20);
      ctx.lineTo(x + obstacle.width - 8, top + 14 + i * 20);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a5a1c';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 6, top + 6, obstacle.width - 12, obstacle.height - 12);
  } else if (obstacle.kind === 'crate') {
    ctx.fillStyle = '#9a6a35';
    ctx.fillRect(x, top, obstacle.width, obstacle.height);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 3, top + 3, obstacle.width - 6, obstacle.height - 6);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + obstacle.width, top + obstacle.height);
    ctx.moveTo(x + obstacle.width, top);
    ctx.lineTo(x, top + obstacle.height);
    ctx.stroke();
  } else if (obstacle.kind === 'oven') {
    // A squat iron oven, door glowing, chimney puffing.
    ctx.fillStyle = '#3a3a3f';
    roundRect(ctx, x, top, obstacle.width, obstacle.height, 10);
    ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    roundRect(ctx, x + 18, top + 26, obstacle.width - 36, 52, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd640';
    roundRect(ctx, x + 28, top + 36, obstacle.width - 56, 32, 4);
    ctx.fill();
    ctx.fillStyle = '#222226';
    ctx.fillRect(x + obstacle.width - 34, top - 34, 22, 34);
    const puff = (Math.sin(time * 2 + x) + 1) / 2;
    ctx.fillStyle = `rgba(200, 200, 200, ${0.5 - puff * 0.3})`;
    ellipse(ctx, x + obstacle.width - 23, top - 44 - puff * 18, 12 + puff * 8, 8 + puff * 5);
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(x + 14, top + 86, obstacle.width - 28, 6);
  } else if (obstacle.kind === 'knife') {
    // A carving knife on a cord, swinging down from the ceiling rail.
    // Down (blade near the floor) is dangerous; up (blade above the turkey's
    // head) is safe to run under — the picture matches the rule.
    const phase = Math.sin(time * obstacle.swingSpeed + obstacle.swing);
    const drop = phase > 0.25 ? 0 : -90;
    const bladeY = top + 10 + drop;
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + obstacle.width / 2, 0);
    ctx.lineTo(x + obstacle.width / 2, bladeY);
    ctx.stroke();
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(x + obstacle.width / 2 - 5, bladeY, 10, 34);
    ctx.fillStyle = '#b9bec6';
    ctx.beginPath();
    ctx.moveTo(x + obstacle.width / 2 - 9, bladeY + 34);
    ctx.lineTo(x + obstacle.width / 2 + 9, bladeY + 34);
    ctx.lineTo(x + obstacle.width / 2, bladeY + 34 + 96);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a6068';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e8ebee';
    ctx.beginPath();
    ctx.moveTo(x + obstacle.width / 2 - 5, bladeY + 40);
    ctx.lineTo(x + obstacle.width / 2 + 2, bladeY + 40);
    ctx.lineTo(x + obstacle.width / 2 - 2, bladeY + 110);
    ctx.closePath();
    ctx.fill();
    if (phase > 0.25) {
      ctx.fillStyle = '#d9382b';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', x + obstacle.width / 2, bladeY - 8);
    }
  }
}

function drawBackground(ctx, state, zone) {
  const { sky, ground, far } = ZONES[zone];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, sky);
  grad.addColorStop(0.62, sky);
  grad.addColorStop(0.62, ground);
  grad.addColorStop(1, '#3a2415');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  if (zone === 0) {
    // Autumn sun and drifting clouds over the farmyard.
    ctx.fillStyle = '#ffd98a';
    ellipse(ctx, 1080, 110, 58, 58);
    ctx.fillStyle = '#fff3d6';
    ellipse(ctx, 1080, 110, 44, 44);
    const offset = (state.distance * 22) % 1500;
    drawCloud(ctx, 300 - offset, 90, 1, 'rgba(255, 243, 214, 0.85)');
    drawCloud(ctx, 900 - offset, 150, 0.7, 'rgba(255, 243, 214, 0.7)');
    drawCloud(ctx, 1500 - offset, 70, 1.1, 'rgba(255, 243, 214, 0.8)');
    // Distant barn and fence line.
    ctx.fillStyle = far;
    ctx.fillRect(60, 470, 190, 110);
    ctx.beginPath();
    ctx.moveTo(40, 474);
    ctx.lineTo(155, 400);
    ctx.lineTo(270, 474);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a3b22';
    ctx.fillRect(140, 500, 34, 80);
    // Pumpkin patch in the far field.
    for (let i = 0; i < 6; i += 1) {
      const px = 700 + i * 90 - ((state.distance * 55) % 90);
      ctx.fillStyle = '#e8862e';
      ellipse(ctx, px, 566, 26, 20);
      ctx.fillStyle = '#5da24a';
      ctx.fillRect(px - 2, 540, 5, 10);
    }
  } else if (zone === 1) {
    // Inside the barn: beams, hanging lanterns, hay in the dark.
    ctx.fillStyle = '#241608';
    ctx.fillRect(0, 0, VIEW_WIDTH, 60);
    ctx.fillStyle = '#4a2c14';
    for (let bx = 0; bx < VIEW_WIDTH; bx += 220) {
      ctx.fillRect(bx, 0, 26, 340);
    }
    const sway = Math.sin(state.time * 1.4) * 6;
    for (const lx of [320, 760, 1120]) {
      ctx.strokeStyle = '#1a0f08';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, 60);
      ctx.lineTo(lx + sway, 150);
      ctx.stroke();
      ctx.fillStyle = '#ffb52e';
      ellipse(ctx, lx + sway, 168, 16, 22);
      ctx.fillStyle = 'rgba(255, 181, 46, 0.18)';
      ellipse(ctx, lx + sway, 168, 90, 70);
    }
    ctx.fillStyle = '#2e2015';
    for (let i = 0; i < 5; i += 1) {
      const px = 120 + i * 260 - ((state.distance * 55) % 260);
      ellipse(ctx, px, 600, 70, 34);
    }
  } else {
    // The kitchen: checkerboard tiles, a window to freedom, hanging pans.
    ctx.fillStyle = '#8a6a4a';
    for (let ty = 0; ty < 4; ty += 1) {
      for (let tx = 0; tx < 9; tx += 1) {
        if ((tx + ty) % 2 === 0) {
          ctx.fillStyle = '#c9a06a';
          ctx.fillRect(tx * 150, ty * 130, 150, 130);
        }
      }
    }
    // The open window at the far end: the way out.
    ctx.fillStyle = '#2b4a6b';
    roundRect(ctx, 980, 120, 220, 260, 12);
    ctx.fill();
    ctx.fillStyle = '#a8d8f0';
    ctx.fillRect(1000, 140, 180, 220);
    ctx.fillStyle = '#fff3d6';
    ellipse(ctx, 1050, 190, 34, 34);
    ctx.fillStyle = '#7ac74f';
    ctx.fillRect(1000, 320, 180, 40);
    ctx.strokeStyle = '#2b4a6b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(1090, 140);
    ctx.lineTo(1090, 360);
    ctx.moveTo(1000, 250);
    ctx.lineTo(1180, 250);
    ctx.stroke();
    // Hanging pots and pans.
    ctx.strokeStyle = '#3a3a3f';
    ctx.lineWidth = 5;
    for (const px of [180, 330, 480, 640]) {
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 90);
      ctx.stroke();
      ctx.fillStyle = '#4a4a50';
      ellipse(ctx, px, 130, 34, 26);
    }
    // A long counter along the back wall.
    ctx.fillStyle = '#6b4a35';
    ctx.fillRect(0, 470, VIEW_WIDTH, 26);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(0, 496, VIEW_WIDTH, 10);
  }

  // Ground and the road the turkey runs on.
  ctx.fillStyle = ground;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 8);
  // Scuffed road marks scrolling past.
  ctx.fillStyle = 'rgba(255, 243, 214, 0.25)';
  const roadOffset = (state.distance * PX_PER_METRE) % 130;
  for (let rx = -roadOffset; rx < VIEW_WIDTH; rx += 130) {
    ctx.fillRect(rx, GROUND_Y + 46, 60, 6);
  }
}

function drawHud(ctx, state, best, muted) {
  const score = Math.floor(state.score);
  ctx.save();
  ctx.textAlign = 'left';
  // Score panel.
  ctx.fillStyle = 'rgba(43, 26, 16, 0.72)';
  roundRect(ctx, 20, 16, 300, 86, 12);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`SCORE ${score}`, 38, 50);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`BEST ${Math.max(best, score)}`, 38, 80);
  // Feathers (lives).
  for (let i = 0; i < 3; i += 1) {
    const fx = 240 + i * 24;
    ctx.fillStyle = i < state.feathers ? '#ffd640' : 'rgba(255, 243, 214, 0.25)';
    ctx.beginPath();
    ctx.ellipse(fx, 42, 8, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distance bar with the three zones and the window.
  const barX = 340;
  const barY = 26;
  const barW = 600;
  ctx.fillStyle = 'rgba(43, 26, 16, 0.72)';
  roundRect(ctx, barX - 10, barY - 8, barW + 20, 66, 12);
  ctx.fill();
  ctx.fillStyle = '#4a2c14';
  roundRect(ctx, barX, barY, barW, 16, 8);
  ctx.fill();
  const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#e8862e');
  grad.addColorStop(0.6, '#c97e2e');
  grad.addColorStop(1, '#5da24a');
  ctx.fillStyle = grad;
  roundRect(ctx, barX, barY, Math.max(8, barW * progress), 16, 8);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 15px Georgia, serif';
  for (let i = 0; i < ZONES.length; i += 1) {
    const zx = barX + (ZONES[i].until / ESCAPE_DISTANCE) * barW;
    ctx.fillRect(zx - 1, barY - 4, 2, 24);
  }
  ctx.fillText(`${Math.floor(state.distance)} m  ·  ${ZONES[state.zoneIndex].name}`, barX, barY + 42);
  ctx.fillText('ESCAPE ->', barX + barW - 86, barY + 42);
  // Stamina bar.
  ctx.fillStyle = 'rgba(43, 26, 16, 0.72)';
  roundRect(ctx, 960, 16, 220, 50, 12);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('DASH  SHIFT', 974, 38);
  ctx.fillStyle = '#4a2c14';
  roundRect(ctx, 974, 44, 192, 10, 5);
  ctx.fill();
  ctx.fillStyle = state.stamina >= 30 ? '#7ac74f' : '#d9382b';
  roundRect(ctx, 974, 44, 192 * (state.stamina / 100), 10, 5);
  ctx.fill();
  // Farmer proximity: how close the boots are.
  const farmerX = 20;
  const farmerY = 120;
  ctx.fillStyle = 'rgba(43, 26, 16, 0.72)';
  roundRect(ctx, farmerX, farmerY, 210, 40, 10);
  ctx.fill();
  const danger = 1 - Math.max(0, Math.min(1, (state.farmer.gap - 26) / 220));
  ctx.fillStyle = danger > 0.66 ? '#d9382b' : danger > 0.33 ? '#e8862e' : '#7ac74f';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(state.farmer.state === 'search' ? 'HE IS SEARCHING…' : state.farmer.state === 'lost' ? 'HE LOST YOU!' : 'FARMER', farmerX + 12, farmerY + 26);
  ctx.fillStyle = '#4a2c14';
  roundRect(ctx, farmerX + 120, farmerY + 12, 76, 14, 7);
  ctx.fill();
  ctx.fillStyle = danger > 0.66 ? '#d9382b' : '#e8862e';
  roundRect(ctx, farmerX + 120, farmerY + 12, 76 * danger, 14, 7);
  ctx.fill();
  // Mute state.
  ctx.fillStyle = 'rgba(43, 26, 16, 0.72)';
  roundRect(ctx, 1200, 16, 60, 40, 10);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(muted ? 'MUTE' : 'SOUND', 1230, 42);
  ctx.restore();
}

function drawButton(ctx, rect, label, primary) {
  ctx.save();
  ctx.fillStyle = primary ? '#d9382b' : 'rgba(43, 26, 16, 0.85)';
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 14);
  ctx.fill();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 9);
  ctx.restore();
}

function drawTitleScreen(ctx, state, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(43, 26, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('THANKSGIVING IS COMING — AND YOU ARE DINNER', VIEW_WIDTH / 2, 108);
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('TURKEY TROT', VIEW_WIDTH / 2, 208);
  ctx.fillStyle = '#ffd640';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('— Escape the Roast —', VIEW_WIDTH / 2, 262);
  drawTurkeyShape(ctx, VIEW_WIDTH / 2, 470, 1.7, 1.2, false, false);
  ctx.fillStyle = CREAM;
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Run from the farmyard, through the barn, out of the kitchen window.', VIEW_WIDTH / 2, 560);
  ctx.fillText('Jump the fences · Duck behind hay to hide · Dash when he closes in', VIEW_WIDTH / 2, 592);
  ctx.fillText('Grab corn for points · Dodge the oven and the carving knife', VIEW_WIDTH / 2, 624);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('SPACE / CLICK — jump      ↓ / S — hide      SHIFT — dash      P — pause      M — mute', VIEW_WIDTH / 2, 664);
  if (best > 0) {
    ctx.fillStyle = '#ffd640';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(`BEST ESCAPE SCORE: ${best}`, VIEW_WIDTH / 2, 700);
  }
  drawButton(ctx, { x: 490, y: 716, width: 300, height: 60 }, 'START THE RUN', true);
  ctx.restore();
}

function drawEndScreen(ctx, state, best, escaped) {
  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(38, 74, 30, 0.72)' : 'rgba(43, 26, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  if (escaped) {
    ctx.fillStyle = '#7ac74f';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('YOU ESCAPED!', VIEW_WIDTH / 2, 200);
    ctx.fillStyle = CREAM;
    ctx.font = '28px Georgia, serif';
    ctx.fillText('Out the kitchen window, over the fields, and into the wild.', VIEW_WIDTH / 2, 258);
    ctx.fillText('No roast tonight. Gobble gobble — freedom tastes better than gravy.', VIEW_WIDTH / 2, 296);
    drawTurkeyShape(ctx, VIEW_WIDTH / 2, 500, 1.7, 2.4, false, false);
  } else {
    ctx.fillStyle = '#ff8a5c';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('CAUGHT!', VIEW_WIDTH / 2, 200);
    ctx.fillStyle = CREAM;
    ctx.font = '28px Georgia, serif';
    ctx.fillText(`The farmer got you — ${state.caughtReason}.`, VIEW_WIDTH / 2, 258);
    ctx.fillText('The oven was already warm. Better luck next Thanksgiving.', VIEW_WIDTH / 2, 296);
    drawFarmerShape(ctx, VIEW_WIDTH / 2, 520, 1.2, 0.6, 'chase');
  }
  ctx.fillStyle = '#ffd640';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(`SCORE ${Math.floor(state.score)}   ·   ${Math.floor(state.distance)} m`, VIEW_WIDTH / 2, 560);
  ctx.fillStyle = CREAM;
  ctx.font = '22px Georgia, serif';
  const bestNow = Math.max(best, Math.floor(state.score));
  ctx.fillText(bestNow > Math.floor(state.score) ? `BEST ${bestNow}` : 'NEW BEST SCORE!', VIEW_WIDTH / 2, 598);
  drawButton(ctx, { x: 490, y: 640, width: 300, height: 64 }, 'RUN AGAIN', true);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawPlayScene(state, best, muted) {
    ctx.save();
    if (state.shake > 0) {
      const amount = state.shake * 14;
      ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
    }
    drawBackground(ctx, state, state.zoneIndex);

    for (const pickup of state.pickups) {
      const x = screenXOf(state, pickup.at);
      if (x > -40 && x < VIEW_WIDTH + 40) drawCornCob(ctx, x, GROUND_Y - pickup.y, pickup.golden, state.time);
    }

    // Hiding spots are drawn after the turkey, so the bird tucks behind them.
    const hidingSpots = [];
    for (const obstacle of state.obstacles) {
      const x = screenXOf(state, obstacle.at);
      if (x < -220 || x > VIEW_WIDTH + 220) continue;
      if (obstacle.hide) hidingSpots.push({ obstacle, x });
      else drawObstacleShape(ctx, obstacle, x, state.time);
    }

    const turkey = state.turkey;
    // A hit turkey flickers but never vanishes: it must stay visible in play.
    const flicker = state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    ctx.save();
    if (flicker) ctx.globalAlpha = 0.45;
    if (turkey.hidden) ctx.globalAlpha = 0.55;
    drawTurkeyShape(ctx, turkey.x, GROUND_Y - turkey.y, 1, turkey.runCycle, turkey.ducking, turkey.hidden);
    ctx.restore();
    for (const { obstacle, x } of hidingSpots) drawObstacleShape(ctx, obstacle, x, state.time);

    const farmerX = turkey.x - state.farmer.gap;
    if (farmerX > -160) {
      drawFarmerShape(ctx, farmerX, GROUND_Y, 1.15, state.farmer.stride, state.farmer.state);
    }

    if (state.zoneBanner > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.zoneBanner);
      ctx.textAlign = 'center';
      ctx.fillStyle = CREAM;
      ctx.font = 'bold 54px Georgia, serif';
      ctx.fillText(ZONES[state.zoneIndex].name, VIEW_WIDTH / 2, 300);
      ctx.font = '24px Georgia, serif';
      ctx.fillStyle = '#ffd98a';
      const captions = [
        'Fences, mud and hay — keep running!',
        'Dark, dusty, and he is listening…',
        'The oven is hot and the knife is out!',
      ];
      ctx.fillText(captions[state.zoneIndex], VIEW_WIDTH / 2, 340);
      ctx.restore();
    }

    if (state.flash > 0) {
      ctx.fillStyle = `rgba(217, 56, 43, ${state.flash * 0.8})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }
    ctx.restore();

    drawHud(ctx, state, best, muted);
  }

  return {
    /** Paint one frame. `screen` is one of the SCREEN_* constants. */
    draw(state, screen, best, muted) {
      ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      if (screen === SCREEN_TITLE) {
        drawBackground(ctx, state, 0);
        drawTurkeyShape(ctx, 300, GROUND_Y, 1, state.time * 6, false, false);
        drawFarmerShape(ctx, 980, GROUND_Y, 1.15, state.time * 6, 'chase');
        drawTitleScreen(ctx, state, best);
      } else if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
        drawPlayScene(state, best, muted);
        if (screen === SCREEN_PAUSED) {
          ctx.save();
          ctx.fillStyle = 'rgba(43, 26, 16, 0.66)';
          ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
          ctx.textAlign = 'center';
          ctx.fillStyle = CREAM;
          ctx.font = 'bold 72px Georgia, serif';
          ctx.fillText('PAUSED', VIEW_WIDTH / 2, 360);
          ctx.font = '24px Georgia, serif';
          ctx.fillText('Press P or click Resume to keep running.', VIEW_WIDTH / 2, 410);
          drawButton(ctx, { x: 490, y: 460, width: 300, height: 64 }, 'RESUME', true);
          ctx.restore();
        }
      } else {
        drawPlayScene(state, best, muted);
        drawEndScreen(ctx, state, best, state.escaped);
      }
    },
    drawButton,
  };
}

/** The buttons the title and end screens show, in canvas coordinates. */
export const TITLE_BUTTONS = {
  start: { x: 490, y: 716, width: 300, height: 60 },
};
export const END_BUTTONS = {
  again: { x: 490, y: 640, width: 300, height: 64 },
};
export const PAUSE_BUTTONS = {
  resume: { x: 490, y: 460, width: 300, height: 64 },
};

export function pointInRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}
