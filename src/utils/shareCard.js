// Generates crisp editorial PNG recap cards (9:16 Story or 4:5 Feed) 100% locally via Canvas.
import { getWatchTimeRange } from './format.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function fmtHour(h) {
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:00 ${h < 12 ? 'AM' : 'PM'}`;
}

function peakOf(matrix) {
  let best = { day: 0, hour: 0, count: 0 };
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      if ((matrix?.[d]?.[h] || 0) > best.count) best = { day: d, hour: h, count: matrix[d][h] };
    }
  }
  return best;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function generateShareCardBlob(dataset, opts = {}) {
  const {
    format = 'story', // 'story' (1080x1920) | 'feed' (1080x1350)
    hideIdentity = false,
    tzLabel = 'UTC',
  } = opts;

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const W = 1080;
  const H = format === 'story' ? 1920 : 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Darkroom graphite backdrop
  ctx.fillStyle = '#0f0f10';
  ctx.fillRect(0, 0, W, H);

  // Subtle top editorial grid sheen
  const grad = ctx.createRadialGradient(W * 0.85, H * 0.12, 40, W * 0.85, H * 0.12, 680);
  grad.addColorStop(0, 'rgba(232, 114, 90, 0.14)');
  grad.addColorStop(1, 'rgba(232, 114, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const pad = 76;
  const cardX = pad;
  const cardY = format === 'story' ? 130 : 72;
  const cardW = W - pad * 2;
  const cardH = H - cardY * 2;

  // Inner editorial frame
  roundRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fillStyle = '#171719';
  ctx.fill();
  ctx.strokeStyle = 'rgba(237, 237, 237, 0.11)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = cardX + 68;
  const innerW = cardW - 136;

  // Brand lockup
  roundRect(ctx, innerX, cardY + 68, 22, 22, 6);
  ctx.fillStyle = '#e8725a';
  ctx.fill();
  ctx.font = '500 28px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#ededed';
  ctx.fillText('Wrappify-Insta', innerX + 38, cardY + 89);

  const year = dataset.meta.detectedYear || String(new Date().getFullYear());
  ctx.font = '400 22px "JetBrains Mono", monospace';
  ctx.fillStyle = '#85858b';
  const tagText = `${year} RECAP`;
  const tagW = ctx.measureText(tagText).width;
  ctx.fillText(tagText, innerX + innerW - tagW, cardY + 88);

  // Subtle divider
  ctx.strokeStyle = 'rgba(237, 237, 237, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, cardY + 128);
  ctx.lineTo(innerX + innerW, cardY + 128);
  ctx.stroke();

  // Headline & handle
  const handleLine = hideIdentity ? 'Anonymous archive' : `@${dataset.meta.handle}`;
  ctx.font = '400 26px "JetBrains Mono", monospace';
  ctx.fillStyle = '#e8725a';
  ctx.fillText(handleLine, innerX, cardY + (format === 'story' ? 210 : 186));

  ctx.font = `400 ${format === 'story' ? 116 : 92}px "Instrument Serif", Georgia, serif`;
  ctx.fillStyle = '#ededed';
  const headline = format === 'story' ? 'Your year on\nInstagram.' : 'Your year in numbers.';
  const hLines = headline.split('\n');
  let curY = cardY + (format === 'story' ? 336 : 292);
  for (const hl of hLines) {
    ctx.fillText(hl, innerX, curY);
    curY += format === 'story' ? 114 : 92;
  }

  // Hero stat row
  const m = dataset.messages;
  const e = dataset.engagement;
  const wt = e.reelsViewed?.watchTime;
  const wtRange = getWatchTimeRange(wt, e.reelsViewed?.count);
  const peakDm = peakOf(m.heat);
  const topSharedPct = m.totalMessages > 0 ? Math.round((m.totalSharedLinks / m.totalMessages) * 100) : 0;

  const stats = [
    { label: 'DIRECT MESSAGES', value: fmt(m.totalMessages), sub: `${fmt(m.totalSent)} sent · ${fmt(m.totalReceived)} recv` },
    { label: 'REELS & POSTS SHARED', value: fmt(m.totalSharedLinks), sub: `${topSharedPct}% of all messages` },
    { label: 'LIKES & SAVES', value: fmt(e.liked.count + e.saved.count), sub: `${fmt(e.liked.count)} liked · ${fmt(e.saved.count)} saved` },
    {
      label: 'REELS TIME (EST.)',
      value: wtRange
        ? (wtRange.canForecast ? `~${fmt(wtRange.lowYrHrs)}–${fmt(wtRange.highYrHrs)}h` : `~${fmt(wtRange.lowHrs)}–${fmt(wtRange.highHrs)}h`)
        : '—',
      sub: wtRange
        ? (wtRange.canForecast ? `~${wtRange.lowYrDays}–${wtRange.highYrDays} days/yr · 30–60s/reel` : `${wt.elapsedDays}d log · 30–60s/reel`)
        : 'Not in export',
    },
    { label: `PEAK DM HOUR (${tzLabel})`, value: m.totalMessages > 0 ? `${DAYS[peakDm.day]} ${fmtHour(peakDm.hour)}` : '—', sub: m.totalMessages > 0 ? `${fmt(peakDm.count)} msgs in slot` : 'No DM timestamps' },
    { label: 'ADVERTISERS MATCHED', value: fmt(dataset.account.adsAndTracking.advertisersCount), sub: `${fmt(dataset.account.adsAndTracking.categories.length)} interest categories` },
  ];

  const gridTop = curY + (format === 'story' ? 76 : 44);
  const cols = 2;
  const gap = 24;
  const boxW = (innerW - gap) / cols;
  const boxH = format === 'story' ? 236 : 168;

  stats.forEach((st, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = innerX + col * (boxW + gap);
    const y = gridTop + row * (boxH + gap);

    roundRect(ctx, x, y, boxW, boxH, 22);
    ctx.fillStyle = '#121214';
    ctx.fill();
    ctx.strokeStyle = 'rgba(237, 237, 237, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '400 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#85858b';
    ctx.fillText(st.label, x + 28, y + (format === 'story' ? 52 : 42));

    ctx.font = `500 ${format === 'story' ? 58 : 44}px "DM Sans", system-ui, sans-serif`;
    ctx.fillStyle = idx === 3 ? '#e8725a' : '#ededed';
    ctx.fillText(st.value, x + 28, y + (format === 'story' ? 142 : 104), boxW - 56);

    ctx.font = '400 20px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#a1a1a6';
    const subLines = wrapText(ctx, st.sub, boxW - 56);
    ctx.fillText(subLines[0] || '', x + 28, y + (format === 'story' ? 196 : 142));
  });

  // Footer
  const footY = cardY + cardH - 64;
  ctx.strokeStyle = 'rgba(237, 237, 237, 0.08)';
  ctx.beginPath();
  ctx.moveTo(innerX, footY - 40);
  ctx.lineTo(innerX + innerW, footY - 40);
  ctx.stroke();

  ctx.font = '400 22px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#a1a1a6';
  ctx.fillText('100% private · parsed locally in browser', innerX, footY);

  ctx.font = '400 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#6ba3a8';
  const rTxt = `${fmt(dataset.messages.totalReactions)} reactions`;
  const rW = ctx.measureText(rTxt).width;
  ctx.fillText(rTxt, innerX + innerW - rW, footY);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not generate share card image.'));
    }, 'image/png');
  });
}

// Renders any individual Recap slide to a crisp 1080x1920 (9:16) Instagram Story PNG.
export async function generateSlideStoryBlob(slide, opts = {}) {
  const {
    index = 0,
    total = 8,
    iconSvg = '',
    handle = '',
    hideIdentity = false,
    tzLabel = 'UTC',
    year = String(new Date().getFullYear()),
  } = opts;

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Darkroom graphite backdrop
  ctx.fillStyle = '#0f0f10';
  ctx.fillRect(0, 0, W, H);

  // Top progress ticks
  const barGap = 12;
  const barX = 76;
  const barW = (W - barX * 2 - barGap * (total - 1)) / total;
  for (let i = 0; i < total; i++) {
    roundRect(ctx, barX + i * (barW + barGap), 116, barW, 6, 3);
    ctx.fillStyle = i === index ? '#e8725a' : (i < index ? '#85858b' : '#232325');
    ctx.fill();
  }

  // Brand lockup
  roundRect(ctx, 76, 168, 22, 22, 6);
  ctx.fillStyle = '#e8725a';
  ctx.fill();
  ctx.font = '500 28px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#ededed';
  ctx.fillText('Wrappify-Insta', 114, 189);
  ctx.font = '400 24px "JetBrains Mono", monospace';
  ctx.fillStyle = '#85858b';
  ctx.textAlign = 'right';
  ctx.fillText(`${index + 1} / ${total}`, W - 76, 188);
  ctx.textAlign = 'left';

  // Framed editorial card
  const cx = 76;
  const cy = 280;
  const cw = W - 152;
  const ch = 1360;
  roundRect(ctx, cx, cy, cw, ch, 40);
  ctx.fillStyle = '#171719';
  ctx.fill();
  ctx.strokeStyle = 'rgba(237, 237, 237, 0.11)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Eyebrow + bespoke SVG emblem (zero emojis)
  ctx.fillStyle = '#85858b';
  ctx.font = '400 24px "JetBrains Mono", monospace';
  const eyeLines = wrapText(ctx, slide.eyebrow || '', cw - 250).slice(0, 2);
  eyeLines.forEach((l, i) => ctx.fillText(l, cx + 68, cy + 108 + i * 34));

  const iconSize = 92;
  const ix = cx + cw - 68 - iconSize;
  const iy = cy + 64;
  roundRect(ctx, ix, iy, iconSize, iconSize, 22);
  ctx.fillStyle = '#121214';
  ctx.fill();
  ctx.strokeStyle = 'rgba(237, 237, 237, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (iconSvg) {
    ctx.save();
    ctx.translate(ix + 22, iy + 22);
    ctx.scale(48 / 24, 48 / 24);
    ctx.strokeStyle = '#e8725a';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const pm of iconSvg.matchAll(/<path[^>]*d="([^"]+)"/g)) ctx.stroke(new Path2D(pm[1]));
    for (const cm of iconSvg.matchAll(/<circle[^>]*cx="([^"]+)"[^>]*cy="([^"]+)"[^>]*r="([^"]+)"/g)) {
      ctx.beginPath(); ctx.arc(Number(cm[1]), Number(cm[2]), Number(cm[3]), 0, Math.PI * 2); ctx.stroke();
    }
    for (const rm of iconSvg.matchAll(/<rect[^>]*x="([^"]+)"[^>]*y="([^"]+)"[^>]*width="([^"]+)"[^>]*height="([^"]+)"(?:[^>]*rx="([^"]+)")?/g)) {
      roundRect(ctx, Number(rm[1]), Number(rm[2]), Number(rm[3]), Number(rm[4]), Number(rm[5] || 0)); ctx.stroke();
    }
    ctx.restore();
  }

  // Display figure
  const fig = String(slide.figure || '');
  ctx.fillStyle = '#ededed';
  ctx.font = '400 176px "Instrument Serif", Georgia, serif';
  if (ctx.measureText(fig).width > cw - 136) {
    ctx.font = '400 124px "Instrument Serif", Georgia, serif';
  }
  ctx.fillText(fig, cx + 68, cy + 440);

  // Headline
  ctx.font = '400 72px "Instrument Serif", Georgia, serif';
  ctx.fillStyle = '#ededed';
  const hLines = wrapText(ctx, slide.headline || '', cw - 136).slice(0, 3);
  let curY = cy + 564;
  for (const hl of hLines) {
    ctx.fillText(hl, cx + 68, curY);
    curY += 84;
  }

  // Body
  ctx.font = '400 32px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#a1a1a6';
  const bLines = wrapText(ctx, slide.body || '', cw - 136).slice(0, 4);
  curY += 28;
  for (const bl of bLines) {
    ctx.fillText(bl, cx + 68, curY);
    curY += 50;
  }

  // Bottom metrics row
  const metrics = slide.metrics || [];
  const my = cy + ch - 252;
  ctx.strokeStyle = 'rgba(237, 237, 237, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 68, my);
  ctx.lineTo(cx + cw - 68, my);
  ctx.stroke();

  const colW = (cw - 136) / Math.max(1, metrics.length);
  metrics.forEach((m, i) => {
    const mx = cx + 68 + i * colW;
    ctx.fillStyle = '#ededed';
    ctx.font = '500 40px "JetBrains Mono", monospace';
    ctx.fillText(String(m.val ?? ''), mx, my + 88);
    ctx.fillStyle = '#85858b';
    ctx.font = '400 24px "DM Sans", system-ui, sans-serif';
    const lblLines = wrapText(ctx, m.lbl || '', colW - 20).slice(0, 2);
    lblLines.forEach((ll, j) => ctx.fillText(ll, mx, my + 132 + j * 30));
  });

  // Footer
  ctx.fillStyle = '#85858b';
  ctx.font = '400 24px "JetBrains Mono", monospace';
  ctx.fillText(hideIdentity || !handle ? 'Anonymous archive' : `@${handle}`, 76, H - 176);
  ctx.textAlign = 'right';
  ctx.fillText(`${year} recap · ${tzLabel}`, W - 76, H - 176);
  ctx.textAlign = 'left';

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not generate slide story image.'));
    }, 'image/png');
  });
}
