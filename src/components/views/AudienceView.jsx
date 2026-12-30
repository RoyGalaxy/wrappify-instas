import React from 'react';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { cleanText, fmt } from '../../utils/format.js';
import { formatDateInTz } from '../../parser/time.js';
import { BarChart, MetricFigure } from '../Charts.jsx';

export function AudienceView({ data, tz, workerActive, mediaUrls, onOpenStory }) {
  const isMobile = useMediaQuery('(max-width: 639px)');
  const a = data.audience;
  const r = a.reach;
  const inter = a.interactions;
  const topStory = [...a.stories].sort((x, y) => (y.reached || 0) - (x.reached || 0))[0] || null;
  const ageItems = (a.ageAll || []).map((c) => ({ label: cleanText(c.label), value: Number(c.value) || 0 }));

  const memorableParts = [];
  if (a.hasInsights && r.nonFollowersPct > 0) {
    memorableParts.push(`${r.nonFollowersPct}% of accounts you reached don't follow you yet.`);
  }
  if (topStory && topStory.reached > 0) {
    const exitPct = Math.round((Number(topStory.exited || 0) / topStory.reached) * 100);
    memorableParts.push(
      `Best story ("${cleanText(topStory.caption, 'Untitled')}") reached ${fmt(topStory.reached)} with ${exitPct}% exiting.`
    );
  }
  const memorableNote = memorableParts.join(' ');

  return (
    <VStack gap={isMobile ? 4 : 6}>
      {/* Hero: Total followers (or Stories count if personal export) */}
      <Card padding={6} className="hero-card">
        <VStack gap={3}>
          <Text type="code" color="secondary">
            Audience &amp; stories · {a.hasInsights ? `${a.dateRange || '90d'} insights` : 'Personal export'}
            {a.stories.length ? ` · ${fmt(a.stories.length)} stories` : ''}
          </Text>
          {a.hasInsights ? (
            <>
              <span className="editorial-figure-lg">{fmt(a.followersTotal)}</span>
              <Text color="secondary">
                total followers · {a.followersDelta || `${fmt(a.follows90d)} follows / ${fmt(a.unfollows90d)} unfollows`}
              </Text>
            </>
          ) : (
            <>
              <span className="editorial-figure-lg">{fmt(a.stories.length)}</span>
              <Text color="secondary">
                exported stories. Meta only includes audience insights for Creator or Business accounts.
              </Text>
            </>
          )}
          {memorableNote ? (
            <Text type="code" color="secondary">
              {memorableNote}
            </Text>
          ) : null}
        </VStack>
      </Card>

      {a.hasInsights ? (
        <>
          {/* Real numbers strip */}
          <Card padding={6}>
            <Grid columns={{ minWidth: isMobile ? 132 : 180, max: 4 }} gap={isMobile ? 4 : 6}>
              <MetricFigure
                label="Accounts reached"
                value={fmt(r.accountsReached)}
                note={r.delta || a.dateRange || '—'}
              />
              <MetricFigure
                label="Impressions"
                value={fmt(r.impressions)}
                note={r.impressionsDelta || a.dateRange || '—'}
              />
              <MetricFigure
                label="Profile visits"
                value={fmt(r.profileVisits)}
                note={r.profileVisitsDelta || a.dateRange || '—'}
              />
              <MetricFigure
                label="Interactions"
                value={fmt(inter.total)}
                note={`${fmt(inter.stories)} story · ${fmt(inter.reels)} reels · ${fmt(inter.posts)} posts`}
              />
            </Grid>
          </Card>

          {/* Single chart on Audience (Age distribution) */}
          {ageItems.length ? (
            <Card padding={6}>
              <VStack gap={4}>
                <VStack gap={1}>
                  <Heading level={2}>Age distribution</Heading>
                  <Text type="supporting" color="secondary">
                    Share of followers by age group in insights snapshot
                  </Text>
                </VStack>
                <BarChart items={ageItems} color="var(--series-1)" valueSuffix="%" ariaLabel="Follower age distribution" />
              </VStack>
            </Card>
          ) : null}

          {/* Real content & numbers: Cities, Countries, Gender & Reach */}
          <Grid columns={{ minWidth: isMobile ? 220 : 280, max: 2 }} gap={isMobile ? 4 : 6}>
            <Card padding={6}>
              <VStack gap={4}>
                <Heading level={2}>Where followers live</Heading>
                <List hasDividers density="compact" edge="flush">
                  {a.cities.map((c) => (
                    <ListItem
                      key={`city-${c.label}`}
                      label={cleanText(c.label)}
                      description="City"
                      endContent={
                        <Text type="code" color="secondary" hasTabularNumbers>
                          {c.value}%
                        </Text>
                      }
                    />
                  ))}
                  {a.countries.map((c) => (
                    <ListItem
                      key={`country-${c.label}`}
                      label={cleanText(c.label)}
                      description="Country"
                      endContent={
                        <Text type="code" color="secondary" hasTabularNumbers>
                          {c.value}%
                        </Text>
                      }
                    />
                  ))}
                </List>
              </VStack>
            </Card>

            <Card padding={6}>
              <VStack gap={4}>
                <Heading level={2}>Split &amp; churn</Heading>
                <MetadataList label={isMobile ? { position: 'top' } : undefined}>
                  {a.menPct || a.womenPct ? (
                    <MetadataListItem label="Gender split">
                      <Text type="code" hasTabularNumbers>
                        Men {a.menPct}% · Women {a.womenPct}%
                      </Text>
                    </MetadataListItem>
                  ) : null}
                  <MetadataListItem label="Reach source">
                    <Text type="code" hasTabularNumbers>
                      {r.followersPct}% followers · {r.nonFollowersPct}% non-followers
                    </Text>
                  </MetadataListItem>
                  <MetadataListItem label="90-day follows">
                    <Text type="code" hasTabularNumbers>{fmt(a.follows90d)}</Text>
                  </MetadataListItem>
                  <MetadataListItem label="90-day unfollows">
                    <Text type="code" hasTabularNumbers>{fmt(a.unfollows90d)}</Text>
                  </MetadataListItem>
                  <MetadataListItem label="Accounts engaged">
                    <Text type="code" hasTabularNumbers>{fmt(inter.accountsEngaged)}</Text>
                  </MetadataListItem>
                  <MetadataListItem label="Story replies">
                    <Text type="code" hasTabularNumbers>{fmt(inter.storyReplies)}</Text>
                  </MetadataListItem>
                </MetadataList>
              </VStack>
            </Card>
          </Grid>
        </>
      ) : null}

      {/* Exported stories — discrete clickable gallery items */}
      <Card padding={6}>
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={2}>Your exported stories</Heading>
            <Text type="supporting" color="secondary">
              {workerActive
                ? 'Videos extract on demand straight from your local ZIP (never uploaded)'
                : 'Load the original ZIP in this session to preview local video clips'}
            </Text>
          </VStack>

          {a.stories.length ? (
            <Grid columns={{ minWidth: isMobile ? 136 : 210, max: 4 }} gap={isMobile ? 3 : 4}>
              {a.stories.slice(0, 40).map((s, idx) => {
                const path = data.mediaPaths?.storyMediaPaths?.[s.file];
                const cachedUrl = path ? mediaUrls.get(path) : null;
                const canPlay = Boolean(workerActive && path);
                return (
                  <ClickableCard
                    key={`${s.file || s.date}-${idx}`}
                    padding={3}
                    variant="muted"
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
                          <Text type="supporting" color="secondary" justify="center">
                            {canPlay ? 'Preview clip' : 'Media unavailable'}
                          </Text>
                        )}
                      </section>
                      <VStack gap={0.5}>
                        <Text type="code" color="secondary">
                          {(tz && Number.isFinite(s.dateUtcMs) ? formatDateInTz(s.dateUtcMs, tz) : s.date) || '—'}
                        </Text>
                        <Text type="supporting" maxLines={2}>{cleanText(s.caption, 'Untitled story')}</Text>
                      </VStack>
                      <Text type="code" color="secondary" hasTabularNumbers>
                        {fmt(s.reached)} reach · {fmt(s.impressions)} views · {fmt(s.replies)} replies
                      </Text>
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
