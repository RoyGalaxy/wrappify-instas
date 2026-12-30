import React, { useMemo, useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { cleanText, fmt, reactionInfo, safeHref } from '../../utils/format.js';
import { formatDateInTz } from '../../parser/time.js';
import { MetricFigure, SplitBar } from '../Charts.jsx';
import { Glyph } from '../Icons.jsx';

export function MessagesView({ data, tz }) {
  const [threadFilter, setThreadFilter] = useState('all');
  const [threadSearch, setThreadSearch] = useState('');
  const isMobile = useMediaQuery('(max-width: 639px)');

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
      <Card padding={6}>
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={1}>Messages</Heading>
            <Text color="secondary">Inbox conversations only (<Code>messages/inbox/</Code>)</Text>
          </VStack>
          <EmptyState
            title="No inbox messages included"
            description="Your export did not include messages/inbox/ threads. Re-export with Messages checked to unlock DM stats."
          />
        </VStack>
      </Card>
    );
  }

  const sentPct = m.totalMessages > 0 ? (m.totalSent / m.totalMessages) * 100 : 0;
  const recvPct = m.totalMessages > 0 ? 100 - sentPct : 0;
  const sharedPct = m.totalMessages > 0 ? Math.round((m.totalSharedLinks / m.totalMessages) * 100) : 0;
  const topReaction = m.topReactionEmojis[0] ? reactionInfo(m.topReactionEmojis[0].key) : null;
  const secondReaction = m.topReactionEmojis[1] ? reactionInfo(m.topReactionEmojis[1].key) : null;
  const topThread = m.threads[0];
  const topThreadPct = topThread && m.totalMessages > 0
    ? Math.round((topThread.messages / m.totalMessages) * 100)
    : 0;
  const topThreadSharePct = topThread && topThread.messages > 0
    ? Math.round((topThread.sharedLinks / topThread.messages) * 100)
    : 0;

  let memorableNote = '';
  if (topThread) {
    const tName = cleanText(topThread.name, '') || cleanText(topThread.id, 'Your top chat');
    memorableNote = (
      <>
        <span className="pii-mask">{tName}</span> carried {topThreadPct}% of your entire inbox
        {topThreadSharePct >= 10 ? ` — ${topThreadSharePct}% of its messages were shared links.` : '.'}
      </>
    );
  } else if (topReaction && secondReaction) {
    const diff = m.topReactionEmojis[0].count - m.topReactionEmojis[1].count;
    memorableNote = `${topReaction.label} beat ${secondReaction.label} by ${fmt(diff)} reactions.`;
  }

  const columns = [
    {
      key: 'name',
      header: 'Conversation',
      width: 240,
      renderCell: (t) => (
        <Text weight="medium" className="pii-mask">
          {cleanText(t.name, '') || cleanText(t.id, 'Unnamed thread')}
        </Text>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      width: 108,
      renderCell: (t) => (
        <Text type="supporting" color="secondary">
          {t.source === 'threads' ? 'Threads' : t.isGroup ? `Group · ${t.participantCount}` : '1:1'}
        </Text>
      ),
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
      width: 132,
      align: 'end',
      renderCell: (t) => (
        <Text type="code" size="xsm" color="secondary" hasTabularNumbers textWrap="nowrap">
          {fmt(t.sent)} / {fmt(t.received)}
        </Text>
      ),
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
    <VStack gap={isMobile ? 4 : 6}>
      {/* Hero + the single chart (Sent vs received balance) */}
      <Card padding={6} className="hero-card">
        <VStack gap={4}>
          <Text type="code" color="secondary">
            Messages · {data.windows.messages} · {fmt(m.instagramThreads)} inbox threads
            {m.threadsAppThreads ? ` · ${fmt(m.threadsAppThreads)} Threads` : ''}
            {m.totalMetaCards ? ` (${fmt(m.totalMetaCards)} metadata cards excluded)` : ''}
          </Text>
          <span className="editorial-figure-lg">{fmt(m.totalMessages)}</span>
          {memorableNote ? (
            <Text type="code" color="secondary">
              {memorableNote}
            </Text>
          ) : null}

          <VStack gap={2} paddingBlockStart={2}>
            <SplitBar
              pct={sentPct}
              title={`Sent ${fmt(m.totalSent)} (${sentPct.toFixed(1)}%) · Received ${fmt(m.totalReceived)} (${recvPct.toFixed(1)}%)`}
            />
            <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
              <HStack gap={1.5} vAlign="center">
                <span className="legend-dot" style={{ background: 'var(--series-1)' }} />
                <Text type="code" color="primary" hasTabularNumbers>
                  {fmt(m.totalSent)} sent ({sentPct.toFixed(1)}%)
                </Text>
              </HStack>
              <HStack gap={1.5} vAlign="center">
                <span className="legend-dot" style={{ background: 'var(--series-3)' }} />
                <Text type="code" color="secondary" hasTabularNumbers>
                  {fmt(m.totalReceived)} received ({recvPct.toFixed(1)}%)
                </Text>
              </HStack>
            </HStack>
          </VStack>
        </VStack>
      </Card>

      {/* Real numbers strip */}
      <Card padding={6}>
        <Grid columns={{ minWidth: isMobile ? 132 : 180, max: 4 }} gap={isMobile ? 4 : 6}>
          <MetricFigure
            label="Shared IG links"
            value={fmt(m.totalSharedLinks)}
            note={`${sharedPct}% of all messages`}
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
            label="Media attachments"
            value={fmt(m.totalImages + m.totalVideos + m.totalAudio + m.totalPdf)}
            note={`${fmt(m.totalImages)} img · ${fmt(m.totalVideos)} vid · ${fmt(m.totalAudio)} audio · ${fmt(m.totalPdf)} pdf`}
          />
          <MetricFigure
            label="Group chats"
            value={fmt(m.groupThreads)}
            note={`of ${fmt(m.totalThreads)} total conversations`}
          />
        </Grid>
      </Card>

      {/* Reactions & Most shared reels */}
      <section className="asymmetric-grid-wide">
        <Card padding={6}>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Top reactions</Heading>
              <Text type="supporting" color="secondary">
                Grouped by reaction type (no emojis rendered)
              </Text>
            </VStack>
            {m.topReactionEmojis.length ? (
              <List hasDividers density="compact" edge="flush">
                {m.topReactionEmojis.slice(0, 10).map((entry) => {
                  const info = reactionInfo(entry.key);
                  const RIcon = Glyph[info.icon] || Glyph.star;
                  return (
                    <ListItem
                      key={entry.key}
                      startContent={<Icon icon={RIcon} size="sm" color="secondary" />}
                      label={info.label}
                      endContent={
                        <Text type="code" color="secondary" hasTabularNumbers>
                          {fmt(entry.count)}
                        </Text>
                      }
                    />
                  );
                })}
              </List>
            ) : (
              <Text type="supporting" color="secondary">No reaction records found.</Text>
            )}
          </VStack>
        </Card>

        <Card padding={6}>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Most shared reels</Heading>
              <Text type="supporting" color="secondary">
                Repeat links sent across your inbox threads
              </Text>
            </VStack>
            {m.topSharedReels.length ? (
              <List hasDividers density="compact" edge="flush">
                {m.topSharedReels.slice(0, 8).map((r, idx) => {
                  const href = safeHref(r.url);
                  const lbl = r.creator ? `@${r.creator} · ${r.code}` : r.code;
                  return (
                    <ListItem
                      key={`${r.code}-${idx}`}
                      startContent={
                        <Text type="code" color="secondary" hasTabularNumbers>
                          {idx + 1}
                        </Text>
                      }
                      label={
                        href ? (
                          <Link href={href} isExternalLink>
                            {lbl}
                          </Link>
                        ) : (
                          lbl
                        )
                      }
                      endContent={
                        <Text type="code" color="secondary" hasTabularNumbers>
                          {fmt(r.count)}×
                        </Text>
                      }
                    />
                  );
                })}
              </List>
            ) : (
              <Text type="supporting" color="secondary">No repeated reel links found.</Text>
            )}
          </VStack>
        </Card>
      </section>

      {/* Conversations Table */}
      <Card padding={6}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <section className="segmented-scroll">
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
            </section>

            <TextInput
              label="Search conversations"
              isLabelHidden
              type="search"
              placeholder="Search conversations"
              startIcon="search"
              hasClear
              size="sm"
              width={isMobile ? '100%' : 240}
              value={threadSearch}
              onChange={setThreadSearch}
            />
          </HStack>

          <Text type="supporting" color="secondary" className="table-scroll-hint">
            Swipe horizontally to see all columns →
          </Text>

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
            <Text type="supporting" color="secondary">
              Showing top 50 of {fmt(filtered.length)} matching threads
            </Text>
          ) : null}
        </VStack>
      </Card>
    </VStack>
  );
}
