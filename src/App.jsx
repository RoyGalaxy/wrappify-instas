import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Layout } from '@astryxdesign/core/Layout';
import { Selector } from '@astryxdesign/core/Selector';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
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
import { NotesModal, RecapModal, ShareModal, StoryModal } from './components/AppModals.jsx';
import { OverviewView } from './components/views/OverviewView.jsx';
import { MessagesView } from './components/views/MessagesView.jsx';
import { ReelsView } from './components/views/ReelsView.jsx';
import { CreatorsView } from './components/views/CreatorsView.jsx';
import { AudienceView } from './components/views/AudienceView.jsx';
import { AccountView } from './components/views/AccountView.jsx';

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
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
  const [mediaUrls, setMediaUrls] = useState(() => new Map());

  // Modals
  const [isRecapOpen, setIsRecapOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [activeStoryIdx, setActiveStoryIdx] = useState(null);

  const workerRef = useRef(null);
  const lastUploadRef = useRef(null);
  const mediaReqCounterRef = useRef(0);
  const mediaWaitersRef = useRef(new Map());
  const mediaUrlsRef = useRef(new Map());
  const profilePhotoUrlRef = useRef(null);
  const tzRef = useRef(tz);
  tzRef.current = tz;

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
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
      revokeAllMedia();
    };
  }, [refreshRemembered, revokeAllMedia]);

  useEffect(() => {
    document.body.classList.toggle('privacy-mode', privacyMode);
  }, [privacyMode]);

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

    const year = dataset.meta.detectedYear || new Date().getFullYear();
    document.title = dataset.meta.isSample
      ? `Wrappify-Insta — Sample ${year}`
      : `Wrappify-Insta — @${dataset.meta.handle}`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const ensureWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    const w = new Worker(new URL('./worker/parseWorker.js', import.meta.url), { type: 'module' });
    w.onmessage = (event) => {
      const msg = event.data || {};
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
      } else if (msg.type === 'media') {
        const resolve = mediaWaitersRef.current.get(msg.requestId);
        if (resolve) {
          mediaWaitersRef.current.delete(msg.requestId);
          resolve(msg.blob || null);
        }
      }
    };
    w.onerror = (err) => {
      setProgress(null);
      setUploadError(err.message || 'Background parser encountered an unexpected error.');
    };
    workerRef.current = w;
    return w;
  }, [loadDatasetIntoApp, revokeAllMedia]);

  const startParse = useCallback(
    (mode, files, overrideOwnerName = null) => {
      setUploadError('');
      if (!files || !files.length) return;
      const fileList = [...files];
      const totalMb = fileList.reduce((s, f) => s + (f.size || 0), 0) / (1024 * 1024);
      setProgress(
        mode === 'zip' && totalMb > 600
          ? computeProgress('indexing', `Large archive (${totalMb.toFixed(0)} MB) — extracting text files only…`, 0, 1)
          : computeProgress('indexing', 'Starting local Web Worker…', 0, 1)
      );
      lastUploadRef.current = { mode, files: fileList };
      ensureWorker().postMessage({
        type: 'parse',
        mode,
        files: fileList,
        defaultTz: tzRef.current,
        overrideOwnerName,
      });
    },
    [ensureWorker]
  );

  const handleCancelParse = useCallback(() => {
    workerRef.current?.postMessage({ type: 'cancel' });
    setProgress(null);
  }, []);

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
    if (remembered) {
      await clearRememberedDataset();
      setRemembered(false);
    } else {
      await saveRememberedDataset(data);
      setRemembered(true);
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
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `wrappify-insta-summary-${data.meta.detectedYear || 'export'}.json`);
  }, [data]);

  const tzOptions = useMemo(() => buildTzOptions(browserTz), []);
  const tzLabel = useMemo(() => getShortTzLabel(tz), [tz]);

  const tzCaption = useMemo(() => {
    if (!data) return '';
    const srcMin = data.meta.sourceOffsetMin ?? -480;
    const dstMin = getOffsetMinutesForTz(tz);
    if (data.meta.format === 'json') {
      return `JSON UTC → ${tzLabel} (${formatOffset(dstMin)})`;
    }
    return `Source ${formatOffset(srcMin)} (${formatShift(dstMin - srcMin)} to ${tzLabel})`;
  }, [data, tz, tzLabel]);

  const activeStory =
    data && activeStoryIdx !== null ? data.audience.stories[activeStoryIdx] || null : null;

  const sideNav = data ? (
    <SideNav
      collapsible
      header={
        <SideNavHeading
          heading="Wrappify-Insta"
          subheading={`@${data.meta.handle}`}
          icon={<span className="brand-mark" aria-hidden="true" />}
        />
      }
      topContent={
        <Button
          label="Play recap"
          variant="primary"
          width="100%"
          icon={<Icon icon={Glyph.play} size="sm" />}
          onClick={() => setIsRecapOpen(true)}
        />
      }
      footer={
        <VStack gap={3}>
          <VStack gap={1.5}>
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
              <Text type="supporting" color="disabled">{tzCaption}</Text>
            ) : null}
          </VStack>

          <Switch
            label="Hide names & handle"
            size="sm"
            value={privacyMode}
            onChange={(checked) => setPrivacyMode(checked)}
          />

          <Divider />

          <HStack gap={1.5}>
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
              variant={remembered ? 'secondary' : 'ghost'}
              size="sm"
              width="100%"
              isDisabled={Boolean(data.meta.isSample)}
              onClick={handleToggleRemember}
            />
          </HStack>

          <Button
            label="Data & privacy notes"
            variant="ghost"
            size="sm"
            width="100%"
            icon={<Icon icon={Glyph.info} size="xsm" />}
            onClick={() => setIsNotesOpen(true)}
          />

          <HStack gap={1.5}>
            <Button
              label="New ZIP"
              variant="ghost"
              size="sm"
              width="100%"
              onClick={() => resetAllData(false)}
            />
            <Button
              label="Clear"
              variant="destructive"
              size="sm"
              width="100%"
              onClick={() => resetAllData(true)}
            />
          </HStack>

          <Divider />

          <HStack gap={2} vAlign="center">
            <Avatar
              src={profilePhotoUrl || undefined}
              name={cleanText(data.meta.displayName, data.meta.handle)}
              size="sm"
            />
            <VStack gap={0}>
              <Text type="supporting" weight="medium" maxLines={1} className="pii-mask">
                {cleanText(data.meta.displayName, data.meta.handle)}
              </Text>
              <Text type="supporting" color="disabled" maxLines={1}>
                {data.meta.signupDate ? `Joined ${data.meta.signupDate.slice(0, 4)} · ` : ''}
                {remembered ? 'saved locally' : 'session only'}
              </Text>
            </VStack>
          </HStack>
        </VStack>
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
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
          />
        ))}
      </SideNavSection>
    </SideNav>
  ) : null;

  return (
    <Theme theme={darkroomNoirTheme} mode="dark">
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
        <AppShell sideNav={sideNav} height="fill" variant="surface">
          <Layout contentWidth={1280} padding={6} height="auto" key={datasetVersion}>
            {view === 'overview' && (
              <OverviewView
                data={data}
                tz={tz}
                tzLabel={tzLabel}
                hasLastUpload={Boolean(lastUploadRef.current)}
                onPlayRecap={() => setIsRecapOpen(true)}
                onNewUpload={() => resetAllData(false)}
                onPickOwner={(name) => {
                  if (lastUploadRef.current) {
                    startParse(lastUploadRef.current.mode, lastUploadRef.current.files, name);
                  }
                }}
              />
            )}
            {view === 'messages' && <MessagesView data={data} />}
            {view === 'reels' && <ReelsView data={data} tzLabel={tzLabel} />}
            {view === 'creators' && <CreatorsView data={data} />}
            {view === 'audience' && (
              <AudienceView
                data={data}
                workerActive={workerActive}
                mediaUrls={mediaUrls}
                onOpenStory={(idx) => setActiveStoryIdx(idx)}
              />
            )}
            {view === 'account' && <AccountView data={data} tzLabel={tzLabel} />}
          </Layout>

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
    </Theme>
  );
}
