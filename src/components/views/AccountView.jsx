import React, { useMemo, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { cleanText, fmt, fmtMonth } from '../../utils/format.js';
import { BarChart, RankList, StatCard } from '../Charts.jsx';

export function AccountView({ data, tzLabel }) {
  const [adSearch, setAdSearch] = useState('');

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

  return (
    <VStack gap={5}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={4}>
        <VStack gap={1}>
          <Heading level={1}>Account &amp; footprint</Heading>
          <Text color="secondary">
            Connections, logins, ad targeting footprint, and off-Meta tracking (PII excluded)
          </Text>
        </VStack>
        {data.meta.signupDate ? (
          <Token label={`Joined ${data.meta.signupDate}`} size="sm" color="gray" />
        ) : null}
      </HStack>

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

      <Grid columns={{ minWidth: 210, max: 4 }} gap={3}>
        <StatCard
          label="Following"
          value={fmt(conn.followingTotal)}
          note={`${conn.followingSince ? `Since ${conn.followingSince} · ` : ''}${fmt(conn.recentlyUnfollowed)} recently unfollowed`}
          tag="Lifetime"
        />
        <StatCard
          label="Followers in export"
          value={fmt(conn.newFollowersInExport)}
          note={`${fmt(conn.blocked)} blocked · ${fmt(conn.threadsFollowers)}/${fmt(conn.threadsFollowing)} Threads`}
          tag="Export"
        />
        <StatCard
          label="Advertisers"
          value={fmt(ads.advertisersCount)}
          note={`${fmt(ads.categories.length)} ad categories · ${fmt(ads.topics.length)} topic updates`}
          tag="Snapshot"
        />
        <StatCard
          label="Logins logged"
          value={fmt(ac.security.loginsCount)}
          note={`${fmt(ac.security.logoutsCount)} logouts · ${fmt(ac.security.statusChanges.length)} status changes`}
          tag="Export"
        />
      </Grid>

      <section className="asymmetric-grid">
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <HStack gap={2} vAlign="center">
                <Heading level={2}>Login cadence</Heading>
                <Token label={tzLabel} size="sm" color="gray" />
              </HStack>
              <Text type="supporting" color="secondary">
                Aggregated from UTC timestamps (IPs, cookies &amp; device IDs dropped)
              </Text>
            </VStack>
            <BarChart items={loginChart} color="var(--series-2)" ariaLabel="Monthly login count" />
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <HStack gap={2} vAlign="center">
                <Heading level={2}>Recent feed logs</Heading>
                <Token label={data.windows.feed7d} size="sm" color="gray" />
              </HStack>
              <Text type="supporting" color="secondary">
                Rolling snapshot of recent feed exposure
              </Text>
            </VStack>
            <RankList
              muted
              items={[
                { label: 'Videos watched', count: ads.videosWatched7d },
                { label: 'Posts viewed', count: ads.postsViewed7d },
                { label: 'Threads viewed (IG links)', count: ads.threadsViewed7d },
                { label: 'Ads viewed', count: ads.adsViewed7d },
              ]}
            />
            {ads.threadsViewed7d ? (
              <Text type="supporting" color="disabled">
                {fmt(ads.threadsViewedOverlapWithPosts)} of {fmt(ads.threadsViewed7d)} URLs in{' '}
                <Code>threads_viewed</Code> overlap <Code>posts_viewed</Code>.
              </Text>
            ) : null}
          </VStack>
        </Card>
      </section>

      <Grid columns={{ minWidth: 300, max: 2 }} gap={4}>
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <Heading level={2}>Ad categories used to reach you</Heading>
              <Text type="supporting" color="secondary">
                {fmt(ads.categories.length)} inferred categories
              </Text>
            </VStack>
            {ads.categories.length ? (
              <HStack gap={1.5} wrap="wrap">
                {ads.categories.map((c, idx) => (
                  <Token key={`${c}-${idx}`} label={cleanText(c)} size="sm" color="gray" />
                ))}
              </HStack>
            ) : (
              <Text type="supporting" color="secondary">No ad categories exported.</Text>
            )}
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <HStack gap={2} vAlign="center">
                <Heading level={2}>Off-Meta activity</Heading>
                <Token label="Lifetime" size="sm" color="gray" />
              </HStack>
              <Text type="supporting" color="secondary">
                {fmt(ads.offMeta.businessCount)} businesses · {fmt(ads.offMeta.totalEvents)} events
              </Text>
            </VStack>
            <RankList
              muted
              items={ads.offMeta.apps.slice(0, 10).map((a) => ({
                label: cleanText(a.name),
                count: a.eventCount,
                valText: `${a.eventCount}${a.events[0] ? ` · ${a.events[0]}` : ''}`,
              }))}
            />
          </VStack>
        </Card>
      </Grid>

      <Card padding={5}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <VStack gap={0.5}>
              <Heading level={2}>Advertiser list preview</Heading>
              <Text type="supporting" color="secondary">
                First {fmt(ads.advertisersSample.length)} of {fmt(ads.advertisersCount)} matched advertisers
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
              width={220}
              value={adSearch}
              onChange={setAdSearch}
            />
          </HStack>
          <HStack gap={1.5} wrap="wrap">
            {advSample.length ? (
              advSample.map((n, idx) => (
                <Token key={`${n}-${idx}`} label={cleanText(n)} size="sm" color="default" />
              ))
            ) : (
              <Text type="supporting" color="secondary">No match in preview sample</Text>
            )}
          </HStack>
        </VStack>
      </Card>
    </VStack>
  );
}
