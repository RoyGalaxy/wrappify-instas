import React, { useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { fmt } from '../../utils/format.js';
import { RankList } from '../Charts.jsx';

export function CreatorsView({ data }) {
  const [creatorTab, setCreatorTab] = useState('byAll');
  const [hashtagTab, setHashtagTab] = useState('viewed');
  const isMobile = useMediaQuery('(max-width: 639px)');

  const e = data.engagement;
  const list = e.unifiedCreators[creatorTab] || [];
  const overallTop = e.unifiedCreators.byAll?.[0] || null;
  const tagsMap = {
    viewed: e.reelsViewed.topHashtags,
    liked: e.liked.topHashtags,
    saved: e.saved.topHashtags,
  };
  const tags = tagsMap[hashtagTab] || [];
  const tagWin =
    hashtagTab === 'viewed'
      ? data.windows.reelsViewed
      : hashtagTab === 'liked'
      ? data.windows.liked
      : data.windows.saved;

  // Memorable real-data quirk across unified creators
  const allCreators = e.unifiedCreators.byAll || [];
  const dmFav = allCreators.find((c) => c.dmShared >= 3 && c.liked > 0 && c.dmShared > c.liked * 2);
  const savedFav = allCreators.find((c) => c.saved >= 3 && c.saved > c.liked);
  let memorableNote = '';
  if (dmFav) {
    const ratio = (dmFav.dmShared / dmFav.liked).toFixed(1);
    memorableNote = `You sent @${dmFav.username} in DMs ${ratio}× more often than you hit like on them.`;
  } else if (savedFav) {
    memorableNote = `Quiet favorite: you saved @${savedFav.username} ${fmt(savedFav.saved)} times vs ${fmt(savedFav.liked)} likes.`;
  } else if (e.liked.topHashtags?.[0]) {
    memorableNote = `Most recurring liked tag: #${e.liked.topHashtags[0].key} (${fmt(e.liked.topHashtags[0].count)} posts).`;
  }

  const columns = [
    {
      key: 'rank',
      header: '#',
      width: 44,
      renderCell: (row) => <Text type="code" size="xsm" color="secondary" hasTabularNumbers>{row._rank}</Text>,
    },
    {
      key: 'username',
      header: 'Creator',
      width: 220,
      renderCell: (c) => (
        <Link href={`https://www.instagram.com/${encodeURIComponent(c.username)}/`} isExternalLink>
          @{c.username}
        </Link>
      ),
    },
    {
      key: 'viewed',
      header: 'Viewed',
      width: 84,
      align: 'end',
      renderCell: (c) => <Text type="code" size="xsm" hasTabularNumbers>{fmt(c.viewed)}</Text>,
    },
    {
      key: 'liked',
      header: 'Liked',
      width: 78,
      align: 'end',
      renderCell: (c) => <Text type="code" size="xsm" hasTabularNumbers>{fmt(c.liked)}</Text>,
    },
    {
      key: 'saved',
      header: 'Saved',
      width: 78,
      align: 'end',
      renderCell: (c) => <Text type="code" size="xsm" hasTabularNumbers>{fmt(c.saved)}</Text>,
    },
    {
      key: 'storyLiked',
      header: 'Story',
      width: 78,
      align: 'end',
      renderCell: (c) => <Text type="code" size="xsm" hasTabularNumbers>{fmt(c.storyLiked)}</Text>,
    },
    {
      key: 'dmShared',
      header: 'DM',
      width: 78,
      align: 'end',
      renderCell: (c) => <Text type="code" size="xsm" hasTabularNumbers>{fmt(c.dmShared)}</Text>,
    },
  ];

  const rows = list.map((c, idx) => ({ ...c, _rank: idx + 1 }));

  return (
    <VStack gap={isMobile ? 4 : 6}>
      {/* Hero: #1 creator */}
      <Card padding={6} className="hero-card">
        <VStack gap={3}>
          <Text type="code" color="secondary">
            Creators &amp; tags · #1 overall · {data.windows.reelsViewed} viewed / {data.windows.liked} actions
          </Text>
          {overallTop ? (
            <>
              <span className="editorial-figure-lg wrap-figure">@{overallTop.username}</span>
              <Text color="secondary" hasTabularNumbers>
                {fmt(overallTop.viewed)} viewed · {fmt(overallTop.liked)} liked · {fmt(overallTop.saved)} saved · {fmt(overallTop.dmShared)} shared in DMs
              </Text>
            </>
          ) : (
            <span className="editorial-figure-lg">Creators</span>
          )}
          {memorableNote ? (
            <Text type="code" color="secondary">
              {memorableNote}
            </Text>
          ) : null}
        </VStack>
      </Card>

      {/* Real creator table (full width so all 7 columns fit without clipping) */}
      <Card padding={6}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
            <VStack gap={1}>
              <Heading level={2}>Leaderboard</Heading>
              <Text type="supporting" color="secondary">
                Click any handle to open their profile on Instagram
              </Text>
            </VStack>
            <section className="segmented-scroll">
              <SegmentedControl
                label="Rank creators by"
                size="sm"
                value={creatorTab}
                onChange={setCreatorTab}
              >
                <SegmentedControlItem value="byAll" label="Overall" />
                <SegmentedControlItem value="byLiked" label="Liked" />
                <SegmentedControlItem value="bySaved" label="Saved" />
                <SegmentedControlItem value="byViewed" label="Viewed" />
                <SegmentedControlItem value="byStoryLiked" label="Story" />
                <SegmentedControlItem value="byDmShared" label="DM" />
              </SegmentedControl>
            </section>
          </HStack>

          <Text type="supporting" color="secondary" className="table-scroll-hint">
            Swipe horizontally to see all columns →
          </Text>

          <section className="table-scroll">
            <Table
              data={rows}
              columns={columns}
              idKey="username"
              density="balanced"
              hasHover
              emptyState={
                <EmptyState
                  title="No creators extracted"
                  description="Include likes, saves, viewed reels, or inbox shares to rank creators."
                  isCompact
                />
              }
            />
          </section>
        </VStack>
      </Card>

      {/* Single chart on Creators & tags (Top hashtags) */}
      <Card padding={6}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
            <VStack gap={1}>
              <Heading level={2}>Top hashtags</Heading>
              <Text type="supporting" color="secondary">
                {tagWin} window from exported Hashtags sections
              </Text>
            </VStack>
            <section className="segmented-scroll">
              <SegmentedControl
                label="Hashtag source"
                size="sm"
                value={hashtagTab}
                onChange={setHashtagTab}
              >
                <SegmentedControlItem value="viewed" label="Viewed" />
                <SegmentedControlItem value="liked" label="Liked" />
                <SegmentedControlItem value="saved" label="Saved" />
              </SegmentedControl>
            </section>
          </HStack>
          <RankList
            muted={hashtagTab !== 'viewed'}
            items={tags.slice(0, 14).map((t) => ({ label: `#${t.key}`, count: t.count }))}
          />
        </VStack>
      </Card>
    </VStack>
  );
}
