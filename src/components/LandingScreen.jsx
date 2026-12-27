import React, { useRef, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Layout } from '@astryxdesign/core/Layout';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { Glyph } from './Icons.jsx';

export function LandingScreen({
  error,
  progress,
  rememberedRecord,
  onSelectZip,
  onSelectFolder,
  onTrySample,
  onCancelParse,
  onRestoreRemembered,
  onForgetRemembered,
  onError,
}) {
  const zipRef = useRef(null);
  const folderRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = [...(e.dataTransfer?.files || [])];
    if (!files.length) return;
    const zips = files.filter((f) => /\.zip$/i.test(f.name) || f.type === 'application/zip');
    if (zips.length) onSelectZip(zips);
    else onError('Please drop a Meta Instagram .zip file (or click "Select unzipped folder").');
  };

  const savedWhen = rememberedRecord?.savedAt
    ? new Date(rememberedRecord.savedAt).toLocaleDateString()
    : 'earlier';

  return (
    <Layout contentWidth={920} height="auto" padding={6}>
      <VStack gap={8} paddingBlock={4}>
        {/* Top bar */}
        <HStack hAlign="between" vAlign="center" gap={3}>
          <HStack gap={2} vAlign="center">
            <span className="brand-mark" aria-hidden="true" />
            <Text weight="semibold" size="lg">Wrappify-Insta</Text>
          </HStack>
          <Token label="100% client-side" size="sm" color="orange" />
        </HStack>

        {/* Hero */}
        <VStack gap={3} maxWidth={700}>
          <Heading level={1} type="display-1">
            Your Instagram year, unwrapped privately.
          </Heading>
          <Text type="large" color="secondary">
            Drop the original export <Code>.zip</Code> file downloaded from Meta Accounts Center.
            Everything extracts and parses inside your browser — zero uploads, zero accounts, zero servers.
          </Text>
        </VStack>

        {/* Error banner */}
        {error ? (
          <Banner status="error" title="Could not parse archive" description={error} />
        ) : null}

        {/* Dropzone or Progress */}
        {progress ? (
          <Card padding={6}>
            <VStack gap={4}>
              <HStack hAlign="between" vAlign="center" gap={3}>
                <Text weight="medium" size="lg">{progress.label}</Text>
                <Button label="Cancel" variant="ghost" size="sm" onClick={onCancelParse} />
              </HStack>
              <ProgressBar
                label={progress.label}
                value={progress.pct}
                max={100}
                hasValueLabel
                isLabelHidden
                variant="accent"
              />
              <Text type="code" size="xsm" color="secondary">
                {progress.detail}
              </Text>
            </VStack>
          </Card>
        ) : (
          <section
            className={isDragging ? 'dropzone-surface dragover' : 'dropzone-surface'}
            role="button"
            tabIndex={0}
            aria-label="Drop Instagram export ZIP file"
            onClick={() => zipRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                zipRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <VStack gap={4} hAlign="center">
              <span className="dropzone-icon-box" aria-hidden="true">
                <Icon icon={Glyph.upload} size="lg" color="accent" />
              </span>
              <VStack gap={1.5} hAlign="center" maxWidth={520}>
                <Heading level={2}>Drop your Instagram export .zip here</Heading>
                <Text color="secondary">
                  Supports HTML &amp; JSON Meta exports, single or split multi-part ZIPs, and extracted folders.
                </Text>
              </VStack>
              <HStack gap={2} wrap="wrap" hAlign="center">
                <Button
                  label="Select ZIP file(s)"
                  variant="primary"
                  icon={<Icon icon={Glyph.upload} size="sm" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    zipRef.current?.click();
                  }}
                />
                <Button
                  label="Select unzipped folder"
                  variant="secondary"
                  icon={<Icon icon={Glyph.folder} size="sm" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    folderRef.current?.click();
                  }}
                />
                <Button
                  label="Try sample data"
                  variant="ghost"
                  icon={<Icon icon={Glyph.sparkles} size="sm" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTrySample();
                  }}
                />
              </HStack>
            </VStack>
          </section>
        )}

        <input
          ref={zipRef}
          type="file"
          accept=".zip,application/zip"
          multiple
          hidden
          onChange={(e) => {
            const files = [...(e.target.files || [])];
            e.target.value = '';
            if (files.length) onSelectZip(files);
          }}
        />
        <input
          ref={folderRef}
          type="file"
          webkitdirectory=""
          directory=""
          multiple
          hidden
          onChange={(e) => {
            const files = [...(e.target.files || [])];
            e.target.value = '';
            if (files.length) onSelectFolder(files);
          }}
        />

        {/* Remembered summary banner */}
        {rememberedRecord?.dataset?.meta ? (
          <Banner
            status="info"
            title={`Saved summary for @${rememberedRecord.dataset.meta.handle}`}
            description={`Stored locally on this device (${savedWhen}).`}
            endContent={
              <HStack gap={2}>
                <Button
                  label="Open saved wrapped"
                  variant="primary"
                  size="sm"
                  onClick={onRestoreRemembered}
                />
                <Button
                  label="Delete"
                  variant="destructive"
                  size="sm"
                  onClick={onForgetRemembered}
                />
              </HStack>
            }
          />
        ) : null}

        {/* Trust strip */}
        <Grid columns={{ minWidth: 220, max: 3 }} gap={4}>
          <Card padding={4}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <Icon icon={Glyph.lock} size="sm" color="accent" />
                <Text weight="medium">Never leaves your device</Text>
              </HStack>
              <Text type="supporting" color="secondary">
                Enforced by a strict CSP (<Code>connect-src 'self'</Code>). Check DevTools Network to confirm zero outbound uploads.
              </Text>
            </VStack>
          </Card>
          <Card padding={4}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <Icon icon={Glyph.shield} size="sm" color="accent" />
                <Text weight="medium">PII stripped automatically</Text>
              </HStack>
              <Text type="supporting" color="secondary">
                Emails, phone numbers, IPs, cookies, device IDs, GPS coords, contacts, and DM text bodies are never extracted.
              </Text>
            </VStack>
          </Card>
          <Card padding={4}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <Icon icon={Glyph.eyeOff} size="sm" color="accent" />
                <Text weight="medium">Session-only by default</Text>
              </HStack>
              <Text type="supporting" color="secondary">
                Lives only in RAM unless you click "Remember". Delete anytime in one click.
              </Text>
            </VStack>
          </Card>
        </Grid>

        {/* Download guide */}
        <Card padding={4}>
          <Collapsible
            defaultIsOpen={false}
            trigger={
              <Text weight="medium">How to download your Instagram ZIP from Meta</Text>
            }
          >
            <VStack gap={2} paddingBlockStart={3}>
              <Text type="supporting" color="secondary">
                1. Open Instagram → Settings and activity → Accounts Center.
              </Text>
              <Text type="supporting" color="secondary">
                2. Go to Your information and permissions → Export your information.
              </Text>
              <Text type="supporting" color="secondary">
                3. Select your Instagram profile and choose Export to device.
              </Text>
              <Text type="supporting" color="secondary">
                4. Pick Date range: Last year (or All time) and Format: HTML or JSON (both work).
              </Text>
              <Text type="supporting" color="secondary">
                5. Wait for Meta’s email, download the <Code>.zip</Code> file, and drop it straight into the box above.
              </Text>
              <Text type="supporting" color="disabled">
                Tip: On mobile devices with very large exports (&gt;500 MB), using a desktop browser is much faster.
              </Text>
            </VStack>
          </Collapsible>
        </Card>

        <Divider />

        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <Text type="supporting" color="disabled">
            Wrappify-Insta · Inbox messages only (<Code>messages/inbox/</Code>)
          </Text>
          <Text type="supporting" color="disabled">
            Built for privacy-first local analysis
          </Text>
        </HStack>
      </VStack>
    </Layout>
  );
}
