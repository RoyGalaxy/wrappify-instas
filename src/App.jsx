import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { HStack } from '@astryxdesign/core/HStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Icon } from '@astryxdesign/core/Icon';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Selector } from '@astryxdesign/core/Selector';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { Theme } from '@astryxdesign/core/theme';
import { VStack } from '@astryxdesign/core/VStack';
import { darkroomNoirTheme } from './themes/darkroom-noir';
import { applyTimezoneProjection } from './parser/shared.js';
import {
  buildTzOptions,
  formatOffset,
  formatShift,
  getBrowserTimezone,
  getOffsetMinutesForTz,
  getShortTzLabel,
} from './parser/time.js';
import { buildSampleDataset } from './data/sampleDataset.js';
import {
  clearRememberedDataset,
  loadRememberedDataset,
  saveRememberedDataset,
} from './utils/storage.js';
import { cleanText, downloadBlob, NAV_ITEMS } from './utils/format.js';
import { Glyph } from './components/Icons.jsx';
import { LandingScreen } from './components/LandingScreen.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { NotesModal, RecapModal, ShareModal, StoryModal } from './components/AppModals.jsx';

const OverviewView = lazy(() => import('./components/views/OverviewView.jsx').then((m) => ({ default: m.OverviewView })));
const MessagesView = lazy(() => import('./components/views/MessagesView.jsx').then((m) => ({ default: m.MessagesView })));
const ReelsView = lazy(() => import('./components/views/ReelsView.jsx').then((m) => ({ default: m.ReelsView })));
const CreatorsView = lazy(() => import('./components/views/CreatorsView.jsx').then((m) => ({ default: m.CreatorsView })));
const AudienceView = lazy(() => import('./components/views/AudienceView.jsx').then((m) => ({ default: m.AudienceView })));
const AccountView = lazy(() => import('./components/views/AccountView.jsx').then((m) => ({ default: m.AccountView })));

const browserTz = getBrowserTimezone();

const STAGE_LABELS = {
  indexing: 'Reading archive index',
  profile: 'Reading profile metadata',
  messages: 'Parsing inbox messages',
  engagement: 'Parsing likes & saves',
  reels: 'Parsing Reels & watch history',
  insights: 'Building insights & footprint',
};

function computeProgress(stage, detail, current = 0, total = 0) {
  let pct = 12;
  if (stage === 'indexing') pct = 10 + (total > 0 ? (current / total) * 10 : 5);
  else if (stage === 'profile') pct = 22;
  else if (stage === 'messages') pct = 25 + (total > 0 ? (current / total) * 40 : 20);
  else if (stage === 'engagement') pct = 72;
  else if (stage === 'reels') pct = 84;
  else if (stage === 'insights') pct = 94;
  return {
    label: STAGE_LABELS[stage] || 'Processing archive…',
    detail: detail || '',
    pct: Math.min(98, Math.max(8, Math.round(pct))),
  };
}

export default function App() {
  const [data, setData] = useState(null);
  const [datasetVersion, setDatasetVersion] = useState(0);
  const [workerActive, setWorkerActive] = useState(false);
  const [remembered, setRemembered] = useState(false);
  const [rememberedRecord, setRememberedRecord] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [progress, setProgress] = useState(null);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [view, setView] = useState('overview');
  const [tz, setTz] = useState(browserTz);
  const isMobile = useMediaQuery('(max-width: 767px)');
  const [isNavCollapsed, setIsNavCollapsed] = useState(false);
  const collapsed = isNavCollapsed && !isMobile;
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
  const [mediaUrls, setMediaUrls] = useState(() => new Map());

  // Modals
  const [isRecapOpen, setIsRecapOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [activeStoryIdx, setActiveStoryIdx] = useState(null);

  const workerRef = useRef(null);
  const lastUploadRef = useRef(null);
  const jobIdRef = useRef(0);
  const activeJobIdRef = useRef(0);
  const mediaReqCounterRef = useRef(0);
  const mediaWaitersRef = useRef(new Map());
  const mediaUrlsRef = useRef(new Map());
  const profilePhotoUrlRef = useRef(null);
  const tzRef = useRef(tz);
  tzRef.current = tz;

  const disposeWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    for (const resolve of mediaWaitersRef.current.values()) resolve(null);
    mediaWaitersRef.current.clear();
    setWorkerActive(false);
  }, []);

  const revokeAllMedia = useCallback(() => {
    if (profilePhotoUrlRef.current) {
      URL.revokeObjectURL(profilePhotoUrlRef.current);
      profilePhotoUrlRef.current = null;
      setProfilePhotoUrl(null);
    }
    for (const url of mediaUrlsRef.current.values()) {
      URL.revokeObjectURL(url);
    }
    mediaUrlsRef.current = new Map();
    setMediaUrls(new Map());
  }, []);

  const refreshRemembered = useCallback(async () => {
    const rec = await loadRememberedDataset();
    setRememberedRecord(rec?.dataset?.meta ? rec : null);
  }, []);

  useEffect(() => {
    refreshRemembered();
    return () => {
      disposeWorker();
      revokeAllMedia();
    };
  }, [disposeWorker, refreshRemembered, revokeAllMedia]);

  useEffect(() => {
    document.body.classList.toggle('privacy-mode', privacyMode);
  }, [privacyMode]);

  useEffect(() => {
    if (!data) {
      document.title = 'Wrappify-Insta — Private Instagram Wrapped';
      return;
    }
    const year = data.meta.detectedYear || new Date().getFullYear();
    if (privacyMode) {
      document.title = `Wrappify-Insta — Hidden ${year}`;
    } else if (data.meta.isSample) {
      document.title = `Wrappify-Insta — Sample ${year}`;
    } else {
      document.title = `Wrappify-Insta — @${data.meta.handle}`;
    }
  }, [data, privacyMode]);

  const loadDatasetIntoApp = useCallback((dataset, isRemembered = false) => {
    applyTimezoneProjection(dataset, tzRef.current);
    setData(dataset);
    setDatasetVersion((v) => v + 1);
    setRemembered(isRemembered);
    setView('overview');
    setIsRecapOpen(false);
    setIsNotesOpen(false);
    setIsShareOpen(false);
    setActiveStoryIdx(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const ensureWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    const w = new Worker(new URL('./worker/parseWorker.js', import.meta.url), { type: 'module' });
    w.onmessage = (event) => {
      const msg = event.data || {};
      if (msg.type === 'media') {
        const resolve = mediaWaitersRef.current.get(msg.requestId);
        if (resolve) {
          mediaWaitersRef.current.delete(msg.requestId);
          resolve(msg.blob || null);
        }
        return;
      }
      // Drop stale progress/done/error messages from cancelled or superseded jobs.
      if (msg.jobId !== undefined && msg.jobId !== activeJobIdRef.current) return;

      if (msg.type === 'progress') {
        setProgress(computeProgress(msg.stage, msg.detail, msg.current, msg.total));
      } else if (msg.type === 'done') {
        setProgress(null);
        setWorkerActive(true);
        revokeAllMedia();
        if (msg.profilePhotoBlob) {
          const url = URL.createObjectURL(msg.profilePhotoBlob);
          profilePhotoUrlRef.current = url;
          setProfilePhotoUrl(url);
        }
        loadDatasetIntoApp(msg.dataset, false);
      } else if (msg.type === 'error') {
        setProgress(null);
        setUploadError(msg.message || 'Failed to parse archive.');
      } else if (msg.type === 'cancelled') {
        setProgress(null);
      }
    };
    w.onerror = (err) => {
      disposeWorker();
      activeJobIdRef.current = 0;
      setProgress(null);
      setUploadError(err.message || 'Background parser encountered an unexpected error. Please try again.');
    };
    workerRef.current = w;
    return w;
  }, [disposeWorker, loadDatasetIntoApp, revokeAllMedia]);

  const startParse = useCallback(
    (mode, files, overrideOwnerName = null) => {
      setUploadError('');
      if (!files || !files.length) return;
      const fileList = [...files];
      const jobId = ++jobIdRef.current;
      activeJobIdRef.current = jobId;
      const totalMb = fileList.reduce((s, f) => s + (f.size || 0), 0) / (1024 * 1024);
      setProgress(
        mode === 'zip' && totalMb > 600
          ? computeProgress('indexing', `Large archive (${totalMb.toFixed(0)} MB) — extracting text files only…`, 0, 1)
          : computeProgress('indexing', 'Starting local Web Worker…', 0, 1)
      );
      lastUploadRef.current = { mode, files: fileList };
      ensureWorker().postMessage({
        type: 'parse',
        jobId,
        mode,
        files: fileList,
        defaultTz: tzRef.current,
        overrideOwnerName,
      });
    },
    [ensureWorker]
  );

  const handleCancelParse = useCallback(() => {
    activeJobIdRef.current = 0;
    // Terminate worker so in-flight folder reads cannot overwrite a subsequent import.
    disposeWorker();
    setProgress(null);
  }, [disposeWorker]);

  const handleTrySample = useCallback(() => {
    setUploadError('');
    setWorkerActive(false);
    lastUploadRef.current = null;
    revokeAllMedia();
    loadDatasetIntoApp(buildSampleDataset(tzRef.current), false);
  }, [loadDatasetIntoApp, revokeAllMedia]);

  const handleRestoreRemembered = useCallback(() => {
    if (!rememberedRecord?.dataset) return;
    setWorkerActive(false);
    lastUploadRef.current = null;
    revokeAllMedia();
    loadDatasetIntoApp(rememberedRecord.dataset, true);
  }, [rememberedRecord, loadDatasetIntoApp, revokeAllMedia]);

  const handleForgetRemembered = useCallback(async () => {
    await clearRememberedDataset();
    refreshRemembered();
  }, [refreshRemembered]);

  const resetAllData = useCallback(
    async (alsoClearStorage = false) => {
      workerRef.current?.postMessage({ type: 'reset' });
      revokeAllMedia();
      setData(null);
      setWorkerActive(false);
      lastUploadRef.current = null;
      setRemembered(false);
      setUploadError('');
      setProgress(null);
      setIsRecapOpen(false);
      setIsNotesOpen(false);
      setIsShareOpen(false);
      setActiveStoryIdx(null);
      document.title = 'Wrappify-Insta — Private Instagram Wrapped';
      if (alsoClearStorage) await clearRememberedDataset();
      refreshRemembered();
    },
    [refreshRemembered, revokeAllMedia]
  );

  const handleTimezoneChange = useCallback(
    (nextTz) => {
      if (!nextTz) return;
      setTz(nextTz);
      if (data) {
        applyTimezoneProjection(data, nextTz);
        setDatasetVersion((v) => v + 1);
      }
    },
    [data]
  );

  const handleToggleRemember = useCallback(async () => {
    if (!data || data.meta.isSample) return;
    setUploadError('');
    try {
      if (remembered) {
        const ok = await clearRememberedDataset();
        if (!ok) throw new Error('Could not remove saved summary from browser storage.');
        setRemembered(false);
      } else {
        await saveRememberedDataset(data);
        setRemembered(true);
      }
    } catch (err) {
      setUploadError(err?.message || 'Could not save summary in browser storage (storage may be full or disabled).');
    }
    refreshRemembered();
  }, [data, remembered, refreshRemembered]);

  const handleRequestMedia = useCallback(
    async (archivePath) => {
      if (!workerActive || !archivePath || !workerRef.current) return null;
      const existing = mediaUrlsRef.current.get(archivePath);
      if (existing) return existing;
      const requestId = ++mediaReqCounterRef.current;
      const blob = await new Promise((resolve) => {
        mediaWaitersRef.current.set(requestId, resolve);
        workerRef.current.postMessage({ type: 'get_media', requestId, path: archivePath });
      });
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      const next = new Map(mediaUrlsRef.current);
      next.set(archivePath, url);
      mediaUrlsRef.current = next;
      setMediaUrls(next);
      return url;
    },
    [workerActive]
  );

  const handleExportJson = useCallback(() => {
    if (!data) return;
    let payload = data;
    if (privacyMode) {
      const copy = structuredClone(data);
      if (copy.meta) {
        copy.meta.handle = 'hidden';
        copy.meta.displayName = 'Hidden user';
        copy.meta.ownerCandidates = [];
      }
      if (Array.isArray(copy.messages?.threads)) {
        copy.messages.threads = copy.messages.threads.map((t, i) => ({
          ...t,
          id: `thread_${i + 1}`,
          name: t.isGroup ? `Group chat #${i + 1}` : `Chat #${i + 1}`,
        }));
      }
      payload = copy;
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `wrappify-insta-summary-${data.meta.detectedYear || 'export'}.json`);
  }, [data, privacyMode]);

  const tzOptions = useMemo(() => buildTzOptions(browserTz), []);
  const tzLabel = useMemo(() => getShortTzLabel(tz), [tz]);

  const tzCaption = useMemo(() => {
    if (!data) return '';
    const srcMin = data.meta.sourceOffsetMin ?? -480;
    const dstMin = getOffsetMinutesForTz(tz);
    if (data.meta.format === 'json') {
      return `UTC → ${tzLabel}`;
    }
    return `UTC${formatOffset(srcMin).replace('UTC', '')} → ${tzLabel} (${formatShift(dstMin - srcMin)})`;
  }, [data, tz, tzLabel]);

  const activeStory =
    data && activeStoryIdx !== null ? data.audience.stories[activeStoryIdx] || null : null;

  const sideNav = data ? (
    <SideNav
      collapsible={{
        isCollapsed: collapsed,
        onCollapsedChange: setIsNavCollapsed,
        buttonLabel: collapsed ? 'Expand sidebar' : 'Collapse sidebar',
      }}
      header={
        <SideNavHeading
          heading={collapsed ? '' : 'Wrappify-Insta'}
          subheading={collapsed ? undefined : privacyMode ? 'Hidden account' : `@${data.meta.handle}`}
          icon={<span className="brand-mark" aria-hidden="true" />}
        />
      }
      topContent={
        collapsed ? (
          <Button
            label="Play recap"
            isIconOnly
            variant="primary"
            size="sm"
            tooltip="Play recap"
            icon={<Icon icon={Glyph.play} size="sm" />}
            onClick={() => setIsRecapOpen(true)}
          />
        ) : (
          <Button
            label="Play recap"
            variant="primary"
            width="100%"
            icon={<Icon icon={Glyph.play} size="sm" />}
            onClick={() => setIsRecapOpen(true)}
          />
        )
      }
      footer={
        collapsed ? null : (
          <VStack gap={3} className="sidebar-footer-stack">
            <VStack gap={1}>
              <Selector
                label="Timezone"
                size="sm"
                options={tzOptions}
                value={tz}
                onChange={handleTimezoneChange}
                hasSearch
                searchPlaceholder="Search timezone…"
              />
              {tzCaption ? (
                <Text type="supporting" color="secondary" maxLines={1}>
                  {tzCaption}
                </Text>
              ) : null}
            </VStack>

            <Switch
              label="Hide names & handle"
              size="sm"
              value={privacyMode}
              onChange={(checked) => setPrivacyMode(checked)}
            />

            <Divider />

            <HStack gap={2}>
              <Button
                label="Share"
                variant="secondary"
                size="sm"
                width="100%"
                icon={<Icon icon={Glyph.share} size="xsm" />}
                onClick={() => setIsShareOpen(true)}
              />
              <Button
                label={remembered ? 'Saved' : 'Remember'}
                variant="secondary"
                size="sm"
                width="100%"
                isDisabled={Boolean(data.meta.isSample)}
                onClick={handleToggleRemember}
              />
            </HStack>

            <HStack gap={1} hAlign="between" className="sidebar-utility-row">
              <Button
                label="Notes"
                variant="ghost"
                size="sm"
                width="100%"
                tooltip="Data & privacy notes"
                onClick={() => setIsNotesOpen(true)}
              />
              <Button
                label="New ZIP"
                variant="ghost"
                size="sm"
                width="100%"
                onClick={() => resetAllData(false)}
              />
              <Button
                label="Clear"
                variant="ghost"
                size="sm"
                width="100%"
                tooltip="Remove saved summary and reset"
                onClick={() => resetAllData(true)}
              />
            </HStack>

            <Divider />

            <HStack gap={2.5} vAlign="center" className="sidebar-profile-row">
              <Avatar
                src={profilePhotoUrl || undefined}
                name={cleanText(data.meta.displayName, data.meta.handle)}
                size="sm"
              />
              <VStack gap={0} className="sidebar-profile-meta">
                <Text type="supporting" weight="medium" maxLines={1} className="pii-mask">
                  {cleanText(data.meta.displayName, data.meta.handle)}
                </Text>
                <Text type="supporting" color="secondary" maxLines={1}>
                  {data.meta.signupDate ? `Joined ${data.meta.signupDate.slice(0, 4)} · ` : ''}
                  {remembered ? 'saved' : 'session only'}
                </Text>
              </VStack>
            </HStack>
          </VStack>
        )
      }
      footerIcons={
        collapsed ? (
          <>
            <Button
              label="Share"
              isIconOnly
              variant="ghost"
              size="sm"
              tooltip="Share recap"
              icon={<Icon icon={Glyph.share} size="sm" />}
              onClick={() => setIsShareOpen(true)}
            />
            <Button
              label="Data & privacy notes"
              isIconOnly
              variant="ghost"
              size="sm"
              tooltip="Data & privacy notes"
              icon={<Icon icon={Glyph.info} size="sm" />}
              onClick={() => setIsNotesOpen(true)}
            />
          </>
        ) : undefined
      }
    >
      <SideNavSection title="Workspace">
        {NAV_ITEMS.map((item) => (
          <SideNavItem
            key={item.id}
            label={item.label}
            icon={<Icon icon={Glyph[item.id]} size="sm" />}
            isSelected={view === item.id}
            onClick={() => {
              setView(item.id);
              document.querySelector('[role="main"], .astryx-layout-content, main')?.scrollTo({ top: 0, behavior: 'instant' });
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
          />
        ))}
      </SideNavSection>
    </SideNav>
  ) : null;

  return (
    <Theme theme={darkroomNoirTheme} mode="dark">
      <ErrorBoundary onReset={() => resetAllData(false)}>
      {!data ? (
        <LandingScreen
          error={uploadError}
          progress={progress}
          rememberedRecord={rememberedRecord}
          onSelectZip={(files) => startParse('zip', files)}
          onSelectFolder={(files) => startParse('folder', files)}
          onTrySample={handleTrySample}
          onCancelParse={handleCancelParse}
          onRestoreRemembered={handleRestoreRemembered}
          onForgetRemembered={handleForgetRemembered}
          onError={setUploadError}
        />
      ) : (
        <AppShell sideNav={sideNav} height="fill" variant="surface" contentPadding={0}>
          <section className="page-frame" key={datasetVersion}>
            <VStack gap={isMobile ? 4 : 6}>
              {progress ? (
                <Banner
                  status="info"
                  title={progress.label}
                  description={
                    <VStack gap={2}>
                      <ProgressBar value={progress.pct} max={100} size="sm" variant="accent" />
                      <Text type="code" size="xsm" color="secondary">{progress.detail}</Text>
                    </VStack>
                  }
                  endContent={
                    <Button label="Cancel" variant="ghost" size="sm" onClick={handleCancelParse} />
                  }
                />
              ) : null}
              {uploadError ? (
                <Banner
                  status="error"
                  title="Action could not be completed"
                  description={uploadError}
                  endContent={
                    <Button label="Dismiss" variant="ghost" size="sm" onClick={() => setUploadError('')} />
                  }
                />
              ) : null}
              <Suspense
                fallback={
                  <HStack gap={2} hAlign="center" paddingBlock={8}>
                    <Spinner size="sm" />
                    <Text type="supporting" color="secondary">Loading view…</Text>
                  </HStack>
                }
              >
                {view === 'overview' && (
                  <OverviewView
                    data={data}
                    tz={tz}
                    tzLabel={tzLabel}
                    hasLastUpload={Boolean(lastUploadRef.current)}
                    onNewUpload={() => resetAllData(false)}
                    onPickOwner={(name) => {
                      if (lastUploadRef.current) {
                        startParse(lastUploadRef.current.mode, lastUploadRef.current.files, name);
                      }
                    }}
                  />
                )}
                {view === 'messages' && <MessagesView data={data} tz={tz} />}
                {view === 'reels' && <ReelsView data={data} tzLabel={tzLabel} />}
                {view === 'creators' && <CreatorsView data={data} />}
                {view === 'audience' && (
                  <AudienceView
                    data={data}
                    tz={tz}
                    workerActive={workerActive}
                    mediaUrls={mediaUrls}
                    onOpenStory={(idx) => setActiveStoryIdx(idx)}
                  />
                )}
                {view === 'account' && <AccountView data={data} tzLabel={tzLabel} />}
              </Suspense>
            </VStack>
          </section>

          <RecapModal
            isOpen={isRecapOpen}
            onClose={() => setIsRecapOpen(false)}
            data={data}
            tzLabel={tzLabel}
            privacyMode={privacyMode}
            onExportJson={handleExportJson}
          />
          <NotesModal
            isOpen={isNotesOpen}
            onClose={() => setIsNotesOpen(false)}
            data={data}
            tz={tz}
            tzLabel={tzLabel}
          />
          <StoryModal
            story={activeStory}
            isOpen={activeStoryIdx !== null}
            onClose={() => setActiveStoryIdx(null)}
            workerActive={workerActive}
            storyMediaPaths={data.mediaPaths?.storyMediaPaths}
            mediaUrls={mediaUrls}
            onRequestMedia={handleRequestMedia}
          />
          <ShareModal
            isOpen={isShareOpen}
            onClose={() => setIsShareOpen(false)}
            data={data}
            tzLabel={tzLabel}
            privacyMode={privacyMode}
            onExportJson={handleExportJson}
          />
        </AppShell>
      )}
      </ErrorBoundary>
    </Theme>
  );
}
