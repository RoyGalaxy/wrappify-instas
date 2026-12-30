import React, { useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { cleanText, fmt, getWatchTimeRange } from '../../utils/format.js';
import { BarChart, MetricFigure } from '../Charts.jsx';

export function ReelsView({ data, tzLabel }) {
  const [watchMode, setWatchMode] = useState('range');
  const isMobile = useMediaQuery('(max-width: 639px)');

  const e = data.engagement;
  const wt = e.reelsViewed.watchTime;
  const wt7 = data.account.adsAndTracking.watchTime7d;
  const daily = (e.reelsViewed.daily || []).map((d) => ({ label: d.date.slice(5), value: d.count }));
  const likedReelPct = e.liked.count > 0 ? Math.round((e.liked.types.reel / e.liked.count) * 100) : 0;
  const savedReelPct = e.saved.count > 0 ? Math.round((e.saved.types.reel / e.saved.count) * 100) : 0;
  const reelsCount = e.reelsViewed.types?.reel || e.reelsViewed.count || 0;

  const isRange = watchMode === 'range';
  const wtRange = wt ? getWatchTimeRange(wt, e.reelsViewed.count) : null;
  const secPer = Number(watchMode);
  const obsHrs = wt ? (isRange ? wtRange.lowHrs : +((e.reelsViewed.count * secPer) / 3600).toFixed(1)) : 0;
  const obsHrsHigh = wt ? (isRange ? wtRange.highHrs : obsHrs) : 0;
  const hrsPerDay = wt ? +(obsHrs / Math.max(0.05, wt.elapsedDays)).toFixed(2) : 0;
  const estYrHrs = wt ? (isRange ? wtRange.lowYrHrs : Math.round(hrsPerDay * 365)) : 0;
  const estYrHrsHigh = wt ? (isRange ? wtRange.highYrHrs : estYrHrs) : 0;

  let heroValue = fmt(e.liked.count + e.saved.count);
  let heroSubtitle = 'liked and saved posts across your export (no Reels watch log found).';
  let memorableNote = '';

  if (wt && wtRange) {
    const useForecast = wtRange.canForecast;
    heroValue = useForecast
      ? (isRange ? `~${fmt(wtRange.lowYrHrs)}–${fmt(wtRange.highYrHrs)}h` : `~${fmt(estYrHrs)}h`)
      : (isRange ? `~${fmt(wtRange.lowHrs)}–${fmt(wtRange.highHrs)}h` : `~${fmt(obsHrs)}h`);
    heroSubtitle = useForecast
      ? `estimated per year from ${fmt(reelsCount)} Reels logged over ${wt.elapsedDays} days (${data.windows.reelsViewed}).`
      : `estimated across ${fmt(reelsCount)} Reels logged over ${wt.elapsedDays} days (need 3+ days to forecast/yr).`;

    const refHrsLow = useForecast ? estYrHrs : obsHrs;
    const refHrsHigh = useForecast ? estYrHrsHigh : obsHrsHigh;
    const filmsLow = Math.max(1, Math.round(refHrsLow / 2));
    const filmsHigh = Math.max(1, Math.round(refHrsHigh / 2));
    const workweeks = (refHrsLow / 40).toFixed(1);
    const workweeksHigh = (refHrsHigh / 40).toFixed(1);
    const moviesStr = isRange && filmsLow !== filmsHigh ? `${fmt(filmsLow)}–${fmt(filmsHigh)}` : fmt(filmsLow);
    const weeksStr = isRange && workweeks !== workweeksHigh ? `${workweeks}–${workweeksHigh}` : workweeks;
    memorableNote = `That's roughly ${moviesStr} feature-length movies, or ${weeksStr} full 40-hour workweeks.`;
    if (e.notInterested?.count > 0) {
      memorableNote += ` You also pushed back on ${fmt(e.notInterested.count)} post${e.notInterested.count === 1 ? '' : 's'} with "Not interested".`;
    }
  } else if (e.notInterested?.count > 0) {
    memorableNote = `You told Instagram "Not interested" ${fmt(e.notInterested.count)} times.`;
  }

  const combinedComments = [
    ...e.hype.items.map((x) => ({ ...x, kind: 'Hype' })),
    ...e.comments.items.slice(0, 12).map((x) => ({ ...x, kind: 'Comment' })),
  ];

  return (
    <VStack gap={isMobile ? 4 : 6}>
      {/* Hero: Estimated watch time (biggest thing on the page) */}
      <Card padding={6} className="hero-card">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <Text type="code" color="secondary">
              Reels &amp; likes · {wt ? `Meta ${data.windows.reelsViewed} stories_viewed log` : `${data.windows.liked} liked`}
            </Text>
            {wt ? (
              <section className="segmented-scroll">
                <SegmentedControl
                  label="Watch pace preset"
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
              </section>
            ) : null}
          </HStack>

          <span className="editorial-figure-lg">{heroValue}</span>
          <Text color="secondary">{heroSubtitle}</Text>
          {memorableNote ? (
            <Text type="code" color="secondary">
              {memorableNote}
            </Text>
          ) : null}
        </VStack>
      </Card>

      {/* Real counts strip */}
      <Card padding={6}>
        <Grid columns={{ minWidth: isMobile ? 132 : 180, max: 4 }} gap={isMobile ? 4 : 6}>
          <MetricFigure
            label="Reels viewed"
            value={fmt(reelsCount)}
            note={wt ? `~${fmt(Math.round(e.reelsViewed.count / Math.max(1, wt.elapsedDays)))} per day` : 'No watch log'}
          />
          <MetricFigure
            label="Liked posts"
            value={fmt(e.liked.count)}
            note={`${fmt(e.liked.types.reel)} reels (${likedReelPct}%) · ${fmt(e.liked.types.post)} posts`}
          />
          <MetricFigure
            label="Saved posts"
            value={fmt(e.saved.count)}
            note={`${fmt(e.saved.types.reel)} reels (${savedReelPct}%) · ${fmt(e.saved.types.post)} posts`}
          />
          <MetricFigure
            label="Story likes"
            value={fmt(e.storyLikes.count)}
            note={`${fmt(e.comments.count)} comments · ${fmt(e.hype.count)} hype · ${fmt(e.polls.length)} polls`}
          />
        </Grid>
      </Card>

      {/* Single chart on Reels & likes */}
      <Card padding={6}>
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={2}>Daily reels viewed</Heading>
            <Text type="supporting" color="secondary">
              Items logged per calendar day in {tzLabel} ({data.windows.reelsViewed})
            </Text>
          </VStack>
          <BarChart items={daily} color="var(--series-1)" ariaLabel="Daily reels viewed" />
        </VStack>
      </Card>

      {/* Real content & numbers below the chart */}
      <Grid columns={{ minWidth: isMobile ? 220 : 300, max: 2 }} gap={isMobile ? 4 : 6}>
        <VStack gap={isMobile ? 4 : 6}>
          {wt ? (
            <Card padding={6}>
              <VStack gap={4}>
                <Heading level={2}>Session notes</Heading>
                <MetadataList label={isMobile ? { position: 'top' } : undefined}>
                  <MetadataListItem label={`Observed window (${data.windows.reelsViewed})`}>
                    <Text type="code" hasTabularNumbers>
                      {isRange ? `~${fmt(wtRange.lowHrs)}–${fmt(wtRange.highHrs)} hrs` : `~${fmt(obsHrs)} hrs`}
                    </Text>
                  </MetadataListItem>
                  <MetadataListItem label="Session span (≤5m gaps)">
                    <Text type="code" hasTabularNumbers>
                      {fmt(wt.sessionHours)} hrs · {fmt(wt.sessions)} sessions ({wt.avgSessionMin}m avg)
                    </Text>
                  </MetadataListItem>
                  <MetadataListItem label="Longest single binge">
                    <Text type="code" hasTabularNumbers>{fmt(wt.longestSessionMin)} min</Text>
                  </MetadataListItem>
                  {wt7?.posts ? (
                    <MetadataListItem label={`Feed posts (${data.windows.feed7d})`}>
                      <Text type="code" hasTabularNumbers>
                        {fmt(data.account.adsAndTracking.postsViewed7d || wt7.posts.items)} logged
                      </Text>
                    </MetadataListItem>
                  ) : null}
                  {wt7?.ads ? (
                    <MetadataListItem label={`Ads encountered (${data.windows.feed7d})`}>
                      <Text type="code" hasTabularNumbers>
                        {fmt(data.account.adsAndTracking.adsViewed7d || wt7.ads.items)} logged
                      </Text>
                    </MetadataListItem>
                  ) : null}
                </MetadataList>
                <Text type="supporting" color="secondary">
                  Meta exports minute-level timestamps inside <Code>story_interactions/stories_viewed</Code> without playback duration or replay counts.
                </Text>
              </VStack>
            </Card>
          ) : (
            <Card padding={6}>
              <EmptyState
                title="No Reels watch history found"
                description="This archive did not include stories_viewed data."
                isCompact
              />
            </Card>
          )}

          <Card padding={6}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>Saved collections</Heading>
                <Text type="supporting" color="secondary">
                  {fmt(e.saved.collections.length)} folder(s) exported in <Code>saved_collections</Code>
                </Text>
              </VStack>
              {e.saved.collections.length ? (
                <List hasDividers density="compact" edge="flush">
                  {e.saved.collections.map((c) => (
                    <ListItem
                      key={c.name}
                      label={cleanText(c.name)}
                      description={[c.privacy, c.updated ? `Updated ${c.updated}` : ''].filter(Boolean).join(' · ') || undefined}
                      endContent={
                        <Text type="code" color="secondary" hasTabularNumbers>
                          {fmt(c.itemCount)} items
                        </Text>
                      }
                    />
                  ))}
                </List>
              ) : (
                <Text type="supporting" color="secondary">No saved collections exported.</Text>
              )}
            </VStack>
          </Card>
        </VStack>

        <VStack gap={isMobile ? 4 : 6}>
          <Card padding={6}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>Poll interactions</Heading>
                <Text type="supporting" color="secondary">Sticker polls answered on stories</Text>
              </VStack>
              {e.polls.length ? (
                <List hasDividers edge="flush">
                  {e.polls.map((p, idx) => (
                    <ListItem
                      key={`${p.owner}-${idx}`}
                      label={cleanText(p.question)}
                      description={`@${cleanText(p.owner, 'unknown')} · ${p.date || '—'} · ${p.options.map((o) => cleanText(o)).join(' / ')}`}
                    />
                  ))}
                </List>
              ) : (
                <Text type="supporting" color="secondary">No poll responses included in this export.</Text>
              )}
            </VStack>
          </Card>

          <Card padding={6}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>Comments &amp; hype</Heading>
                <Text type="supporting" color="secondary">
                  Meta omits post URLs in exported comment records
                </Text>
              </VStack>
              {combinedComments.length ? (
                <List hasDividers edge="flush">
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
        </VStack>
      </Grid>
    </VStack>
  );
}
