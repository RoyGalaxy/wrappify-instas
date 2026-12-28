import React, { useEffect, useRef, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { Collapsible, CollapsibleGroup } from '@astryxdesign/core/Collapsible';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Layout } from '@astryxdesign/core/Layout';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Step, Stepper } from '@astryxdesign/core/Stepper';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { Glyph } from './Icons.jsx';
import { PrivacyPolicyModal } from './AppModals.jsx';

const ACCOUNTS_CENTER_URL = 'https://accountscenter.instagram.com/info_and_permissions/dyi/';

const EXPORT_STEPS = [
  {
    label: 'Open “Download your information”',
    summary: 'Accounts Center opened',
  },
  {
    label: 'Export everything to your device',
    summary: 'All available information → Export to device',
  },
  {
    label: 'Untick Media for a faster export',
    summary: 'Optional — skip Media or keep Lower quality',
  },
  {
    label: 'Pick date range, format & start export',
    summary: 'Last year or All time · JSON or HTML · Started',
  },
  {
    label: 'Download the ZIP when Meta emails you',
    summary: 'Ready to drop into Wrappify-Insta',
  },
];

const APP_PATH = [
  'Profile',
  '☰',
  'Accounts Center',
  'Your information and permissions',
  'Download your information',
];

const TROUBLESHOOTING_ITEMS = [
  {
    value: 'html-vs-json',
    title: 'I picked HTML instead of JSON — do I need to export again?',
    body: 'No. Wrappify-Insta parses both HTML and JSON Meta exports directly, including Meta’s fixed UTC−8 HTML timestamps. You only need to re-export if you want to switch formats.',
  },
  {
    value: 'slow-export',
    title: 'The export is taking forever',
    body: 'Leaving Media ticked makes Meta bundle every photo and video, which can take hours and produce a multi-GB file. Untick Media under Customize information for the fastest export — usually ready within minutes.',
  },
  {
    value: 'split-zips',
    title: 'I got multiple split ZIP files',
    body: 'Large exports are often split into part 1, part 2, and so on. Select all of the .zip files at once (or drag them together into the upload box) — the parser stitches them automatically.',
  },
  {
    value: 'expired-link',
    title: 'My download link expired',
    body: 'Meta only keeps generated export files available for a few days. Start a new export from Accounts Center with the same settings and download it once the email arrives.',
  },
  {
    value: 'watch-time',
    title: 'Does it include a full year of Reels watch time?',
    body: 'Meta’s stories_viewed file only keeps roughly the last 30 days of watched Reels, even when you request a full year. Likes, saves, comments, follows, and DMs cover the full date range you picked.',
  },
  {
    value: 'mobile-perf',
    title: 'Can I run this on my phone?',
    body: 'Yes, everything runs locally in your mobile browser. If your ZIP is larger than ~500 MB (usually when Media is included), a desktop browser will parse it much faster.',
  },
];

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
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [mode, setMode] = useState('guide'); // 'guide' | 'upload'
  const [activeStep, setActiveStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState(() => new Set());

  // Always reveal the upload panel when parsing is active or an error occurs
  useEffect(() => {
    if (progress || error) {
      setMode('upload');
    }
  }, [progress, error]);

  const markDoneAndAdvance = (stepIdx) => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      next.add(stepIdx);
      return next;
    });
    if (stepIdx < EXPORT_STEPS.length - 1) {
      setActiveStep(stepIdx + 1);
    }
  };

  const goBack = (stepIdx) => {
    if (stepIdx > 0) setActiveStep(stepIdx - 1);
  };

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
          <HStack gap={2} vAlign="center">
            {mode === 'guide' && !progress ? (
              <Button
                label="Take me to upload"
                variant="secondary"
                size="sm"
                icon={<Icon icon={Glyph.upload} size="xsm" />}
                onClick={() => setMode('upload')}
              />
            ) : null}
            <Token label="100% client-side" size="sm" color="orange" />
          </HStack>
        </HStack>

        {/* Hero */}
        <VStack gap={3} maxWidth={720}>
          <Heading level={1} type="display-1">
            Your Instagram year, unwrapped privately.
          </Heading>
          <Text type="large" color="secondary">
            Follow the quick 5-step guide to grab your Meta export <Code>.zip</Code>, or jump straight
            to upload if you already have it. Everything parses inside your browser — no archive
            uploads and no accounts. Anonymous page visits are counted with Vercel Web Analytics.
          </Text>
        </VStack>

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

        {/* Primary interactive panel: Guided Export Wizard OR Direct Upload */}
        {mode === 'guide' && !progress ? (
          <Card padding={6}>
            <VStack gap={5}>
              {/* Wizard header + direct upload bypass */}
              <HStack hAlign="between" vAlign="start" wrap="wrap" gap={3}>
                <VStack gap={1.5} maxWidth={520}>
                  <HStack gap={2} vAlign="center">
                    <Heading level={2}>Grab your Instagram data</Heading>
                    <Token
                      label={`Step ${activeStep + 1} of ${EXPORT_STEPS.length}`}
                      size="sm"
                      color="default"
                    />
                  </HStack>
                  <Text color="secondary">
                    A few taps in Meta’s Accounts Center and they email you a ZIP file — often within
                    minutes when Media is unticked.
                  </Text>
                </VStack>

                <VStack gap={1.5} hAlign="end">
                  <Button
                    label="Already have the file? Upload it"
                    variant="secondary"
                    size="sm"
                    icon={<Icon icon={Glyph.upload} size="xsm" />}
                    endContent={<Icon icon={Glyph.arrowRight} size="xsm" />}
                    onClick={() => setMode('upload')}
                  />
                </VStack>
              </HStack>

              <Divider />

              {/* Inline Accordion Stepper */}
              <Stepper
                activeStep={activeStep}
                orientation="vertical"
                label="Steps to export your Instagram data from Meta"
                onStepClick={(idx) => setActiveStep(idx)}
              >
                {EXPORT_STEPS.map((stepMeta, idx) => {
                  const isActive = activeStep === idx;
                  const isDone = completedSteps.has(idx) && !isActive;

                  return (
                    <Step
                      key={stepMeta.label}
                      step={idx}
                      label={stepMeta.label}
                      description={isDone ? stepMeta.summary : undefined}
                      isOptional={idx === 2}
                      status={isDone ? 'success' : isActive ? 'accent' : undefined}
                      indicator={isDone ? 'auto' : 'number'}
                      endContent={
                        isDone ? (
                          <Text type="supporting" color="secondary">
                            Edit
                          </Text>
                        ) : undefined
                      }
                    >
                      {isActive ? (
                        <VStack gap={4} paddingBlockStart={2} paddingBlockEnd={2}>
                          {idx === 0 && (
                            <>
                              <Text color="secondary">
                                Open Meta’s Accounts Center in a new tab, log in if asked, then come
                                right back here for step 2.
                              </Text>

                              <HStack gap={2} wrap="wrap" vAlign="center">
                                <Button
                                  label="Open Accounts Center"
                                  variant="primary"
                                  href={ACCOUNTS_CENTER_URL}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  endContent={<Icon icon={Glyph.externalLink} size="xsm" />}
                                  onClick={() => markDoneAndAdvance(0)}
                                />
                                <Button
                                  label="I’m already there"
                                  variant="secondary"
                                  onClick={() => markDoneAndAdvance(0)}
                                />
                              </HStack>

                              <Card variant="muted" padding={3}>
                                <VStack gap={2}>
                                  <Text type="supporting" weight="medium">
                                    Or follow this path in the Instagram app:
                                  </Text>
                                  <HStack gap={1.5} wrap="wrap" vAlign="center">
                                    {APP_PATH.map((segment, i) => (
                                      <React.Fragment key={segment}>
                                        <Token label={segment} size="sm" />
                                        {i < APP_PATH.length - 1 ? (
                                          <Text type="supporting" color="disabled">
                                            →
                                          </Text>
                                        ) : null}
                                      </React.Fragment>
                                    ))}
                                  </HStack>
                                  <Text type="supporting" color="disabled">
                                    Can’t spot it? Search Instagram settings for{' '}
                                    <Code>Download your information</Code>.
                                  </Text>
                                </VStack>
                              </Card>
                            </>
                          )}

                          {idx === 1 && (
                            <>
                              <VStack gap={2}>
                                <Text color="secondary">
                                  1. Tap <Code>Download or transfer information</Code>.
                                </Text>
                                <Text color="secondary">
                                  2. Pick your <strong>Instagram account</strong> (if you have more
                                  than one).
                                </Text>
                                <Text color="secondary">
                                  3. Choose <Code>All available information</Code> — skip{' '}
                                  <em>“Some of your information”</em> so DMs, likes, saves, and Reels
                                  history aren’t left out.
                                </Text>
                                <Text color="secondary">
                                  4. Tap <Code>Export to device</Code>.
                                </Text>
                              </VStack>

                              <HStack gap={2} wrap="wrap">
                                <Button
                                  label="Back"
                                  variant="ghost"
                                  icon={<Icon icon={Glyph.arrowLeft} size="xsm" />}
                                  onClick={() => goBack(1)}
                                />
                                <Button
                                  label="Done, next"
                                  variant="primary"
                                  endContent={<Icon icon={Glyph.arrowRight} size="xsm" />}
                                  onClick={() => markDoneAndAdvance(1)}
                                />
                              </HStack>
                            </>
                          )}

                          {idx === 2 && (
                            <>
                              <Text color="secondary">
                                Tap <Code>Customize information</Code> and untick{' '}
                                <Code>Media</Code>, then save. Leaving photos and videos out makes
                                the ZIP much smaller and Meta’s email arrive far faster.
                              </Text>

                              <Banner
                                status="info"
                                title="Want Story photo & video previews?"
                                description="You can leave Media ticked if you’d like inline Story previews in the Audience view — just pick Lower quality in the next step."
                              />

                              <HStack gap={2} wrap="wrap">
                                <Button
                                  label="Back"
                                  variant="ghost"
                                  icon={<Icon icon={Glyph.arrowLeft} size="xsm" />}
                                  onClick={() => goBack(2)}
                                />
                                <Button
                                  label="Done, Media is set"
                                  variant="primary"
                                  endContent={<Icon icon={Glyph.arrowRight} size="xsm" />}
                                  onClick={() => markDoneAndAdvance(2)}
                                />
                              </HStack>
                            </>
                          )}

                          {idx === 3 && (
                            <>
                              <Card variant="muted" padding={4}>
                                <MetadataList orientation="vertical">
                                  <MetadataListItem label="Date range">
                                    <Code>Last year</Code> (for a yearly Wrapped) or{' '}
                                    <Code>All time</Code>
                                  </MetadataListItem>
                                  <MetadataListItem label="Format">
                                    <Code>JSON</Code> or <Code>HTML</Code> — both work (JSON gives
                                    clean UTC timestamps)
                                  </MetadataListItem>
                                  <MetadataListItem label="Media quality">
                                    <Code>Lower quality</Code> (only matters if Media stays ticked)
                                  </MetadataListItem>
                                </MetadataList>
                              </Card>

                              <Text color="secondary">
                                Double-check those options and tap <Code>Start export</Code> inside
                                Meta Accounts Center.
                              </Text>

                              <HStack gap={2} wrap="wrap">
                                <Button
                                  label="Back"
                                  variant="ghost"
                                  icon={<Icon icon={Glyph.arrowLeft} size="xsm" />}
                                  onClick={() => goBack(3)}
                                />
                                <Button
                                  label="Done, I started the export"
                                  variant="primary"
                                  endContent={<Icon icon={Glyph.arrowRight} size="xsm" />}
                                  onClick={() => markDoneAndAdvance(3)}
                                />
                              </HStack>
                            </>
                          )}

                          {idx === 4 && (
                            <>
                              <Text color="secondary">
                                No need to keep checking — Meta emails you as soon as your archive is
                                ready (often within minutes without Media; large accounts can take a
                                few hours). Grab it soon, as the download link expires after a few
                                days.
                              </Text>

                              <Card variant="muted" padding={4}>
                                <MetadataList orientation="vertical">
                                  <MetadataListItem label="iPhone">
                                    Usually in <Code>Files</Code> → <Code>Downloads</Code>
                                  </MetadataListItem>
                                  <MetadataListItem label="Android">
                                    Your <Code>Downloads</Code> folder
                                  </MetadataListItem>
                                  <MetadataListItem label="Computer">
                                    <Code>Downloads</Code> folder, named{' '}
                                    <Code>instagram-yourname-….zip</Code>
                                  </MetadataListItem>
                                </MetadataList>
                              </Card>

                              <Text type="supporting" color="disabled">
                                No need to unzip it first — upload the original <Code>.zip</Code>{' '}
                                directly (multi-part split ZIPs and extracted folders work too).
                              </Text>

                              <HStack gap={2} wrap="wrap">
                                <Button
                                  label="Back"
                                  variant="ghost"
                                  icon={<Icon icon={Glyph.arrowLeft} size="xsm" />}
                                  onClick={() => goBack(4)}
                                />
                                <Button
                                  label="I have the ZIP — take me to upload"
                                  variant="primary"
                                  icon={<Icon icon={Glyph.upload} size="sm" />}
                                  onClick={() => {
                                    markDoneAndAdvance(4);
                                    setMode('upload');
                                  }}
                                />
                                <Button
                                  label="Pick ZIP now"
                                  variant="secondary"
                                  onClick={() => zipRef.current?.click()}
                                />
                              </HStack>
                            </>
                          )}
                        </VStack>
                      ) : null}
                    </Step>
                  );
                })}
              </Stepper>

              <Divider />

              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
                <HStack gap={2} vAlign="center">
                  <Icon icon={Glyph.shield} size="sm" color="accent" />
                  <Text type="supporting" color="secondary">
                    No passwords inside the export — read right here on your device.
                  </Text>
                </HStack>
                <Button
                  label="Try sample data"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={Glyph.sparkles} size="xsm" />}
                  onClick={onTrySample}
                />
              </HStack>
            </VStack>
          </Card>
        ) : (
          <VStack gap={4}>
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
                onClick={(e) => {
                  if (e.target !== e.currentTarget) return;
                  zipRef.current?.click();
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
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
                  <VStack gap={1.5} hAlign="center" maxWidth={540}>
                    <Heading level={2}>Drop in your file</Heading>
                    <Text color="secondary">
                      The <Code>.zip</Code> downloaded from Meta Accounts Center — no need to unzip
                      it first. Supports HTML &amp; JSON exports, split multi-part ZIPs, and
                      extracted folders.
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
                  <Text type="supporting" color="disabled">
                    Can’t find it? On your phone it’s usually in <Code>Files → Downloads</Code>. On
                    desktop, check your <Code>Downloads</Code> folder.
                  </Text>
                </VStack>
              </section>
            )}

            {!progress ? (
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <Button
                  label="Don’t have the file yet? Follow the 5-step guide"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={Glyph.arrowLeft} size="xsm" />}
                  onClick={() => setMode('guide')}
                />
                <HStack gap={1.5} vAlign="center">
                  <Icon icon={Glyph.lock} size="xsm" color="disabled" />
                  <Text type="supporting" color="disabled">
                    Archive parsed locally in your browser
                  </Text>
                </HStack>
              </HStack>
            ) : null}
          </VStack>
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

        {/* Trust strip */}
        <Grid columns={{ minWidth: 220, max: 3 }} gap={4}>
          <Card padding={4}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <Icon icon={Glyph.lock} size="sm" color="accent" />
                <Text weight="medium">Stays on your device</Text>
              </HStack>
              <Text type="supporting" color="secondary">
                <Code>connect-src &apos;self&apos;</Code> blocks third-party uploads. Your archive
                is parsed locally; Vercel Web Analytics counts anonymous page views only.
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
                DM text bodies, cookies, device IDs, GPS coords, and contacts are skipped.
                Emails, IPs, and phone-like strings are redacted on a best-effort basis.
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
                Lives only in RAM unless you click &quot;Remember&quot;. Delete anytime in one click.
              </Text>
            </VStack>
          </Card>
        </Grid>

        {/* Troubleshooting FAQ */}
        <Card padding={4}>
          <VStack gap={2}>
            <Text weight="medium" size="lg">Something not working?</Text>
            <CollapsibleGroup type="single" hasDividers>
              {TROUBLESHOOTING_ITEMS.map((item) => (
                <Collapsible
                  key={item.value}
                  value={item.value}
                  defaultIsOpen={false}
                  trigger={<Text weight="medium">{item.title}</Text>}
                >
                  <VStack paddingBlockStart={2} paddingBlockEnd={2}>
                    <Text type="supporting" color="secondary">
                      {item.body}
                    </Text>
                  </VStack>
                </Collapsible>
              ))}
            </CollapsibleGroup>
          </VStack>
        </Card>

        <Divider />

        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <Text type="supporting" color="disabled">
            Wrappify-Insta · Inbox messages only (<Code>messages/inbox/</Code>)
          </Text>
          <HStack gap={2} vAlign="center">
            <Button
              label="Privacy policy"
              variant="ghost"
              size="sm"
              onClick={() => setIsPrivacyOpen(true)}
            />
            <Text type="supporting" color="disabled">
              Built for privacy-first local analysis
            </Text>
          </HStack>
        </HStack>
      </VStack>
      <PrivacyPolicyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
    </Layout>
  );
}
