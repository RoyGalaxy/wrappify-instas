import React, { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { DAYS, fmt, fmtHour, fmtHourLong, fmtMonth, getWatchTimeRange, peakOf, reactionInfo } from '../../utils/format.js';
import { LineChart, MetricFigure } from '../Charts.jsx';

export function OverviewView({
  data,
  tz,
  tzLabel,
  hasLastUpload,
  onNewUpload,
  onPickOwner,
}) {
  const [overviewSeries, setOverviewSeries] = useState('messages');
  const isMobile = useMediaQuery('(max-width: 639px)');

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

  const series =
    overviewSeries === 'messages'
      ? [{ name: 'Messages', color: 'var(--series-1)', values: ov.map((x) => x.messages) }]
      : overviewSeries === 'split'
      ? [
          { name: 'Received', color: 'var(--series-2)', values: ov.map((x) => x.received) },
          { name: 'Sent', color: 'var(--series-1)', values: ov.map((x) => x.sent) },
        ]
      : [
          { name: 'Saved', color: 'var(--series-1)', values: ov.map((x) => x.saved) },
          { name: 'Liked', color: 'var(--series-2)', values: ov.map((x) => x.liked) },
          { name: 'Story likes', color: 'var(--series-3)', values: ov.map((x) => x.storyLikes) },
        ];

  const overlapItems = [
    { label: 'Viewed & shared in DMs', count: data.overview.overlap.viewedAndShared },
    { label: 'Viewed & saved', count: data.overview.overlap.viewedAndSaved },
    { label: 'Saved & shared in DMs', count: data.overview.overlap.savedAndShared },
    { label: 'Liked & shared in DMs', count: data.overview.overlap.likedAndShared },
    { label: 'Viewed & liked', count: data.overview.overlap.viewedAndLiked },
    { label: 'Liked & saved', count: data.overview.overlap.likedAndSaved },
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
  const pongScore = String(data.meta.emojiPongHighScore || '').trim();
  const allFourCount = data.overview.overlap?.allFour || 0;

  let memorableNote = '';
  if (pongScore) {
    memorableNote = `Hidden archive find: your DM Emoji Pong high score is ${pongScore}.`;
    if (allFourCount > 0) {
      memorableNote += ` And ${fmt(allFourCount)} post${allFourCount === 1 ? '' : 's'} hit the full loop — viewed, liked, saved, and DM'd.`;
    }
  } else if (allFourCount > 0) {
    memorableNote = `${fmt(allFourCount)} post${allFourCount === 1 ? '' : 's'} hit the full loop — watched, liked, saved, and still sent in a DM.`;
  } else if (m.totalMessages > 0) {
    memorableNote = `Loudest hour: ${DAYS[peakDm.day]} at ${fmtHourLong(peakDm.hour)} ${tzLabel} (${fmt(peakDm.count)} messages in one slot).`;
  } else {
    memorableNote = `Parsed from ${fmt(data.meta.sourceFiles)} local archive files in ${tzLabel}.`;
  }

  return (
    <VStack gap={isMobile ? 4 : 6}>
      {data.meta.isSample ? (
        <Banner
          status="info"
          title="Sample preview mode"
          description="Showing synthetic demo data. Upload your own Instagram ZIP whenever you're ready."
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

      {/* Hero: One unmistakable number */}
      <Card padding={6} className="hero-card">
        <VStack gap={3}>
          <Text type="code" color="secondary">
            {data.meta.detectedYear} year in review · <span className="pii-mask">@{data.meta.handle}</span> · {rangeLabel}
          </Text>
          <span className="editorial-figure-lg">{fmt(totalActions)}</span>
          <Text color="secondary">
            recorded Instagram actions across messages, likes, saves, comments, and polls.
          </Text>
          <Text type="code" color="secondary">
            {memorableNote}
          </Text>
        </VStack>
      </Card>

      {/* Real numbers strip */}
      <Card padding={6}>
        <Grid columns={{ minWidth: isMobile ? 132 : 180, max: 4 }} gap={isMobile ? 4 : 6}>
          <MetricFigure
            label="Direct messages"
            value={fmt(m.totalMessages)}
            note={`${fmt(m.totalSent)} sent · ${fmt(m.totalReceived)} received`}
          />
          <MetricFigure
            label="Reels & posts shared"
            value={fmt(m.totalSharedLinks)}
            note={`${sharedPct}% of DMs across ${fmt(m.totalThreads)} chats`}
          />
          <MetricFigure
            label="Reactions"
            value={fmt(m.totalReactions)}
            note={
              topReaction
                ? `Top: ${topReaction.label} (${fmt(m.topReactionEmojis[0].count)})`
                : 'No reactions found'
            }
          />
          <MetricFigure
            label="Likes & saves"
            value={fmt(e.liked.count + e.saved.count)}
            note={`${fmt(e.liked.count)} liked · ${fmt(e.saved.count)} saved`}
          />
        </Grid>
      </Card>

      {/* Single chart on Overview */}
      <Card padding={6}>
        <VStack gap={5}>
          <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
            <VStack gap={1}>
              <Heading level={2}>Monthly rhythm</Heading>
              <Text type="supporting" color="secondary">
                {data.windows.messages} window · shown in {tzLabel} ({tz})
              </Text>
            </VStack>
            <section className="segmented-scroll">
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
            </section>
          </HStack>
          <LineChart
            series={series}
            labels={labels}
            area={overviewSeries === 'messages'}
            ariaLabel="Monthly activity chart"
          />
        </VStack>
      </Card>

      {/* Real content & numbers below the chart */}
      <section className="asymmetric-grid-wide">
        <Card padding={6}>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Archive ledger</Heading>
              <Text type="supporting" color="secondary">
                Actual counts across every exported file ({data.meta.format.toUpperCase()} · {fmt(data.meta.sourceFiles)} files)
              </Text>
            </VStack>
            <MetadataList label={isMobile ? { position: 'top' } : undefined}>
              <MetadataListItem label={`Reels pace (${data.windows.reelsViewed})`}>
                <Text type="code" hasTabularNumbers>
                  {wt && wtRange
                    ? `~${fmt(reelsPerDay)}/day · ${wtRange.canForecast ? `~${fmt(wtRange.lowYrHrs)}–${fmt(wtRange.highYrHrs)} hrs/yr est.` : `~${fmt(wtRange.lowHrs)}–${fmt(wtRange.highHrs)} hrs est.`}`
                    : 'Not included in export'}
                </Text>
              </MetadataListItem>
              <MetadataListItem label="Longest Reels binge">
                <Text type="code" hasTabularNumbers>
                  {wt ? `${fmt(wt.longestSessionMin)} min (${fmt(wt.sessions)} sessions)` : '—'}
                </Text>
              </MetadataListItem>
              <MetadataListItem label={`Peak DM slot (${tzLabel})`}>
                <Text type="code" hasTabularNumbers>
                  {m.totalMessages > 0 ? `${DAYS[peakDm.day]} ${fmtHourLong(peakDm.hour)} (${fmt(peakDm.count)})` : '—'}
                </Text>
              </MetadataListItem>
              <MetadataListItem label={`Peak Reels hour (${tzLabel})`}>
                <Text type="code" hasTabularNumbers>
                  {wt ? `${DAYS[peakReel.day]} ${fmtHour(peakReel.hour)} (${fmt(peakReel.count)})` : '—'}
                </Text>
              </MetadataListItem>
              <MetadataListItem label="Story likes">
                <Text type="code" hasTabularNumbers>{fmt(e.storyLikes.count)}</Text>
              </MetadataListItem>
              <MetadataListItem label="Stories posted">
                <Text type="code" hasTabularNumbers>{fmt(data.audience.stories.length)}</Text>
              </MetadataListItem>
              <MetadataListItem label="Comments & hype">
                <Text type="code" hasTabularNumbers>{fmt(e.comments.count + e.hype.count)}</Text>
              </MetadataListItem>
              <MetadataListItem label="Polls answered">
                <Text type="code" hasTabularNumbers>{fmt(e.polls.length)}</Text>
              </MetadataListItem>
              <MetadataListItem label="Logins logged">
                <Text type="code" hasTabularNumbers>{fmt(data.account.security.loginsCount)}</Text>
              </MetadataListItem>
            </MetadataList>
          </VStack>
        </Card>

        <Card padding={6}>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Cross-file overlap</Heading>
              <Text type="supporting" color="secondary">
                Posts and reels that showed up in more than one file
              </Text>
            </VStack>
            <List hasDividers density="compact" edge="flush">
              {overlapItems.map((it) => (
                <ListItem
                  key={it.label}
                  label={it.label}
                  endContent={
                    <Text type="code" color="secondary" hasTabularNumbers>
                      {fmt(it.count)}
                    </Text>
                  }
                />
              ))}
            </List>
          </VStack>
        </Card>
      </section>
    </VStack>
  );
}
