import React, { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { DAYS, fmt, fmtHour, fmtHourLong, fmtMonth, getHeatmap, getWatchTimeRange, peakOf, reactionInfo } from '../../utils/format.js';
import { Heatmap, LineChart, RankList, StatCard } from '../Charts.jsx';
import { Glyph } from '../Icons.jsx';

export function OverviewView({
  data,
  tz,
  tzLabel,
  hasLastUpload,
  onPlayRecap,
  onNewUpload,
  onPickOwner,
}) {
  const [overviewSeries, setOverviewSeries] = useState('messages');
  const [heatmapSource, setHeatmapSource] = useState('dm');

  const m = data.messages;
  const e = data.engagement;
  const peakDm = peakOf(m.heat);
  const peakReel = peakOf(e.reelsViewed.heat);
  const ov = data.overview.combinedMonthly;
  const labels = ov.map((x) => fmtMonth(x.month));
  const wt = e.reelsViewed.watchTime;
  const wtRange = getWatchTimeRange(wt, e.reelsViewed.count);
  const reelsCount = e.reelsViewed.types?.reel || e.reelsViewed.count || 0;
  const elapsedDays = wt?.elapsedDays || 30;
  const reelsPerDay = Math.round(reelsCount / Math.max(1, elapsedDays));
  const estReelsYearly = Math.round((reelsCount / Math.max(1, elapsedDays)) * 365);

  const series =
    overviewSeries === 'messages'
      ? [{ name: 'Messages', color: 'var(--color-accent)', values: ov.map((x) => x.messages) }]
      : overviewSeries === 'split'
      ? [
          { name: 'Received', color: 'var(--series-2)', values: ov.map((x) => x.received) },
          { name: 'Sent', color: 'var(--color-accent)', values: ov.map((x) => x.sent) },
        ]
      : [
          { name: 'Saved', color: 'var(--color-accent)', values: ov.map((x) => x.saved) },
          { name: 'Liked', color: 'var(--series-2)', values: ov.map((x) => x.liked) },
          { name: 'Story likes', color: 'var(--color-text-disabled)', values: ov.map((x) => x.storyLikes) },
        ];

  const hmUnits = { dm: 'messages', reels: 'reels', likes: 'likes', logins: 'logins' }[heatmapSource];
  const hmWin = {
    dm: data.windows.messages,
    reels: data.windows.reelsViewed,
    likes: data.windows.liked,
    logins: 'export',
  }[heatmapSource];

  const overlapItems = [
    { label: 'Viewed ∩ shared in DMs', count: data.overview.overlap.viewedAndShared },
    { label: 'Viewed ∩ saved', count: data.overview.overlap.viewedAndSaved },
    { label: 'Saved ∩ shared in DMs', count: data.overview.overlap.savedAndShared },
    { label: 'Liked ∩ shared in DMs', count: data.overview.overlap.likedAndShared },
    { label: 'Viewed ∩ liked', count: data.overview.overlap.viewedAndLiked },
    { label: 'Liked ∩ saved', count: data.overview.overlap.likedAndSaved },
  ];

  const totalActions =
    m.totalMessages +
    m.totalReactions +
    e.liked.count +
    e.saved.count +
    e.storyLikes.count +
    e.comments.count +
    e.hype.count +
    e.polls.length +
    e.likedCommentsCount;

  const sharedPct = m.totalMessages > 0 ? Math.round((m.totalSharedLinks / m.totalMessages) * 100) : 0;
  const rangeLabel =
    data.meta.requestedStart && data.meta.requestedEnd
      ? `${data.meta.requestedStart} to ${data.meta.requestedEnd}`
      : data.meta.detectedYear;

  const topReaction = m.topReactionEmojis[0] ? reactionInfo(m.topReactionEmojis[0].key) : null;

  return (
    <VStack gap={5}>
      {data.meta.isSample ? (
        <Banner
          status="info"
          title="Sample preview mode"
          description="Showing synthetic demo data. Drop your own Instagram ZIP whenever you're ready."
          endContent={
            <Button label="Upload my ZIP" variant="primary" size="sm" onClick={onNewUpload} />
          }
        />
      ) : null}

      {data.meta.warnings?.length ? (
        <Banner
          status="warning"
          title="Import notes"
          description={data.meta.warnings.join(' ')}
        />
      ) : null}

      {data.meta.failedFiles?.length ? (
        <Banner
          status="warning"
          title={`${fmt(data.meta.failedFiles.length)} archive file(s) could not be read`}
          description="Some counts may be incomplete. Open Data & privacy notes for the exact file list."
        />
      ) : null}

      {!data.meta.isSample &&
      data.meta.ownerConfidence !== 'high' &&
      data.meta.ownerCandidates?.length > 1 &&
      hasLastUpload ? (
        <Banner
          status="warning"
          title={`Sent/received split assumes ${data.meta.displayName} is you`}
          description="Wrong sender? Pick your display name to re-parse locally."
          endContent={
            <HStack gap={1.5} wrap="wrap">
              {data.meta.ownerCandidates.slice(0, 4).map((name) => (
                <Button
                  key={name}
                  label={name}
                  variant="secondary"
                  size="sm"
                  onClick={() => onPickOwner(name)}
                />
              ))}
            </HStack>
          }
        />
      ) : null}

      {/* Page Header */}
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={4}>
        <VStack gap={1}>
          <Heading level={1}>{data.meta.detectedYear} year in review</Heading>
          <Text color="secondary">
            Instagram activity for <span className="pii-mask">@{data.meta.handle}</span> · {rangeLabel}
          </Text>
        </VStack>
        <HStack gap={2} wrap="wrap" vAlign="center">
          <Token label={`${fmt(totalActions)} recorded actions`} size="sm" color="gray" />
          <Token label={`Format: ${data.meta.format.toUpperCase()}`} size="sm" color="gray" />
          <Token label={`TZ: ${tzLabel}`} size="sm" color="gray" />
          <Button
            label="Play recap"
            variant="primary"
            size="sm"
            icon={<Icon icon={Glyph.play} size="xsm" />}
            onClick={onPlayRecap}
          />
        </HStack>
      </HStack>

      {/* Primary KPI Grid */}
      <Grid columns={{ minWidth: 210, max: 4 }} gap={3}>
        <StatCard
          label="Direct messages"
          value={fmt(m.totalMessages)}
          note={`${fmt(m.totalSent)} sent · ${fmt(m.totalReceived)} received`}
          tag={data.windows.messages}
        />
        <StatCard
          label="Reels & posts shared"
          value={fmt(m.totalSharedLinks)}
          note={`${sharedPct}% of DMs across ${fmt(m.totalThreads)} chats`}
          tag={data.windows.messages}
        />
        <StatCard
          label="Reactions"
          value={fmt(m.totalReactions)}
          note={
            topReaction
              ? `Top: ${topReaction.label} (${fmt(m.topReactionEmojis[0].count)})`
              : 'No reactions found'
          }
          tag={data.windows.messages}
        />
        <StatCard
          label="Likes & saves"
          value={fmt(e.liked.count + e.saved.count)}
          note={`${fmt(e.liked.count)} liked · ${fmt(e.saved.count)} saved`}
          tag={data.windows.liked !== '—' ? data.windows.liked : data.windows.saved}
        />
      </Grid>

      {/* Compact Yearly Strip */}
      <Card padding={4} variant="muted">
        <Grid columns={{ minWidth: 120, max: 6 }} gap={4}>
          <VStack gap={0.5}>
            <Text type="code" size="lg" weight="semibold" hasTabularNumbers>{fmt(e.storyLikes.count)}</Text>
            <Text type="supporting" color="disabled">Story likes</Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="code" size="lg" weight="semibold" hasTabularNumbers>{fmt(data.audience.stories.length)}</Text>
            <Text type="supporting" color="disabled">Stories posted</Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="code" size="lg" weight="semibold" hasTabularNumbers>{fmt(e.comments.count + e.hype.count)}</Text>
            <Text type="supporting" color="disabled">Comments &amp; hype</Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="code" size="lg" weight="semibold" hasTabularNumbers>{fmt(e.polls.length)}</Text>
            <Text type="supporting" color="disabled">Polls answered</Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="code" size="lg" weight="semibold" hasTabularNumbers>{fmt(data.account.security.loginsCount)}</Text>
            <Text type="supporting" color="disabled">Logins logged</Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="code" size="lg" weight="semibold" hasTabularNumbers>
              {m.totalMessages > 0 ? `${DAYS[peakDm.day]} ${fmtHour(peakDm.hour)}` : '—'}
            </Text>
            <Text type="supporting" color="disabled">Peak DM · {tzLabel}</Text>
          </VStack>
        </Grid>
      </Card>

      {/* Monthly Rhythm + Watch Pace */}
      <section className="asymmetric-grid">
        <Card padding={5}>
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="start" wrap="wrap" gap={3}>
              <VStack gap={0.5}>
                <HStack gap={2} vAlign="center">
                  <Heading level={2}>Monthly rhythm</Heading>
                  <Token label={data.windows.messages} size="sm" color="gray" />
                </HStack>
                <Text type="supporting" color="secondary">
                  Displayed in {tzLabel} ({tz})
                </Text>
              </VStack>
              <SegmentedControl
                label="Monthly series"
                size="sm"
                value={overviewSeries}
                onChange={setOverviewSeries}
              >
                <SegmentedControlItem value="messages" label="Total DMs" />
                <SegmentedControlItem value="split" label="Sent vs recv" />
                <SegmentedControlItem value="eng" label="Likes & saves" />
              </SegmentedControl>
            </HStack>
            <LineChart
              series={series}
              labels={labels}
              area={overviewSeries === 'messages'}
              ariaLabel="Monthly activity chart"
            />
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Heading level={2}>Reels watch pace</Heading>
                {wt ? <Token label="Estimated" size="sm" color="orange" /> : null}
                {wt ? <Token label={`Meta ${data.windows.reelsViewed} log`} size="sm" color="gray" /> : null}
              </HStack>
              <Text type="supporting" color="secondary">
                Estimated at 30–60s/reel · projected from rolling watch history
              </Text>
            </VStack>

            {wt && wtRange ? (
              <VStack gap={4}>
                <VStack gap={1}>
                  <span className="editorial-figure">
                    {wtRange.canForecast
                      ? `~${fmt(wtRange.lowYrHrs)}–${fmt(wtRange.highYrHrs)} hrs/yr`
                      : `~${fmt(wtRange.lowHrs)}–${fmt(wtRange.highHrs)} hrs`}
                  </span>
                  <Text type="supporting" color="secondary" hasTabularNumbers>
                    {wtRange.canForecast
                      ? `~${wtRange.lowYrDays}–${wtRange.highYrDays} full days · ~${fmt(estReelsYearly)} reels/yr (~${fmt(reelsPerDay)}/day)`
                      : `${fmt(reelsCount)} reels across ${wt.elapsedDays}d (need 3+ days to forecast/yr)`}
                  </Text>
                </VStack>
                <Divider />
                <MetadataList>
                  <MetadataListItem label={`Estimated time (${data.windows.reelsViewed})`}>
                    <Text type="code" size="xsm" hasTabularNumbers>{fmt(wtRange.lowHrs)}–{fmt(wtRange.highHrs)} hrs ({fmt(reelsCount)} reels)</Text>
                  </MetadataListItem>
                  <MetadataListItem label="Session span (≤5m gaps)">
                    <Text type="code" size="xsm" hasTabularNumbers>{wt.sessionHours} hrs · {fmt(wt.sessions)} sessions</Text>
                  </MetadataListItem>
                  <MetadataListItem label="Longest single binge">
                    <Text type="code" size="xsm" hasTabularNumbers>{fmt(wt.longestSessionMin)} min</Text>
                  </MetadataListItem>
                  <MetadataListItem label={`Peak watch hour (${tzLabel})`}>
                    <Text type="code" size="xsm" hasTabularNumbers>{DAYS[peakReel.day]} {fmtHourLong(peakReel.hour)}</Text>
                  </MetadataListItem>
                </MetadataList>
              </VStack>
            ) : (
              <EmptyState
                title="Reels watch history missing"
                description="Meta did not include stories_viewed in this archive."
                isCompact
              />
            )}
          </VStack>
        </Card>
      </section>

      {/* Heatmap + Overlap */}
      <section className="asymmetric-grid">
        <Card padding={5}>
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="start" wrap="wrap" gap={3}>
              <VStack gap={0.5}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Heading level={2}>Day × hour activity</Heading>
                  <Token label={hmWin} size="sm" color="gray" />
                  <Token label={tzLabel} size="sm" color="gray" />
                </HStack>
                <Text type="supporting" color="secondary">Hover any cell for exact counts</Text>
              </VStack>
              <SegmentedControl
                label="Heatmap source"
                size="sm"
                value={heatmapSource}
                onChange={setHeatmapSource}
              >
                <SegmentedControlItem value="dm" label="Messages" />
                <SegmentedControlItem value="reels" label="Reels" />
                <SegmentedControlItem value="likes" label="Likes" />
                <SegmentedControlItem value="logins" label="Logins" />
              </SegmentedControl>
            </HStack>
            <Heatmap matrix={getHeatmap(data, heatmapSource)} unitLabel={hmUnits} tzLabel={tzLabel} />
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <HStack gap={2} vAlign="center">
                <Heading level={2}>Cross-file overlap</Heading>
                <Token label="Shortcodes" size="sm" color="gray" />
              </HStack>
              <Text type="supporting" color="secondary">
                Same Instagram post or reel appearing across files
              </Text>
            </VStack>
            <RankList items={overlapItems} muted />
          </VStack>
        </Card>
      </section>
    </VStack>
  );
}
