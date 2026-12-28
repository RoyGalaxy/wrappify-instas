import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Divider } from '@astryxdesign/core/Divider';
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Kbd } from '@astryxdesign/core/Kbd';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { generateShareCardBlob, generateSlideStoryBlob } from '../utils/shareCard.js';
import { buildSlides, downloadBlob, fmt } from '../utils/format.js';
import { Glyph, ICON_PATHS } from './Icons.jsx';
import { RankList, SplitBar } from './Charts.jsx';

async function shareOrDownload(blob, filename, onFeedback) {
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Wrappify-Insta Story' });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  downloadBlob(blob, filename);
  onFeedback?.('Saved PNG');
}

export function RecapModal({
  isOpen,
  onClose,
  data,
  tzLabel,
  privacyMode,
  onExportJson,
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const slides = useMemo(
    () => (data ? buildSlides(data, { tzLabel, privacyMode }) : []),
    [data, tzLabel, privacyMode]
  );

  useEffect(() => {
    if (isOpen) {
      setSlideIdx(0);
      setStatusMsg('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight' && slideIdx < slides.length - 1) setSlideIdx((i) => i + 1);
      else if (e.key === 'ArrowLeft' && slideIdx > 0) setSlideIdx((i) => i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, slideIdx, slides.length]);

  if (!data || !slides.length) return null;
  const idx = Math.max(0, Math.min(slides.length - 1, slideIdx));
  const s = slides[idx];
  const SlideIcon = Glyph[s.icon] || Glyph.star;

  const exportSlide = async (mode) => {
    setIsExporting(true);
    setStatusMsg('');
    try {
      const year = data.meta.detectedYear || String(new Date().getFullYear());
      const blob = await generateSlideStoryBlob(s, {
        index: idx,
        total: slides.length,
        iconSvg: ICON_PATHS[s.icon] || ICON_PATHS.star,
        handle: data.meta.handle,
        hideIdentity: privacyMode,
        tzLabel,
        year,
      });
      const filename = `wrappify-insta-${year}-slide-${idx + 1}-story.png`;
      if (mode === 'share') {
        await shareOrDownload(blob, filename, (m) => {
          setStatusMsg(m);
          setTimeout(() => setStatusMsg(''), 2500);
        });
      } else {
        downloadBlob(blob, filename);
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => { if (!open) onClose(); }}
      variant="fullscreen"
      purpose="info"
      padding={6}
    >
      <VStack gap={6} height="100%" vAlign="between" maxWidth={860} style={{ margin: '0 auto', width: '100%' }}>
        {/* Top chrome */}
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center" gap={3}>
            <HStack gap={2} vAlign="center">
              <span className="brand-mark" aria-hidden="true" />
              <Text weight="medium">Wrappify-Insta Recap</Text>
              <Text type="code" size="xsm" color="secondary" hasTabularNumbers>
                {idx + 1} / {slides.length}
              </Text>
            </HStack>
            <Button
              label="Close recap"
              isIconOnly
              variant="ghost"
              icon={<Icon icon="close" size="sm" />}
              onClick={onClose}
            />
          </HStack>
          <section className="recap-ticks" style={{ gridTemplateColumns: `repeat(${slides.length}, 1fr)` }}>
            {slides.map((_, i) => (
              <span
                key={i}
                className={`recap-tick ${i < idx ? 'done' : i === idx ? 'active' : ''}`}
              />
            ))}
          </section>
        </VStack>

        {/* Center slide card */}
        <Card padding={8}>
          <VStack gap={5}>
            <HStack hAlign="between" vAlign="start" gap={4}>
              <Text type="code" size="xsm" color="secondary">{s.eyebrow}</Text>
              <span className="slide-icon-box" aria-hidden="true">
                <Icon icon={SlideIcon} size="md" color="accent" />
              </span>
            </HStack>

            <span className="editorial-figure-lg">{s.figure}</span>

            <VStack gap={2}>
              <Heading level={2}>{s.headline}</Heading>
              <Text type="large" color="secondary">{s.body}</Text>
            </VStack>

            {typeof s.splitPct === 'number' ? (
              <SplitBar pct={s.splitPct} title={`Sent ${s.splitPct.toFixed(1)}%`} />
            ) : null}

            {s.reactions ? (
              <RankList items={s.reactions.map((r) => ({ label: r.label, count: r.count }))} />
            ) : null}

            <Divider />

            <Grid columns={{ minWidth: 140, max: 3 }} gap={4}>
              {s.metrics.map((m, i) => (
                <VStack key={i} gap={0.5}>
                  <Text type="code" size="lg" weight="semibold" hasTabularNumbers>
                    {m.val}
                  </Text>
                  <Text type="supporting" color="disabled">{m.lbl}</Text>
                </VStack>
              ))}
            </Grid>
          </VStack>
        </Card>

        {/* Footer controls */}
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
          <Button
            label="Previous"
            variant="secondary"
            isDisabled={idx === 0}
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
          />

          <HStack gap={2} wrap="wrap" vAlign="center">
            <DropdownMenu
              placement="above"
              button={{
                label: isExporting ? 'Rendering…' : 'Download',
                variant: 'ghost',
                size: 'sm',
                icon: <Icon icon={Glyph.download} size="sm" />,
                isDisabled: isExporting,
              }}
              items={[
                {
                  id: 'png',
                  label: 'Story slide PNG (9:16)',
                  onClick: () => exportSlide('download'),
                },
                {
                  id: 'json',
                  label: 'Summary JSON',
                  onClick: onExportJson,
                },
              ]}
            />
            <Button
              label={statusMsg || 'Share to story'}
              variant="ghost"
              size="sm"
              isDisabled={isExporting}
              icon={<Icon icon={Glyph.share} size="sm" />}
              onClick={() => exportSlide('share')}
            />
            <HStack gap={1} vAlign="center">
              <Kbd keys="ArrowLeft" />
              <Kbd keys="ArrowRight" />
              <Kbd keys="Escape" />
            </HStack>
          </HStack>

          <Button
            label={idx === slides.length - 1 ? 'Done' : 'Next'}
            variant="primary"
            onClick={() => {
              if (idx === slides.length - 1) onClose();
              else setSlideIdx((i) => i + 1);
            }}
          />
        </HStack>
      </VStack>
    </Dialog>
  );
}

export function NotesModal({ isOpen, onClose, data, tz, tzLabel }) {
  if (!data) return null;
  const sec = data.meta.sections || {};
  const present = Object.entries(sec).filter(([, v]) => v).map(([k]) => k);
  const missing = Object.entries(sec).filter(([, v]) => !v).map(([k]) => k);

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => { if (!open) onClose(); }}
      width={620}
      maxHeight="92dvh"
      padding={5}
    >
      <VStack gap={4}>
        <DialogHeader
          title="Data quality & privacy notes"
          subtitle={`Format: ${data.meta.format.toUpperCase()} · ${fmt(data.meta.sourceFiles)} files (${data.meta.sourceSizeMb} MB)`}
          onOpenChange={(open) => { if (!open) onClose(); }}
        />

        <VStack gap={4}>
          <VStack gap={1}>
            <Text weight="medium">Timezone handling</Text>
            <Text type="supporting" color="secondary">
              {data.meta.exportTimezoneNote} Displayed right now in {tzLabel} ({tz}).
            </Text>
          </VStack>

          <Divider />

          <MetadataList>
            <MetadataListItem label="Messages (inbox)">
              <Text type="code" size="xsm" hasTabularNumbers>
                {fmt(data.messages.totalMessages)} msgs · {fmt(data.messages.totalThreads)} threads ({data.windows.messages})
              </Text>
            </MetadataListItem>
            <MetadataListItem label="Likes & saves">
              <Text type="code" size="xsm" hasTabularNumbers>
                {fmt(data.engagement.liked.count)} liked ({data.windows.liked}) · {fmt(data.engagement.saved.count)} saved ({data.windows.saved})
              </Text>
            </MetadataListItem>
            <MetadataListItem label="Reels viewed">
              <Text type="code" size="xsm" hasTabularNumbers>
                {fmt(data.engagement.reelsViewed.count)} items ({data.windows.reelsViewed})
              </Text>
            </MetadataListItem>
            <MetadataListItem label="Recent feed logs">
              <Text type="code" size="xsm" hasTabularNumbers>
                {fmt(data.account.adsAndTracking.postsViewed7d)} posts · {fmt(data.account.adsAndTracking.videosWatched7d)} videos · {fmt(data.account.adsAndTracking.adsViewed7d)} ads ({data.windows.feed7d})
              </Text>
            </MetadataListItem>
          </MetadataList>

          <Divider />

          <VStack gap={2}>
            <Text weight="medium">Sections found ({present.length})</Text>
            <HStack gap={1.5} wrap="wrap">
              {present.length
                ? present.map((k) => <Token key={k} label={k} size="sm" color="green" />)
                : <Text type="supporting" color="disabled">None</Text>}
            </HStack>
          </VStack>

          {missing.length ? (
            <VStack gap={2}>
              <Text weight="medium">Not included ({missing.length})</Text>
              <HStack gap={1.5} wrap="wrap">
                {missing.map((k) => <Token key={k} label={k} size="sm" color="gray" />)}
              </HStack>
            </VStack>
          ) : null}

          {data.meta.warnings?.length ? (
            <>
              <Divider />
              <VStack gap={2}>
                <Text weight="medium">Import notes ({data.meta.warnings.length})</Text>
                <VStack gap={1}>
                  {data.meta.warnings.map((w, i) => (
                    <Text key={i} type="supporting" color="secondary">{w}</Text>
                  ))}
                </VStack>
              </VStack>
            </>
          ) : null}

          {data.meta.failedFiles?.length ? (
            <>
              <Divider />
              <VStack gap={2}>
                <Text weight="medium">Unreadable files ({data.meta.failedFiles.length})</Text>
                <HStack gap={1.5} wrap="wrap">
                  {data.meta.failedFiles.map((f) => <Token key={f} label={f} size="sm" color="orange" />)}
                </HStack>
              </VStack>
            </>
          ) : null}

          <Divider />

          <VStack gap={1}>
            <Text weight="medium">Privacy guarantees</Text>
            <Text type="supporting" color="secondary">
              Wrappify-Insta parses your archive strictly inside your browser using a local Web Worker.
              DM text bodies, passwords, cookies, device IDs, GPS coordinates, and synced contacts are never extracted.
              Best-effort redaction removed <Code>{fmt(data.meta.redactedEmails || 0)}</Code> email(s),{' '}
              <Code>{fmt(data.meta.redactedIps || 0)}</Code> IP(s), and{' '}
              <Code>{fmt(data.meta.redactedPhones || 0)}</Code> phone-like string(s).
            </Text>
            <Text type="supporting" color="disabled">
              This site uses Vercel Web Analytics for anonymous page-view counts only. No Instagram archive data leaves your device.
            </Text>
          </VStack>
        </VStack>
      </VStack>
    </Dialog>
  );
}

export function PrivacyPolicyModal({ isOpen, onClose }) {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => { if (!open) onClose(); }}
      width={620}
      maxHeight="92dvh"
      padding={5}
    >
      <VStack gap={4}>
        <DialogHeader
          title="Privacy policy"
          subtitle="How Wrappify-Insta handles your data"
          onOpenChange={(open) => { if (!open) onClose(); }}
        />

        <VStack gap={3}>
          <VStack gap={1}>
            <Text weight="medium">1. Local archive processing</Text>
            <Text type="supporting" color="secondary">
              Your Instagram export ZIP or folder is read inside your browser via a local Web Worker.
              Archive files and parsed Instagram stats are never uploaded to a server.
            </Text>
          </VStack>

          <Divider />

          <VStack gap={1}>
            <Text weight="medium">2. What is extracted &amp; redacted</Text>
            <Text type="supporting" color="secondary">
              Only aggregate counts, creator/hashtag rankings, timestamps, and metadata needed for charts are extracted.
              DM text bodies, cookies, device IDs, GPS coordinates, and synced contacts are skipped.
              A best-effort pass also redacts emails, IPv4 addresses, and phone-like strings in extracted text.
            </Text>
          </VStack>

          <Divider />

          <VStack gap={1}>
            <Text weight="medium">3. Anonymous page analytics</Text>
            <Text type="supporting" color="secondary">
              This site uses Vercel Web Analytics to measure anonymous page visits (no cookies, no cross-site tracking).
              Analytics never receives your Instagram handle, file names, or archive contents.
            </Text>
          </VStack>

          <Divider />

          <VStack gap={1}>
            <Text weight="medium">4. Browser storage &amp; security headers</Text>
            <Text type="supporting" color="secondary">
              Parsed summaries live only in RAM unless you click <Code>Remember</Code>, which saves the sanitized
              summary JSON in IndexedDB on this device. Clicking <Code>Clear</Code> removes it.
              The site sets <Code>connect-src &apos;self&apos;</Code> to block requests to third-party domains
              while allowing same-origin app assets and analytics.
            </Text>
          </VStack>
        </VStack>
      </VStack>
    </Dialog>
  );
}

export function StoryModal({
  story,
  isOpen,
  onClose,
  workerActive,
  storyMediaPaths,
  mediaUrls,
  onRequestMedia,
}) {
  const [loading, setLoading] = useState(false);
  const path = story ? storyMediaPaths?.[story.file] : null;
  const url = path ? mediaUrls.get(path) : null;

  useEffect(() => {
    if (!isOpen || !story || !path || url || !workerActive) return undefined;
    let active = true;
    setLoading(true);
    onRequestMedia(path).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [isOpen, story, path, url, workerActive, onRequestMedia]);

  if (!story) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => { if (!open) onClose(); }}
      width={560}
      padding={5}
    >
      <VStack gap={4}>
        <DialogHeader
          title={story.date || 'Story preview'}
          onOpenChange={(open) => { if (!open) onClose(); }}
        />
        {loading ? (
          <HStack gap={2} hAlign="center" paddingBlock={6}>
            <Spinner size="sm" />
            <Text type="supporting" color="secondary">Extracting clip from local ZIP…</Text>
          </HStack>
        ) : url ? (
          story.mediaKind === 'image' ? (
            <img className="story-player" src={url} alt={story.caption} />
          ) : (
            <video className="story-player" src={url} controls autoPlay playsInline />
          )
        ) : (
          <EmptyState
            title="Media unavailable"
            description="Story media is only available when the original ZIP is loaded in this session."
            isCompact
          />
        )}
        <Text>{story.caption}</Text>
        <Grid columns={3} gap={2}>
          <Card padding={3} variant="muted">
            <VStack gap={0.5}>
              <Text type="supporting" color="disabled">Reached</Text>
              <Text type="code" weight="semibold" hasTabularNumbers>{fmt(story.reached)}</Text>
            </VStack>
          </Card>
          <Card padding={3} variant="muted">
            <VStack gap={0.5}>
              <Text type="supporting" color="disabled">Impressions</Text>
              <Text type="code" weight="semibold" hasTabularNumbers>{fmt(story.impressions)}</Text>
            </VStack>
          </Card>
          <Card padding={3} variant="muted">
            <VStack gap={0.5}>
              <Text type="supporting" color="disabled">Replies</Text>
              <Text type="code" weight="semibold" hasTabularNumbers>{fmt(story.replies)}</Text>
            </VStack>
          </Card>
          <Card padding={3} variant="muted">
            <VStack gap={0.5}>
              <Text type="supporting" color="disabled">Forward</Text>
              <Text type="code" weight="semibold" hasTabularNumbers>{fmt(story.forward)}</Text>
            </VStack>
          </Card>
          <Card padding={3} variant="muted">
            <VStack gap={0.5}>
              <Text type="supporting" color="disabled">Exited</Text>
              <Text type="code" weight="semibold" hasTabularNumbers>{fmt(story.exited)}</Text>
            </VStack>
          </Card>
          <Card padding={3} variant="muted">
            <VStack gap={0.5}>
              <Text type="supporting" color="disabled">Next story</Text>
              <Text type="code" weight="semibold" hasTabularNumbers>{fmt(story.nextStory)}</Text>
            </VStack>
          </Card>
        </Grid>
      </VStack>
    </Dialog>
  );
}

export function ShareModal({ isOpen, onClose, data, tzLabel, privacyMode, onExportJson }) {
  const [format, setFormat] = useState('story');
  const [hideIdentity, setHideIdentity] = useState(privacyMode);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isRendering, setIsRendering] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (isOpen) setHideIdentity(privacyMode);
  }, [isOpen, privacyMode]);

  useEffect(() => {
    if (!isOpen || !data) return undefined;
    let revoked = false;
    let localUrl = null;
    setIsRendering(true);
    generateShareCardBlob(data, { format, hideIdentity, tzLabel })
      .then((blob) => {
        if (revoked) return;
        localUrl = URL.createObjectURL(blob);
        setPreviewUrl(localUrl);
      })
      .finally(() => {
        if (!revoked) setIsRendering(false);
      });
    return () => {
      revoked = true;
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [isOpen, data, format, hideIdentity, tzLabel]);

  if (!data) return null;

  const year = data.meta.detectedYear || String(new Date().getFullYear());
  const filename = `wrappify-insta-${year}-${format}.png`;

  const handleDownloadPng = async () => {
    const blob = await generateShareCardBlob(data, { format, hideIdentity, tzLabel });
    downloadBlob(blob, filename);
  };

  const handleShare = async () => {
    const blob = await generateShareCardBlob(data, { format, hideIdentity, tzLabel });
    await shareOrDownload(blob, filename, (msg) => {
      setFeedback(msg);
      setTimeout(() => setFeedback(''), 2500);
    });
  };

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => { if (!open) onClose(); }}
      width={620}
      maxHeight="92dvh"
      padding={5}
    >
      <VStack gap={4}>
        <DialogHeader
          title="Download shareable recap"
          subtitle="Generated 100% locally via Canvas"
          onOpenChange={(open) => { if (!open) onClose(); }}
        />

        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
          <SegmentedControl
            label="Card format"
            size="sm"
            value={format}
            onChange={setFormat}
          >
            <SegmentedControlItem value="story" label="Story 9:16" />
            <SegmentedControlItem value="feed" label="Feed 4:5" />
          </SegmentedControl>

          <Switch
            label="Hide @handle"
            size="sm"
            value={hideIdentity}
            onChange={(checked) => setHideIdentity(checked)}
          />
        </HStack>

        <Card padding={4} variant="muted">
          <HStack hAlign="center" vAlign="center" minHeight={220}>
            {isRendering || !previewUrl ? (
              <HStack gap={2} vAlign="center">
                <Spinner size="sm" />
                <Text type="supporting" color="secondary">Rendering card…</Text>
              </HStack>
            ) : (
              <img
                className="share-preview-img"
                src={previewUrl}
                alt="Shareable Wrappify-Insta recap card preview"
              />
            )}
          </HStack>
        </Card>

        <HStack hAlign="end" gap={2} wrap="wrap">
          <DropdownMenu
            placement="above"
            button={{
              label: 'Download',
              variant: 'secondary',
              icon: <Icon icon={Glyph.download} size="sm" />,
            }}
            items={[
              {
                id: 'png',
                label: 'PNG',
                onClick: handleDownloadPng,
              },
              {
                id: 'json',
                label: 'JSON',
                onClick: onExportJson,
              },
            ]}
          />
          <Button
            label={feedback || 'Share to story'}
            variant="primary"
            icon={<Icon icon={Glyph.share} size="sm" />}
            onClick={handleShare}
          />
        </HStack>
      </VStack>
    </Dialog>
  );
}
