import React, { useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { fmt } from '../../utils/format.js';
import { RankList } from '../Charts.jsx';

export function CreatorsView({ data }) {
  const [creatorTab, setCreatorTab] = useState('byAll');
  const [hashtagTab, setHashtagTab] = useState('viewed');

  const e = data.engagement;
  const list = e.unifiedCreators[creatorTab] || [];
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

  const columns = [
    {
      key: 'rank',
      header: '#',
      width: 44,
      renderCell: (row) => <Text type="code" size="xsm" color="disabled" hasTabularNumbers>{row._rank}</Text>,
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
    <VStack gap={5}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={4}>
        <VStack gap={1}>
          <Heading level={1}>Creators &amp; hashtags</Heading>
          <Text color="secondary">
            Unified leaderboard joined by creator username across export files
          </Text>
        </VStack>
        <HStack gap={2} wrap="wrap">
          <Token label={`${data.windows.reelsViewed} viewed`} size="sm" color="gray" />
          <Token label={`${data.windows.liked} actions`} size="sm" color="gray" />
        </HStack>
      </HStack>

      <section className="asymmetric-grid">
        <Card padding={5}>
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="start" wrap="wrap" gap={3}>
              <VStack gap={0.5}>
                <Heading level={2}>Creator leaderboard</Heading>
                <Text type="supporting" color="secondary">
                  Click any handle to open their profile on Instagram
                </Text>
              </VStack>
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
            </HStack>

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

        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={2}>
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <HStack gap={2} vAlign="center">
                  <Heading level={2}>Top hashtags</Heading>
                  <Token label={tagWin} size="sm" color="gray" />
                </HStack>
              </HStack>
              <SegmentedControl
                label="Hashtag source"
                size="sm"
                layout="fill"
                value={hashtagTab}
                onChange={setHashtagTab}
              >
                <SegmentedControlItem value="viewed" label="Viewed" />
                <SegmentedControlItem value="liked" label="Liked" />
                <SegmentedControlItem value="saved" label="Saved" />
              </SegmentedControl>
              <Text type="supporting" color="secondary">
                Extracted from exported Hashtags sections
              </Text>
            </VStack>
            <RankList
              muted={hashtagTab !== 'viewed'}
              items={tags.slice(0, 18).map((t) => ({ label: `#${t.key}`, count: t.count }))}
            />
          </VStack>
        </Card>
      </section>
    </VStack>
  );
}
