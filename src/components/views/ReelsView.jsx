import React, { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { Divider } from '@astryxdesign/core/Divider';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { cleanText, fmt, getWatchTimeRange } from '../../utils/format.js';
import { BarChart, RankList, SplitBar, StatCard } from '../Charts.jsx';

export function ReelsView({ data, tzLabel }) {
  const [watchMode, setWatchMode] = useState('range');

  const e = data.engagement;
  const wt = e.reelsViewed.watchTime;
  const wt7 = data.account.adsAndTracking.watchTime7d;
  const daily = (e.reelsViewed.daily || []).map((d) => ({ label: d.date.slice(5), value: d.count }));
  const likedReelPct = e.liked.count > 0 ? (e.liked.types.reel / e.liked.count) * 100 : 0;
  const savedReelPct = e.saved.count > 0 ? (e.saved.types.reel / e.saved.count) * 100 : 0;
  const reelsCount = e.reelsViewed.types?.reel || e.reelsViewed.count || 0;

  let paceContent = null;
  if (wt) {
    const isRange = watchMode === 'range';
    const wtRange = getWatchTimeRange(wt, e.reelsViewed.count);
    const secPer = Number(watchMode);
    const hrs = +((e.reelsViewed.count * secPer) / 3600).toFixed(1);
    const hrsPerDay = +(hrs / Math.max(0.05, wt.elapsedDays)).toFixed(2);
    const estYrHrs = Math.round(hrsPerDay * 365);
    const estYrDays = +(estYrHrs / 24).toFixed(1);

    const observedValue = isRange ? `${fmt(wtRange.lowHrs)}–${fmt(wtRange.highHrs)}h` : `${fmt(hrs)}h`;
    const observedNote = isRange
      ? `${wtRange.lowHrsPerDay}–${wtRange.highHrsPerDay} hrs / day average`
      : `${hrsPerDay} hrs / day average`;
    const yearlyValue = isRange ? `~${fmt(wtRange.lowYrHrs)}–${fmt(wtRange.highYrHrs)}h` : `~${fmt(estYrHrs)}h`;
    const yearlyNote = isRange
      ? `~${wtRange.lowYrDays}–${wtRange.highYrDays} full days / year`
      : `~${estYrDays} full days / year`;

    const modeLabel = isRange
      ? `Estimated ${wtRange.lowSec}–${wtRange.highSec}s/reel · across ${fmt(e.reelsViewed.count)} logged items over ${wt.elapsedDays} days`
      : `Estimated ${secPer}s/reel · across ${fmt(e.reelsViewed.count)} logged items over ${wt.elapsedDays} days`;

    paceContent = (
      <VStack gap={4}>
        <Banner
          status="info"
          title="Meta export quirk"
          description={
            <>
              Meta placed {fmt(reelsCount)} Reels
              {e.reelsViewed.types?.video ? ` and ${fmt(e.reelsViewed.types.video)} video(s)` : ''} inside{' '}
              <Code>story_interactions/stories_viewed</Code>, spanning {wt.elapsedDays} days ({data.windows.reelsViewed}).
            </>
          }
        />

        <Card padding={5}>
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="start" wrap="wrap" gap={3}>
              <VStack gap={0.5}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Heading level={2}>Estimated time spent scrolling</Heading>
                  <Token label="Estimated" size="sm" color="orange" />
                  <Token label={`Meta ${data.windows.reelsViewed} log`} size="sm" color="gray" />
                </HStack>
                <Text type="supporting" color="secondary">
                  {modeLabel}
                </Text>
              </VStack>

              <SegmentedControl
                label="Watch pace mode"
                size="sm"
                value={watchMode}
                onChange={setWatchMode}
              >
                <SegmentedControlItem value="range" label="30–60s" />
                <SegmentedControlItem value="15" label="15s" />
                <SegmentedControlItem value="20" label="20s" />
                <SegmentedControlItem value="30" label="30s" />
                <SegmentedControlItem value="45" label="45s" />
                <SegmentedControlItem value="60" label="60s" />
              </SegmentedControl>
            </HStack>

            <Grid columns={{ minWidth: 180, max: 4 }} gap={3}>
              <StatCard
                label="Observed window (est.)"
                value={observedValue}
                note={observedNote}
                tag={isRange ? '30–60s/reel' : data.windows.reelsViewed}
                accent
                subtle
              />
              <StatCard
                label="Projected yearly (est.)"
                value={yearlyValue}
                note={yearlyNote}
                tag="Est. 1 yr"
                subtle
              />
              <StatCard
                label="Session span"
                value={`${fmt(wt.sessionHours)}h`}
                note={`${fmt(wt.sessions)} sessions · ${wt.avgSessionMin} min avg`}
                tag="≤5m gap"
                subtle
              />
              <StatCard
                label="Longest binge"
                value={`${fmt(wt.longestSessionMin)}m`}
                note={`Across ${wt.elapsedDays} days`}
                tag={data.windows.reelsViewed}
                subtle
              />
            </Grid>

            {wt7?.posts || wt7?.ads || wt7?.videos ? (
              <VStack gap={3}>
                <Divider />
                <MetadataList>
                  {wt7.posts ? (
                    <MetadataListItem label={`Feed posts viewed (${data.windows.feed7d})`}>
                      <Text type="code" size="xsm" hasTabularNumbers>
                        {fmt(data.account.adsAndTracking.postsViewed7d || wt7.posts.items)} posts logged
                      </Text>
                    </MetadataListItem>
                  ) : null}
                  {wt7.ads ? (
                    <MetadataListItem label={`Ads encountered (${data.windows.feed7d})`}>
                      <Text type="code" size="xsm" hasTabularNumbers>
                        {fmt(data.account.adsAndTracking.adsViewed7d || wt7.ads.items)} ads logged
                      </Text>
                    </MetadataListItem>
                  ) : null}
                  {wt7.videos ? (
                    <MetadataListItem label={`videos_watched (${fmt(data.account.adsAndTracking.videosWatched7d || wt7.videos.items)})`}>
                      <Text type="supporting" color="secondary">Overlaps Reels above — not added</Text>
                    </MetadataListItem>
                  ) : null}
                </MetadataList>
              </VStack>
            ) : null}

            <Text type="supporting" color="disabled">
              Estimated from logged reel counts at 30–60s per reel (or the selected preset), since Meta exports minute-level timestamps without playback duration or replay counts.
            </Text>
          </VStack>
        </Card>
      </VStack>
    );
  } else {
    paceContent = (
      <Card padding={6}>
        <EmptyState
          title="No Reels watch history found"
          description="This archive did not include stories_viewed data."
          isCompact
        />
      </Card>
    );
  }

  const combinedComments = [
    ...e.hype.items.map((x) => ({ ...x, kind: 'Hype' })),
    ...e.comments.items.slice(0, 12).map((x) => ({ ...x, kind: 'Comment' })),
  ];

  return (
    <VStack gap={5}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={4}>
        <VStack gap={1}>
          <Heading level={1}>Reels &amp; likes</Heading>
          <Text color="secondary">
            Short-form viewing, estimated time spent, likes, saves, collections, polls, and comments
          </Text>
        </VStack>
        <HStack gap={2} wrap="wrap">
          <Token label={`${data.windows.reelsViewed} viewed`} size="sm" color="orange" />
          <Token label={`${data.windows.liked} liked`} size="sm" color="gray" />
        </HStack>
      </HStack>

      {paceContent}

      <Grid columns={{ minWidth: 210, max: 4 }} gap={3}>
        <StatCard
          label="Reels viewed"
          value={fmt(reelsCount)}
          note={wt ? `~${fmt(Math.round(e.reelsViewed.count / Math.max(1, wt.elapsedDays)))} per day` : 'No watch log'}
          tag={data.windows.reelsViewed}
          accent
        />
        <StatCard
          label="Liked posts"
          value={fmt(e.liked.count)}
          note={`${fmt(e.liked.types.reel)} reels · ${fmt(e.liked.types.post)} posts`}
          tag={data.windows.liked}
        />
        <StatCard
          label="Saved posts"
          value={fmt(e.saved.count)}
          note={`${fmt(e.saved.types.reel)} reels · ${fmt(e.saved.types.post)} posts`}
          tag={data.windows.saved}
        />
        <StatCard
          label="Story likes"
          value={fmt(e.storyLikes.count)}
          note={`${fmt(e.comments.count)} comments · ${fmt(e.hype.count)} hype · ${fmt(e.polls.length)} polls`}
          tag="export"
        />
      </Grid>

      <Card padding={5}>
        <VStack gap={4}>
          <VStack gap={0.5}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Heading level={2}>Daily reels viewed</Heading>
              <Token label={data.windows.reelsViewed} size="sm" color="orange" />
              <Token label={tzLabel} size="sm" color="gray" />
            </HStack>
            <Text type="supporting" color="secondary">
              Count of watched items per calendar day in {tzLabel}
            </Text>
          </VStack>
          <BarChart items={daily} color="var(--color-accent)" ariaLabel="Daily reels viewed" />
        </VStack>
      </Card>

      <Grid columns={{ minWidth: 300, max: 2 }} gap={4}>
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <Heading level={2}>Format preference</Heading>
              <Text type="supporting" color="secondary">Reels vs feed posts and carousels</Text>
            </VStack>
            <VStack gap={4}>
              <VStack gap={1.5}>
                <HStack hAlign="between" vAlign="center">
                  <Text type="supporting">Liked posts ({fmt(e.liked.types.reel)} reels / {fmt(e.liked.types.post)} posts)</Text>
                  <Text type="code" size="xsm" color="secondary" hasTabularNumbers>{likedReelPct.toFixed(0)}% reels</Text>
                </HStack>
                <SplitBar pct={likedReelPct} />
              </VStack>
              <VStack gap={1.5}>
                <HStack hAlign="between" vAlign="center">
                  <Text type="supporting">Saved posts ({fmt(e.saved.types.reel)} reels / {fmt(e.saved.types.post)} posts)</Text>
                  <Text type="code" size="xsm" color="secondary" hasTabularNumbers>{savedReelPct.toFixed(0)}% reels</Text>
                </HStack>
                <SplitBar pct={savedReelPct} />
              </VStack>
            </VStack>
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <HStack gap={2} vAlign="center">
                <Heading level={2}>Saved collections</Heading>
                <Token label="Lifetime" size="sm" color="gray" />
              </HStack>
              <Text type="supporting" color="secondary">
                {fmt(e.saved.collections.length)} folder(s) exported in saved_collections
              </Text>
            </VStack>
            <RankList
              muted
              items={e.saved.collections.map((c) => ({
                label: c.privacy ? `${c.name} (${c.privacy})` : c.name,
                count: c.itemCount,
                valText: `${fmt(c.itemCount)} items`,
              }))}
            />
          </VStack>
        </Card>
      </Grid>

      <Grid columns={{ minWidth: 300, max: 2 }} gap={4}>
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <Heading level={2}>Poll interactions</Heading>
              <Text type="supporting" color="secondary">Sticker polls answered on stories</Text>
            </VStack>
            {e.polls.length ? (
              <List dividers="rows">
                {e.polls.map((p, idx) => (
                  <ListItem
                    key={`${p.owner}-${idx}`}
                    label={cleanText(p.question)}
                    description={
                      <VStack gap={1.5}>
                        <Text type="supporting" color="disabled">@{cleanText(p.owner, 'unknown')} · {p.date || '—'}</Text>
                        <HStack gap={1} wrap="wrap">
                          {p.options.map((o) => <Token key={o} label={cleanText(o)} size="sm" color="gray" />)}
                        </HStack>
                      </VStack>
                    }
                  />
                ))}
              </List>
            ) : (
              <Text type="supporting" color="secondary">No poll responses included in this export.</Text>
            )}
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <Heading level={2}>Comments &amp; hype</Heading>
              <Text type="supporting" color="secondary">
                Meta omits post URLs in exported comment records
              </Text>
            </VStack>
            {combinedComments.length ? (
              <List dividers="rows">
                {combinedComments.map((it, idx) => (
                  <ListItem
                    key={`${it.kind}-${idx}`}
                    label={cleanText(it.comment)}
                    description={`${it.mediaOwner ? `@${cleanText(it.mediaOwner)}` : 'Unknown owner'} · ${it.kind} · ${it.date || '—'}`}
                  />
                ))}
              </List>
            ) : (
              <Text type="supporting" color="secondary">No comments included in this export.</Text>
            )}
          </VStack>
        </Card>
      </Grid>
    </VStack>
  );
}
