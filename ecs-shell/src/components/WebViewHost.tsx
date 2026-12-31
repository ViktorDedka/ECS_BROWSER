import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { BrowserTab, SplitViewState, TabLoadError } from '../types/browser';
import type { ElectronWebviewElement } from '../types/electron';
import { isInternalUrl } from '../utils/browserState';

export interface WebViewHostHandle {
  goBack: (tabId: string) => void;
  goForward: (tabId: string) => void;
  reload: (tabId: string) => void;
  stop: (tabId: string) => void;
  loadURL: (tabId: string, url: string) => void;
  findInPage: (
    tabId: string,
    query: string,
    options?: { forward?: boolean; findNext?: boolean; matchCase?: boolean },
  ) => void;
  stopFindInPage: (tabId: string) => void;
  setMuted: (tabId: string, muted: boolean) => void;
  setZoomFactor: (tabId: string, factor: number) => void;
}

export interface WebViewEventCallbacks {
  onLoadingChange: (tabId: string, isLoading: boolean) => void;
  onTitleChange: (tabId: string, title: string, url: string) => void;
  onFaviconChange: (tabId: string, faviconUrl: string, url: string) => void;
  onNavigate: (
    tabId: string,
    url: string,
    state: { canGoBack: boolean; canGoForward: boolean; isInPage: boolean; recordHistory: boolean },
  ) => void;
  onFailLoad: (tabId: string, error: TabLoadError) => void;
  onAudioChange: (tabId: string, patch: { audible?: boolean; muted?: boolean }) => void;
  onFoundInPage: (tabId: string, result: { activeMatchOrdinal: number; matches: number }) => void;
}

interface WebViewHostProps {
  tabs: BrowserTab[];
  activeTabId: string;
  splitView: SplitViewState;
  callbacks: WebViewEventCallbacks;
}

function isRealWebview(el: ElectronWebviewElement | undefined): el is ElectronWebviewElement {
  return Boolean(el && typeof el.loadURL === 'function');
}

function safeInitialSrc(url: string): string {
  const clean = url.trim();
  if (isInternalUrl(clean)) return 'about:blank';
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return clean;
    }
    return 'about:blank';
  } catch {
    return 'about:blank';
  }
}

export const WebViewHost = forwardRef<WebViewHostHandle, WebViewHostProps>(
  function WebViewHost({ tabs, activeTabId, splitView, callbacks }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const webviewsRef = useRef<Map<string, ElectronWebviewElement>>(new Map());
    const lastLoadSeqRef = useRef<Map<string, number>>(new Map());
    const listenersRef = useRef<Map<string, () => void>>(new Map());
    const readyRef = useRef<Set<string>>(new Set());
    const pendingLoadRef = useRef<Map<string, string>>(new Map());
    const callbacksRef = useRef<WebViewEventCallbacks>(callbacks);
    const latestTabPropsRef = useRef<Map<string, { zoom: number; muted: boolean }>>(new Map());

    const isReady = (
      tabId: string,
      wv: ElectronWebviewElement | undefined,
    ): wv is ElectronWebviewElement => {
      return isRealWebview(wv) && readyRef.current.has(tabId);
    };

    useEffect(() => {
      callbacksRef.current = callbacks;
    }, [callbacks]);

    useEffect(() => {
      const map = latestTabPropsRef.current;
      const liveIds = new Set(tabs.map((t) => t.id));
      for (const tab of tabs) {
        map.set(tab.id, { zoom: tab.zoom, muted: tab.muted });
      }
      for (const id of map.keys()) {
        if (!liveIds.has(id)) map.delete(id);
      }
    }, [tabs]);

    useImperativeHandle(
      ref,
      () => ({
        goBack: (tabId) => {
          const wv = webviewsRef.current.get(tabId);
          if (isReady(tabId, wv) && wv.canGoBack()) wv.goBack();
        },
        goForward: (tabId) => {
          const wv = webviewsRef.current.get(tabId);
          if (isReady(tabId, wv) && wv.canGoForward()) wv.goForward();
        },
        reload: (tabId) => {
          const wv = webviewsRef.current.get(tabId);
          if (isReady(tabId, wv)) wv.reload();
        },
        stop: (tabId) => {
          const wv = webviewsRef.current.get(tabId);
          if (isReady(tabId, wv)) wv.stop();
        },
        loadURL: (tabId, url) => {
          const wv = webviewsRef.current.get(tabId);
          const target = safeInitialSrc(url);
          if (isReady(tabId, wv)) {
            if (wv.getURL() !== target) {
              wv.loadURL(target).catch(() => {
                // Real load failures are reported via did-fail-load
              });
            }
          } else {
            pendingLoadRef.current.set(tabId, target);
          }
        },
        findInPage: (tabId, query, options) => {
          const wv = webviewsRef.current.get(tabId);
          if (!isReady(tabId, wv)) return;
          if (!query.trim()) {
            wv.stopFindInPage('clearSelection');
            return;
          }
          wv.findInPage(query, options);
        },
        stopFindInPage: (tabId) => {
          const wv = webviewsRef.current.get(tabId);
          if (isReady(tabId, wv)) wv.stopFindInPage('clearSelection');
        },
        setMuted: (tabId, muted) => {
          const wv = webviewsRef.current.get(tabId);
          if (isReady(tabId, wv)) wv.setAudioMuted(muted);
        },
        setZoomFactor: (tabId, factor) => {
          const wv = webviewsRef.current.get(tabId);
          if (isReady(tabId, wv)) wv.setZoomFactor(factor);
        },
      }),
      [],
    );

    // Mount, update, and tear down real <webview> elements strictly for awake tabs
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const awakeIds = new Set(tabs.filter((t) => !t.sleeping).map((t) => t.id));

      // Remove webviews for closed or sleeping tabs (genuinely frees Chromium process memory)
      for (const [id, wv] of webviewsRef.current.entries()) {
        if (!awakeIds.has(id)) {
          listenersRef.current.get(id)?.();
          listenersRef.current.delete(id);
          lastLoadSeqRef.current.delete(id);
          readyRef.current.delete(id);
          pendingLoadRef.current.delete(id);
          wv.remove();
          webviewsRef.current.delete(id);
        }
      }

      // Mount missing awake webviews and sync explicit navigation / zoom / mute
      for (const tab of tabs) {
        if (tab.sleeping) continue;

        let wv = webviewsRef.current.get(tab.id);
        if (!wv) {
          wv = document.createElement('webview') as ElectronWebviewElement;
          wv.setAttribute('partition', 'persist:ecs');
          wv.setAttribute('allowpopups', '');
          wv.setAttribute('src', safeInitialSrc(tab.url));
          wv.dataset.tabId = tab.id;
          wv.style.position = 'absolute';
          wv.style.border = '0';
          wv.style.backgroundColor = '#070606';
          wv.style.display = 'none';

          const tabId = tab.id;

          const getNavFlags = () => {
            if (!isReady(tabId, wv)) {
              return { canGoBack: false, canGoForward: false };
            }
            return {
              canGoBack: wv.canGoBack(),
              canGoForward: wv.canGoForward(),
            };
          };

          const handleStartLoading = () => {
            callbacksRef.current.onLoadingChange(tabId, true);
          };

          const handleStopLoading = () => {
            callbacksRef.current.onLoadingChange(tabId, false);
            if (!isReady(tabId, wv)) return;
            const currentUrl = wv.getURL();
            if (currentUrl) {
              callbacksRef.current.onNavigate(tabId, currentUrl, {
                ...getNavFlags(),
                isInPage: true,
                recordHistory: false,
              });
            }
          };

          const handleFinishLoad = () => {
            if (!isReady(tabId, wv)) return;
            callbacksRef.current.onLoadingChange(tabId, false);
            const latest = latestTabPropsRef.current.get(tabId);
            if (latest) {
              wv.setZoomFactor(latest.zoom / 100);
              wv.setAudioMuted(latest.muted);
            }
          };

          const handleTitleUpdated = (e: Event) => {
            const evt = e as Event & { title?: string };
            const currentUrl = isReady(tabId, wv) ? wv.getURL() : '';
            if (evt.title) {
              callbacksRef.current.onTitleChange(tabId, evt.title, currentUrl);
            }
          };

          const handleFaviconUpdated = (e: Event) => {
            const evt = e as Event & { favicons?: string[] };
            const first = evt.favicons?.find((u) => /^https?:\/\//i.test(u));
            const currentUrl = isReady(tabId, wv) ? wv.getURL() : '';
            if (first) {
              callbacksRef.current.onFaviconChange(tabId, first, currentUrl);
            }
          };

          const handleDidNavigate = (e: Event) => {
            const evt = e as Event & { url?: string };
            if (!evt.url) return;
            callbacksRef.current.onNavigate(tabId, evt.url, {
              ...getNavFlags(),
              isInPage: false,
              recordHistory: true,
            });
          };

          const handleDidNavigateInPage = (e: Event) => {
            const evt = e as Event & { url?: string; isMainFrame?: boolean };
            if (!evt.url || evt.isMainFrame === false) return;
            callbacksRef.current.onNavigate(tabId, evt.url, {
              ...getNavFlags(),
              isInPage: true,
              recordHistory: true,
            });
          };

          const handleFailLoad = (e: Event) => {
            const evt = e as Event & {
              errorCode?: number;
              errorDescription?: string;
              validatedURL?: string;
              isMainFrame?: boolean;
            };
            // Ignore aborted loads (-3) and subframe errors
            if (evt.isMainFrame === false || evt.errorCode === -3) return;
            callbacksRef.current.onFailLoad(tabId, {
              code: evt.errorCode ?? -1,
              description: evt.errorDescription || 'Failed to load page',
              validatedURL: evt.validatedURL || '',
            });
          };

          const handleMediaStarted = () => {
            callbacksRef.current.onAudioChange(tabId, { audible: true });
          };

          const handleMediaPaused = () => {
            callbacksRef.current.onAudioChange(tabId, { audible: false });
          };

          const handleAudioStateChanged = () => {
            if (!isReady(tabId, wv)) return;
            callbacksRef.current.onAudioChange(tabId, { muted: wv.isAudioMuted() });
          };

          const handleFoundInPage = (e: Event) => {
            const evt = e as Event & {
              result?: { activeMatchOrdinal?: number; matches?: number };
            };
            if (!evt.result) return;
            callbacksRef.current.onFoundInPage(tabId, {
              activeMatchOrdinal: evt.result.activeMatchOrdinal ?? 0,
              matches: evt.result.matches ?? 0,
            });
          };

          const handleDomReady = () => {
            readyRef.current.add(tabId);
            const latest = latestTabPropsRef.current.get(tabId);
            if (latest && isRealWebview(wv)) {
              try {
                wv.setZoomFactor(latest.zoom / 100);
                wv.setAudioMuted(latest.muted);
              } catch {
                // Ignore transient webview state errors
              }
            }
            const pending = pendingLoadRef.current.get(tabId);
            if (pending && isReady(tabId, wv)) {
              pendingLoadRef.current.delete(tabId);
              if (wv.getURL() !== pending) {
                wv.loadURL(pending).catch(() => {});
              }
            }
          };

          wv.addEventListener('dom-ready', handleDomReady);
          wv.addEventListener('did-start-loading', handleStartLoading);
          wv.addEventListener('did-stop-loading', handleStopLoading);
          wv.addEventListener('did-finish-load', handleFinishLoad);
          wv.addEventListener('page-title-updated', handleTitleUpdated);
          wv.addEventListener('page-favicon-updated', handleFaviconUpdated);
          wv.addEventListener('did-navigate', handleDidNavigate);
          wv.addEventListener('did-navigate-in-page', handleDidNavigateInPage);
          wv.addEventListener('did-fail-load', handleFailLoad);
          wv.addEventListener('media-started-playing', handleMediaStarted);
          wv.addEventListener('media-paused', handleMediaPaused);
          wv.addEventListener('audio-state-changed', handleAudioStateChanged);
          wv.addEventListener('found-in-page', handleFoundInPage);

          listenersRef.current.set(tabId, () => {
            wv!.removeEventListener('dom-ready', handleDomReady);
            wv!.removeEventListener('did-start-loading', handleStartLoading);
            wv!.removeEventListener('did-stop-loading', handleStopLoading);
            wv!.removeEventListener('did-finish-load', handleFinishLoad);
            wv!.removeEventListener('page-title-updated', handleTitleUpdated);
            wv!.removeEventListener('page-favicon-updated', handleFaviconUpdated);
            wv!.removeEventListener('did-navigate', handleDidNavigate);
            wv!.removeEventListener('did-navigate-in-page', handleDidNavigateInPage);
            wv!.removeEventListener('did-fail-load', handleFailLoad);
            wv!.removeEventListener('media-started-playing', handleMediaStarted);
            wv!.removeEventListener('media-paused', handleMediaPaused);
            wv!.removeEventListener('audio-state-changed', handleAudioStateChanged);
            wv!.removeEventListener('found-in-page', handleFoundInPage);
          });

          container.appendChild(wv);
          webviewsRef.current.set(tabId, wv);
          lastLoadSeqRef.current.set(tabId, tab.loadSeq ?? 0);
        } else {
          // Only trigger loadURL when explicitly requested via loadSeq increment (prevents reload loops)
          const prevSeq = lastLoadSeqRef.current.get(tab.id) ?? 0;
          const nextSeq = tab.loadSeq ?? 0;
          if (nextSeq !== prevSeq) {
            lastLoadSeqRef.current.set(tab.id, nextSeq);
            const target = safeInitialSrc(tab.url);
            if (isReady(tab.id, wv)) {
              if (wv.getURL() !== target) {
                wv.loadURL(target).catch(() => {});
              }
            } else {
              pendingLoadRef.current.set(tab.id, target);
            }
          }
          if (isReady(tab.id, wv)) {
            if (wv.isAudioMuted() !== tab.muted) {
              wv.setAudioMuted(tab.muted);
            }
            const targetFactor = tab.zoom / 100;
            if (Math.abs(wv.getZoomFactor() - targetFactor) > 0.001) {
              wv.setZoomFactor(targetFactor);
            }
          }
        }
      }
    }, [tabs]);

    // Position visible <webview> elements using CSS only (never reparent DOM nodes)
    useEffect(() => {
      const isSplit = splitView.enabled && tabs.length >= 2;
      const tabById = new Map(tabs.map((t) => [t.id, t]));
      for (const [id, wv] of webviewsRef.current.entries()) {
        const tab = tabById.get(id);
        if (!tab || isInternalUrl(tab.url)) {
          wv.style.display = 'none';
          continue;
        }
        if (!isSplit) {
          if (id === activeTabId) {
            wv.style.display = 'flex';
            wv.style.top = '0px';
            wv.style.bottom = '0px';
            wv.style.left = '0px';
            wv.style.right = '0px';
            wv.style.width = '100%';
            wv.style.height = '100%';
          } else {
            wv.style.display = 'none';
          }
        } else {
          if (id === splitView.leftTabId) {
            wv.style.display = 'flex';
            wv.style.top = '28px';
            wv.style.bottom = '0px';
            wv.style.left = '0px';
            wv.style.right = 'auto';
            wv.style.width = `calc(${splitView.ratio * 100}% - 2.5px)`;
            wv.style.height = 'calc(100% - 28px)';
          } else if (id === splitView.rightTabId) {
            wv.style.display = 'flex';
            wv.style.top = '28px';
            wv.style.bottom = '0px';
            wv.style.left = 'auto';
            wv.style.right = '0px';
            wv.style.width = `calc(${(1 - splitView.ratio) * 100}% - 2.5px)`;
            wv.style.height = 'calc(100% - 28px)';
          } else {
            wv.style.display = 'none';
          }
        }
      }
    }, [activeTabId, splitView, tabs]);

    // Cleanup all webviews on unmount
    useEffect(() => {
      const map = webviewsRef.current;
      const listeners = listenersRef.current;
      return () => {
        for (const [id, wv] of map.entries()) {
          listeners.get(id)?.();
          wv.remove();
        }
        map.clear();
        listeners.clear();
        readyRef.current.clear();
        pendingLoadRef.current.clear();
      };
    }, []);

    return (
      <div
        ref={containerRef}
        data-testid="webview-layer"
        className="crt-scanlines absolute inset-0 z-10 overflow-hidden bg-[#070606]"
      />
    );
  },
);
