const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ICONS = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  messages: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  reels: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 3l3 6M15 3l3 6M10 13l5 3-5 3z"/>',
  creators: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  audience: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  account: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4l2.5 2.5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  thumbsUp: '<path d="M7 10v12M15 5.88L14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
  droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  zap: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>',
};

const REACTION_MAP = {
  '😂': { label: 'Laugh', icon: 'smile' },
  '🤣': { label: 'Hard laugh', icon: 'smile' },
  '❤': { label: 'Red heart', icon: 'heart' },
  '❤️': { label: 'Red heart', icon: 'heart' },
  '😭': { label: 'Loud cry', icon: 'droplet' },
  '😢': { label: 'Tear', icon: 'droplet' },
  '💛': { label: 'Yellow heart', icon: 'heart' },
  '💙': { label: 'Blue heart', icon: 'heart' },
  '🖤': { label: 'Black heart', icon: 'heart' },
  '🔥': { label: 'Fire', icon: 'flame' },
  '👍': { label: 'Thumbs up', icon: 'thumbsUp' },
  '👍🏻': { label: 'Thumbs up', icon: 'thumbsUp' },
  '🙏': { label: 'Folded hands', icon: 'star' },
  '🙏🏻': { label: 'Folded hands', icon: 'star' },
  '💀': { label: 'Dead laugh', icon: 'zap' },
  '😮': { label: 'Surprised', icon: 'zap' },
  '🤩': { label: 'Star struck', icon: 'star' },
  '😍': { label: 'Adore', icon: 'heart' },
  '🥹': { label: 'Touched', icon: 'heart' },
  '😔': { label: 'Down', icon: 'droplet' },
  '💯': { label: 'Hundred', icon: 'star' },
  '👏': { label: 'Clap', icon: 'thumbsUp' },
  '✨': { label: 'Sparkle', icon: 'star' },
  '🫠': { label: 'Melting', icon: 'smile' },
  '😑': { label: 'Blank stare', icon: 'smile' },
  '🩷': { label: 'Pink heart', icon: 'heart' },
  '🚮': { label: 'Trash', icon: 'close' },
};

const EMOJI_STRIP_RE = /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})(?:\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})|\uFE0F)*/gu;

function cleanText(str, fallback = '') {
  const out = String(str ?? '').replace(EMOJI_STRIP_RE, '').replace(/\s+/g, ' ').trim();
  return out || fallback;
}

function reactionInfo(glyph) {
  if (!glyph) return { label: 'Reaction', icon: 'heart' };
  const exact = REACTION_MAP[glyph];
  if (exact) return exact;
  const base = glyph.replace(/\uFE0F/g, '');
  if (REACTION_MAP[base]) return REACTION_MAP[base];
  if (glyph.includes('❤') || glyph.includes('♥') || glyph.includes('💖') || glyph.includes('💕') || glyph.includes('💗') || glyph.includes('🤍') || glyph.includes('🧡') || glyph.includes('💜') || glyph.includes('💚')) {
    return { label: 'Heart', icon: 'heart' };
  }
  if (glyph.includes('😂') || glyph.includes('🤣') || glyph.includes('😄') || glyph.includes('😁') || glyph.includes('😊') || glyph.includes('😅')) {
    return { label: 'Laugh', icon: 'smile' };
  }
  const cp = [...glyph][0]?.codePointAt(0)?.toString(16).toUpperCase();
  return { label: cp ? `Reaction U+${cp}` : 'Reaction', icon: 'star' };
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'messages', label: 'Messages' },
  { id: 'reels', label: 'Reels & likes' },
  { id: 'creators', label: 'Creators & tags' },
  { id: 'audience', label: 'Audience & stories' },
  { id: 'account', label: 'Account & footprint' },
];

const state = {
  data: null,
  view: 'overview',
  tz: 'ist',
  overviewSeries: 'messages',
  heatmapSource: 'dm',
  threadFilter: 'all',
  threadSearch: '',
  creatorTab: 'byAll',
  hashtagTab: 'viewed',
  adSearch: '',
  watchMode: 'actual',
  slideIdx: 0,
};

function svgIcon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

function esc(str) {
  return cleanText(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function fmtMonth(mk) {
  if (!mk || !mk.includes('-')) return mk || '';
  const [y, m] = mk.split('-').map(Number);
  return `${MONTHS[m - 1]} ${String(y).slice(2)}`;
}

function fmtHour(h) {
  if (h === 0) return '12a';
  if (h === 12) return '12p';
  return h < 12 ? `${h}a` : `${h - 12}p`;
}

function fmtHourLong(h) {
  const hr = h % 12 === 0 ? 12 : h % 12;
  const ap = h < 12 ? 'AM' : 'PM';
  return `${hr}:00 ${ap}`;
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

function winTag(label, accent = false) {
  return `<span class="win-tag${accent ? ' accent' : ''}">${esc(label)}</span>`;
}

function tzLabel() {
  return state.tz === 'ist' ? 'IST' : 'UTC';
}

function getHeatmap(source) {
  const d = state.data;
  if (source === 'dm') return state.tz === 'ist' ? d.messages.heatIst : d.messages.heatUtc;
  if (source === 'reels') return state.tz === 'ist' ? d.engagement.reelsViewed.heatIst : d.engagement.reelsViewed.heatUtc;
  if (source === 'likes') return state.tz === 'ist' ? d.engagement.liked.heatIst : d.engagement.liked.heatUtc;
  return d.account.security.loginsHeatIst;
}

// ---------- SVG Charts ----------

function renderLineChart(series, labels, opts = {}) {
  const w = 740, h = 280;
  const padL = 44, padR = 32, padT = 16, padB = 30;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxVal = Math.max(1, ...series.flatMap(s => s.values));
  const niceMax = Math.ceil(maxVal / Math.pow(10, Math.floor(Math.log10(maxVal)))) * Math.pow(10, Math.floor(Math.log10(maxVal)));
  const xAt = (i) => labels.length <= 1 ? padL + innerW / 2 : padL + (i / (labels.length - 1)) * innerW;
  const yAt = (v) => padT + innerH - (v / niceMax) * innerH;

  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const val = Math.round((niceMax * i) / 4);
    const y = yAt(val);
    grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>`;
    grid += `<text x="${padL - 8}" y="${y + 4}" fill="#706e69" font-size="10.5" font-family="JetBrains Mono, monospace" text-anchor="end">${fmt(val)}</text>`;
  }

  let xLabels = '';
  const step = Math.max(1, Math.ceil(labels.length / 8));
  labels.forEach((lbl, i) => {
    if (i % step === 0 || i === labels.length - 1) {
      const anchor = i === labels.length - 1 ? 'end' : (i === 0 ? 'start' : 'middle');
      xLabels += `<text x="${xAt(i)}" y="${h - 8}" fill="#706e69" font-size="10.5" font-family="JetBrains Mono, monospace" text-anchor="${anchor}">${esc(lbl)}</text>`;
    }
  });

  let paths = '';
  series.forEach((s, idx) => {
    const pts = s.values.map((v, i) => [xAt(i), yAt(v)]);
    let dLine = '';
    pts.forEach(([x, y], i) => {
      if (i === 0) dLine += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      else {
        const [px, py] = pts[i - 1];
        const cx = (px + x) / 2;
        dLine += ` C ${cx.toFixed(1)} ${py.toFixed(1)}, ${cx.toFixed(1)} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
    });
    if (idx === 0 && opts.area !== false) {
      const dArea = `${dLine} L ${pts[pts.length - 1][0].toFixed(1)} ${(padT + innerH).toFixed(1)} L ${pts[0][0].toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;
      paths += `<path d="${dArea}" fill="${s.color}" fill-opacity="0.10"/>`;
    }
    paths += `<path d="${dLine}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linecap="round"/>`;
    pts.forEach(([x, y], i) => {
      paths += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#171719" stroke="${s.color}" stroke-width="1.5" data-tip="${esc(`${labels[i]} · ${s.name}: ${fmt(s.values[i])}`)}"/>`;
    });
  });

  const legend = series.length > 1
    ? `<div class="chart-legend">${series.map(s => `<span class="legend-item"><span class="legend-dot" style="background:${s.color}"></span>${esc(s.name)}</span>`).join('')}</div>`
    : '';

  return `<div class="chart-wrap"><svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(opts.aria || 'Trend chart')}">${grid}${xLabels}${paths}</svg></div>${legend}`;
}

function renderBarChart(items, color = '#e26d5a', aria = 'Bar chart') {
  const w = 740, h = 212;
  const padL = 40, padR = 24, padT = 12, padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxVal = Math.max(1, ...items.map(i => i.value));
  const barSlot = innerW / Math.max(1, items.length);
  const barW = Math.max(4, barSlot * 0.64);

  let grid = '';
  for (let i = 0; i <= 3; i++) {
    const val = Math.round((maxVal * i) / 3);
    const y = padT + innerH - (val / maxVal) * innerH;
    grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(255,255,255,0.06)"/>`;
    grid += `<text x="${padL - 8}" y="${y + 4}" fill="#706e69" font-size="10.5" font-family="JetBrains Mono, monospace" text-anchor="end">${fmt(val)}</text>`;
  }

  let bars = '';
  const step = Math.max(1, Math.ceil(items.length / 8));
  items.forEach((it, idx) => {
    const bh = Math.max(2, (it.value / maxVal) * innerH);
    const x = padL + idx * barSlot + (barSlot - barW) / 2;
    const y = padT + innerH - bh;
    const isPeak = it.value === maxVal;
    bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${isPeak ? color : '#343439'}" data-tip="${esc(`${it.label}: ${fmt(it.value)}`)}"/>`;
    if (idx % step === 0 || idx === items.length - 1) {
      bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${h - 8}" fill="#706e69" font-size="10" font-family="JetBrains Mono, monospace" text-anchor="middle">${esc(it.label)}</text>`;
    }
  });

  return `<div class="chart-wrap"><svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(aria)}">${grid}${bars}</svg></div>`;
}

function renderHeatmap(matrix, unitLabel) {
  const maxVal = Math.max(1, ...matrix.flat());
  const peak = peakOf(matrix);
  const colorFor = (v) => {
    if (v <= 0) return '#1f1f22';
    const r = v / maxVal;
    if (r < 0.2) return 'rgba(226,109,90,0.22)';
    if (r < 0.45) return 'rgba(226,109,90,0.44)';
    if (r < 0.72) return 'rgba(226,109,90,0.70)';
    return '#e26d5a';
  };

  let html = '<div class="heatmap-scroll"><div class="heatmap-grid">';
  html += '<div></div>';
  for (let h = 0; h < 24; h++) {
    html += `<div class="hm-hour">${h % 3 === 0 ? fmtHour(h) : ''}</div>`;
  }
  for (let d = 0; d < 7; d++) {
    html += `<div class="hm-day">${DAYS[d]}</div>`;
    for (let h = 0; h < 24; h++) {
      const val = matrix[d][h];
      const tip = `${DAYS[d]} ${fmtHourLong(h)} ${tzLabel()} · ${fmt(val)} ${unitLabel}`;
      html += `<div class="hm-cell" style="background:${colorFor(val)}" data-tip="${esc(tip)}"></div>`;
    }
  }
  html += '</div></div>';
  html += `<div class="hm-legend">
    <span>Peak: <strong class="mono" style="color:var(--text-primary)">${DAYS[peak.day]} ${fmtHourLong(peak.hour)} ${tzLabel()}</strong> (${fmt(peak.count)} ${esc(unitLabel)})</span>
    <span class="hm-scale"><span>Less</span>
      <span class="hm-swatch" style="background:#1f1f22"></span>
      <span class="hm-swatch" style="background:rgba(226,109,90,0.22)"></span>
      <span class="hm-swatch" style="background:rgba(226,109,90,0.44)"></span>
      <span class="hm-swatch" style="background:rgba(226,109,90,0.70)"></span>
      <span class="hm-swatch" style="background:#e26d5a"></span>
      <span>More</span>
    </span>
  </div>`;
  return html;
}

function renderRankList(items, opts = {}) {
  if (!items.length) return '<p class="panel-sub">No entries found</p>';
  const maxVal = Math.max(1, ...items.map(i => i.count));
  const barCls = opts.muted ? 'bar-fill muted' : 'bar-fill';
  return `<div class="rank-list">${items.map(it => {
    const pct = Math.max(2, (it.count / maxVal) * 100);
    const labelHtml = it.href
      ? `<a href="${esc(it.href)}" target="_blank" rel="noreferrer">${esc(it.label)}</a>`
      : esc(it.label);
    return `<div class="rank-row">
      <div class="rank-meta">
        <span class="rank-label">${labelHtml}</span>
        <span class="rank-val">${esc(it.valText ?? fmt(it.count))}</span>
      </div>
      <div class="bar-track"><div class="${barCls}" style="width:${pct.toFixed(1)}%"></div></div>
    </div>`;
  }).join('')}</div>`;
}

// ---------- Views ----------

function viewOverview() {
  const d = state.data;
  const peakDm = peakOf(state.tz === 'ist' ? d.messages.heatIst : d.messages.heatUtc);
  const peakReel = peakOf(state.tz === 'ist' ? d.engagement.reelsViewed.heatIst : d.engagement.reelsViewed.heatUtc);
  const ov = d.overview.combinedMonthly;
  const labels = ov.map(m => fmtMonth(m.month));
  const reels30 = d.engagement.reelsViewed.types.reel;
  // Exact elapsed window in stories_viewed.html is ~30.0 calendar days (Nov 26 07:16 -> Dec 26 06:47 UTC-8).
  const reelsPerDay = Math.round(reels30 / 30);
  const estReelsYearly = Math.round((reels30 / 30) * 365);

  let series = [];
  if (state.overviewSeries === 'messages') {
    series = [{ name: 'Messages', color: '#e26d5a', values: ov.map(m => m.messages) }];
  } else if (state.overviewSeries === 'split') {
    series = [
      { name: 'Received', color: '#6ba3a8', values: ov.map(m => m.received) },
      { name: 'Sent', color: '#e26d5a', values: ov.map(m => m.sent) },
    ];
  } else {
    series = [
      { name: 'Saved', color: '#e26d5a', values: ov.map(m => m.saved) },
      { name: 'Liked', color: '#6ba3a8', values: ov.map(m => m.liked) },
      { name: 'Story likes', color: '#8c8a84', values: ov.map(m => m.storyLikes) },
    ];
  }

  const hmSource = state.heatmapSource;
  const hmUnits = { dm: 'messages', reels: 'reels', likes: 'likes', logins: 'logins' }[hmSource];
  const hmWin = { dm: '1 yr', reels: '30d', likes: '1 yr', logins: '1 yr' }[hmSource];

  const overlapItems = [
    { label: 'Viewed ∩ shared in DMs', count: d.overview.overlap.viewedAndShared },
    { label: 'Viewed ∩ saved', count: d.overview.overlap.viewedAndSaved },
    { label: 'Saved ∩ shared in DMs', count: d.overview.overlap.savedAndShared },
    { label: 'Liked ∩ shared in DMs', count: d.overview.overlap.likedAndShared },
    { label: 'Viewed ∩ liked', count: d.overview.overlap.viewedAndLiked },
    { label: 'Liked ∩ saved', count: d.overview.overlap.likedAndSaved },
  ];

  const totalActionsYr = d.messages.totalMessages
    + d.messages.totalReactions
    + d.engagement.liked.count
    + d.engagement.saved.count
    + d.engagement.storyLikes.count
    + d.engagement.comments.count
    + d.engagement.hype.count
    + d.engagement.polls.length
    + d.engagement.likedCommentsCount;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">2026 year in review</h1>
        <p class="page-sub">Full-year Instagram activity for @${esc(d.meta.handle)} · Dec 26, 2025 to Dec 26, 2026</p>
      </div>
      <div class="header-meta">
        ${winTag(`${fmt(totalActionsYr)} recorded actions`)}
        ${winTag(`Display: ${tzLabel()}`)}
        <button class="btn-primary btn-sm" id="heroRecapBtn" type="button">Play recap</button>
      </div>
    </div>

    <section class="stat-grid">
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Direct messages</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(d.messages.totalMessages)}</div>
        <div class="stat-note">${fmt(d.messages.totalSent)} sent · ${fmt(d.messages.totalReceived)} received</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Reels &amp; posts shared</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(d.messages.totalSharedLinks)}</div>
        <div class="stat-note">${Math.round((d.messages.totalSharedLinks / d.messages.totalMessages) * 100)}% of DMs across ${fmt(d.messages.totalThreads)} chats</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Reactions sent &amp; received</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(d.messages.totalReactions)}</div>
        <div class="stat-note">${svgIcon(reactionInfo(d.messages.topReactionEmojis[0]?.key).icon)}<span>Top: ${esc(reactionInfo(d.messages.topReactionEmojis[0]?.key).label)} (${fmt(d.messages.topReactionEmojis[0]?.count || 0)})</span></div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Likes &amp; saves</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(d.engagement.liked.count + d.engagement.saved.count)}</div>
        <div class="stat-note">${fmt(d.engagement.liked.count)} liked · ${fmt(d.engagement.saved.count)} saved</div>
      </div>
    </section>

    <section class="yearly-strip">
      <div class="mini-stat"><span class="mini-val">${fmt(d.engagement.storyLikes.count)}</span><span class="mini-lbl">Story likes · 1 yr</span></div>
      <div class="mini-stat"><span class="mini-val">${fmt(d.audience.stories.length)}</span><span class="mini-lbl">Stories posted · 1 yr</span></div>
      <div class="mini-stat"><span class="mini-val">${fmt(d.engagement.comments.count + d.engagement.hype.count)}</span><span class="mini-lbl">Comments &amp; hype · 1 yr</span></div>
      <div class="mini-stat"><span class="mini-val">${fmt(d.engagement.polls.length)}</span><span class="mini-lbl">Polls answered · 1 yr</span></div>
      <div class="mini-stat"><span class="mini-val">${fmt(d.account.security.loginsCount)}</span><span class="mini-lbl">Logins logged · 1 yr</span></div>
      <div class="mini-stat"><span class="mini-val">${DAYS[peakDm.day]} ${fmtHour(peakDm.hour)}</span><span class="mini-lbl">Peak DM hour · ${tzLabel()}</span></div>
    </section>

    <section class="grid-asymmetric">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Monthly rhythm</h2>${winTag('1 yr')}</div>
            <p class="panel-sub">Converted from fixed UTC−8 export timestamps to ${tzLabel()}</p>
          </div>
          <div class="tab-row">
            <button class="tab-btn${state.overviewSeries === 'messages' ? ' active' : ''}" data-ov-series="messages" type="button">Total DMs</button>
            <button class="tab-btn${state.overviewSeries === 'split' ? ' active' : ''}" data-ov-series="split" type="button">Sent vs received</button>
            <button class="tab-btn${state.overviewSeries === 'eng' ? ' active' : ''}" data-ov-series="eng" type="button">Likes &amp; saves</button>
          </div>
        </div>
        ${renderLineChart(series, labels, { aria: 'Monthly activity chart', area: state.overviewSeries === 'messages' })}
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Estimated Reels watch pace</h2>${winTag('Meta 30d limit', true)}</div>
            <p class="panel-sub">Instagram only exports 30 days of watch history, even on a 1-year download</p>
          </div>
        </div>
        <div class="pace-hero">
          <div class="pace-num">~${fmt(d.engagement.reelsViewed.watchTime.estActiveHoursPerYear)} hrs/yr</div>
          <div class="pace-sub">~${d.engagement.reelsViewed.watchTime.estActiveDaysPerYear} full days · ~${fmt(estReelsYearly)} reels/yr (~${fmt(reelsPerDay)}/day)</div>
        </div>
        <div class="pace-meta">
          <div class="pace-row"><span>Actual active time (30d)</span><span class="mono">${d.engagement.reelsViewed.watchTime.activeHours} hrs (${fmt(reels30)} reels)</span></div>
          <div class="pace-row"><span>Session span (≤5m gaps)</span><span class="mono">${d.engagement.reelsViewed.watchTime.sessionHours} hrs · ${d.engagement.reelsViewed.watchTime.sessions} sessions</span></div>
          <div class="pace-row"><span>Longest single binge</span><span class="mono">${d.engagement.reelsViewed.watchTime.longestSessionMin} min</span></div>
          <div class="pace-row"><span>Observed scroll speed</span><span class="mono">${d.engagement.reelsViewed.watchTime.itemsPerActiveMin} reels/min (~${d.engagement.reelsViewed.watchTime.avgSecPerItem}s)</span></div>
          <div class="pace-row"><span>Peak watch hour (${tzLabel()})</span><span class="mono">${DAYS[peakReel.day]} ${fmtHourLong(peakReel.hour)}</span></div>
        </div>
      </div>
    </section>

    <section class="grid-asymmetric">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Day × hour activity</h2>${winTag(hmWin)} ${winTag(tzLabel())}</div>
            <p class="panel-sub">Hover any cell for exact counts</p>
          </div>
          <div class="tab-row">
            <button class="tab-btn${hmSource === 'dm' ? ' active' : ''}" data-hm="dm" type="button">Messages</button>
            <button class="tab-btn${hmSource === 'reels' ? ' active' : ''}" data-hm="reels" type="button">Reels 30d</button>
            <button class="tab-btn${hmSource === 'likes' ? ' active' : ''}" data-hm="likes" type="button">Likes</button>
            <button class="tab-btn${hmSource === 'logins' ? ' active' : ''}" data-hm="logins" type="button">Logins</button>
          </div>
        </div>
        ${renderHeatmap(getHeatmap(hmSource), hmUnits)}
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Cross-file overlap</h2>${winTag('Shortcodes')}</div>
            <p class="panel-sub">Same Instagram post/reel appearing across files</p>
          </div>
        </div>
        ${renderRankList(overlapItems, { muted: true })}
      </div>
    </section>
  `;
}

function viewMessages() {
  const m = state.data.messages;
  const sentPct = (m.totalSent / Math.max(1, m.totalMessages)) * 100;
  const recvPct = 100 - sentPct;
  const q = state.threadSearch.trim().toLowerCase();

  const filtered = m.threads.filter(t => {
    if (state.threadFilter === 'group' && !t.isGroup) return false;
    if (state.threadFilter === 'dm' && (t.isGroup || t.source === 'threads')) return false;
    if (state.threadFilter === 'threads' && t.source !== 'threads') return false;
    if (q && !t.name.toLowerCase().includes(q)) return false;
    return true;
  });

  const rows = filtered.slice(0, 50).map(t => {
    const sp = (t.sent / Math.max(1, t.messages)) * 100;
    const typeLabel = t.source === 'threads' ? 'Threads' : (t.isGroup ? `Group · ${t.participantCount}` : '1:1');
    return `<tr>
      <td class="primary">${esc(t.name) || '<span style="color:var(--text-muted)">Unnamed thread</span>'}</td>
      <td><span class="type-badge">${esc(typeLabel)}</span></td>
      <td class="r mono">${fmt(t.messages)}</td>
      <td class="r">
        <div class="mini-split" data-tip="${esc(`Sent ${fmt(t.sent)} · Received ${fmt(t.received)}`)}">
          <div class="split-seg-a" style="width:${sp.toFixed(1)}%"></div>
          <div class="split-seg-b" style="width:${(100 - sp).toFixed(1)}%"></div>
        </div>
      </td>
      <td class="r mono">${fmt(t.sharedLinks)}</td>
      <td class="r mono">${fmt(t.reactions)}</td>
      <td class="r mono">${fmt(t.images + t.videos + t.audio + t.pdfs)}</td>
      <td class="r mono">${esc(t.lastDateIst || '—')}</td>
    </tr>`;
  }).join('');

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Messages</h1>
        <p class="page-sub">${fmt(m.instagramThreads)} Instagram threads and ${fmt(m.threadsAppThreads)} Threads App thread (5 metadata cards excluded)</p>
      </div>
      <div class="header-meta">${winTag('1 yr')}</div>
    </div>

    <section class="stat-grid">
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Total messages</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(m.totalMessages)}</div>
        <div class="stat-note">${fmt(m.totalSent)} sent · ${fmt(m.totalReceived)} received</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Shared IG links</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(m.totalSharedLinks)}</div>
        <div class="stat-note">${Math.round((m.totalSharedLinks / m.totalMessages) * 100)}% of all messages</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Reactions</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(m.totalReactions)}</div>
        <div class="stat-note">${svgIcon(reactionInfo(m.topReactionEmojis[0]?.key).icon)}<span>Top: ${esc(reactionInfo(m.topReactionEmojis[0]?.key).label)} (${fmt(m.topReactionEmojis[0]?.count || 0)})</span></div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Media attachments</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(m.totalImages + m.totalVideos + m.totalAudio + m.totalPdf)}</div>
        <div class="stat-note">${fmt(m.totalImages)} img · ${fmt(m.totalVideos)} vid · ${fmt(m.totalAudio)} audio · ${fmt(m.totalPdf)} pdf</div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div class="panel-title-group">
          <h2 class="panel-title">Sent vs received balance</h2>
          <p class="panel-sub">Identified by owner display name and "You sent an attachment." markers</p>
        </div>
        <span class="mono" style="font-size:12px;color:var(--text-secondary)">${sentPct.toFixed(1)}% sent · ${recvPct.toFixed(1)}% received</span>
      </div>
      <div class="split-bar">
        <div class="split-seg-a" style="width:${sentPct.toFixed(2)}%"></div>
        <div class="split-seg-b" style="width:${recvPct.toFixed(2)}%"></div>
      </div>
    </section>

    <section class="grid-wide-narrow">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <h2 class="panel-title">Top reactions</h2>
            <p class="panel-sub">Categorized by reaction type (no emojis rendered)</p>
          </div>
        </div>
        <div class="reaction-grid">
          ${m.topReactionEmojis.slice(0, 12).map(e => {
            const info = reactionInfo(e.key);
            return `
              <div class="reaction-card">
                <div class="reaction-left">
                  ${svgIcon(info.icon)}
                  <span class="reaction-name">${esc(info.label)}</span>
                </div>
                <span class="mono" style="font-size:12px;color:var(--text-secondary)">${fmt(e.count)}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <h2 class="panel-title">Most shared reels in DMs</h2>
            <p class="panel-sub">Top links by repeat shares across threads</p>
          </div>
        </div>
        ${renderRankList(m.topSharedReels.slice(0, 8).map(r => ({
          label: r.creator ? `@${r.creator} · ${r.code}` : r.code,
          href: r.url,
          count: r.count,
        })))}
      </div>
    </section>

    <section class="panel">
      <div class="toolbar">
        <div class="tab-row">
          <button class="tab-btn${state.threadFilter === 'all' ? ' active' : ''}" data-tfilter="all" type="button">All (${m.totalThreads})</button>
          <button class="tab-btn${state.threadFilter === 'dm' ? ' active' : ''}" data-tfilter="dm" type="button">1:1</button>
          <button class="tab-btn${state.threadFilter === 'group' ? ' active' : ''}" data-tfilter="group" type="button">Groups (${m.groupThreads})</button>
          <button class="tab-btn${state.threadFilter === 'threads' ? ' active' : ''}" data-tfilter="threads" type="button">Threads App (${m.threadsAppThreads})</button>
        </div>
        <input class="search-input" id="threadSearch" type="search" placeholder="Search" value="${esc(state.threadSearch)}" />
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Conversation</th>
              <th>Type</th>
              <th class="r">Messages</th>
              <th class="r">Sent / recv</th>
              <th class="r">Shares</th>
              <th class="r">Reactions</th>
              <th class="r">Media</th>
              <th class="r">Last active</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="8">No matching threads</td></tr>'}</tbody>
        </table>
      </div>
      ${filtered.length > 50 ? `<p class="panel-sub" style="margin-top:12px">Showing top 50 of ${fmt(filtered.length)} matching threads</p>` : ''}
    </section>
  `;
}

function viewReels() {
  const e = state.data.engagement;
  const wt = e.reelsViewed.watchTime;
  const wt7 = state.data.account.adsAndTracking.watchTime7d;
  const daily = e.reelsViewed.dailyIst.map(d => ({ label: d.date.slice(5), value: d.count }));
  const likedReelPct = (e.liked.types.reel / Math.max(1, e.liked.count)) * 100;
  const savedReelPct = (e.saved.types.reel / Math.max(1, e.saved.count)) * 100;

  const isActual = state.watchMode === 'actual';
  const secPer = isActual ? wt.avgSecPerItem : Number(state.watchMode);
  const hrs30 = isActual ? wt.activeHours : +((e.reelsViewed.count * secPer) / 3600).toFixed(1);
  const hrsPerDay = +(hrs30 / wt.elapsedDays).toFixed(2);
  const estYrHrs = isActual ? wt.estActiveHoursPerYear : Math.round(hrsPerDay * 365);
  const estYrDays = +(estYrHrs / 24).toFixed(1);
  const modeLabel = isActual ? `Actual active minutes (~${wt.avgSecPerItem}s/reel)` : `Assumed ${secPer}s/reel`;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Reels &amp; likes</h1>
        <p class="page-sub">Short-form viewing, estimated time spent, likes, saves, collections, polls, and comments</p>
      </div>
      <div class="header-meta">${winTag('30d viewed', true)}${winTag('1 yr liked/saved')}</div>
    </div>

    <div class="caveat-bar">
      ${svgIcon('info')}
      <span><strong>Export quirk:</strong> Meta placed ${fmt(e.reelsViewed.types.reel)} Reels and 1 video (0 stories) inside <code>story_interactions/stories_viewed.html</code>, covering only the last <strong>30 days</strong> (Nov 26 – Dec 26, 2026).</span>
    </div>

    <section class="panel">
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-title-row"><h2 class="panel-title">Estimated time spent scrolling</h2>${winTag('Meta 30d limit', true)}</div>
          <p class="panel-sub">${esc(modeLabel)} · based on minute-level timestamps across ${wt.elapsedDays} days</p>
        </div>
        <div class="tab-row">
          <button class="tab-btn${state.watchMode === 'actual' ? ' active' : ''}" data-wmode="actual" type="button">Timestamps</button>
          <button class="tab-btn${state.watchMode === '15' ? ' active' : ''}" data-wmode="15" type="button">15s</button>
          <button class="tab-btn${state.watchMode === '20' ? ' active' : ''}" data-wmode="20" type="button">20s</button>
          <button class="tab-btn${state.watchMode === '30' ? ' active' : ''}" data-wmode="30" type="button">30s</button>
          <button class="tab-btn${state.watchMode === '45' ? ' active' : ''}" data-wmode="45" type="button">45s</button>
        </div>
      </div>
      <div class="stat-grid" style="margin-bottom:16px">
        <div class="stat-card" style="background:var(--bg)">
          <div class="stat-head"><span class="stat-label">Last 30 days</span>${winTag('30d')}</div>
          <div class="stat-value" style="color:var(--accent)">${fmt(hrs30)}h</div>
          <div class="stat-note">${hrsPerDay} hrs / day average</div>
        </div>
        <div class="stat-card" style="background:var(--bg)">
          <div class="stat-head"><span class="stat-label">Projected yearly</span>${winTag('Est. 1 yr', true)}</div>
          <div class="stat-value">~${fmt(estYrHrs)}h</div>
          <div class="stat-note">~${estYrDays} full 24-hour days / year</div>
        </div>
        <div class="stat-card" style="background:var(--bg)">
          <div class="stat-head"><span class="stat-label">Session span</span>${winTag('≤5m gap')}</div>
          <div class="stat-value">${fmt(wt.sessionHours)}h</div>
          <div class="stat-note">${fmt(wt.sessions)} sessions · ${wt.avgSessionMin} min avg</div>
        </div>
        <div class="stat-card" style="background:var(--bg)">
          <div class="stat-head"><span class="stat-label">Longest binge</span>${winTag('30d')}</div>
          <div class="stat-value">${wt.longestSessionMin}m</div>
          <div class="stat-note">${wt.itemsPerActiveMin} reels / active min</div>
        </div>
      </div>
      <div class="pace-meta" style="padding-top:12px;border-top:1px solid var(--border)">
        <div class="pace-row"><span>Feed posts viewed (<code>posts_viewed.html</code> · 7d log)</span><span class="mono">${wt7.posts.activeMinutes} active min (~${wt7.posts.estActiveHoursPerYear} hrs/yr pace)</span></div>
        <div class="pace-row"><span>Ads encountered (<code>ads_viewed.html</code> · 7d log, upper bound*)</span><span class="mono">${wt7.ads.activeMinutes} active min (~${wt7.ads.estActiveHoursPerYear} hrs/yr pace)</span></div>
        <div class="pace-row"><span>Note on <code>videos_watched.html</code> (7d: ${wt7.videos.activeHours} hrs)</span><span class="mono">Overlaps Reels above — not added</span></div>
      </div>
      <p class="panel-sub" style="margin-top:10px">*Meta exports minute-level timestamps only, so an ad viewed briefly still counts as 1 active minute if isolated. Active-minute time avoids inflating gaps between sessions; session span includes short pauses (≤ 5 min).</p>
    </section>

    <section class="stat-grid">
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Reels viewed</span>${winTag('30d', true)}</div>
        <div class="stat-value">${fmt(e.reelsViewed.types.reel)}</div>
        <div class="stat-note">~${fmt(Math.round(e.reelsViewed.count / 30))} per day in window</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Liked posts</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(e.liked.count)}</div>
        <div class="stat-note">${fmt(e.liked.types.reel)} reels · ${fmt(e.liked.types.post)} posts</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Saved posts</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(e.saved.count)}</div>
        <div class="stat-note">${fmt(e.saved.types.reel)} reels · ${fmt(e.saved.types.post)} posts</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Story likes</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(e.storyLikes.count)}</div>
        <div class="stat-note">${fmt(e.comments.count)} comments · ${fmt(e.hype.count)} hype · ${fmt(e.polls.length)} polls</div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-title-row"><h2 class="panel-title">Daily reels viewed</h2>${winTag('30d', true)} ${winTag('IST')}</div>
          <p class="panel-sub">Count of watched items per day from Nov 26 to Dec 26, 2026</p>
        </div>
      </div>
      ${renderBarChart(daily, '#e26d5a', 'Daily reels viewed over 30 days')}
    </section>

    <section class="grid-halves">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <h2 class="panel-title">Format preference</h2>
            <p class="panel-sub">Reels vs feed posts/carousels</p>
          </div>
        </div>
        <div class="rank-list">
          <div class="rank-row">
            <div class="rank-meta"><span class="rank-label">Liked posts (${fmt(e.liked.types.reel)} reels / ${fmt(e.liked.types.post)} posts)</span><span class="rank-val">${likedReelPct.toFixed(0)}% reels</span></div>
            <div class="split-bar"><div class="split-seg-a" style="width:${likedReelPct.toFixed(1)}%"></div><div class="split-seg-b" style="width:${(100 - likedReelPct).toFixed(1)}%"></div></div>
          </div>
          <div class="rank-row" style="margin-top:8px">
            <div class="rank-meta"><span class="rank-label">Saved posts (${fmt(e.saved.types.reel)} reels / ${fmt(e.saved.types.post)} posts)</span><span class="rank-val">${savedReelPct.toFixed(0)}% reels</span></div>
            <div class="split-bar"><div class="split-seg-a" style="width:${savedReelPct.toFixed(1)}%"></div><div class="split-seg-b" style="width:${(100 - savedReelPct).toFixed(1)}%"></div></div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Saved collections</h2>${winTag('Lifetime')}</div>
            <p class="panel-sub">11 folders exported in saved_collections.html</p>
          </div>
        </div>
        ${renderRankList(e.saved.collections.map(c => ({
          label: `${c.name} (${c.privacy})`,
          count: c.itemCount,
          valText: `${fmt(c.itemCount)} items`,
        })), { muted: true })}
      </div>
    </section>

    <section class="grid-halves">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Poll interactions</h2>${winTag('1 yr')}</div>
            <p class="panel-sub">Sticker polls answered on stories</p>
          </div>
        </div>
        <div class="feed-list">
          ${e.polls.map(p => `
            <div class="feed-item">
              <div class="feed-item-top"><span>@${esc(p.owner)}</span><span class="mono">${esc(p.dateIst || '—')}</span></div>
              <div class="feed-item-text">${esc(p.question)}</div>
              <div class="poll-options">${p.options.map(o => `<span class="chip">${esc(o)}</span>`).join('')}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Comments &amp; hype</h2>${winTag('1 yr')}</div>
            <p class="panel-sub">Meta omits post URLs in HTML comment exports</p>
          </div>
        </div>
        <div class="feed-list">
          ${[...e.hype.items.map(x => ({ ...x, kind: 'Hype' })), ...e.comments.items.slice(0, 12).map(x => ({ ...x, kind: 'Comment' }))].map(it => `
            <div class="feed-item">
              <div class="feed-item-top"><span>${it.mediaOwner ? `@${esc(it.mediaOwner)}` : 'Unknown owner'} · ${esc(it.kind)}</span><span class="mono">${esc(it.dateIst || '—')}</span></div>
              <div class="feed-item-text">${esc(it.comment)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function viewCreators() {
  const e = state.data.engagement;
  const list = e.unifiedCreators[state.creatorTab] || [];
  const tagsMap = {
    viewed: e.reelsViewed.topHashtags,
    liked: e.liked.topHashtags,
    saved: e.saved.topHashtags,
  };
  const tags = tagsMap[state.hashtagTab] || [];
  const tagWin = state.hashtagTab === 'viewed' ? '30d' : '1 yr';

  const rows = list.map((c, idx) => `<tr>
    <td class="mono" style="color:var(--text-muted);width:36px">${idx + 1}</td>
    <td class="primary"><a href="https://www.instagram.com/${esc(c.username)}/" target="_blank" rel="noreferrer">@${esc(c.username)}</a></td>
    <td class="r mono">${fmt(c.viewed)}</td>
    <td class="r mono">${fmt(c.liked)}</td>
    <td class="r mono">${fmt(c.saved)}</td>
    <td class="r mono">${fmt(c.storyLiked)}</td>
    <td class="r mono">${fmt(c.dmShared)}</td>
  </tr>`).join('');

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Creators &amp; hashtags</h1>
        <p class="page-sub">Unified leaderboard joined by creator username across all HTML files</p>
      </div>
      <div class="header-meta">${winTag('30d viewed')}${winTag('1 yr actions')}</div>
    </div>

    <section class="grid-asymmetric">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <h2 class="panel-title">Creator leaderboard</h2>
            <p class="panel-sub">Click any handle to open profile on Instagram</p>
          </div>
          <div class="tab-row">
            <button class="tab-btn${state.creatorTab === 'byAll' ? ' active' : ''}" data-ctab="byAll" type="button">Overall</button>
            <button class="tab-btn${state.creatorTab === 'byLiked' ? ' active' : ''}" data-ctab="byLiked" type="button">Liked</button>
            <button class="tab-btn${state.creatorTab === 'bySaved' ? ' active' : ''}" data-ctab="bySaved" type="button">Saved</button>
            <button class="tab-btn${state.creatorTab === 'byViewed' ? ' active' : ''}" data-ctab="byViewed" type="button">Viewed 30d</button>
            <button class="tab-btn${state.creatorTab === 'byStoryLiked' ? ' active' : ''}" data-ctab="byStoryLiked" type="button">Story likes</button>
            <button class="tab-btn${state.creatorTab === 'byDmShared' ? ' active' : ''}" data-ctab="byDmShared" type="button">DM shared</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Creator</th>
                <th class="r">Viewed</th>
                <th class="r">Liked</th>
                <th class="r">Saved</th>
                <th class="r">Story</th>
                <th class="r">DM</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Top hashtags</h2>${winTag(tagWin)}</div>
            <p class="panel-sub">Extracted from nested Hashtags cards</p>
          </div>
          <div class="tab-row">
            <button class="tab-btn${state.hashtagTab === 'viewed' ? ' active' : ''}" data-htab="viewed" type="button">Viewed</button>
            <button class="tab-btn${state.hashtagTab === 'liked' ? ' active' : ''}" data-htab="liked" type="button">Liked</button>
            <button class="tab-btn${state.hashtagTab === 'saved' ? ' active' : ''}" data-htab="saved" type="button">Saved</button>
          </div>
        </div>
        ${renderRankList(tags.slice(0, 18).map(t => ({ label: `#${t.key}`, count: t.count })), { muted: state.hashtagTab !== 'viewed' })}
      </div>
    </section>
  `;
}

function viewAudience() {
  const a = state.data.audience;
  const r = a.reach;
  const inter = a.interactions;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Audience &amp; stories</h1>
        <p class="page-sub">${esc(a.dateRange)} insights snapshot joined with your 15 exported story videos</p>
      </div>
      <div class="header-meta">${winTag('90d insights')}${winTag('1 yr stories')}</div>
    </div>

    <section class="stat-grid">
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Total followers</span>${winTag('90d')}</div>
        <div class="stat-value">${fmt(a.followersTotal)}</div>
        <div class="stat-note">${esc(a.followersDelta || `${a.follows90d} follows / ${a.unfollows90d} unfollows`)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Accounts reached</span>${winTag('90d')}</div>
        <div class="stat-value">${fmt(r.accountsReached)}</div>
        <div class="stat-note">${esc(r.delta)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Impressions</span>${winTag('90d')}</div>
        <div class="stat-value">${fmt(r.impressions)}</div>
        <div class="stat-note">${esc(r.impressionsDelta)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Profile visits</span>${winTag('90d')}</div>
        <div class="stat-value">${fmt(r.profileVisits)}</div>
        <div class="stat-note">${fmt(inter.total)} total interactions (${fmt(inter.stories)} story, ${fmt(inter.reels)} reels)</div>
      </div>
    </section>

    <section class="grid-halves">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <h2 class="panel-title">Top cities &amp; countries</h2>
            <p class="panel-sub">Share of followers in 90-day snapshot</p>
          </div>
        </div>
        ${renderRankList(a.cities.map(c => ({ label: c.label, count: c.value, valText: `${c.value}%` })))}
        <div style="height:20px"></div>
        ${renderRankList(a.countries.map(c => ({ label: c.label, count: c.value, valText: `${c.value}%` })), { muted: true })}
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <h2 class="panel-title">Age &amp; gender breakdown</h2>
            <p class="panel-sub">All genders combined plus total split</p>
          </div>
        </div>
        ${renderRankList(a.ageAll.map(c => ({ label: c.label, count: c.value, valText: `${c.value}%` })), { muted: true })}
        <div style="margin-top:20px">
          <div class="rank-meta" style="margin-bottom:8px">
            <span class="rank-label">Men ${a.menPct}% · Women ${a.womenPct}%</span>
            <span class="rank-val">Reach: ${r.followersPct}% followers</span>
          </div>
          <div class="split-bar">
            <div class="split-seg-a" style="width:${a.menPct}%"></div>
            <div class="split-seg-b" style="width:${a.womenPct}%"></div>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-title-row"><h2 class="panel-title">Your exported stories</h2>${winTag('1 yr')}</div>
          <p class="panel-sub">Click any card to preview the local video and full navigation stats</p>
        </div>
      </div>
      <div class="stories-grid">
        ${a.stories.map((s, idx) => `
          <button class="story-card" data-story-idx="${idx}" type="button">
            <div class="story-thumb">
              ${s.mediaUrl ? `<video src="${esc(s.mediaUrl)}" muted preload="metadata" playsinline></video>` : ''}
            </div>
            <div>
              <div class="story-date">${esc(s.dateIst || '—')}</div>
              <div class="story-caption">${esc(s.caption)}</div>
            </div>
            <div class="story-stats">
              <div><div class="story-stat-val">${fmt(s.reached)}</div><div class="story-stat-lbl">Reached</div></div>
              <div><div class="story-stat-val">${fmt(s.impressions)}</div><div class="story-stat-lbl">Views</div></div>
              <div><div class="story-stat-val">${fmt(s.replies)}</div><div class="story-stat-lbl">Replies</div></div>
            </div>
          </button>
        `).join('')}
      </div>
    </section>
  `;
}

function viewAccount() {
  const ac = state.data.account;
  const conn = ac.connections;
  const ads = ac.adsAndTracking;
  const q = state.adSearch.trim().toLowerCase();
  const advSample = ads.advertisersSample.filter(n => !q || n.toLowerCase().includes(q));
  const loginChart = ac.security.loginsMonthly.map(m => ({ label: fmtMonth(m.month), value: m.count }));

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Account &amp; footprint</h1>
        <p class="page-sub">Connections, logins, ad targeting footprint, and off-Meta tracking (PII excluded)</p>
      </div>
      <div class="header-meta">${winTag(`Joined ${state.data.meta.signupDate}`)}</div>
    </div>

    <div class="caveat-bar">
      ${svgIcon('info')}
      <span><strong>Retention window caveat:</strong> <code>followers_1.html</code> holds only <strong>${fmt(conn.newFollowersInExport)}</strong> new followers gained during this 1-year export (vs <strong>${fmt(state.data.audience.followersTotal)}</strong> total followers in Audience Insights). Do not subtract it from your ${fmt(conn.followingTotal)} following count to infer non-followers.</span>
    </div>

    <section class="stat-grid">
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Following</span>${winTag('Lifetime')}</div>
        <div class="stat-value">${fmt(conn.followingTotal)}</div>
        <div class="stat-note">Since ${esc(conn.followingSince || '2021')} · ${fmt(conn.recentlyUnfollowed)} recently unfollowed</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">New followers</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(conn.newFollowersInExport)}</div>
        <div class="stat-note">${fmt(conn.blocked)} blocked · ${fmt(conn.threadsFollowers)}/${fmt(conn.threadsFollowing)} Threads</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Advertisers</span>${winTag('Snapshot')}</div>
        <div class="stat-value">${fmt(ads.advertisersCount)}</div>
        <div class="stat-note">${fmt(ads.categories.length)} ad categories · ${fmt(ads.topics.length)} topic updates</div>
      </div>
      <div class="stat-card">
        <div class="stat-head"><span class="stat-label">Logins logged</span>${winTag('1 yr')}</div>
        <div class="stat-value">${fmt(ac.security.loginsCount)}</div>
        <div class="stat-note">${fmt(ac.security.logoutsCount)} logouts · ${fmt(ac.security.statusChanges.length)} status changes</div>
      </div>
    </section>

    <section class="grid-asymmetric">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Login cadence</h2>${winTag('1 yr')}</div>
            <p class="panel-sub">Aggregated from exact ISO-8601 UTC timestamps (IPs, cookies &amp; device IDs dropped)</p>
          </div>
        </div>
        ${renderBarChart(loginChart, '#6ba3a8', 'Monthly login count')}
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Recent 7-day feed logs</h2>${winTag('7d')}</div>
            <p class="panel-sub">Dec 19 – Dec 26 rolling snapshots</p>
          </div>
        </div>
        ${renderRankList([
          { label: 'Videos watched', count: ads.videosWatched7d },
          { label: 'Posts viewed', count: ads.postsViewed7d },
          { label: 'Threads viewed (IG links)', count: ads.threadsViewed7d },
          { label: 'Ads viewed', count: ads.adsViewed7d },
        ], { muted: true })}
        <p class="panel-sub" style="margin-top:12px">${ads.threadsViewedOverlapWithPosts} of ${ads.threadsViewed7d} URLs in <code>threads_viewed.html</code> overlap <code>posts_viewed.html</code>.</p>
      </div>
    </section>

    <section class="grid-halves">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <h2 class="panel-title">Ad categories used to reach you</h2>
            <p class="panel-sub">${fmt(ads.categories.length)} inferred categories</p>
          </div>
        </div>
        <div class="tag-cloud">${ads.categories.map(c => `<span class="chip">${esc(c)}</span>`).join('')}</div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title-group">
            <div class="panel-title-row"><h2 class="panel-title">Off-Meta activity</h2>${winTag('Lifetime')}</div>
            <p class="panel-sub">${fmt(ads.offMeta.businessCount)} businesses · ${fmt(ads.offMeta.totalEvents)} events</p>
          </div>
        </div>
        ${renderRankList(ads.offMeta.apps.slice(0, 10).map(a => ({
          label: a.name,
          count: a.eventCount,
          valText: `${a.eventCount} · ${a.events[0]}`,
        })), { muted: true })}
      </div>
    </section>

    <section class="panel">
      <div class="toolbar">
        <div class="panel-title-group">
          <h2 class="panel-title">Advertiser list preview</h2>
          <p class="panel-sub">First 60 of ${fmt(ads.advertisersCount)} matched advertisers</p>
        </div>
        <input class="search-input" id="adSearch" type="search" placeholder="Search" value="${esc(state.adSearch)}" />
      </div>
      <div class="tag-cloud">${advSample.map(n => `<span class="chip">${esc(n)}</span>`).join('') || '<span class="panel-sub">No match in preview sample</span>'}</div>
    </section>
  `;
}

// ---------- Recap Slide Deck ----------

function buildSlides() {
  const d = state.data;
  const peakDm = peakOf(state.tz === 'ist' ? d.messages.heatIst : d.messages.heatUtc);
  const peakReel = peakOf(state.tz === 'ist' ? d.engagement.reelsViewed.heatIst : d.engagement.reelsViewed.heatUtc);
  const topThread = d.messages.threads[0];
  const topDm1 = d.messages.threads.find(t => !t.isGroup);
  const topLiked = d.engagement.liked.topCreators[0];
  const topSaved = d.engagement.saved.topCreators[0];
  const topStory = [...d.audience.stories].sort((a, b) => b.reached - a.reached)[0];

  const reels30 = d.engagement.reelsViewed.types.reel;
  const estReelsYearly = Math.round((reels30 / 30) * 365);

  const sentPct = (d.messages.totalSent / Math.max(1, d.messages.totalMessages)) * 100;
  const topReactions = d.messages.topReactionEmojis.slice(0, 3).map(e => {
    const info = reactionInfo(e.key);
    return { label: info.label, icon: info.icon, count: e.count };
  });

  return [
    {
      icon: 'calendar',
      eyebrow: `Instagram Wrapped · Full year (${d.meta.requestedStart} to ${d.meta.requestedEnd})`,
      figure: '2026',
      headline: `@${d.meta.handle}, your full year on Instagram`,
      body: `Compiled locally from ${fmt(d.meta.sourceFiles)} export files (${d.meta.sourceSizeMb} MB). All times converted from Meta's fixed UTC−8 display offset to ${tzLabel()}`,
      metrics: [
        { val: fmt(d.messages.totalMessages), lbl: 'Direct messages (1 yr)' },
        { val: fmt(d.messages.totalSharedLinks), lbl: 'Reels & posts shared (1 yr)' },
        { val: fmt(d.engagement.liked.count + d.engagement.saved.count), lbl: 'Likes & saves (1 yr)' },
      ],
    },
    {
      icon: 'messages',
      eyebrow: 'Direct messages · 1 yr',
      figure: fmt(d.messages.totalMessages),
      headline: `Across ${fmt(d.messages.totalThreads)} chats, ${Math.round((d.messages.totalSharedLinks / d.messages.totalMessages) * 100)}% were shared posts`,
      body: `Top group chat "${topThread.name}" led with ${fmt(topThread.messages)} messages. Top 1:1 thread was "${topDm1?.name || '—'}" with ${fmt(topDm1?.messages || 0)} messages.`,
      visual: `<div class="slide-visual"><div class="split-bar"><div class="split-seg-a" style="width:${sentPct.toFixed(1)}%"></div><div class="split-seg-b" style="width:${(100 - sentPct).toFixed(1)}%"></div></div></div>`,
      metrics: [
        { val: fmt(d.messages.totalSent), lbl: 'Messages sent' },
        { val: fmt(d.messages.totalReceived), lbl: 'Messages received' },
        { val: fmt(d.messages.totalSharedLinks), lbl: 'Reels & posts shared' },
      ],
    },
    {
      icon: 'reels',
      eyebrow: 'Reels watch pace · est. from Meta 30-day log',
      figure: `~${fmt(d.engagement.reelsViewed.watchTime.estActiveHoursPerYear)} hrs`,
      headline: `Roughly ${d.engagement.reelsViewed.watchTime.estActiveDaysPerYear} full days a year spent on Reels`,
      body: `From minute-level timestamps across 29.98 days (Nov 26 to Dec 26), you logged ${d.engagement.reelsViewed.watchTime.activeHours} active hours (${fmt(reels30)} reels, ~${d.engagement.reelsViewed.watchTime.avgSecPerItem}s/reel). Longest binge: ${d.engagement.reelsViewed.watchTime.longestSessionMin} minutes straight.`,
      metrics: [
        { val: `${d.engagement.reelsViewed.watchTime.activeHours}h`, lbl: 'Active time (30d)' },
        { val: `${d.engagement.reelsViewed.watchTime.sessionHours}h`, lbl: 'Session span (30d)' },
        { val: `~${fmt(Math.round(estReelsYearly / 1000))}k`, lbl: 'Projected reels / yr' },
      ],
    },
    {
      icon: 'clock',
      eyebrow: `Peak hours · ${tzLabel()}`,
      figure: `${DAYS[peakDm.day]} ${fmtHourLong(peakDm.hour)}`,
      headline: 'When your inbox hits its loudest hour',
      body: `Your busiest DM slot carried ${fmt(peakDm.count)} messages. Your Reels viewing peaked on ${DAYS[peakReel.day]} at ${fmtHourLong(peakReel.hour)} ${tzLabel()} (${fmt(peakReel.count)} reels).`,
      metrics: [
        { val: `${DAYS[peakReel.day]} ${fmtHour(peakReel.hour)}`, lbl: 'Peak reels hour' },
        { val: fmt(d.account.security.loginsCount), lbl: 'Logins logged (1 yr)' },
        { val: tzLabel(), lbl: 'Corrected timezone' },
      ],
    },
    {
      icon: 'heart',
      eyebrow: 'Reactions · 1 yr',
      figure: fmt(d.messages.totalReactions),
      headline: `${topReactions[0]?.label || 'Laugh'} led with ${fmt(topReactions[0]?.count || 0)} reactions`,
      body: `Out of ${fmt(d.messages.totalReactions)} total reactions across your inbox, your top three response types accounted for the vast majority of replies.`,
      visual: `<div class="slide-visual">${renderRankList(topReactions.map(r => ({ label: r.label, count: r.count })))}</div>`,
      metrics: topReactions.map(r => ({ val: fmt(r.count), lbl: r.label })),
    },
    {
      icon: 'bookmark',
      eyebrow: 'Curated taste · 1 yr',
      figure: fmt(d.engagement.saved.count),
      headline: 'Saved posts outpaced likes more than 2 to 1',
      body: `You saved ${fmt(d.engagement.saved.types.reel)} reels and ${fmt(d.engagement.saved.types.post)} posts across ${fmt(d.engagement.saved.collections.length)} collections, and liked ${fmt(d.engagement.liked.count)} posts total.`,
      metrics: [
        { val: `@${topLiked?.key || '—'}`, lbl: `Top liked (${topLiked?.count || 0})` },
        { val: `@${topSaved?.key || '—'}`, lbl: `Top saved (${topSaved?.count || 0})` },
        { val: fmt(d.engagement.storyLikes.count), lbl: 'Story likes' },
      ],
    },
    {
      icon: 'audience',
      eyebrow: 'Stories & audience · 90d snapshot',
      figure: fmt(d.audience.followersTotal),
      headline: `Followers reached ${fmt(d.audience.reach.accountsReached)} accounts in ${d.audience.dateRange}`,
      body: topStory ? `Your top exported story ("${topStory.caption}") reached ${fmt(topStory.reached)} accounts with ${fmt(topStory.impressions)} impressions and ${fmt(topStory.replies)} replies.` : '',
      metrics: [
        { val: d.audience.cities[0] ? `${d.audience.cities[0].label} ${d.audience.cities[0].value}%` : '—', lbl: 'Top city' },
        { val: fmt(d.audience.stories.length), lbl: 'Exported stories' },
        { val: fmt(d.audience.reach.profileVisits), lbl: 'Profile visits (90d)' },
      ],
    },
    {
      icon: 'shield',
      eyebrow: 'Digital footprint',
      figure: fmt(d.account.adsAndTracking.advertisersCount),
      headline: 'Advertisers matched your profile data',
      body: `Alongside ${fmt(d.account.adsAndTracking.categories.length)} ad interest categories and ${fmt(d.account.adsAndTracking.offMeta.businessCount)} off-Meta businesses (${fmt(d.account.adsAndTracking.offMeta.totalEvents)} events).`,
      metrics: [
        { val: d.meta.signupDate.slice(0, 4), lbl: 'Account created' },
        { val: fmt(d.account.connections.followingTotal), lbl: 'Following' },
        { val: fmt(d.account.adsAndTracking.adsViewed7d), lbl: 'Ads viewed (7d)' },
      ],
    },
  ];
}

function renderRecap() {
  const slides = buildSlides();
  state.slideIdx = Math.max(0, Math.min(slides.length - 1, state.slideIdx));
  const s = slides[state.slideIdx];

  document.getElementById('recapProgress').innerHTML = slides.map((_, i) => {
    const cls = i < state.slideIdx ? 'done' : (i === state.slideIdx ? 'active' : '');
    return `<div class="recap-bar ${cls}"><div class="recap-bar-fill"></div></div>`;
  }).join('');
  document.getElementById('recapCounter').textContent = `${state.slideIdx + 1} / ${slides.length}`;
  document.getElementById('prevSlideBtn').disabled = state.slideIdx === 0;
  document.getElementById('nextSlideBtn').textContent = state.slideIdx === slides.length - 1 ? 'Done' : 'Next';

  document.getElementById('recapStage').innerHTML = `
    <div class="slide-card">
      <div class="slide-top">
        <div class="slide-eyebrow">${esc(s.eyebrow)}</div>
        <div class="slide-icon-box" aria-hidden="true">${svgIcon(s.icon)}</div>
      </div>
      <div class="slide-figure">${esc(s.figure)}</div>
      <h2 class="slide-headline">${esc(s.headline)}</h2>
      <p class="slide-body">${esc(s.body)}</p>
      ${s.visual || ''}
      <div class="slide-metrics">
        ${s.metrics.map(m => `<div><div class="slide-metric-val">${esc(m.val)}</div><div class="slide-metric-lbl">${esc(m.lbl)}</div></div>`).join('')}
      </div>
    </div>
  `;
}

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = cleanText(text).split(' ');
  let line = '';
  let lineCount = 0;
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
      line = words[i];
      lineCount++;
      if (lineCount >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

async function renderSlideToStoryBlob(slide, index, total) {
  if (document.fonts?.ready) await document.fonts.ready;
  const W = 1080, H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background (matches darkroom graphite palette)
  ctx.fillStyle = '#0f0f10';
  ctx.fillRect(0, 0, W, H);

  // Subtle top progress ticks
  const barGap = 12;
  const barX = 72;
  const barW = (W - barX * 2 - barGap * (total - 1)) / total;
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i === index ? '#e8725a' : (i < index ? '#85858b' : '#232325');
    drawRoundRect(ctx, barX + i * (barW + barGap), 116, barW, 6, 3);
    ctx.fill();
  }

  // Brand lockup top
  ctx.fillStyle = '#e8725a';
  drawRoundRect(ctx, 72, 168, 20, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#ededed';
  ctx.font = '500 32px "DM Sans", sans-serif';
  ctx.fillText('Archive 2026', 108, 190);
  ctx.fillStyle = '#85858b';
  ctx.font = '400 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${index + 1} / ${total}`, W - 72, 189);
  ctx.textAlign = 'left';

  // Framed editorial card
  const cx = 72, cy = 300, cw = W - 144, ch = 1320;
  ctx.fillStyle = '#19191b';
  drawRoundRect(ctx, cx, cy, cw, ch, 40);
  ctx.fill();
  ctx.strokeStyle = 'rgba(237, 237, 237, 0.10)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle top highlight inside card
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.moveTo(cx + 44, cy + 2);
  ctx.lineTo(cx + cw - 44, cy + 2);
  ctx.stroke();

  // Eyebrow + bespoke SVG icon emblem
  ctx.fillStyle = '#85858b';
  ctx.font = '400 26px "JetBrains Mono", monospace';
  wrapCanvasText(ctx, slide.eyebrow, cx + 64, cy + 108, cw - 240, 36, 2);

  const iconBoxSize = 92;
  const ix = cx + cw - 64 - iconBoxSize;
  const iy = cy + 64;
  ctx.fillStyle = '#141415';
  drawRoundRect(ctx, ix, iy, iconBoxSize, iconBoxSize, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(237, 237, 237, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw the slide's exact SVG icon geometry onto the 1080x1920 canvas
  const rawSvg = ICONS[slide.icon] || ICONS.star;
  ctx.save();
  ctx.translate(ix + 22, iy + 22);
  ctx.scale(48 / 24, 48 / 24);
  ctx.strokeStyle = '#e8725a';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pm of rawSvg.matchAll(/<path[^>]*d="([^"]+)"/g)) ctx.stroke(new Path2D(pm[1]));
  for (const cm of rawSvg.matchAll(/<circle[^>]*cx="([^"]+)"[^>]*cy="([^"]+)"[^>]*r="([^"]+)"/g)) {
    ctx.beginPath(); ctx.arc(Number(cm[1]), Number(cm[2]), Number(cm[3]), 0, Math.PI * 2); ctx.stroke();
  }
  for (const rm of rawSvg.matchAll(/<rect[^>]*x="([^"]+)"[^>]*y="([^"]+)"[^>]*width="([^"]+)"[^>]*height="([^"]+)"(?:[^>]*rx="([^"]+)")?/g)) {
    drawRoundRect(ctx, Number(rm[1]), Number(rm[2]), Number(rm[3]), Number(rm[4]), Number(rm[5] || 0)); ctx.stroke();
  }
  ctx.restore();

  // Display figure (Instrument Serif)
  ctx.fillStyle = '#ededed';
  ctx.font = '400 184px "Instrument Serif", Georgia, serif';
  const figText = cleanText(slide.figure);
  const figWidth = ctx.measureText(figText).width;
  if (figWidth > cw - 128) ctx.font = '400 132px "Instrument Serif", Georgia, serif';
  ctx.fillText(figText, cx + 64, cy + 440);

  // Headline (Instrument Serif)
  ctx.fillStyle = '#ededed';
  ctx.font = '400 72px "Instrument Serif", Georgia, serif';
  let nextY = wrapCanvasText(ctx, slide.headline, cx + 64, cy + 564, cw - 128, 84, 3);

  // Body (DM Sans)
  ctx.fillStyle = '#a1a1a6';
  ctx.font = '400 34px "DM Sans", sans-serif';
  wrapCanvasText(ctx, slide.body, cx + 64, nextY + 32, cw - 128, 52, 4);

  // Divider + 3 metrics at bottom of card
  const my = cy + ch - 250;
  ctx.strokeStyle = 'rgba(237, 237, 237, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 64, my);
  ctx.lineTo(cx + cw - 64, my);
  ctx.stroke();

  const metrics = slide.metrics || [];
  const colW = (cw - 128) / Math.max(1, metrics.length);
  metrics.forEach((m, i) => {
    const mx = cx + 64 + i * colW;
    ctx.fillStyle = '#ededed';
    ctx.font = '500 42px "JetBrains Mono", monospace';
    ctx.fillText(cleanText(m.val), mx, my + 88);
    ctx.fillStyle = '#85858b';
    ctx.font = '400 24px "DM Sans", sans-serif';
    wrapCanvasText(ctx, m.lbl, mx, my + 132, colW - 20, 30, 2);
  });

  // Footer attribution
  ctx.fillStyle = '#85858b';
  ctx.font = '400 26px "JetBrains Mono", monospace';
  ctx.fillText(`@${state.data.meta.handle}`, 72, H - 180);
  ctx.textAlign = 'right';
  ctx.fillText(`Dec 2025 – Dec 2026 · ${tzLabel()}`, W - 72, H - 180);
  ctx.textAlign = 'left';

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG export failed')), 'image/png');
  });
}

async function handleStoryExport(mode) {
  const slides = buildSlides();
  const slide = slides[state.slideIdx];
  const dlBtn = document.getElementById('downloadStoryBtn');
  const shBtn = document.getElementById('shareStoryBtn');
  const prevDl = dlBtn.innerHTML;
  const prevSh = shBtn.innerHTML;
  try {
    const targetBtn = mode === 'share' ? shBtn : dlBtn;
    targetBtn.textContent = 'Rendering...';
    const blob = await renderSlideToStoryBlob(slide, state.slideIdx, slides.length);
    const filename = `instagram-wrapped-2026-slide-${state.slideIdx + 1}.png`;
    const file = new File([blob], filename, { type: 'image/png' });

    if (mode === 'share' && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Instagram Archive 2026' });
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (mode === 'share') {
        targetBtn.textContent = 'Saved PNG (share on mobile)';
        setTimeout(() => { targetBtn.innerHTML = prevSh; }, 2600);
        return;
      }
    }
    dlBtn.innerHTML = prevDl;
    shBtn.innerHTML = prevSh;
  } catch (err) {
    dlBtn.innerHTML = prevDl;
    shBtn.innerHTML = prevSh;
    if (err?.name !== 'AbortError') console.error('Story export error:', err);
  }
}

function openRecap() {
  state.slideIdx = 0;
  document.getElementById('recapOverlay').hidden = false;
  renderRecap();
}

function closeRecap() {
  document.getElementById('recapOverlay').hidden = true;
}

function openNotes() {
  const d = state.data;
  document.getElementById('notesBody').innerHTML = `
    <div>
      <h3>Timezone correction</h3>
      <p>Meta's HTML export renders displayed timestamps at fixed <strong>UTC−8 year-round (no DST)</strong>, despite labeling the header string "UTC". Verified on both summer and winter entries in <code>login_activity.html</code>. This app adds <strong>+13:30</strong> for IST and <strong>+8:00</strong> for UTC.</p>
    </div>
    <div>
      <h3>Mixed retention windows</h3>
      <ul>
        <li><strong>1 year:</strong> Direct messages (44,081), liked posts (367), saved posts (809), story likes (237), logins (60), exported stories (15).</li>
        <li><strong>90 days (Sep 27 – Dec 25):</strong> Audience insights (151 total followers), reach (79), impressions (140).</li>
        <li><strong>30 days (Nov 26 – Dec 26):</strong> <code>stories_viewed.html</code> — actually 10,550 Reels and 1 video (0 stories).</li>
        <li><strong>7 days (Dec 19 – Dec 26):</strong> Posts viewed (62), videos watched (183), ads viewed (20), threads viewed (62 IG links, 29 overlap posts viewed).</li>
        <li><strong>Lifetime / partial:</strong> Following (194 since ${esc(d.account.connections.followingSince)}), off-Meta activity (21 events), <code>followers_1.html</code> (only 16 new followers from the requested year).</li>
      </ul>
    </div>
    <div>
      <h3>Privacy guarantees</h3>
      <p>This dashboard reads only <code>web/data/wrapped.json</code> (93 KB) plus your profile photo and 15 own stories. Raw emails, phone numbers, IP addresses, cookies, device IDs, GPS coordinates, synced contacts, and DM text bodies are stripped during parsing and never written to <code>web/</code>.</p>
    </div>
  `;
  document.getElementById('notesOverlay').hidden = false;
}

function openStory(idx) {
  const s = state.data.audience.stories[idx];
  if (!s) return;
  document.getElementById('storyModalTitle').textContent = s.dateIst || 'Story preview';
  document.getElementById('storyModalBody').innerHTML = `
    ${s.mediaUrl ? `<video class="story-player" src="${esc(s.mediaUrl)}" controls autoplay playsinline></video>` : ''}
    <p style="color:var(--text-primary)">${esc(s.caption)}</p>
  <div class="stat-grid" style="grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:0">
      <div class="stat-card" style="padding:10px 12px;gap:2px"><span class="stat-label">Reached</span><div class="mono" style="font-size:17px;color:var(--text-primary)">${fmt(s.reached)}</div></div>
      <div class="stat-card" style="padding:10px 12px;gap:2px"><span class="stat-label">Impressions</span><div class="mono" style="font-size:17px;color:var(--text-primary)">${fmt(s.impressions)}</div></div>
      <div class="stat-card" style="padding:10px 12px;gap:2px"><span class="stat-label">Replies</span><div class="mono" style="font-size:17px;color:var(--text-primary)">${fmt(s.replies)}</div></div>
      <div class="stat-card" style="padding:10px 12px;gap:2px"><span class="stat-label">Forward</span><div class="mono" style="font-size:17px;color:var(--text-primary)">${fmt(s.forward)}</div></div>
      <div class="stat-card" style="padding:10px 12px;gap:2px"><span class="stat-label">Exited</span><div class="mono" style="font-size:17px;color:var(--text-primary)">${fmt(s.exited)}</div></div>
      <div class="stat-card" style="padding:10px 12px;gap:2px"><span class="stat-label">Next story</span><div class="mono" style="font-size:17px;color:var(--text-primary)">${fmt(s.nextStory)}</div></div>
    </div>
  `;
  document.getElementById('storyOverlay').hidden = false;
}

// ---------- Render & Wiring ----------

function renderView() {
  const container = document.getElementById('viewContainer');
  const map = {
    overview: viewOverview,
    messages: viewMessages,
    reels: viewReels,
    creators: viewCreators,
    audience: viewAudience,
    account: viewAccount,
  };
  container.innerHTML = (map[state.view] || viewOverview)();
  container.hidden = false;

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === state.view);
  });

  // Wire view-local controls
  document.getElementById('heroRecapBtn')?.addEventListener('click', openRecap);
  container.querySelectorAll('[data-ov-series]').forEach(b => b.addEventListener('click', () => { state.overviewSeries = b.dataset.ovSeries; renderView(); }));
  container.querySelectorAll('[data-hm]').forEach(b => b.addEventListener('click', () => { state.heatmapSource = b.dataset.hm; renderView(); }));
  container.querySelectorAll('[data-tfilter]').forEach(b => b.addEventListener('click', () => { state.threadFilter = b.dataset.tfilter; renderView(); }));
  container.querySelectorAll('[data-ctab]').forEach(b => b.addEventListener('click', () => { state.creatorTab = b.dataset.ctab; renderView(); }));
  container.querySelectorAll('[data-htab]').forEach(b => b.addEventListener('click', () => { state.hashtagTab = b.dataset.htab; renderView(); }));
  container.querySelectorAll('[data-wmode]').forEach(b => b.addEventListener('click', () => { state.watchMode = b.dataset.wmode; renderView(); }));
  container.querySelectorAll('[data-story-idx]').forEach(b => b.addEventListener('click', () => openStory(Number(b.dataset.storyIdx))));

  const ts = document.getElementById('threadSearch');
  if (ts) ts.addEventListener('input', () => {
    const pos = ts.selectionStart;
    state.threadSearch = ts.value;
    renderView();
    const next = document.getElementById('threadSearch');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });
  const ads = document.getElementById('adSearch');
  if (ads) ads.addEventListener('input', () => {
    const pos = ads.selectionStart;
    state.adSearch = ads.value;
    renderView();
    const next = document.getElementById('adSearch');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });
}

function setupShell() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    const meta = NAV_ITEMS.find(n => n.id === btn.dataset.view);
    btn.innerHTML = `${svgIcon(meta.id)}<span>${esc(meta.label)}</span>`;
    btn.addEventListener('click', () => {
      state.view = meta.id;
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarBackdrop').classList.remove('open');
      renderView();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  });

  document.getElementById('menuToggleBtn').innerHTML = svgIcon('menu');
  document.getElementById('closeRecapBtn').innerHTML = svgIcon('close');
  document.getElementById('closeNotesBtn').innerHTML = svgIcon('close');
  document.getElementById('closeStoryBtn').innerHTML = svgIcon('close');
  document.getElementById('downloadStoryBtn').innerHTML = `${svgIcon('download')}<span>Download story PNG</span>`;
  document.getElementById('shareStoryBtn').innerHTML = `${svgIcon('share')}<span>Share to story</span>`;
  document.getElementById('downloadStoryBtn').addEventListener('click', () => handleStoryExport('download'));
  document.getElementById('shareStoryBtn').addEventListener('click', () => handleStoryExport('share'));

  const toggleMenu = (open) => {
    document.getElementById('sidebar').classList.toggle('open', open);
    document.getElementById('sidebarBackdrop').classList.toggle('open', open);
  };
  document.getElementById('menuToggleBtn').addEventListener('click', () => toggleMenu(true));
  document.getElementById('sidebarBackdrop').addEventListener('click', () => toggleMenu(false));

  document.querySelectorAll('[data-tz]').forEach(btn => btn.addEventListener('click', () => {
    state.tz = btn.dataset.tz;
    document.querySelectorAll('[data-tz]').forEach(b => b.classList.toggle('active', b.dataset.tz === state.tz));
    document.getElementById('tzCaption').textContent = state.tz === 'ist'
      ? 'Source offset fixed UTC−8 (+13:30 to IST)'
      : 'Source offset fixed UTC−8 (+8:00 to UTC)';
    renderView();
    if (!document.getElementById('recapOverlay').hidden) renderRecap();
  }));

  document.getElementById('startRecapBtn').addEventListener('click', openRecap);
  document.getElementById('mobileRecapBtn').addEventListener('click', openRecap);
  document.getElementById('closeRecapBtn').addEventListener('click', closeRecap);
  document.getElementById('prevSlideBtn').addEventListener('click', () => { state.slideIdx--; renderRecap(); });
  document.getElementById('nextSlideBtn').addEventListener('click', () => {
    if (state.slideIdx >= buildSlides().length - 1) closeRecap();
    else { state.slideIdx++; renderRecap(); }
  });

  document.getElementById('openNotesBtn').addEventListener('click', openNotes);
  document.getElementById('closeNotesBtn').addEventListener('click', () => { document.getElementById('notesOverlay').hidden = true; });
  document.getElementById('notesOverlay').addEventListener('click', (e) => { if (e.target.id === 'notesOverlay') e.currentTarget.hidden = true; });

  const closeStory = () => {
    const ov = document.getElementById('storyOverlay');
    ov.querySelector('video')?.pause();
    ov.hidden = true;
  };
  document.getElementById('closeStoryBtn').addEventListener('click', closeStory);
  document.getElementById('storyOverlay').addEventListener('click', (e) => { if (e.target.id === 'storyOverlay') closeStory(); });

  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('recapOverlay').hidden) {
      if (e.key === 'ArrowRight') {
        if (state.slideIdx < buildSlides().length - 1) { state.slideIdx++; renderRecap(); }
      } else if (e.key === 'ArrowLeft') {
        if (state.slideIdx > 0) { state.slideIdx--; renderRecap(); }
      } else if (e.key === 'Escape') closeRecap();
    } else if (e.key === 'Escape') {
      document.getElementById('notesOverlay').hidden = true;
      closeStory();
    }
  });

  // Shared hover tooltip for charts and heatmap cells
  const tipEl = document.getElementById('tooltip');
  document.addEventListener('pointermove', (e) => {
    const target = e.target.closest?.('[data-tip]');
    if (!target) { tipEl.hidden = true; return; }
    tipEl.textContent = target.getAttribute('data-tip');
    tipEl.hidden = false;
    const x = Math.min(window.innerWidth - tipEl.offsetWidth - 12, e.clientX + 14);
    const y = Math.min(window.innerHeight - tipEl.offsetHeight - 12, e.clientY + 14);
    tipEl.style.left = `${Math.max(8, x)}px`;
    tipEl.style.top = `${Math.max(8, y)}px`;
  });
  document.addEventListener('pointerleave', () => { tipEl.hidden = true; });
}

async function init() {
  setupShell();
  try {
    const res = await fetch('data/wrapped.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.data = await res.json();
    document.getElementById('sidebarHandle').textContent = `@${state.data.meta.handle}`;
    document.getElementById('ownerStrip').innerHTML = `
      ${state.data.meta.profilePhoto ? `<img class="owner-avatar" src="${esc(state.data.meta.profilePhoto)}" alt="${esc(state.data.meta.displayName)}" />` : ''}
      <div class="owner-meta">
        <span class="owner-name">${esc(state.data.meta.displayName)}</span>
        <span class="owner-sub">Joined ${esc(state.data.meta.signupDate.slice(0, 4))} · local only</span>
      </div>
    `;
    document.getElementById('loadingState').hidden = true;
    renderView();
  } catch (err) {
    document.getElementById('loadingState').textContent = `Failed to load data/wrapped.json (${err.message}). Run: node scripts/parse-export.mjs`;
  }
}

init();
