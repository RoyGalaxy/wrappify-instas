export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getWatchTimeRange(wt, itemCount, lowSec = 30, highSec = 60) {
  if (!wt) return null;
  const count = itemCount || wt.items || 0;
  const days = Math.max(0.05, wt.elapsedDays);
  const lowHrs = +((count * lowSec) / 3600).toFixed(1);
  const highHrs = +((count * highSec) / 3600).toFixed(1);
  // Need at least 3 days of watch history before projecting an annual pace.
  const canForecast = wt.elapsedDays >= 3;
  const lowHrsPerDay = canForecast ? +(lowHrs / days).toFixed(2) : null;
  const highHrsPerDay = canForecast ? +(highHrs / days).toFixed(2) : null;
  const lowYrHrs = canForecast ? Math.round(lowHrsPerDay * 365) : null;
  const highYrHrs = canForecast ? Math.round(highHrsPerDay * 365) : null;
  return {
    lowSec,
    highSec,
    lowHrs,
    highHrs,
    canForecast,
    lowHrsPerDay,
    highHrsPerDay,
    lowYrHrs,
    highYrHrs,
    lowYrDays: canForecast ? +(lowYrHrs / 24).toFixed(1) : null,
    highYrDays: canForecast ? +(highYrHrs / 24).toFixed(1) : null,
  };
}

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'messages', label: 'Messages' },
  { id: 'reels', label: 'Reels & likes' },
  { id: 'creators', label: 'Creators & tags' },
  { id: 'audience', label: 'Audience & stories' },
  { id: 'account', label: 'Account & footprint' },
];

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

export function cleanText(str, fallback = '') {
  const out = String(str ?? '').replace(EMOJI_STRIP_RE, '').replace(/\s+/g, ' ').trim();
  return out || fallback;
}

export function safeHref(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return '';
    return u.href;
  } catch {
    return '';
  }
}

export function reactionInfo(glyph) {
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

export function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

export function fmtMonth(mk) {
  if (!mk || !mk.includes('-')) return mk || '';
  const [y, m] = mk.split('-').map(Number);
  return `${MONTHS[(m || 1) - 1]} ${String(y).slice(2)}`;
}

export function fmtHour(h) {
  if (h === 0) return '12a';
  if (h === 12) return '12p';
  return h < 12 ? `${h}a` : `${h - 12}p`;
}

export function fmtHourLong(h) {
  const hr = h % 12 === 0 ? 12 : h % 12;
  const ap = h < 12 ? 'AM' : 'PM';
  return `${hr}:00 ${ap}`;
}

export function peakOf(matrix) {
  let best = { day: 0, hour: 0, count: 0 };
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      if ((matrix?.[d]?.[h] || 0) > best.count) best = { day: d, hour: h, count: matrix[d][h] };
    }
  }
  return best;
}

export function getHeatmap(data, source) {
  if (!data) return [];
  if (source === 'dm') return data.messages.heat;
  if (source === 'reels') return data.engagement.reelsViewed.heat;
  if (source === 'likes') return data.engagement.liked.heat;
  return data.account.security.loginsHeat;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildSlides(data, { tzLabel, privacyMode }) {
  const m = data.messages;
  const e = data.engagement;
  const wt = e.reelsViewed.watchTime;
  const peakDm = peakOf(m.heat);
  const peakReel = peakOf(e.reelsViewed.heat);
  const topThread = m.threads[0];
  const topDm1 = m.threads.find((t) => !t.isGroup);
  const topLiked = e.liked.topCreators[0];
  const topSaved = e.saved.topCreators[0];
  const topStory = [...data.audience.stories].sort((a, b) => (b.reached || 0) - (a.reached || 0))[0];
  const year = data.meta.detectedYear || String(new Date().getFullYear());
  const sharedPct = m.totalMessages > 0 ? Math.round((m.totalSharedLinks / m.totalMessages) * 100) : 0;
  const sentPct = m.totalMessages > 0 ? (m.totalSent / m.totalMessages) * 100 : 0;
  const reelsCount = e.reelsViewed.types?.reel || e.reelsViewed.count || 0;
  const estReelsYearly = wt ? Math.round((reelsCount / Math.max(1, wt.elapsedDays)) * 365) : 0;
  const topReactions = m.topReactionEmojis.slice(0, 3).map((x) => {
    const info = reactionInfo(x.key);
    return { label: info.label, icon: info.icon, count: x.count };
  });

  const handleDisp = privacyMode ? 'your account' : `@${data.meta.handle}`;
  const slides = [
    {
      icon: 'calendar',
      eyebrow: `Wrappify-Insta · ${data.meta.requestedStart && data.meta.requestedEnd ? `${data.meta.requestedStart} to ${data.meta.requestedEnd}` : year}`,
      figure: year,
      headline: `${handleDisp}, your year on Instagram`,
      body: `Parsed locally in your browser from ${fmt(data.meta.sourceFiles)} archive files (${data.meta.sourceSizeMb} MB). All timestamps converted to ${tzLabel}.`,
      metrics: [
        { val: fmt(m.totalMessages), lbl: `Direct messages (${data.windows.messages})` },
        { val: fmt(m.totalSharedLinks), lbl: 'Reels & posts shared' },
        { val: fmt(e.liked.count + e.saved.count), lbl: 'Likes & saves' },
      ],
    },
  ];

  if (m.totalMessages > 0) {
    const topLabel = privacyMode ? 'your top chat' : `"${cleanText(topThread?.name, '—')}"`;
    const topDmLabel = privacyMode ? 'your top 1:1 thread' : `"${cleanText(topDm1?.name, '—')}"`;
    slides.push({
      icon: 'messages',
      eyebrow: `Direct messages · ${data.windows.messages}`,
      figure: fmt(m.totalMessages),
      headline: `Across ${fmt(m.totalThreads)} inbox chats, ${sharedPct}% were shared posts`,
      body: topThread
        ? `Top ${topThread.isGroup ? 'group chat' : 'thread'} ${topLabel} led with ${fmt(topThread.messages)} messages.${topDm1 && topDm1 !== topThread ? ` Top 1:1 thread was ${topDmLabel} (${fmt(topDm1.messages)}).` : ''}`
        : '',
      splitPct: sentPct,
      metrics: [
        { val: fmt(m.totalSent), lbl: 'Messages sent' },
        { val: fmt(m.totalReceived), lbl: 'Messages received' },
        { val: fmt(m.totalSharedLinks), lbl: 'Reels & posts shared' },
      ],
    });
  }

  if (wt) {
    const wtRange = getWatchTimeRange(wt, e.reelsViewed.count);
    slides.push({
      icon: 'reels',
      eyebrow: `Reels watch time · estimated (${wtRange.lowSec}–${wtRange.highSec}s/reel)`,
      figure: wtRange.canForecast
        ? `~${fmt(wtRange.lowYrHrs)}–${fmt(wtRange.highYrHrs)}h`
        : `~${fmt(wtRange.lowHrs)}–${fmt(wtRange.highHrs)}h`,
      headline: wtRange.canForecast
        ? `Roughly ${wtRange.lowYrDays}–${wtRange.highYrDays} full days a year (est.)`
        : `Across ${wt.elapsedDays} days of exported watch history`,
      body: `Based on ${fmt(reelsCount)} reels across ${wt.elapsedDays} days at ${wtRange.lowSec}–${wtRange.highSec}s/reel. Longest binge: ${fmt(wt.longestSessionMin)} minutes straight.`,
      metrics: [
        { val: `${fmt(wtRange.lowHrs)}–${fmt(wtRange.highHrs)}h`, lbl: `Est. range (${data.windows.reelsViewed})` },
        { val: `${wt.sessionHours}h`, lbl: 'Session span' },
        wtRange.canForecast
          ? { val: `~${estReelsYearly >= 1000 ? `${Math.round(estReelsYearly / 1000)}k` : fmt(estReelsYearly)}`, lbl: 'Projected reels / yr' }
          : { val: fmt(reelsCount), lbl: 'Reels logged' },
      ],
    });
  }

  if (m.totalMessages > 0 || wt) {
    slides.push({
      icon: 'clock',
      eyebrow: `Peak hours · ${tzLabel}`,
      figure: m.totalMessages > 0 ? `${DAYS[peakDm.day]} ${fmtHourLong(peakDm.hour)}` : `${DAYS[peakReel.day]} ${fmtHourLong(peakReel.hour)}`,
      headline: 'When your Instagram hits its loudest hour',
      body: `${m.totalMessages > 0 ? `Your busiest DM slot carried ${fmt(peakDm.count)} messages.` : ''}${wt ? ` Reels viewing peaked on ${DAYS[peakReel.day]} at ${fmtHourLong(peakReel.hour)} ${tzLabel} (${fmt(peakReel.count)} items).` : ''}`.trim(),
      metrics: [
        { val: wt ? `${DAYS[peakReel.day]} ${fmtHour(peakReel.hour)}` : '—', lbl: 'Peak reels hour' },
        { val: fmt(data.account.security.loginsCount), lbl: 'Logins logged' },
        { val: tzLabel, lbl: 'Display timezone' },
      ],
    });
  }

  if (m.totalReactions > 0 && topReactions.length) {
    slides.push({
      icon: 'heart',
      eyebrow: `Reactions · ${data.windows.messages}`,
      figure: fmt(m.totalReactions),
      headline: `${topReactions[0].label} led with ${fmt(topReactions[0].count)} reactions`,
      body: `Out of ${fmt(m.totalReactions)} total reactions across your inbox, your top response types captured the mood of your chats.`,
      reactions: topReactions,
      metrics: topReactions.map((r) => ({ val: fmt(r.count), lbl: r.label })),
    });
  }

  if (e.liked.count > 0 || e.saved.count > 0) {
    const curatedHeadline = e.saved.count > e.liked.count
      ? `You saved ${fmt(e.saved.count)} items — more than you liked`
      : `You liked ${fmt(e.liked.count)} posts and saved ${fmt(e.saved.count)}`;
    slides.push({
      icon: 'bookmark',
      eyebrow: 'Curated taste',
      figure: fmt(e.saved.count + e.liked.count),
      headline: curatedHeadline,
      body: `Across ${fmt(e.saved.collections.length)} saved collection(s), with ${fmt(e.saved.types.reel)} saved reels and ${fmt(e.liked.types.reel)} liked reels.`,
      metrics: [
        { val: topLiked ? `@${topLiked.key}` : '—', lbl: topLiked ? `Top liked (${topLiked.count})` : 'Top liked' },
        { val: topSaved ? `@${topSaved.key}` : '—', lbl: topSaved ? `Top saved (${topSaved.count})` : 'Top saved' },
        { val: fmt(e.storyLikes.count), lbl: 'Story likes' },
      ],
    });
  }

  if (data.audience.hasInsights || data.audience.stories.length) {
    slides.push({
      icon: 'audience',
      eyebrow: data.audience.hasInsights ? `Audience & stories · ${data.audience.dateRange}` : 'Your stories',
      figure: fmt(data.audience.hasInsights ? data.audience.followersTotal : data.audience.stories.length),
      headline: data.audience.hasInsights
        ? `Reached ${fmt(data.audience.reach.accountsReached)} accounts in ${data.audience.dateRange}`
        : `You posted ${fmt(data.audience.stories.length)} exported stories`,
      body: topStory && topStory.reached
        ? `Your top story ("${cleanText(topStory.caption)}") reached ${fmt(topStory.reached)} accounts with ${fmt(topStory.impressions)} impressions.`
        : 'All stories remain safely on your device.',
      metrics: [
        { val: data.audience.cities[0] ? `${cleanText(data.audience.cities[0].label)} ${data.audience.cities[0].value}%` : '—', lbl: 'Top city' },
        { val: fmt(data.audience.stories.length), lbl: 'Exported stories' },
        { val: fmt(data.audience.reach.profileVisits), lbl: 'Profile visits' },
      ],
    });
  }

  slides.push({
    icon: 'shield',
    eyebrow: 'Digital footprint',
    figure: fmt(data.account.adsAndTracking.advertisersCount),
    headline: 'Advertisers matched your profile data',
    body: `Alongside ${fmt(data.account.adsAndTracking.categories.length)} ad interest categories and ${fmt(data.account.adsAndTracking.offMeta.businessCount)} off-Meta businesses (${fmt(data.account.adsAndTracking.offMeta.totalEvents)} events).`,
    metrics: [
      { val: data.meta.signupDate ? data.meta.signupDate.slice(0, 4) : '—', lbl: 'Account created' },
      { val: fmt(data.account.connections.followingTotal), lbl: 'Following' },
      { val: fmt(data.account.adsAndTracking.adsViewed7d), lbl: `Ads viewed (${data.windows.feed7d})` },
    ],
  });

  return slides;
}
