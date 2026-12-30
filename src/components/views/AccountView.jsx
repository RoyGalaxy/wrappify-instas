import React, { useMemo, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { cleanText, fmt, fmtMonth } from '../../utils/format.js';
import { BarChart, MetricFigure } from '../Charts.jsx';

export function AccountView({ data, tzLabel }) {
  const [adSearch, setAdSearch] = useState('');
  const isMobile = useMediaQuery('(max-width: 639px)');

  const ac = data.account;
  const conn = ac.connections;
  const ads = ac.adsAndTracking;
  const loginChart = (ac.security.loginsMonthly || []).map((m) => ({
    label: fmtMonth(m.month),
    value: m.count,
  }));

  const advSample = useMemo(() => {
    const q = adSearch.trim().toLowerCase();
    return ads.advertisersSample.filter((n) => !q || n.toLowerCase().includes(q));
  }, [ads.advertisersSample, adSearch]);

  const showRetentionCaveat =
    data.audience.followersTotal > 0 &&
    conn.newFollowersInExport > 0 &&
    conn.newFollowersInExport < data.audience.followersTotal;

  let memorableNote = '';
  if (ads.advertisersCount > 0 && conn.followingTotal > 0) {
    const ratio = (ads.advertisersCount / conn.followingTotal).toFixed(1);
    memorableNote = `Meta matched ${ratio} advertisers to you for every 1 account you actually chose to follow.`;
  } else if (ads.offMeta.businessCount > 0) {
    memorableNote = `${fmt(ads.offMeta.businessCount)} off-Meta businesses shared ${fmt(ads.offMeta.totalEvents)} event(s) back with your account.`;
  }
  if (ac.extras?.profileSearchesCount > 0) {
    memorableNote += `${memorableNote ? ' ' : ''}${fmt(ac.extras.profileSearchesCount)} profile searches were logged.`;
  }

  return (
    <VStack gap={isMobile ? 4 : 6}>
      {showRetentionCaveat ? (
        <Banner
          status="warning"
          title="Retention window caveat"
          description={
            <>
              <Code>followers_1</Code> holds {fmt(conn.newFollowersInExport)} followers from this export window
              (vs {fmt(data.audience.followersTotal)} total in Audience Insights). Do not subtract it from your{' '}
              {fmt(conn.followingTotal)} following count to infer non-followers.
            </>
          }
        />
      ) : null}

      {/* Hero: Advertisers matched */}
      <Card padding={6} className="hero-card">
        <VStack gap={3}>
          <Text type="code" color="secondary">
            Account &amp; footprint{data.meta.signupDate ? ` · joined ${data.meta.signupDate}` : ''} · PII excluded
          </Text>
          <span className="editorial-figure-lg">{fmt(ads.advertisersCount)}</span>
          <Text color="secondary">
            advertisers matched your profile across {fmt(ads.categories.length)} inferred ad categories.
          </Text>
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
            label="Following"
            value={fmt(conn.followingTotal)}
            note={`${fmt(conn.recentlyUnfollowed)} recently unfollowed`}
          />
          <MetricFigure
            label="Followers in export"
            value={fmt(conn.newFollowersInExport)}
            note={`${fmt(conn.blocked)} blocked`}
          />
          <MetricFigure
            label="Logins logged"
            value={fmt(ac.security.loginsCount)}
            note={`${fmt(ac.security.logoutsCount)} logouts · ${fmt(ac.security.statusChanges.length)} status changes`}
          />
          <MetricFigure
            label="Off-Meta businesses"
            value={fmt(ads.offMeta.businessCount)}
            note={`${fmt(ads.offMeta.totalEvents)} tracked events`}
          />
        </Grid>
      </Card>

      {/* Single chart on Account & footprint */}
      <Card padding={6}>
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={2}>Login cadence</Heading>
            <Text type="supporting" color="secondary">
              Aggregated from UTC timestamps in {tzLabel} (IPs, cookies &amp; device IDs dropped)
            </Text>
          </VStack>
          <BarChart items={loginChart} color="var(--series-1)" ariaLabel="Monthly login count" />
        </VStack>
      </Card>

      {/* Real numbers & lists below the chart */}
      <Grid columns={{ minWidth: isMobile ? 220 : 280, max: 2 }} gap={isMobile ? 4 : 6}>
        <VStack gap={isMobile ? 4 : 6}>
          <Card padding={6}>
            <VStack gap={4}>
              <Heading level={2}>Recent feed logs ({data.windows.feed7d})</Heading>
              <MetadataList label={isMobile ? { position: 'top' } : undefined}>
                <MetadataListItem label="Videos watched">
                  <Text type="code" hasTabularNumbers>{fmt(ads.videosWatched7d)}</Text>
                </MetadataListItem>
                <MetadataListItem label="Posts viewed">
                  <Text type="code" hasTabularNumbers>{fmt(ads.postsViewed7d)}</Text>
                </MetadataListItem>
                <MetadataListItem label="Threads viewed (IG links)">
                  <Text type="code" hasTabularNumbers>{fmt(ads.threadsViewed7d)}</Text>
                </MetadataListItem>
                <MetadataListItem label="Ads viewed">
                  <Text type="code" hasTabularNumbers>{fmt(ads.adsViewed7d)}</Text>
                </MetadataListItem>
              </MetadataList>
              {ads.threadsViewed7d ? (
                <Text type="supporting" color="secondary">
                  {fmt(ads.threadsViewedOverlapWithPosts)} of {fmt(ads.threadsViewed7d)} URLs in{' '}
                  <Code>threads_viewed</Code> overlap <Code>posts_viewed</Code>.
                </Text>
              ) : null}
            </VStack>
          </Card>

          <Card padding={6}>
            <VStack gap={4}>
              <Heading level={2}>Account record</Heading>
              <MetadataList label={isMobile ? { position: 'top' } : undefined}>
                {conn.followingSince ? (
                  <MetadataListItem label="Following since">
                    <Text type="code" hasTabularNumbers>{conn.followingSince}</Text>
                  </MetadataListItem>
                ) : null}
                <MetadataListItem label="Threads network">
                  <Text type="code" hasTabularNumbers>
                    {fmt(conn.threadsFollowers)} followers · {fmt(conn.threadsFollowing)} following
                  </Text>
                </MetadataListItem>
                {ac.extras?.profileSearchesCount ? (
                  <MetadataListItem label="Profile searches logged">
                    <Text type="code" hasTabularNumbers>{fmt(ac.extras.profileSearchesCount)}</Text>
                  </MetadataListItem>
                ) : null}
                {ac.extras?.linkHistoryCount ? (
                  <MetadataListItem label="Link history entries">
                    <Text type="code" hasTabularNumbers>{fmt(ac.extras.linkHistoryCount)}</Text>
                  </MetadataListItem>
                ) : null}
                {ac.extras?.threadsOnboarded ? (
                  <MetadataListItem label="Threads onboarded">
                    <Text type="code">{ac.extras.threadsOnboarded}</Text>
                  </MetadataListItem>
                ) : null}
                {ac.security.statusChanges.length ? (
                  <MetadataListItem label="Status changes">
                    <Text type="code">
                      {ac.security.statusChanges.map((s) => `${s.action} (${s.date})`).join(', ')}
                    </Text>
                  </MetadataListItem>
                ) : null}
              </MetadataList>
            </VStack>
          </Card>
        </VStack>

        <VStack gap={isMobile ? 4 : 6}>
          <Card padding={6}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>Off-Meta activity</Heading>
                <Text type="supporting" color="secondary">
                  {fmt(ads.offMeta.businessCount)} businesses · {fmt(ads.offMeta.totalEvents)} events
                </Text>
              </VStack>
              {ads.offMeta.apps.length ? (
                <List hasDividers density="compact" edge="flush">
                  {ads.offMeta.apps.slice(0, 10).map((a) => (
                    <ListItem
                      key={a.name}
                      label={cleanText(a.name)}
                      description={a.events?.[0] || undefined}
                      endContent={
                        <Text type="code" color="secondary" hasTabularNumbers>
                          {fmt(a.eventCount)}
                        </Text>
                      }
                    />
                  ))}
                </List>
              ) : (
                <Text type="supporting" color="secondary">No off-Meta app activity exported.</Text>
              )}
            </VStack>
          </Card>

          <Card padding={6}>
            <VStack gap={3}>
              <Heading level={2}>Ad categories</Heading>
              <Text color="secondary">
                {ads.categories.length
                  ? ads.categories.map((c) => cleanText(c)).join(' · ')
                  : 'No ad categories exported.'}
              </Text>
            </VStack>
          </Card>
        </VStack>
      </Grid>

      {/* Searchable advertiser preview */}
      <Card padding={6}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <VStack gap={1}>
              <Heading level={2}>Advertiser sample</Heading>
              <Text type="supporting" color="secondary">
                Showing {fmt(advSample.length)} of {fmt(ads.advertisersSample.length)} previewed (from {fmt(ads.advertisersCount)} total matched)
              </Text>
            </VStack>
            <TextInput
              label="Search advertisers"
              isLabelHidden
              type="search"
              placeholder="Search sample"
              startIcon="search"
              hasClear
              size="sm"
              width={isMobile ? '100%' : 220}
              value={adSearch}
              onChange={setAdSearch}
            />
          </HStack>
          {advSample.length ? (
            <Grid columns={{ minWidth: isMobile ? 132 : 200, max: 4 }} gap={isMobile ? 2.5 : 3}>
              {advSample.map((n, idx) => (
                <Text key={`${n}-${idx}`} type="supporting" color="primary">
                  {cleanText(n)}
                </Text>
              ))}
            </Grid>
          ) : (
            <Text type="supporting" color="secondary">No match in preview sample.</Text>
          )}
        </VStack>
      </Card>
    </VStack>
  );
}
