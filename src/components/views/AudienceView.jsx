import React from 'react';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Divider } from '@astryxdesign/core/Divider';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { cleanText, fmt } from '../../utils/format.js';
import { formatDateInTz } from '../../parser/time.js';
import { RankList, SplitBar, StatCard } from '../Charts.jsx';

export function AudienceView({ data, tz, workerActive, mediaUrls, onOpenStory }) {
  const a = data.audience;
  const r = a.reach;
  const inter = a.interactions;

  return (
    <VStack gap={5}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={4}>
        <VStack gap={1}>
          <Heading level={1}>Audience &amp; stories</Heading>
          <Text color="secondary">
            {a.hasInsights ? `${a.dateRange} insights snapshot` : 'Story archive'}
            {a.stories.length ? ` joined with ${fmt(a.stories.length)} exported stories` : ''}
          </Text>
        </VStack>
        <HStack gap={2} wrap="wrap">
          {a.hasInsights ? <Token label={`${a.dateRange || '90d'} insights`} size="sm" color="gray" /> : null}
          <Token label={`${fmt(a.stories.length)} stories`} size="sm" color="gray" />
        </HStack>
      </HStack>

      {a.hasInsights ? (
        <VStack gap={4}>
          <Grid columns={{ minWidth: 210, max: 4 }} gap={3}>
            <StatCard
              label="Total followers"
              value={fmt(a.followersTotal)}
              note={a.followersDelta || `${a.follows90d} follows / ${a.unfollows90d} unfollows`}
              tag={a.dateRange || '90d'}
            />
            <StatCard
              label="Accounts reached"
              value={fmt(r.accountsReached)}
              note={r.delta || '—'}
              tag={a.dateRange || '90d'}
            />
            <StatCard
              label="Impressions"
              value={fmt(r.impressions)}
              note={r.impressionsDelta || '—'}
              tag={a.dateRange || '90d'}
            />
            <StatCard
              label="Profile visits"
              value={fmt(r.profileVisits)}
              note={`${fmt(inter.total)} interactions (${fmt(inter.stories)} story, ${fmt(inter.reels)} reels)`}
              tag={a.dateRange || '90d'}
            />
          </Grid>

          <Grid columns={{ minWidth: 300, max: 2 }} gap={4}>
            <Card padding={5}>
              <VStack gap={4}>
                <VStack gap={0.5}>
                  <Heading level={2}>Top cities &amp; countries</Heading>
                  <Text type="supporting" color="secondary">Share of followers in insights snapshot</Text>
                </VStack>
                <RankList items={a.cities.map((c) => ({ label: cleanText(c.label), count: c.value, valText: `${c.value}%` }))} />
                <Divider />
                <RankList muted items={a.countries.map((c) => ({ label: cleanText(c.label), count: c.value, valText: `${c.value}%` }))} />
              </VStack>
            </Card>

            <Card padding={5}>
              <VStack gap={4}>
                <VStack gap={0.5}>
                  <Heading level={2}>Age &amp; gender breakdown</Heading>
                  <Text type="supporting" color="secondary">All genders combined plus total split</Text>
                </VStack>
                <RankList muted items={a.ageAll.map((c) => ({ label: cleanText(c.label), count: c.value, valText: `${c.value}%` }))} />
                {a.menPct || a.womenPct ? (
                  <VStack gap={2}>
                    <Divider />
                    <HStack hAlign="between" vAlign="center">
                      <Text type="supporting">Men {a.menPct}% · Women {a.womenPct}%</Text>
                      <Text type="code" size="xsm" color="secondary">Reach: {r.followersPct}% followers</Text>
                    </HStack>
                    <SplitBar pct={a.menPct} />
                  </VStack>
                ) : null}
              </VStack>
            </Card>
          </Grid>
        </VStack>
      ) : (
        <Card padding={6}>
          <EmptyState
            title="No audience insights in this export"
            description="Meta only includes past_instagram_insights/ for Creator or Business accounts (not standard personal profiles)."
            isCompact
          />
        </Card>
      )}

      <Card padding={5}>
        <VStack gap={4}>
          <VStack gap={0.5}>
            <HStack gap={2} vAlign="center">
              <Heading level={2}>Your exported stories</Heading>
              <Token label={`${fmt(a.stories.length)} items`} size="sm" color="gray" />
            </HStack>
            <Text type="supporting" color="secondary">
              {workerActive
                ? 'Videos extract on demand straight from your local ZIP (never uploaded)'
                : 'Upload the ZIP again to preview local video clips'}
            </Text>
          </VStack>

          {a.stories.length ? (
            <Grid columns={{ minWidth: 200, max: 4 }} gap={3}>
              {a.stories.slice(0, 40).map((s, idx) => {
                const path = data.mediaPaths?.storyMediaPaths?.[s.file];
                const cachedUrl = path ? mediaUrls.get(path) : null;
                const canPlay = Boolean(workerActive && path);
                return (
                  <ClickableCard
                    key={`${s.file || s.date}-${idx}`}
                    padding={3}
                    onClick={() => onOpenStory(idx)}
                  >
                    <VStack gap={2.5}>
                      <section className="story-thumb">
                        {cachedUrl ? (
                          s.mediaKind === 'image' ? (
                            <img src={cachedUrl} alt={cleanText(s.caption)} />
                          ) : (
                            <video src={cachedUrl} muted preload="metadata" playsInline />
                          )
                        ) : (
                          <Text type="supporting" color="disabled" justify="center">
                            {canPlay ? 'Click to preview clip' : 'Media unavailable'}
                          </Text>
                        )}
                      </section>
                      <VStack gap={0.5}>
                        <Text type="code" size="3xs" color="disabled">
                          {(tz && Number.isFinite(s.dateUtcMs) ? formatDateInTz(s.dateUtcMs, tz) : s.date) || '—'}
                        </Text>
                        <Text type="supporting" maxLines={2}>{cleanText(s.caption, 'Untitled story')}</Text>
                      </VStack>
                      <Grid columns={3} gap={1}>
                        <VStack gap={0}>
                          <Text type="code" size="xsm" weight="semibold" hasTabularNumbers>{fmt(s.reached)}</Text>
                          <Text type="supporting" color="disabled">Reach</Text>
                        </VStack>
                        <VStack gap={0}>
                          <Text type="code" size="xsm" weight="semibold" hasTabularNumbers>{fmt(s.impressions)}</Text>
                          <Text type="supporting" color="disabled">Views</Text>
                        </VStack>
                        <VStack gap={0}>
                          <Text type="code" size="xsm" weight="semibold" hasTabularNumbers>{fmt(s.replies)}</Text>
                          <Text type="supporting" color="disabled">Replies</Text>
                        </VStack>
                      </Grid>
                    </VStack>
                  </ClickableCard>
                );
              })}
            </Grid>
          ) : (
            <EmptyState
              title="No stories exported"
              description="No story media entries were found in your_instagram_activity/media/stories."
              isCompact
            />
          )}
        </VStack>
      </Card>
    </VStack>
  );
}
