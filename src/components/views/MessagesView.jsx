import React, { useMemo, useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { cleanText, fmt, reactionInfo } from '../../utils/format.js';
import { formatDateInTz } from '../../parser/time.js';
import { RankList, SplitBar, StatCard } from '../Charts.jsx';
import { Glyph } from '../Icons.jsx';

export function MessagesView({ data, tz }) {
  const [threadFilter, setThreadFilter] = useState('all');
  const [threadSearch, setThreadSearch] = useState('');

  const m = data.messages;

  const filtered = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    return m.threads.filter((t) => {
      if (threadFilter === 'group' && !t.isGroup) return false;
      if (threadFilter === 'dm' && (t.isGroup || t.source === 'threads')) return false;
      if (threadFilter === 'threads' && t.source !== 'threads') return false;
      if (q && !t.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [m.threads, threadFilter, threadSearch]);

  if (!m.totalThreads && !m.totalMessages) {
    return (
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={1}>Messages</Heading>
          <Text color="secondary">Inbox conversations only (<Code>messages/inbox/</Code>)</Text>
        </VStack>
        <Card padding={6}>
          <EmptyState
            title="No inbox messages included"
            description="Your export did not include messages/inbox/ threads. Re-export with Messages checked to unlock DM stats."
          />
        </Card>
      </VStack>
    );
  }

  const sentPct = m.totalMessages > 0 ? (m.totalSent / m.totalMessages) * 100 : 0;
  const recvPct = m.totalMessages > 0 ? 100 - sentPct : 0;
  const sharedPct = m.totalMessages > 0 ? Math.round((m.totalSharedLinks / m.totalMessages) * 100) : 0;
  const topReaction = m.topReactionEmojis[0] ? reactionInfo(m.topReactionEmojis[0].key) : null;

  const columns = [
    {
      key: 'name',
      header: 'Conversation',
      width: 220,
      renderCell: (t) => (
        <Text weight="medium" className="pii-mask">
          {cleanText(t.name, '') || cleanText(t.id, 'Unnamed thread')}
        </Text>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      width: 112,
      renderCell: (t) => {
        const label = t.source === 'threads' ? 'Threads' : t.isGroup ? `Group · ${t.participantCount}` : '1:1';
        return <Token label={label} size="sm" color={t.isGroup ? 'teal' : 'gray'} />;
      },
    },
    {
      key: 'messages',
      header: 'Messages',
      width: 96,
      align: 'end',
      renderCell: (t) => <Text type="code" size="xsm" hasTabularNumbers>{fmt(t.messages)}</Text>,
    },
    {
      key: 'split',
      header: 'Sent / recv',
      width: 136,
      align: 'end',
      renderCell: (t) => {
        const sp = t.messages > 0 ? (t.sent / t.messages) * 100 : 0;
        const rp = t.messages > 0 ? 100 - sp : 0;
        return (
          <VStack gap={1} hAlign="end">
            <Text type="code" size="xsm" color="secondary" hasTabularNumbers textWrap="nowrap">
              {fmt(t.sent)} / {fmt(t.received)}
            </Text>
            <SplitBar
              pct={sp}
              compact
              title={`Sent ${fmt(t.sent)} (${sp.toFixed(1)}%) · Received ${fmt(t.received)} (${rp.toFixed(1)}%)`}
            />
          </VStack>
        );
      },
    },
    {
      key: 'sharedLinks',
      header: 'Shares',
      width: 84,
      align: 'end',
      renderCell: (t) => <Text type="code" size="xsm" hasTabularNumbers>{fmt(t.sharedLinks)}</Text>,
    },
    {
      key: 'reactions',
      header: 'Reactions',
      width: 96,
      align: 'end',
      renderCell: (t) => <Text type="code" size="xsm" hasTabularNumbers>{fmt(t.reactions)}</Text>,
    },
    {
      key: 'media',
      header: 'Media',
      width: 78,
      align: 'end',
      renderCell: (t) => (
        <Text type="code" size="xsm" hasTabularNumbers>
          {fmt(t.images + t.videos + t.audio + t.pdfs)}
        </Text>
      ),
    },
    {
      key: 'lastDate',
      header: 'Last active',
      width: 112,
      align: 'end',
      renderCell: (t) => (
        <Text type="code" size="xsm" color="secondary" hasTabularNumbers>
          {(tz && Number.isFinite(t.lastUtcMs) ? formatDateInTz(t.lastUtcMs, tz) : t.lastDate) || '—'}
        </Text>
      ),
    },
  ];

  return (
    <VStack gap={5}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={4}>
        <VStack gap={1}>
          <Heading level={1}>Messages</Heading>
          <Text color="secondary">
            {fmt(m.instagramThreads)} Instagram inbox threads
            {m.threadsAppThreads ? ` and ${fmt(m.threadsAppThreads)} Threads App thread` : ''}
            {m.totalMetaCards ? ` (${fmt(m.totalMetaCards)} metadata cards excluded)` : ''}
          </Text>
        </VStack>
        <Token label={data.windows.messages} size="sm" color="gray" />
      </HStack>

      <Grid columns={{ minWidth: 210, max: 4 }} gap={3}>
        <StatCard
          label="Total messages"
          value={fmt(m.totalMessages)}
          note={`${fmt(m.totalSent)} sent · ${fmt(m.totalReceived)} received`}
          tag={data.windows.messages}
        />
        <StatCard
          label="Shared IG links"
          value={fmt(m.totalSharedLinks)}
          note={`${sharedPct}% of all messages`}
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
          label="Media attachments"
          value={fmt(m.totalImages + m.totalVideos + m.totalAudio + m.totalPdf)}
          note={`${fmt(m.totalImages)} img · ${fmt(m.totalVideos)} vid · ${fmt(m.totalAudio)} audio · ${fmt(m.totalPdf)} pdf`}
          tag={data.windows.messages}
        />
      </Grid>

      <Card padding={5}>
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
            <VStack gap={0.5}>
              <Heading level={2}>Sent vs received balance</Heading>
              <Text type="supporting" color="secondary">
                Identified by profile display name and attachment markers
              </Text>
            </VStack>
            <HStack gap={4} wrap="wrap" vAlign="center">
              <HStack gap={1.5} vAlign="center">
                <span className="legend-dot" style={{ background: 'var(--color-accent)' }} />
                <Text type="code" size="xsm" color="primary" hasTabularNumbers>
                  {fmt(m.totalSent)} sent ({sentPct.toFixed(1)}%)
                </Text>
              </HStack>
              <HStack gap={1.5} vAlign="center">
                <span className="legend-dot" style={{ background: 'var(--series-2)' }} />
                <Text type="code" size="xsm" color="secondary" hasTabularNumbers>
                  {fmt(m.totalReceived)} received ({recvPct.toFixed(1)}%)
                </Text>
              </HStack>
            </HStack>
          </HStack>
          <SplitBar
            pct={sentPct}
            title={`Sent ${fmt(m.totalSent)} (${sentPct.toFixed(1)}%) · Received ${fmt(m.totalReceived)} (${recvPct.toFixed(1)}%)`}
          />
        </VStack>
      </Card>

      <section className="asymmetric-grid">
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <Heading level={2}>Top reactions</Heading>
              <Text type="supporting" color="secondary">
                Categorized by reaction type (no emojis rendered)
              </Text>
            </VStack>
            {m.topReactionEmojis.length ? (
              <Grid columns={{ minWidth: 165, max: 3 }} gap={2}>
                {m.topReactionEmojis.slice(0, 12).map((entry) => {
                  const info = reactionInfo(entry.key);
                  const RIcon = Glyph[info.icon] || Glyph.star;
                  return (
                    <Card key={entry.key} padding={3} variant="muted">
                      <HStack hAlign="between" vAlign="center" gap={2}>
                        <HStack gap={2} vAlign="center">
                          <span className="reaction-icon-box">
                            <Icon icon={RIcon} size="sm" color="accent" />
                          </span>
                          <Text type="supporting" color="primary">{info.label}</Text>
                        </HStack>
                        <Text type="code" size="xsm" color="secondary" hasTabularNumbers>
                          {fmt(entry.count)}
                        </Text>
                      </HStack>
                    </Card>
                  );
                })}
              </Grid>
            ) : (
              <Text type="supporting" color="secondary">No reaction records found.</Text>
            )}
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={0.5}>
              <Heading level={2}>Most shared reels in DMs</Heading>
              <Text type="supporting" color="secondary">
                Top links by repeat shares across inbox threads
              </Text>
            </VStack>
            <RankList
              items={m.topSharedReels.slice(0, 8).map((r) => ({
                label: r.creator ? `@${r.creator} · ${r.code}` : r.code,
                href: r.url,
                count: r.count,
              }))}
            />
          </VStack>
        </Card>
      </section>

      <Card padding={5}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <SegmentedControl
              label="Conversation filter"
              size="sm"
              value={threadFilter}
              onChange={setThreadFilter}
            >
              <SegmentedControlItem value="all" label={`All (${fmt(m.totalThreads)})`} />
              <SegmentedControlItem value="dm" label="1:1" />
              <SegmentedControlItem value="group" label={`Groups (${fmt(m.groupThreads)})`} />
              {m.threadsAppThreads ? (
                <SegmentedControlItem value="threads" label={`Threads (${fmt(m.threadsAppThreads)})`} />
              ) : null}
            </SegmentedControl>

            <TextInput
              label="Search conversations"
              isLabelHidden
              type="search"
              placeholder="Search conversations"
              startIcon="search"
              hasClear
              size="sm"
              width={240}
              value={threadSearch}
              onChange={setThreadSearch}
            />
          </HStack>

          <section className="table-scroll">
            <Table
              data={filtered.slice(0, 50)}
              columns={columns}
              idKey={(t) => t.id || t.name}
              density="balanced"
              hasHover
              emptyState={
                <EmptyState
                  title="No matching threads"
                  description="Try another filter or clear your search query."
                  isCompact
                />
              }
            />
          </section>

          {filtered.length > 50 ? (
            <Text type="supporting" color="disabled">
              Showing top 50 of {fmt(filtered.length)} matching threads
            </Text>
          ) : null}
        </VStack>
      </Card>
    </VStack>
  );
}
