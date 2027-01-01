import type {
  CommandPaletteGroup,
  KeybindingActionId,
  KeybindingGroup,
  LocaleCode,
} from '../types/browser';

export interface ShellStrings {
  // Common
  save: string;
  cancel: string;
  reset: string;
  close: string;
  delete: string;
  add: string;
  back: string;
  forward: string;
  reload: string;
  stop: string;
  on: string;
  off: string;
  empty: string;
  // Window controls
  windowControls: string;
  minimize: string;
  minimizeWindow: string;
  maximize: string;
  maximizeWindow: string;
  restore: string;
  restoreWindow: string;
  closeWindow: string;
  restoreShell: string;
  reopenShell: string;
  // Toolbar & Menus
  addressPlaceholder: string;
  connectionSecure: string;
  connectionInternal: string;
  connectionInsecure: string;
  viewSiteInfo: string;
  searchEngineLabel: (name: string) => string;
  pageZoomLabel: (zoom: number) => string;
  zoomLevel: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  splitView: string;
  exitSplitView: string;
  commandPalette: string;
  downloads: string;
  bookmarks: string;
  history: string;
  moreActions: string;
  newTab: string;
  findInPage: string;
  sleepInactiveTabs: string;
  horizontalTabs: string;
  verticalTabs: string;
  zoom: string;
  settings: string;
  aboutEcsShell: string;
  copyLink: string;
  copied: string;
  urlCopied: string;
  bookmarkThisPage: string;
  removeBookmarkThisPage: string;
  editBookmarkHint: string;
  addBookmarkHint: string;
  // Tab strip & vertical rail
  browserTabs: string;
  openTabs: string;
  tabsShort: string;
  searchOpenTabs: string;
  filterOpenTabs: string;
  noMatchingTabs: string;
  splitShort: string;
  splitDropLabel: string;
  pinnedSuffix: string;
  sleepingSuffix: string;
  sleepingLabel: string;
  muteTab: string;
  unmuteTab: string;
  closeTab: string;
  closeOtherTabs: string;
  duplicateTab: string;
  pinTab: string;
  unpinTab: string;
  sleepTab: string;
  wakeTab: string;
  openInSplitView: string;
  bookmarkFolders: string;
  switchToHorizontalTabs: string;
  resizeVerticalTabs: string;
  resizeBookmarkPanel: string;
  // Omnibox suggestions
  omniboxSuggestionsLabel: string;
  navigateToUrl: string;
  searchWithEngine: (engineName: string) => string;
  switchToTab: string;
  // About popover
  electronDesktopBrowser: string;
  rendererLabel: string;
  appLabel: string;
  platformLabel: string;
  openTabsCount: string;
  runElectronHint: string;
  // Site info popover
  siteInfoLabel: string;
  httpsDesc: string;
  internalDesc: string;
  insecureDesc: string;
  permAskDeny: string;
  openInSystemBrowser: string;
  // Bookmarks & history & downloads popovers
  noBookmarksHint: string;
  noBookmarksMatch: string;
  openInNewTab: string;
  removeBookmark: string;
  clearDone: string;
  dlPaused: string;
  dlCanceled: string;
  dlInterrupted: string;
  dlPause: string;
  dlResume: string;
  dlCancel: string;
  dlOpenFile: string;
  dlShowInFolder: string;
  dlRemove: string;
  // Bookmark tree popover
  folderBtn: string;
  addBookmark: string;
  addBookmarkHere: string;
  newSubfolder: string;
  renameFolder: string;
  deleteFolder: string;
  deleteBookmark: string;
  folderNamePlaceholder: string;
  subfolderNamePlaceholder: string;
  newBookmarkHeading: string;
  titlePlaceholder: string;
  filterFoldersPlaceholder: string;
  emptyFolder: string;
  unsorted: string;
  noMatchingFolders: string;
  // Find in page
  matchCase: string;
  prevMatch: string;
  nextMatch: string;
  closeFindBar: string;
  // Command palette
  cmdPlaceholder: string;
  cmdNoResults: string;
  cmdNavigate: string;
  cmdExecute: string;
  cmdClose: string;
  cmdItemsCount: (n: number) => string;
  cmdGroups: Record<CommandPaletteGroup, string>;
  cmdOpenNewTabSub: string;
  cmdOpenSettingsSub: string;
  cmdFindSub: string;
  cmdOpenSplit: string;
  cmdExitSplitSub: string;
  cmdOpenSplitSub: string;
  cmdSwitchHorizontal: string;
  cmdSwitchVertical: string;
  cmdLayoutSub: string;
  cmdOpenFolders: string;
  cmdOpenFoldersSub: string;
  cmdWakeActive: string;
  cmdSleepActive: string;
  cmdWakeActiveSub: string;
  cmdSleepActiveSub: string;
  cmdSleepOthersSub: string;
  cmdReloadActive: string;
  cmdBookmarkActive: string;
  cmdPinActive: string;
  cmdUnpinActive: string;
  cmdMuteActive: string;
  cmdUnmuteActive: string;
  cmdCurrentZoom: (zoom: number) => string;
  cmdResetZoom100: string;
  // Split view
  splitPaneHeader: (pane: 'left' | 'right') => string;
  selectPaneTab: (pane: 'left' | 'right') => string;
  switchPaneTabHeading: (pane: 'left' | 'right') => string;
  swapSplitPanes: string;
  resizeSplitPanes: string;
  // Load error bar
  dismissError: string;
  // New tab
  newTabTitle: string;
  searchPlaceholder: (engineName: string) => string;
  quickAccess: string;
  addTile: string;
  newTileHeading: string;
  tileUrlErrorEmpty: string;
  tileUrlErrorInvalid: string;
  tileTitleOptional: string;
  emptyShortcutsHint: string;
  tabsCount: string;
  bookmarksCount: string;
  historyCount: string;
  searchLabel: string;
  go: string;
  removeTile: string;
  // Folders popover
  foldersTitle: string;
  dropIntoFolder: (title: string) => string;
  dropIntoRoot: string;
  dragToOrganize: string;
  savedCount: (n: number) => string;
  // Settings page
  settingsTitle: string;
  settingsSubtitle: string;
  sectionPerformance: string;
  sectionAppearance: string;
  sectionLocale: string;
  sectionNewTab: string;
  sectionChrome: string;
  sectionSearchPrivacy: string;
  reduceMotionTitle: string;
  reduceMotionDesc: string;
  crtEffectsTitle: string;
  crtEffectsDesc: string;
  autoSleepTitle: string;
  autoSleepDesc: string;
  autoSleepOff: string;
  autoSleepMinutes: (m: number) => string;
  themeTitle: string;
  themeDesc: string;
  customAccentTitle: string;
  customAccentDesc: string;
  resetAccent: string;
  densityTitle: string;
  densityDesc: string;
  densityNormal: string;
  densityCompact: string;
  tabLayoutTitle: string;
  tabLayoutDesc: string;
  defaultZoomTitle: string;
  defaultZoomDesc: string;
  applyZoomAllTabs: string;
  localeTitle: string;
  localeDesc: string;
  clockFormatTitle: string;
  clockFormatDesc: string;
  newTabTargetTitle: string;
  newTabTargetDesc: string;
  newTabTargetEcs: string;
  newTabTargetBlank: string;
  newTabTargetCustom: string;
  customUrlPlaceholder: string;
  newTabBlocksTitle: string;
  showClock: string;
  showLogo: string;
  showShortcuts: string;
  showFooter: string;
  shortcutsLimitTitle: string;
  shortcutsSourceTitle: string;
  sourceBoth: string;
  sourceBookmarks: string;
  sourceHistory: string;
  newTabBgTitle: string;
  bgGradient: string;
  bgSolid: string;
  bgImage: string;
  uploadBgImage: string;
  clearBgImage: string;
  bgImageTooLarge: string;
  toolbarButtonsTitle: string;
  toolbarButtonsDesc: string;
  menuItemsTitle: string;
  menuItemsDesc: string;
  defaultSearchTitle: string;
  customEnginesTitle: string;
  customEnginesDesc: string;
  engineNamePlaceholder: string;
  engineTemplatePlaceholder: string;
  engineAdded: string;
  engineErrorName: string;
  engineErrorPlaceholder: string;
  engineErrorUrl: string;
  openBookmarksNewTabTitle: string;
  openBookmarksNewTabDesc: string;
  confirmCloseMultipleTitle: string;
  confirmCloseMultipleDesc: string;
  permissionsTitle: string;
  permissionsDesc: string;
  permCamera: string;
  permMicrophone: string;
  permNotifications: string;
  permAllow: string;
  permAsk: string;
  permBlock: string;
  dataTitle: string;
  dataDesc: string;
  clearHistory: string;
  clearDownloads: string;
  exportJson: string;
  importJson: string;
  resetAllSettings: string;
  exportDone: string;
  importSuccess: string;
  importError: string;
  confirmCloseOthersTitle: string;
  confirmCloseOthersDesc: (n: number) => string;
  confirmCloseOthersAction: string;
  // Popovers misc
  clear: string;
  noBookmarks: string;
  noHistory: string;
  noDownloads: string;
  foldersBtn: string;
  searchBookmarksPlaceholder: string;
  // Auto-updater (electron-updater + GitHub Releases)
  sectionUpdates: string;
  updateBtnShort: string;
  updateBtnVersion: (version: string) => string;
  updateBtnDownloading: (percent: number) => string;
  updateBtnRestart: (version: string) => string;
  updateCurrentVersion: string;
  updateAvailableVersion: string;
  updateIntervalLabel: string;
  updateIntervalValue: string;
  updateLastChecked: string;
  updateNeverChecked: string;
  updateAutoCheckTitle: string;
  updateAutoCheckDesc: string;
  updateCheckNow: string;
  updateDownloadAndInstall: (version: string) => string;
  updateRestartAndInstall: string;
  updateStatusIdle: string;
  updateStatusChecking: string;
  updateStatusAvailable: (version: string) => string;
  updateStatusDownloading: (percent: number) => string;
  updateStatusDownloaded: (version: string) => string;
  updateStatusUpToDate: string;
  updateStatusError: string;
  updateStatusUnavailable: string;
  updateReleaseNotes: string;
  updateDevHint: string;
  // Keybindings
  sectionKeybindings: string;
  keybindingsDesc: string;
  keybindingsSearchPlaceholder: string;
  keybindingsFilterAll: string;
  keybindingsResetAll: string;
  keybindingsRecordPrompt: string;
  keybindingsRecordWheelPrompt: string;
  keybindingsUnbound: string;
  keybindingsClearBtn: string;
  keybindingsCancelHint: string;
  keybindingsWheelHint: string;
  keybindingsNeedModifier: string;
  keybindingsConflictWith: (label: string) => string;
  keybindingsNoMatches: string;
  keybindingsGroups: Record<KeybindingGroup, string>;
  keybindingActions: Record<KeybindingActionId, { title: string; desc: string }>;
}

const RU: ShellStrings = {
  save: 'Сохранить',
  cancel: 'Отмена',
  reset: 'Сброс',
  close: 'Закрыть',
  delete: 'Удалить',
  add: 'Добавить',
  back: 'Назад',
  forward: 'Вперёд',
  reload: 'Обновить',
  stop: 'Остановить',
  on: 'Вкл',
  off: 'Выкл',
  empty: 'Пусто',
  windowControls: 'Управление окном',
  minimize: 'Свернуть',
  minimizeWindow: 'Свернуть окно',
  maximize: 'Развернуть',
  maximizeWindow: 'Развернуть окно',
  restore: 'Восстановить',
  restoreWindow: 'Восстановить окно',
  closeWindow: 'Закрыть окно',
  restoreShell: 'Восстановить ECS Shell',
  reopenShell: 'Открыть ECS Shell',
  addressPlaceholder: 'Поиск или адрес сайта',
  connectionSecure: 'Защищённое соединение',
  connectionInternal: 'Внутренняя страница ECS Shell',
  connectionInsecure: 'Незащищённое соединение',
  viewSiteInfo: 'Сведения о сайте',
  searchEngineLabel: (name) => `Поисковик: ${name}`,
  pageZoomLabel: (zoom) => `Масштаб страницы ${zoom}%`,
  zoomLevel: 'Уровень масштаба',
  zoomIn: 'Увеличить масштаб',
  zoomOut: 'Уменьшить масштаб',
  resetZoom: 'Сбросить масштаб',
  splitView: 'Разделение экрана',
  exitSplitView: 'Выйти из Split View',
  commandPalette: 'Палитра команд',
  downloads: 'Загрузки',
  bookmarks: 'Закладки',
  history: 'История',
  moreActions: 'Ещё действия',
  newTab: 'Новая вкладка',
  findInPage: 'Найти на странице',
  sleepInactiveTabs: 'Усыпить неактивные вкладки',
  horizontalTabs: 'Горизонтальные вкладки',
  verticalTabs: 'Вертикальные вкладки',
  zoom: 'МАСШТАБ',
  settings: 'Настройки',
  aboutEcsShell: 'О ECS Shell',
  copyLink: 'Копировать адрес',
  copied: 'Скопировано',
  urlCopied: 'Адрес скопирован',
  bookmarkThisPage: 'Добавить страницу в закладки',
  removeBookmarkThisPage: 'Удалить страницу из закладок',
  editBookmarkHint: 'Изменить закладку (Ctrl+D)',
  addBookmarkHint: 'В закладки (Ctrl+D)',
  browserTabs: 'Вкладки браузера',
  openTabs: 'Открытые вкладки',
  tabsShort: 'Вкладки',
  searchOpenTabs: 'Поиск по открытым вкладкам',
  filterOpenTabs: 'Фильтр открытых вкладок',
  noMatchingTabs: 'Нет подходящих вкладок',
  splitShort: 'Сплит',
  splitDropLabel: 'Разделить',
  pinnedSuffix: ' (закреплено)',
  sleepingSuffix: ' (спит)',
  sleepingLabel: 'Спит',
  muteTab: 'Выключить звук',
  unmuteTab: 'Включить звук',
  closeTab: 'Закрыть вкладку',
  closeOtherTabs: 'Закрыть остальные вкладки',
  duplicateTab: 'Дублировать',
  pinTab: 'Закрепить вкладку',
  unpinTab: 'Открепить вкладку',
  sleepTab: 'Усыпить вкладку',
  wakeTab: 'Разбудить вкладку',
  openInSplitView: 'Открыть в Split View',
  bookmarkFolders: 'Папки закладок',
  switchToHorizontalTabs: 'Переключить на горизонтальные вкладки',
  resizeVerticalTabs: 'Изменить ширину панели вкладок',
  resizeBookmarkPanel: 'Изменить ширину панели папок',
  omniboxSuggestionsLabel: 'Подсказки адресной строки',
  navigateToUrl: 'Перейти по адресу',
  searchWithEngine: (engine) => `Искать в ${engine}`,
  switchToTab: 'Перейти',
  electronDesktopBrowser: 'Десктопный браузер на Electron',
  rendererLabel: 'Движок',
  appLabel: 'Приложение',
  platformLabel: 'Платформа',
  openTabsCount: 'Открыто вкладок',
  runElectronHint: 'Запустите через Electron (npm start), чтобы увидеть версии рантайма.',
  siteInfoLabel: 'Информация о сайте и разрешения',
  httpsDesc: 'Зашифрованное HTTPS-соединение.',
  internalDesc: 'Внутренняя страница оболочки ECS Shell.',
  insecureDesc: 'Соединение не зашифровано. Не вводите конфиденциальные данные.',
  permAskDeny: 'Спрашивать (отказ)',
  openInSystemBrowser: 'Открыть в системном браузере',
  noBookmarksHint: 'Закладок пока нет — нажмите Ctrl+D, чтобы сохранить страницу',
  noBookmarksMatch: 'Ничего не найдено',
  openInNewTab: 'Открыть в новой вкладке',
  removeBookmark: 'Удалить закладку',
  clearDone: 'Убрать готовые',
  dlPaused: 'Пауза',
  dlCanceled: 'Отменено',
  dlInterrupted: 'Прервано',
  dlPause: 'Пауза',
  dlResume: 'Продолжить',
  dlCancel: 'Отменить загрузку',
  dlOpenFile: 'Открыть файл',
  dlShowInFolder: 'Показать в папке',
  dlRemove: 'Убрать из списка',
  folderBtn: 'Папка',
  addBookmark: 'Добавить закладку',
  addBookmarkHere: 'Добавить закладку сюда',
  newSubfolder: 'Новая подпапка',
  renameFolder: 'Переименовать папку',
  deleteFolder: 'Удалить папку',
  deleteBookmark: 'Удалить закладку',
  folderNamePlaceholder: 'Название папки',
  subfolderNamePlaceholder: 'Название подпапки',
  newBookmarkHeading: 'Новая закладка',
  titlePlaceholder: 'Название',
  filterFoldersPlaceholder: 'Поиск по папкам и закладкам',
  emptyFolder: 'Пустая папка',
  unsorted: 'Без папки',
  noMatchingFolders: 'Подходящие папки и закладки не найдены',
  matchCase: 'Учитывать регистр',
  prevMatch: 'Предыдущее совпадение',
  nextMatch: 'Следующее совпадение',
  closeFindBar: 'Закрыть поиск',
  cmdPlaceholder: 'Команда, вкладка или поиск...',
  cmdNoResults: 'Ничего не найдено',
  cmdNavigate: '↑↓ Выбор',
  cmdExecute: '↵ Запуск',
  cmdClose: 'Esc Закрыть',
  cmdItemsCount: (n) => `${n} шт.`,
  cmdGroups: {
    Commands: 'Команды',
    'Open tabs': 'Открытые вкладки',
    Bookmarks: 'Закладки',
    History: 'История',
  },
  cmdOpenNewTabSub: 'Открыть ecs://newtab',
  cmdOpenSettingsSub: 'Открыть ecs://settings',
  cmdFindSub: 'Поиск текста в активной вкладке',
  cmdOpenSplit: 'Открыть Split View',
  cmdExitSplitSub: 'Вернуться к обычному окну на всю ширину',
  cmdOpenSplitSub: 'Показать две вкладки рядом',
  cmdSwitchHorizontal: 'Горизонтальные вкладки',
  cmdSwitchVertical: 'Вертикальные вкладки',
  cmdLayoutSub: 'Переключить расположение полосы вкладок',
  cmdOpenFolders: 'Открыть папки закладок',
  cmdOpenFoldersSub: 'Управление вложенными папками и подпапками',
  cmdWakeActive: 'Разбудить активную вкладку',
  cmdSleepActive: 'Усыпить активную вкладку',
  cmdWakeActiveSub: 'Восстановить webview и перезагрузить URL',
  cmdSleepActiveSub: 'Выгрузить webview для экономии памяти',
  cmdSleepOthersSub: 'Выгрузить все незакреплённые фоновые вкладки',
  cmdReloadActive: 'Перезагрузить активную вкладку',
  cmdBookmarkActive: 'Добавить активную вкладку в закладки',
  cmdPinActive: 'Закрепить активную вкладку',
  cmdUnpinActive: 'Открепить активную вкладку',
  cmdMuteActive: 'Выключить звук в активной вкладке',
  cmdUnmuteActive: 'Включить звук в активной вкладке',
  cmdCurrentZoom: (zoom) => `Текущий: ${zoom}%`,
  cmdResetZoom100: 'Сбросить масштаб к 100%',
  splitPaneHeader: (pane) => (pane === 'left' ? 'Левая панель Split View' : 'Правая панель Split View'),
  selectPaneTab: (pane) => (pane === 'left' ? 'Выбрать вкладку для левой панели' : 'Выбрать вкладку для правой панели'),
  switchPaneTabHeading: (pane) => (pane === 'left' ? 'Вкладка левой панели' : 'Вкладка правой панели'),
  swapSplitPanes: 'Поменять панели местами',
  resizeSplitPanes: 'Изменить ширину панелей',
  dismissError: 'Скрыть ошибку',
  newTabTitle: 'Новая вкладка',
  searchPlaceholder: (engine) => `Найдите в ${engine} или введите адрес`,
  quickAccess: 'Быстрый доступ',
  addTile: 'Добавить плитку',
  newTileHeading: 'Новая плитка быстрого доступа',
  tileUrlErrorEmpty: 'Введите адрес сайта',
  tileUrlErrorInvalid: 'Введите корректный URL, например github.com',
  tileTitleOptional: 'Название (необязательно)',
  emptyShortcutsHint: 'Здесь появятся ваши реальные закладки и часто посещаемые сайты из истории.',
  tabsCount: 'Вкладки',
  bookmarksCount: 'Закладки',
  historyCount: 'История',
  searchLabel: 'Поиск',
  go: 'Перейти',
  removeTile: 'Удалить из закладок',
  foldersTitle: 'Папки',
  dropIntoFolder: (title) => `Отпустить в папку: ${title}`,
  dropIntoRoot: 'Отпустить в корень',
  dragToOrganize: 'Перетаскивайте ссылки и вкладки в папки',
  savedCount: (n) => `${n} сохр.`,
  settingsTitle: 'Настройки браузера',
  settingsSubtitle: 'Все изменения сохраняются локально и применяются сразу.',
  sectionPerformance: 'Скорость и анимации',
  sectionAppearance: 'Темы и внешний вид',
  sectionLocale: 'Язык и время',
  sectionNewTab: 'Новая вкладка',
  sectionChrome: 'Панель и меню',
  sectionSearchPrivacy: 'Поиск, приватность и данные',
  reduceMotionTitle: 'Отключить анимации',
  reduceMotionDesc: 'Убирает все переходы кнопок, попапов, вкладок и папок для максимальной скорости.',
  crtEffectsTitle: 'CRT-эффекты и жёсткие тени',
  crtEffectsDesc: 'Сканлайны, радиальное свечение и пиксельные тени окон.',
  autoSleepTitle: 'Автосон неактивных вкладок',
  autoSleepDesc: 'Выгружает фоновые <webview> по таймеру (не трогает закреплённые, активные и со звуком).',
  autoSleepOff: 'Выкл',
  autoSleepMinutes: (m) => `${m} мин`,
  themeTitle: 'Цветовая тема',
  themeDesc: 'Мгновенно перекрашивает всю оболочку, меню, папки и внутренние страницы.',
  customAccentTitle: 'Свой акцентный цвет',
  customAccentDesc: 'Переопределяет цвет подсветки и активных элементов текущей темы.',
  resetAccent: 'По теме',
  densityTitle: 'Плотность интерфейса',
  densityDesc: 'Компактный режим уменьшает отступы в строках меню и папок.',
  densityNormal: 'Обычная',
  densityCompact: 'Компактная',
  tabLayoutTitle: 'Расположение вкладок',
  tabLayoutDesc: 'Переключение между верхней полосой и боковой вертикальной панелью.',
  defaultZoomTitle: 'Масштаб по умолчанию',
  defaultZoomDesc: 'Применяется к новым вкладкам (текущие можно менять через Ctrl+колесо).',
  applyZoomAllTabs: 'Применить ко всем вкладкам',
  localeTitle: 'Язык интерфейса',
  localeDesc: 'Единый язык для меню, панели инструментов, новой вкладки и настроек.',
  clockFormatTitle: 'Формат часов на новой вкладке',
  clockFormatDesc: 'Отображение времени на ecs://newtab.',
  newTabTargetTitle: 'При открытии новой вкладки',
  newTabTargetDesc: 'Что открывать по кнопке «+» и Ctrl+T.',
  newTabTargetEcs: 'ecs://newtab',
  newTabTargetBlank: 'Пустая страница',
  newTabTargetCustom: 'Свой URL',
  customUrlPlaceholder: 'https://example.com',
  newTabBlocksTitle: 'Элементы на ecs://newtab',
  showClock: 'Часы и дата',
  showLogo: 'Логотип ECS',
  showShortcuts: 'Плитки быстрого доступа',
  showFooter: 'Нижняя панель счётчиков',
  shortcutsLimitTitle: 'Максимум плиток',
  shortcutsSourceTitle: 'Источник плиток',
  sourceBoth: 'Закладки + история',
  sourceBookmarks: 'Только закладки',
  sourceHistory: 'Только история',
  newTabBgTitle: 'Фон новой вкладки',
  bgGradient: 'Градиент',
  bgSolid: 'Сплошной',
  bgImage: 'Изображение',
  uploadBgImage: 'Загрузить файл',
  clearBgImage: 'Убрать фон',
  bgImageTooLarge: 'Файл больше 1.5 МБ',
  toolbarButtonsTitle: 'Иконки на панели справа от адреса',
  toolbarButtonsDesc: 'Скройте лишние кнопки, чтобы освободить место для адресной строки.',
  menuItemsTitle: 'Пункты выпадающего меню ⋮',
  menuItemsDesc: 'Настройте список действий. «Настройки» и «О ECS Shell» остаются всегда.',
  defaultSearchTitle: 'Поисковик по умолчанию',
  customEnginesTitle: 'Свои поисковые системы',
  customEnginesDesc: 'Добавьте любой шаблон поиска с меткой {q} вместо запроса.',
  engineNamePlaceholder: 'Название (например, Habr)',
  engineTemplatePlaceholder: 'https://habr.com/ru/search/?q={q}',
  engineAdded: 'Поисковик добавлен',
  engineErrorName: 'Укажите название поисковика',
  engineErrorPlaceholder: 'Шаблон должен содержать {q}',
  engineErrorUrl: 'Введите корректный http(s) URL',
  openBookmarksNewTabTitle: 'Открывать закладки в новой вкладке',
  openBookmarksNewTabDesc: 'Работает для списка закладок, дерева папок и плиток быстрого доступа.',
  confirmCloseMultipleTitle: 'Подтверждать закрытие других вкладок',
  confirmCloseMultipleDesc: 'Показывать запрос перед «Закрыть остальные вкладки».',
  permissionsTitle: 'Разрешения сайтов',
  permissionsDesc: 'Применяется через setPermissionRequestHandler для текущего домена.',
  permCamera: 'Камера',
  permMicrophone: 'Микрофон',
  permNotifications: 'Уведомления',
  permAllow: 'Разрешить',
  permAsk: 'Спрашивать',
  permBlock: 'Блокировать',
  dataTitle: 'Данные и резервная копия',
  dataDesc: 'Экспорт/импорт настроек, закладок и структуры папок в формате JSON.',
  clearHistory: 'Очистить историю',
  clearDownloads: 'Очистить список загрузок',
  exportJson: 'Экспорт JSON',
  importJson: 'Импорт JSON',
  resetAllSettings: 'Сбросить настройки',
  exportDone: 'Файл резервной копии скачан',
  importSuccess: 'Настройки и закладки импортированы',
  importError: 'Не удалось прочитать JSON-файл',
  confirmCloseOthersTitle: 'Закрыть остальные вкладки?',
  confirmCloseOthersDesc: (n) => `Будет закрыто вкладок: ${n}. Закреплённые вкладки останутся открытыми.`,
  confirmCloseOthersAction: 'Закрыть вкладки',
  clear: 'Очистить',
  noBookmarks: 'Закладок пока нет.',
  noHistory: 'История пуста.',
  noDownloads: 'Загрузок пока нет.',
  foldersBtn: 'Папки',
  searchBookmarksPlaceholder: 'Поиск по закладкам',
  sectionUpdates: 'Обновления',
  updateBtnShort: 'Обновить',
  updateBtnVersion: (v) => `Обновить до v${v}`,
  updateBtnDownloading: (p) => `Обновление… ${p}%`,
  updateBtnRestart: (v) => `Перезапустить (v${v})`,
  updateCurrentVersion: 'Текущая версия',
  updateAvailableVersion: 'Доступная версия',
  updateIntervalLabel: 'Интервал проверки',
  updateIntervalValue: 'Раз в 5 часов',
  updateLastChecked: 'Последняя проверка',
  updateNeverChecked: 'Ещё не проверялось',
  updateAutoCheckTitle: 'Автопроверка обновлений',
  updateAutoCheckDesc: 'Проверять новые релизы на GitHub раз в 5 часов (скачивание только по вашей кнопке).',
  updateCheckNow: 'Проверить сейчас',
  updateDownloadAndInstall: (v) => `Скачать обновление v${v}`,
  updateRestartAndInstall: 'Перезапустить и обновить',
  updateStatusIdle: 'Готово к проверке обновлений.',
  updateStatusChecking: 'Проверка релизов на GitHub…',
  updateStatusAvailable: (v) => `Доступна новая версия v${v}.`,
  updateStatusDownloading: (p) => `Загрузка обновления… ${p}%`,
  updateStatusDownloaded: (v) => `Версия v${v} скачана и готова к установке.`,
  updateStatusUpToDate: 'У вас установлена последняя версия.',
  updateStatusError: 'Ошибка обновления',
  updateStatusUnavailable: 'Недоступно в этом режиме',
  updateReleaseNotes: 'Что нового',
  updateDevHint: 'Автообновление через GitHub Releases работает в установленной сборке Electron (electron-builder).',
  sectionKeybindings: 'Сочетания клавиш',
  keybindingsDesc: 'Настройте горячие клавиши и действия с колесом мыши. Можно отключать, очищать и менять любые комбинации.',
  keybindingsSearchPlaceholder: 'Поиск по действиям или клавишам…',
  keybindingsFilterAll: 'Все',
  keybindingsResetAll: 'Сбросить все',
  keybindingsRecordPrompt: 'Нажмите сочетание…',
  keybindingsRecordWheelPrompt: 'Зажмите модификатор и крутите колесо…',
  keybindingsUnbound: 'Не задано',
  keybindingsClearBtn: 'Очистить',
  keybindingsCancelHint: 'Esc — отмена · Backspace — очистить',
  keybindingsWheelHint: 'Для колеса мыши нужен модификатор (Alt, Ctrl или Shift), чтобы обычная прокрутка не ломалась.',
  keybindingsNeedModifier: 'Удерживайте Ctrl, Alt или Shift при прокрутке колеса',
  keybindingsConflictWith: (label) => `Конфликт с: ${label}`,
  keybindingsNoMatches: 'Подходящие действия не найдены',
  keybindingsGroups: {
    wheel: 'Колесо мыши',
    tabs: 'Вкладки',
    navigation: 'Навигация',
    tools: 'Инструменты',
  },
  keybindingActions: {
    scrollBookmarksWheel: {
      title: 'Прокрутка закладок',
      desc: 'Открывает список закладок или прокручивает открытые закладки/дерево папок.',
    },
    zoomPageWheel: {
      title: 'Масштаб страницы',
      desc: 'Увеличивает или уменьшает масштаб текущей вкладки колесом мыши.',
    },
    cycleTabsWheel: {
      title: 'Прокрутка вкладок колесом',
      desc: 'Переключает и листает открытые вкладки со страницами вперёд и назад.',
    },
    newTab: {
      title: 'Новая вкладка',
      desc: 'Открывает новую вкладку согласно настройкам запуска.',
    },
    closeTab: {
      title: 'Закрыть вкладку',
      desc: 'Закрывает активную незакреплённую вкладку.',
    },
    duplicateTab: {
      title: 'Дублировать вкладку',
      desc: 'Создаёт копию активной вкладки рядом с ней.',
    },
    nextTab: {
      title: 'Следующая вкладка',
      desc: 'Переключает на следующую вкладку по порядку.',
    },
    prevTab: {
      title: 'Предыдущая вкладка',
      desc: 'Переключает на предыдущую вкладку по порядку.',
    },
    togglePin: {
      title: 'Закрепить / открепить вкладку',
      desc: 'Переключает закрепление активной вкладки.',
    },
    toggleMute: {
      title: 'Звук вкладки',
      desc: 'Включает или выключает звук в активной вкладке.',
    },
    sleepActiveTab: {
      title: 'Усыпить / разбудить вкладку',
      desc: 'Выгружает или восстанавливает активную вкладку.',
    },
    goBack: {
      title: 'Назад',
      desc: 'Переход на предыдущую страницу в истории вкладки.',
    },
    goForward: {
      title: 'Вперёд',
      desc: 'Переход на следующую страницу в истории вкладки.',
    },
    reload: {
      title: 'Обновить / остановить',
      desc: 'Перезагружает активную вкладку или останавливает загрузку.',
    },
    focusAddress: {
      title: 'Адресная строка',
      desc: 'Ставит фокус в адресную строку и выделяет URL.',
    },
    zoomIn: {
      title: 'Увеличить масштаб',
      desc: 'Увеличивает масштаб активной вкладки на один шаг.',
    },
    zoomOut: {
      title: 'Уменьшить масштаб',
      desc: 'Уменьшает масштаб активной вкладки на один шаг.',
    },
    zoomReset: {
      title: 'Сбросить масштаб',
      desc: 'Возвращает масштаб активной вкладки к 100%.',
    },
    commandPalette: {
      title: 'Палитра команд',
      desc: 'Открывает или закрывает быстрый поиск команд и вкладок.',
    },
    findInPage: {
      title: 'Поиск на странице',
      desc: 'Открывает панель поиска текста в активной вкладке.',
    },
    toggleBookmark: {
      title: 'Добавить / убрать закладку',
      desc: 'Сохраняет или удаляет текущую страницу из закладок.',
    },
    openBookmarks: {
      title: 'Список закладок',
      desc: 'Открывает или закрывает выпадающий список закладок.',
    },
    openBookmarkFolders: {
      title: 'Дерево папок закладок',
      desc: 'Открывает или закрывает окно папок и подпапок закладок.',
    },
    openHistory: {
      title: 'История',
      desc: 'Открывает или закрывает список истории посещений.',
    },
    openDownloads: {
      title: 'Загрузки',
      desc: 'Открывает или закрывает панель загрузок.',
    },
    openSettings: {
      title: 'Настройки',
      desc: 'Открывает внутреннюю страницу ecs://settings.',
    },
    toggleSplitView: {
      title: 'Split View',
      desc: 'Включает или выключает режим двух вкладок рядом.',
    },
    toggleTabLayout: {
      title: 'Расположение вкладок',
      desc: 'Переключает между горизонтальной и вертикальной панелью вкладок.',
    },
  },
};

const EN: ShellStrings = {
  save: 'Save',
  cancel: 'Cancel',
  reset: 'Reset',
  close: 'Close',
  delete: 'Delete',
  add: 'Add',
  back: 'Back',
  forward: 'Forward',
  reload: 'Reload',
  stop: 'Stop',
  on: 'On',
  off: 'Off',
  empty: 'Empty',
  windowControls: 'Window controls',
  minimize: 'Minimize',
  minimizeWindow: 'Minimize window',
  maximize: 'Maximize',
  maximizeWindow: 'Maximize window',
  restore: 'Restore',
  restoreWindow: 'Restore window',
  closeWindow: 'Close window',
  restoreShell: 'Restore ECS Shell',
  reopenShell: 'Reopen ECS Shell',
  addressPlaceholder: 'Search or enter web address',
  connectionSecure: 'Connection is secure',
  connectionInternal: 'Internal ECS Shell page',
  connectionInsecure: 'Not secure',
  viewSiteInfo: 'View site information',
  searchEngineLabel: (name) => `Search engine: ${name}`,
  pageZoomLabel: (zoom) => `Page zoom ${zoom}%`,
  zoomLevel: 'Zoom level',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetZoom: 'Reset zoom',
  splitView: 'Split View',
  exitSplitView: 'Exit Split View',
  commandPalette: 'Command palette',
  downloads: 'Downloads',
  bookmarks: 'Bookmarks',
  history: 'History',
  moreActions: 'More actions',
  newTab: 'New tab',
  findInPage: 'Find in page',
  sleepInactiveTabs: 'Sleep inactive tabs',
  horizontalTabs: 'Horizontal tabs',
  verticalTabs: 'Vertical tabs',
  zoom: 'ZOOM',
  settings: 'Settings',
  aboutEcsShell: 'About ECS Shell',
  copyLink: 'Copy link',
  copied: 'Copied',
  urlCopied: 'URL copied',
  bookmarkThisPage: 'Bookmark this page',
  removeBookmarkThisPage: 'Remove bookmark for this page',
  editBookmarkHint: 'Edit bookmark (Ctrl+D)',
  addBookmarkHint: 'Bookmark this tab (Ctrl+D)',
  browserTabs: 'Browser tabs',
  openTabs: 'Open tabs',
  tabsShort: 'Tabs',
  searchOpenTabs: 'Search open tabs',
  filterOpenTabs: 'Filter open tabs',
  noMatchingTabs: 'No matching open tabs',
  splitShort: 'Split',
  splitDropLabel: 'Split view',
  pinnedSuffix: ' (pinned)',
  sleepingSuffix: ' (sleeping)',
  sleepingLabel: 'Sleeping',
  muteTab: 'Mute tab',
  unmuteTab: 'Unmute tab',
  closeTab: 'Close tab',
  closeOtherTabs: 'Close other tabs',
  duplicateTab: 'Duplicate',
  pinTab: 'Pin tab',
  unpinTab: 'Unpin tab',
  sleepTab: 'Sleep tab',
  wakeTab: 'Wake tab',
  openInSplitView: 'Open in Split View',
  bookmarkFolders: 'Bookmark folders',
  switchToHorizontalTabs: 'Switch to horizontal tabs',
  resizeVerticalTabs: 'Resize tab sidebar',
  resizeBookmarkPanel: 'Resize folders sidebar',
  omniboxSuggestionsLabel: 'Address bar suggestions',
  navigateToUrl: 'Navigate to URL',
  searchWithEngine: (engine) => `Search with ${engine}`,
  switchToTab: 'Switch',
  electronDesktopBrowser: 'Electron Desktop Browser',
  rendererLabel: 'Renderer',
  appLabel: 'App',
  platformLabel: 'Platform',
  openTabsCount: 'Open tabs',
  runElectronHint: 'Run via Electron (npm start) to display runtime versions.',
  siteInfoLabel: 'Site information and permissions',
  httpsDesc: 'Encrypted HTTPS connection.',
  internalDesc: 'Internal ECS Shell page.',
  insecureDesc: 'Connection is not encrypted. Avoid sensitive input.',
  permAskDeny: 'Ask (deny)',
  openInSystemBrowser: 'Open in system browser',
  noBookmarksHint: 'No bookmarks yet — press Ctrl+D to save a page',
  noBookmarksMatch: 'No bookmarks match',
  openInNewTab: 'Open in new tab',
  removeBookmark: 'Remove bookmark',
  clearDone: 'Clear done',
  dlPaused: 'Paused',
  dlCanceled: 'Canceled',
  dlInterrupted: 'Interrupted',
  dlPause: 'Pause',
  dlResume: 'Resume',
  dlCancel: 'Cancel download',
  dlOpenFile: 'Open file',
  dlShowInFolder: 'Show in folder',
  dlRemove: 'Remove',
  folderBtn: 'Folder',
  addBookmark: 'Add bookmark',
  addBookmarkHere: 'Add bookmark here',
  newSubfolder: 'New subfolder',
  renameFolder: 'Rename folder',
  deleteFolder: 'Delete folder',
  deleteBookmark: 'Delete bookmark',
  folderNamePlaceholder: 'Folder name',
  subfolderNamePlaceholder: 'Subfolder name',
  newBookmarkHeading: 'New bookmark',
  titlePlaceholder: 'Title',
  filterFoldersPlaceholder: 'Filter folders and bookmarks',
  emptyFolder: 'Empty folder',
  unsorted: 'Unsorted',
  noMatchingFolders: 'No matching folders or bookmarks',
  matchCase: 'Match case',
  prevMatch: 'Previous match',
  nextMatch: 'Next match',
  closeFindBar: 'Close find bar',
  cmdPlaceholder: 'Run command, switch tab, or search...',
  cmdNoResults: 'No matching commands or pages',
  cmdNavigate: '↑↓ Navigate',
  cmdExecute: '↵ Execute',
  cmdClose: 'Esc Close',
  cmdItemsCount: (n) => `${n} items`,
  cmdGroups: {
    Commands: 'Commands',
    'Open tabs': 'Open tabs',
    Bookmarks: 'Bookmarks',
    History: 'History',
  },
  cmdOpenNewTabSub: 'Open ecs://newtab',
  cmdOpenSettingsSub: 'Open ecs://settings',
  cmdFindSub: 'Search text inside the active tab',
  cmdOpenSplit: 'Open Split View',
  cmdExitSplitSub: 'Return to a single full-width view',
  cmdOpenSplitSub: 'Display two open tabs side by side',
  cmdSwitchHorizontal: 'Switch to horizontal tabs',
  cmdSwitchVertical: 'Switch to vertical tabs',
  cmdLayoutSub: 'Toggle tab strip orientation',
  cmdOpenFolders: 'Open bookmark folders',
  cmdOpenFoldersSub: 'Manage nested folders and subfolders',
  cmdWakeActive: 'Wake active tab',
  cmdSleepActive: 'Sleep active tab',
  cmdWakeActiveSub: 'Restore webview and reload URL',
  cmdSleepActiveSub: 'Unload webview to free memory',
  cmdSleepOthersSub: 'Unload all unpinned background tabs',
  cmdReloadActive: 'Reload active tab',
  cmdBookmarkActive: 'Bookmark active tab',
  cmdPinActive: 'Pin active tab',
  cmdUnpinActive: 'Unpin active tab',
  cmdMuteActive: 'Mute active tab',
  cmdUnmuteActive: 'Unmute active tab',
  cmdCurrentZoom: (zoom) => `Current: ${zoom}%`,
  cmdResetZoom100: 'Reset zoom to 100%',
  splitPaneHeader: (pane) => `${pane === 'left' ? 'Left' : 'Right'} split pane header`,
  selectPaneTab: (pane) => `Select tab for ${pane} pane`,
  switchPaneTabHeading: (pane) => `Switch ${pane} pane tab`,
  swapSplitPanes: 'Swap panes',
  resizeSplitPanes: 'Resize split panes',
  dismissError: 'Dismiss load error',
  newTabTitle: 'New Tab',
  searchPlaceholder: (engine) => `Search ${engine} or enter address`,
  quickAccess: 'Quick access',
  addTile: 'Add tile',
  newTileHeading: 'New quick-access tile',
  tileUrlErrorEmpty: 'Enter a website URL',
  tileUrlErrorInvalid: 'Enter a valid URL, e.g. github.com',
  tileTitleOptional: 'Title (optional)',
  emptyShortcutsHint: 'Your real bookmarks and visited sites from history will appear here.',
  tabsCount: 'Tabs',
  bookmarksCount: 'Bookmarks',
  historyCount: 'History',
  searchLabel: 'Search',
  go: 'Go',
  removeTile: 'Remove bookmark',
  foldersTitle: 'Folders',
  dropIntoFolder: (title) => `Drop into folder: ${title}`,
  dropIntoRoot: 'Drop into root',
  dragToOrganize: 'Drag items onto folders to organize',
  savedCount: (n) => `${n} saved`,
  settingsTitle: 'Browser Settings',
  settingsSubtitle: 'All changes are saved locally and applied immediately.',
  sectionPerformance: 'Performance & Animations',
  sectionAppearance: 'Themes & Appearance',
  sectionLocale: 'Language & Clock',
  sectionNewTab: 'New Tab Page',
  sectionChrome: 'Toolbar & Main Menu',
  sectionSearchPrivacy: 'Search, Privacy & Data',
  reduceMotionTitle: 'Disable animations',
  reduceMotionDesc: 'Turns off button, popover, tab, and folder transitions for maximum speed.',
  crtEffectsTitle: 'CRT effects & offset shadows',
  crtEffectsDesc: 'Scanlines, ambient glow, and hard pixel shadows.',
  autoSleepTitle: 'Auto-sleep inactive tabs',
  autoSleepDesc: 'Unloads background <webview> elements after idle time (skips pinned, active, and audible tabs).',
  autoSleepOff: 'Off',
  autoSleepMinutes: (m) => `${m}m`,
  themeTitle: 'Color theme',
  themeDesc: 'Instantly recolors the entire shell, menus, folders, and internal pages.',
  customAccentTitle: 'Custom accent color',
  customAccentDesc: 'Overrides highlight and active accent colors on top of the current theme.',
  resetAccent: 'Use theme',
  densityTitle: 'UI density',
  densityDesc: 'Compact mode tightens spacing across menus and folder trees.',
  densityNormal: 'Normal',
  densityCompact: 'Compact',
  tabLayoutTitle: 'Tab layout',
  tabLayoutDesc: 'Switch between the top horizontal strip and the left vertical rail.',
  defaultZoomTitle: 'Default zoom',
  defaultZoomDesc: 'Applied to newly opened tabs (adjust active tabs with Ctrl+Wheel).',
  applyZoomAllTabs: 'Apply to all tabs',
  localeTitle: 'Interface language',
  localeDesc: 'Unified language for menus, toolbar, new tab page, and settings.',
  clockFormatTitle: 'New tab clock format',
  clockFormatDesc: 'Time display on ecs://newtab.',
  newTabTargetTitle: 'On new tab',
  newTabTargetDesc: 'Choose what opens when clicking + or pressing Ctrl+T.',
  newTabTargetEcs: 'ecs://newtab',
  newTabTargetBlank: 'Blank page',
  newTabTargetCustom: 'Custom URL',
  customUrlPlaceholder: 'https://example.com',
  newTabBlocksTitle: 'Elements on ecs://newtab',
  showClock: 'Clock & date',
  showLogo: 'ECS logo',
  showShortcuts: 'Quick-access tiles',
  showFooter: 'Bottom counters bar',
  shortcutsLimitTitle: 'Max shortcut tiles',
  shortcutsSourceTitle: 'Shortcut source',
  sourceBoth: 'Bookmarks + history',
  sourceBookmarks: 'Bookmarks only',
  sourceHistory: 'History only',
  newTabBgTitle: 'New tab background',
  bgGradient: 'Gradient',
  bgSolid: 'Solid',
  bgImage: 'Image',
  uploadBgImage: 'Upload image',
  clearBgImage: 'Clear image',
  bgImageTooLarge: 'Image exceeds 1.5 MB',
  toolbarButtonsTitle: 'Toolbar icons',
  toolbarButtonsDesc: 'Hide unused buttons to free up space for the address bar.',
  menuItemsTitle: 'Main menu ⋮ items',
  menuItemsDesc: 'Choose which entries appear. Settings and About ECS Shell always stay visible.',
  defaultSearchTitle: 'Default search engine',
  customEnginesTitle: 'Custom search engines',
  customEnginesDesc: 'Add any search URL template containing {q} for the query.',
  engineNamePlaceholder: 'Name (e.g. GitHub Docs)',
  engineTemplatePlaceholder: 'https://docs.github.com/search?q={q}',
  engineAdded: 'Search engine added',
  engineErrorName: 'Enter an engine name',
  engineErrorPlaceholder: 'Template must include {q}',
  engineErrorUrl: 'Enter a valid http(s) URL',
  openBookmarksNewTabTitle: 'Open bookmarks in new tab',
  openBookmarksNewTabDesc: 'Applies to bookmark list, folder tree, and new tab shortcut tiles.',
  confirmCloseMultipleTitle: 'Confirm closing multiple tabs',
  confirmCloseMultipleDesc: 'Ask before running "Close other tabs".',
  permissionsTitle: 'Site permissions',
  permissionsDesc: 'Applied via setPermissionRequestHandler for the active origin.',
  permCamera: 'Camera',
  permMicrophone: 'Microphone',
  permNotifications: 'Notifications',
  permAllow: 'Allow',
  permAsk: 'Ask',
  permBlock: 'Block',
  dataTitle: 'Data & backup',
  dataDesc: 'Export or import settings, bookmarks, and folder structure as JSON.',
  clearHistory: 'Clear history',
  clearDownloads: 'Clear downloads list',
  exportJson: 'Export JSON',
  importJson: 'Import JSON',
  resetAllSettings: 'Reset settings',
  exportDone: 'Backup file downloaded',
  importSuccess: 'Settings and bookmarks imported',
  importError: 'Failed to parse JSON backup file',
  confirmCloseOthersTitle: 'Close other tabs?',
  confirmCloseOthersDesc: (n) => `This will close ${n} unpinned tab(s). Pinned tabs remain open.`,
  confirmCloseOthersAction: 'Close tabs',
  clear: 'Clear',
  noBookmarks: 'No bookmarks yet.',
  noHistory: 'History is empty.',
  noDownloads: 'No downloads yet.',
  foldersBtn: 'Folders',
  searchBookmarksPlaceholder: 'Filter bookmarks',
  sectionUpdates: 'Updates',
  updateBtnShort: 'Update',
  updateBtnVersion: (v) => `Update to v${v}`,
  updateBtnDownloading: (p) => `Updating… ${p}%`,
  updateBtnRestart: (v) => `Restart (v${v})`,
  updateCurrentVersion: 'Current version',
  updateAvailableVersion: 'Available version',
  updateIntervalLabel: 'Check interval',
  updateIntervalValue: 'Every 5 hours',
  updateLastChecked: 'Last checked',
  updateNeverChecked: 'Not checked yet',
  updateAutoCheckTitle: 'Automatic update checks',
  updateAutoCheckDesc: 'Check GitHub Releases every 5 hours (download starts only when you click Update).',
  updateCheckNow: 'Check now',
  updateDownloadAndInstall: (v) => `Download update v${v}`,
  updateRestartAndInstall: 'Restart and update',
  updateStatusIdle: 'Ready to check for updates.',
  updateStatusChecking: 'Checking GitHub Releases…',
  updateStatusAvailable: (v) => `Version v${v} is available.`,
  updateStatusDownloading: (p) => `Downloading update… ${p}%`,
  updateStatusDownloaded: (v) => `Version v${v} is downloaded and ready to install.`,
  updateStatusUpToDate: 'You are on the latest version.',
  updateStatusError: 'Update error',
  updateStatusUnavailable: 'Unavailable in this mode',
  updateReleaseNotes: 'Release notes',
  updateDevHint: 'Auto-updating via GitHub Releases runs inside the packaged Electron build (electron-builder).',
  sectionKeybindings: 'Keybindings',
  keybindingsDesc: 'Customize keyboard shortcuts and mouse wheel modifiers. Toggle, clear, or rebind any action.',
  keybindingsSearchPlaceholder: 'Search actions or shortcuts…',
  keybindingsFilterAll: 'All',
  keybindingsResetAll: 'Reset all',
  keybindingsRecordPrompt: 'Press shortcut…',
  keybindingsRecordWheelPrompt: 'Hold modifier + scroll wheel…',
  keybindingsUnbound: 'Unbound',
  keybindingsClearBtn: 'Clear',
  keybindingsCancelHint: 'Esc to cancel · Backspace to clear',
  keybindingsWheelHint: 'Wheel shortcuts require a modifier (Alt, Ctrl, or Shift) so normal scrolling always works.',
  keybindingsNeedModifier: 'Hold Ctrl, Alt, or Shift while scrolling',
  keybindingsConflictWith: (label) => `Conflicts with: ${label}`,
  keybindingsNoMatches: 'No matching actions found',
  keybindingsGroups: {
    wheel: 'Mouse Wheel',
    tabs: 'Tabs',
    navigation: 'Navigation',
    tools: 'Tools',
  },
  keybindingActions: {
    scrollBookmarksWheel: {
      title: 'Scroll bookmarks',
      desc: 'Opens the bookmarks list or scrolls the open bookmarks/folder tree.',
    },
    zoomPageWheel: {
      title: 'Zoom page',
      desc: 'Zooms the active tab in or out with the mouse wheel.',
    },
    cycleTabsWheel: {
      title: 'Scroll open tabs with wheel',
      desc: 'Cycles through your open browser tabs forward and backward.',
    },
    newTab: {
      title: 'New tab',
      desc: 'Opens a new tab using your startup target preference.',
    },
    closeTab: {
      title: 'Close tab',
      desc: 'Closes the active unpinned tab.',
    },
    duplicateTab: {
      title: 'Duplicate tab',
      desc: 'Creates a copy of the active tab next to it.',
    },
    nextTab: {
      title: 'Next tab',
      desc: 'Switches to the next open tab.',
    },
    prevTab: {
      title: 'Previous tab',
      desc: 'Switches to the previous open tab.',
    },
    togglePin: {
      title: 'Pin / unpin tab',
      desc: 'Toggles pinning on the active tab.',
    },
    toggleMute: {
      title: 'Toggle mute',
      desc: 'Mutes or unmutes audio in the active tab.',
    },
    sleepActiveTab: {
      title: 'Sleep / wake tab',
      desc: 'Unloads or wakes the active tab.',
    },
    goBack: {
      title: 'Go back',
      desc: 'Navigates to the previous page in tab history.',
    },
    goForward: {
      title: 'Go forward',
      desc: 'Navigates to the next page in tab history.',
    },
    reload: {
      title: 'Reload / stop',
      desc: 'Reloads the active tab or stops loading.',
    },
    focusAddress: {
      title: 'Focus address bar',
      desc: 'Focuses the omnibox and selects the URL.',
    },
    zoomIn: {
      title: 'Zoom in',
      desc: 'Increases zoom level of the active tab.',
    },
    zoomOut: {
      title: 'Zoom out',
      desc: 'Decreases zoom level of the active tab.',
    },
    zoomReset: {
      title: 'Reset zoom',
      desc: 'Resets active tab zoom to 100%.',
    },
    commandPalette: {
      title: 'Command palette',
      desc: 'Opens or closes quick command and tab search.',
    },
    findInPage: {
      title: 'Find in page',
      desc: 'Opens the find bar inside the active tab.',
    },
    toggleBookmark: {
      title: 'Toggle bookmark',
      desc: 'Saves or removes the current page from bookmarks.',
    },
    openBookmarks: {
      title: 'Bookmarks list',
      desc: 'Opens or closes the bookmarks dropdown.',
    },
    openBookmarkFolders: {
      title: 'Bookmark folders',
      desc: 'Opens or closes the nested bookmark folders organizer.',
    },
    openHistory: {
      title: 'History',
      desc: 'Opens or closes browsing history.',
    },
    openDownloads: {
      title: 'Downloads',
      desc: 'Opens or closes the downloads popover.',
    },
    openSettings: {
      title: 'Settings',
      desc: 'Opens the internal ecs://settings page.',
    },
    toggleSplitView: {
      title: 'Split View',
      desc: 'Toggles side-by-side split view.',
    },
    toggleTabLayout: {
      title: 'Toggle tab layout',
      desc: 'Switches between horizontal and vertical tab strips.',
    },
  },
};

export function getShellStrings(locale: LocaleCode): ShellStrings {
  return locale === 'en' ? EN : RU;
}

export function localizeTabTitle(
  tab: { url: string; title: string },
  locale: LocaleCode,
): string {
  const url = tab.url.trim().toLowerCase();
  const t = getShellStrings(locale);
  if (url === 'ecs://settings') return t.settings;
  if (url === 'ecs://newtab' || url === 'about:blank' || !url) return t.newTabTitle;
  return tab.title;
}
