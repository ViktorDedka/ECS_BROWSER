import type { DownloadItem, SitePermissionState } from './browser';

export type ShellUiCommand =
  | 'new-tab'
  | 'close-tab'
  | 'focus-address'
  | 'reload'
  | 'back'
  | 'forward'
  | 'find-in-page'
  | 'command-palette'
  | 'bookmark'
  | 'zoom-in'
  | 'zoom-out'
  | 'zoom-reset'
  | 'open-url';

export interface ShellCommandPayload {
  command: ShellUiCommand;
  payload?: string;
}

export interface ShellAppInfo {
  name: string;
  version: string;
  electron: string;
  chrome: string;
  node: string;
  v8: string;
  platform: string;
  arch: string;
}

export type PermissionKey = keyof SitePermissionState;
export type PermissionValue = 'ask' | 'allow' | 'block';

export interface ElectronShellBridge {
  isElectron: true;
  window: {
    minimize: () => Promise<void>;
    toggleMaximize: () => Promise<boolean>;
    isMaximized: () => Promise<boolean>;
    close: () => Promise<void>;
    onStateChanged: (cb: (state: { isMaximized: boolean }) => void) => () => void;
  };
  onCommand: (cb: (payload: ShellCommandPayload) => void) => () => void;
  downloads: {
    onUpdate: (cb: (item: DownloadItem) => void) => () => void;
    pause: (id: string) => Promise<boolean>;
    resume: (id: string) => Promise<boolean>;
    cancel: (id: string) => Promise<boolean>;
    open: (id: string) => Promise<boolean>;
    showInFolder: (id: string) => Promise<boolean>;
  };
  permissions: {
    get: (origin: string) => Promise<SitePermissionState>;
    set: (
      origin: string,
      permission: PermissionKey,
      state: PermissionValue,
    ) => Promise<SitePermissionState | null>;
  };
  updater: {
    getState: () => Promise<import('./browser').UpdateState>;
    check: () => Promise<import('./browser').UpdateState>;
    download: () => Promise<boolean>;
    install: () => Promise<boolean>;
    setAutoCheck: (enabled: boolean) => Promise<import('./browser').UpdateState>;
    onStateChanged: (cb: (state: import('./browser').UpdateState) => void) => () => void;
  };
  getAppInfo: () => Promise<ShellAppInfo>;
  openExternal: (url: string) => Promise<boolean>;
}

export interface ElectronWebviewElement extends HTMLElement {
  src: string;
  partition: string;
  allowpopups: boolean;
  loadURL: (url: string) => Promise<void>;
  getURL: () => string;
  getTitle: () => string;
  canGoBack: () => boolean;
  canGoForward: () => boolean;
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  stop: () => void;
  isLoading: () => boolean;
  setAudioMuted: (muted: boolean) => void;
  isAudioMuted: () => boolean;
  setZoomFactor: (factor: number) => void;
  getZoomFactor: () => number;
  findInPage: (
    text: string,
    options?: {
      forward?: boolean;
      findNext?: boolean;
      matchCase?: boolean;
    },
  ) => number;
  stopFindInPage: (action: 'clearSelection' | 'keepSelection' | 'activateSelection') => void;
}

declare global {
  interface Window {
    shell?: ElectronShellBridge;
  }
}

export {};
