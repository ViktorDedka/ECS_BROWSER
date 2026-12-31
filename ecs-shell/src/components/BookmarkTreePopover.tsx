import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  ExternalLink,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BookmarkFolder,
  BookmarkItem,
  BrowserTab,
  FaviconKey,
  LocaleCode,
  TabLayout,
} from '../types/browser';
import {
  BOOKMARK_DRAG_MIME,
  TAB_DRAG_MIME,
  collectDescendantFolderIds,
  countItemsInFolderSubtree,
  isInternalUrl,
  parseBookmarkDragPayload,
  parseTabDragPayload,
} from '../utils/browserState';
import { getShellStrings } from '../utils/i18n';
import { FaviconIcon } from './FaviconIcon';

interface BookmarkTreePopoverProps {
  tabLayout: TabLayout;
  verticalTabWidth?: number;
  locale: LocaleCode;
  openBookmarksInNewTab: boolean;
  activeTab: BrowserTab;
  bookmarks: BookmarkItem[];
  folders: BookmarkFolder[];
  onClose: () => void;
  onNavigateActive: (url: string, title?: string) => void;
  onNewTab: (url: string) => void;
  onCreateFolder: (title: string, parentId?: string) => BookmarkFolder | null;
  onRenameFolder: (folderId: string, title: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onMoveFolder: (folderId: string, targetParentId?: string) => void;
  onAddBookmark: (entry: { title: string; url: string }, folderId?: string) => void;
  onUpsertBookmark: (
    entry: {
      bookmarkId?: string;
      url: string;
      title?: string;
      favicon?: FaviconKey;
      faviconUrl?: string;
    },
    targetFolderId?: string,
  ) => void;
  onRemoveBookmark: (bookmarkId: string) => void;
  onMoveBookmark: (bookmarkId: string, targetFolderId?: string) => void;
}

type DragPayload =
  | { kind: 'bookmark'; id: string }
  | { kind: 'folder'; id: string };

export function BookmarkTreePopover({
  tabLayout,
  verticalTabWidth = 258,
  locale,
  openBookmarksInNewTab,
  activeTab,
  bookmarks,
  folders,
  onClose,
  onNavigateActive,
  onNewTab,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onMoveFolder,
  onAddBookmark,
  onUpsertBookmark,
  onRemoveBookmark,
  onMoveBookmark,
}: BookmarkTreePopoverProps) {
  const t = getShellStrings(locale);
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(folders.map((f) => f.id)),
  );
  const [creatingFolderParentId, setCreatingFolderParentId] = useState<string | null | undefined>(
    undefined,
  );
  const [newFolderName, setNewFolderName] = useState('');

  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const [addingBookmarkFolderId, setAddingBookmarkFolderId] = useState<string | null | undefined>(
    undefined,
  );
  const [bmTitleDraft, setBmTitleDraft] = useState('');
  const [bmUrlDraft, setBmUrlDraft] = useState('');

  const [dragItem, setDragItem] = useState<DragPayload | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const clearDrag = () => {
      setDragItem(null);
      setDropTargetId(undefined);
    };
    window.addEventListener('dragend', clearDrag);
    return () => window.removeEventListener('dragend', clearDrag);
  }, []);

  const normalizedQuery = query.trim().toLowerCase();

  const matchingBookmarkIds = useMemo(() => {
    if (!normalizedQuery) return null;
    const set = new Set<string>();
    for (const bm of bookmarks) {
      if (
        bm.title.toLowerCase().includes(normalizedQuery) ||
        bm.url.toLowerCase().includes(normalizedQuery)
      ) {
        set.add(bm.id);
      }
    }
    return set;
  }, [bookmarks, normalizedQuery]);

  const visibleFolderIds = useMemo(() => {
    if (!normalizedQuery) return null;
    const keep = new Set<string>();
    const folderMap = new Map(folders.map((f) => [f.id, f]));

    const markAncestors = (folderId?: string) => {
      let current = folderId;
      while (current && !keep.has(current)) {
        keep.add(current);
        current = folderMap.get(current)?.parentId;
      }
    };

    for (const folder of folders) {
      if (folder.title.toLowerCase().includes(normalizedQuery)) {
        markAncestors(folder.id);
      }
    }
    for (const bm of bookmarks) {
      if (matchingBookmarkIds?.has(bm.id) && bm.folderId) {
        markAncestors(bm.folderId);
      }
    }
    return keep;
  }, [bookmarks, folders, matchingBookmarkIds, normalizedQuery]);

  const toggleExpand = (folderId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  };

  const openCreateFolder = (parentId?: string) => {
    setAddingBookmarkFolderId(undefined);
    setRenamingFolderId(null);
    setNewFolderName('');
    setCreatingFolderParentId(parentId ?? null);
    if (parentId) {
      setExpandedIds((prev) => new Set(prev).add(parentId));
    }
  };

  const submitCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingFolderParentId === undefined) return;
    const parentId = creatingFolderParentId === null ? undefined : creatingFolderParentId;
    const created = onCreateFolder(newFolderName, parentId);
    if (created) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        if (parentId) next.add(parentId);
        next.add(created.id);
        return next;
      });
    }
    setCreatingFolderParentId(undefined);
    setNewFolderName('');
  };

  const openAddBookmark = (folderId?: string) => {
    setCreatingFolderParentId(undefined);
    setRenamingFolderId(null);
    const isInternalNewTab = isInternalUrl(activeTab.url);
    setBmTitleDraft(isInternalNewTab ? '' : activeTab.title);
    setBmUrlDraft(isInternalNewTab ? '' : activeTab.url);
    setAddingBookmarkFolderId(folderId ?? null);
    if (folderId) {
      setExpandedIds((prev) => new Set(prev).add(folderId));
    }
  };

  const submitAddBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    if (addingBookmarkFolderId === undefined) return;
    if (!bmUrlDraft.trim()) return;
    const targetFolder = addingBookmarkFolderId === null ? undefined : addingBookmarkFolderId;
    onAddBookmark({ title: bmTitleDraft, url: bmUrlDraft }, targetFolder);
    setAddingBookmarkFolderId(undefined);
    setBmTitleDraft('');
    setBmUrlDraft('');
  };

  const startRename = (folder: BookmarkFolder) => {
    setCreatingFolderParentId(undefined);
    setAddingBookmarkFolderId(undefined);
    setRenamingFolderId(folder.id);
    setRenameDraft(folder.title);
  };

  const submitRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingFolderId) return;
    onRenameFolder(renamingFolderId, renameDraft);
    setRenamingFolderId(null);
    setRenameDraft('');
  };

  const hasExternalDropData = (dt: DataTransfer | null): boolean => {
    if (!dt) return false;
    const types = dt.types;
    return (
      types.includes(BOOKMARK_DRAG_MIME) ||
      types.includes(TAB_DRAG_MIME) ||
      types.includes('text/uri-list') ||
      types.includes('text/plain')
    );
  };

  const canDropOnFolder = (targetFolderId?: string, dt: DataTransfer | null = null): boolean => {
    if (dragItem) {
      if (dragItem.kind === 'bookmark') return true;
      if (!targetFolderId) return true;
      if (dragItem.id === targetFolderId) return false;
      const descendants = collectDescendantFolderIds(folders, dragItem.id);
      return !descendants.has(targetFolderId);
    }
    return hasExternalDropData(dt);
  };

  const handleDrop = (e: React.DragEvent, targetFolderId?: string) => {
    if (dragItem) {
      if (!canDropOnFolder(targetFolderId)) {
        setDragItem(null);
        setDropTargetId(undefined);
        return;
      }
      if (dragItem.kind === 'bookmark') {
        onMoveBookmark(dragItem.id, targetFolderId);
      } else {
        onMoveFolder(dragItem.id, targetFolderId);
      }
      if (targetFolderId) {
        setExpandedIds((prev) => new Set(prev).add(targetFolderId));
      }
      setDragItem(null);
      setDropTargetId(undefined);
      return;
    }

    const bookmarkPayload = parseBookmarkDragPayload(e.dataTransfer.getData(BOOKMARK_DRAG_MIME));
    if (bookmarkPayload) {
      onUpsertBookmark(bookmarkPayload, targetFolderId);
      if (targetFolderId) {
        setExpandedIds((prev) => new Set(prev).add(targetFolderId));
      }
      setDropTargetId(undefined);
      return;
    }

    const tabPayload = parseTabDragPayload(e.dataTransfer.getData(TAB_DRAG_MIME));
    if (tabPayload) {
      onUpsertBookmark(
        {
          url: tabPayload.url,
          title: tabPayload.title,
          favicon: tabPayload.favicon,
          faviconUrl: tabPayload.faviconUrl,
        },
        targetFolderId,
      );
      if (targetFolderId) {
        setExpandedIds((prev) => new Set(prev).add(targetFolderId));
      }
      setDropTargetId(undefined);
      return;
    }

    // Fallback: external dragged URL from web or desktop
    const rawUri =
      e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '';
    const firstUrl = rawUri
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith('#'));
    if (firstUrl && /^https?:\/\//i.test(firstUrl)) {
      onUpsertBookmark({ url: firstUrl }, targetFolderId);
      if (targetFolderId) {
        setExpandedIds((prev) => new Set(prev).add(targetFolderId));
      }
    }
    setDropTargetId(undefined);
  };

  const renderInlineFolderForm = (depth: number) => (
    <form
      onSubmit={submitCreateFolder}
      style={{ paddingLeft: `${8 + depth * 14}px` }}
      className="my-1 flex items-center gap-1.5 pr-2"
    >
      <FolderPlus className="h-3.5 w-3.5 shrink-0 text-[#FF3B2F]" />
      <input
        type="text"
        autoFocus
        value={newFolderName}
        onChange={(e) => setNewFolderName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setCreatingFolderParentId(undefined);
            setNewFolderName('');
          }
        }}
        placeholder={depth === 0 ? t.folderNamePlaceholder : t.subfolderNamePlaceholder}
        aria-label={t.folderNamePlaceholder}
        className="min-w-0 flex-1 border border-[#B00203] bg-[#070606] px-2 py-1 font-mono text-[11.5px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478]"
      />
      <button
        type="submit"
        aria-label={t.save}
        className="ecs-btn-anim ecs-icon-pop flex h-6 w-6 shrink-0 items-center justify-center bg-[#F4ECDC] text-[#070606] hover:bg-[#B00203] hover:text-[#F4ECDC]"
      >
        <Check className="h-3 w-3" strokeWidth={2.6} />
      </button>
      <button
        type="button"
        onClick={() => {
          setCreatingFolderParentId(undefined);
          setNewFolderName('');
        }}
        aria-label={t.cancel}
        className="ecs-btn-anim ecs-x-spin flex h-6 w-6 shrink-0 items-center justify-center text-[#8C8478] hover:bg-[#1A1715] hover:text-[#F4ECDC]"
      >
        <X className="h-3 w-3" strokeWidth={2.2} />
      </button>
    </form>
  );

  const renderInlineBookmarkForm = (depth: number) => (
    <form
      onSubmit={submitAddBookmark}
      style={{ marginLeft: `${8 + depth * 14}px` }}
      className="my-1.5 mr-2 space-y-1.5 border border-[#2A2522] bg-[#070606] p-2"
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8C8478]">
          {t.newBookmarkHeading}
        </span>
        <button
          type="button"
          onClick={() => setAddingBookmarkFolderId(undefined)}
          aria-label={t.cancel}
          className="ecs-btn-anim ecs-x-spin text-[#8C8478] hover:text-[#F4ECDC]"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      <input
        type="text"
        autoFocus
        value={bmTitleDraft}
        onChange={(e) => setBmTitleDraft(e.target.value)}
        placeholder={t.titlePlaceholder}
        aria-label={t.titlePlaceholder}
        className="w-full border border-[#2A2522] bg-[#0F0D0C] px-2 py-1 font-mono text-[11.5px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478] focus:border-[#B00203]"
      />
      <input
        type="text"
        value={bmUrlDraft}
        onChange={(e) => setBmUrlDraft(e.target.value)}
        placeholder="https://example.com"
        aria-label="URL"
        className="w-full border border-[#2A2522] bg-[#0F0D0C] px-2 py-1 font-mono text-[11.5px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478] focus:border-[#B00203]"
      />
      <div className="flex justify-end gap-1.5 pt-0.5">
        <button
          type="submit"
          className="pixel-btn-sm bg-[#F4ECDC] px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#070606] transition-colors hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
        >
          {t.save}
        </button>
      </div>
    </form>
  );

  const renderBookmarkRow = (bm: BookmarkItem, depth: number) => (
    <div
      key={bm.id}
      draggable
      onDragStart={(e) => {
        e.stopPropagation();
        setDragItem({ kind: 'bookmark', id: bm.id });
        e.dataTransfer.effectAllowed = 'copyMove';
        e.dataTransfer.setData('text/plain', bm.id);
        e.dataTransfer.setData(
          BOOKMARK_DRAG_MIME,
          JSON.stringify({
            bookmarkId: bm.id,
            url: bm.url,
            title: bm.title,
            favicon: bm.favicon,
            faviconUrl: bm.faviconUrl,
          }),
        );
      }}
      onDragEnd={() => {
        setDragItem(null);
        setDropTargetId(undefined);
      }}
      style={{ paddingLeft: `${12 + depth * 14}px` }}
      className="ecs-row-anim group flex items-center gap-2 rounded-[6px] py-1.5 pr-2 font-mono text-[11.5px] text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
    >
      <button
        type="button"
        onClick={() => {
          if (openBookmarksInNewTab) {
            onNewTab(bm.url);
          } else {
            onNavigateActive(bm.url, bm.title);
          }
        }}
        title={bm.url}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <FaviconIcon favicon={bm.favicon} faviconUrl={bm.faviconUrl} className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate font-medium text-[#F4ECDC]">{bm.title}</span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
        <button
          type="button"
          onClick={() => {
            onNewTab(bm.url);
          }}
          aria-label={`${t.openInNewTab}: ${bm.title}`}
          title={t.openInNewTab}
          className="ecs-btn-anim ecs-icon-pop flex h-5 w-5 items-center justify-center text-[#CFC6B4] hover:bg-[#1A1715] hover:text-[#F4ECDC]"
        >
          <ExternalLink className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onRemoveBookmark(bm.id)}
          aria-label={`${t.deleteBookmark}: ${bm.title}`}
          title={t.deleteBookmark}
          className="ecs-btn-anim ecs-trash-wiggle flex h-5 w-5 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );

  const renderFolderBranch = (folder: BookmarkFolder, depth: number): React.ReactNode => {
    if (visibleFolderIds && !visibleFolderIds.has(folder.id)) return null;

    const childFolders = folders.filter((f) => f.parentId === folder.id);
    const childBookmarks = bookmarks.filter(
      (bm) => bm.folderId === folder.id && (!matchingBookmarkIds || matchingBookmarkIds.has(bm.id)),
    );
    const isExpanded = normalizedQuery ? true : expandedIds.has(folder.id);
    const isDropOver = dropTargetId === folder.id;
    const subtreeCount = countItemsInFolderSubtree(folders, bookmarks, folder.id);
    const isCreatingHere = creatingFolderParentId === folder.id;
    const isAddingBmHere = addingBookmarkFolderId === folder.id;

    return (
      <div
        key={folder.id}
        data-testid={`bookmark-folder-${folder.id}`}
        onDragOver={(e) => {
          if (!canDropOnFolder(folder.id, e.dataTransfer)) return;
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = dragItem ? 'move' : 'copy';
          setDropTargetId((prev) => (prev === folder.id ? prev : folder.id));
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handleDrop(e, folder.id);
        }}
      >
        <div
          draggable={renamingFolderId !== folder.id}
          onDragStart={(e) => {
            e.stopPropagation();
            setDragItem({ kind: 'folder', id: folder.id });
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', folder.id);
          }}
          onDragOver={(e) => {
            if (!canDropOnFolder(folder.id, e.dataTransfer)) return;
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = dragItem ? 'move' : 'copy';
            setDropTargetId((prev) => (prev === folder.id ? prev : folder.id));
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleDrop(e, folder.id);
          }}
          onDragEnd={() => {
            setDragItem(null);
            setDropTargetId(undefined);
          }}
          style={{ paddingLeft: `${6 + depth * 14}px` }}
          className={`group flex items-center gap-1.5 rounded-[6px] py-1.5 pr-1.5 font-mono text-[12px] ${
            isDropOver
              ? 'border border-dashed border-[#F2C811] bg-[rgb(79,18,32)] text-[#F4ECDC]'
              : 'border border-transparent text-[#F4ECDC] hover:bg-[rgb(79,18,32)]'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleExpand(folder.id)}
            aria-label={isExpanded ? `Collapse ${folder.title}` : `Expand ${folder.title}`}
            className="ecs-btn-anim flex h-4 w-4 shrink-0 items-center justify-center text-[#8C8478] hover:text-[#F4ECDC]"
          >
            <ChevronRight
              className={`h-3.5 w-3.5 transition-transform duration-200 ease-out ${
                isExpanded ? 'rotate-90 text-[#F4ECDC]' : 'rotate-0'
              }`}
              strokeWidth={2.2}
            />
          </button>

          {isExpanded ? (
            <FolderOpen
              className="h-3.5 w-3.5 shrink-0 text-[#FF3B2F] transition-transform duration-200 group-hover:scale-110"
              strokeWidth={2}
            />
          ) : (
            <Folder
              className="h-3.5 w-3.5 shrink-0 text-[#FF3B2F] transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-110"
              strokeWidth={2}
            />
          )}

          {renamingFolderId === folder.id ? (
            <form onSubmit={submitRename} className="flex min-w-0 flex-1 items-center gap-1">
              <input
                type="text"
                autoFocus
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setRenamingFolderId(null);
                    setRenameDraft('');
                  }
                }}
                aria-label={t.renameFolder}
                className="min-w-0 flex-1 border border-[#B00203] bg-[#070606] px-1.5 py-0.5 font-mono text-[11.5px] text-[#F4ECDC] outline-none"
              />
              <button
                type="submit"
                aria-label={t.save}
                className="flex h-5 w-5 shrink-0 items-center justify-center bg-[#F4ECDC] text-[#070606]"
              >
                <Check className="h-3 w-3" strokeWidth={2.6} />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => toggleExpand(folder.id)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              <span className="truncate font-bold">{folder.title}</span>
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#8C8478]">
                {subtreeCount}
              </span>
            </button>
          )}

          {renamingFolderId !== folder.id && (
            <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
              <button
                type="button"
                onClick={() => openCreateFolder(folder.id)}
                aria-label={`${t.newSubfolder}: ${folder.title}`}
                title={t.newSubfolder}
                className="ecs-btn-anim ecs-folder-nudge flex h-5 w-5 items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
              >
                <FolderPlus className="h-3 w-3" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={() => openAddBookmark(folder.id)}
                aria-label={`${t.addBookmarkHere}: ${folder.title}`}
                title={t.addBookmarkHere}
                className="ecs-btn-anim ecs-plus-spin flex h-5 w-5 items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
              >
                <Plus className="h-3 w-3" strokeWidth={2.4} />
              </button>
              <button
                type="button"
                onClick={() => startRename(folder)}
                aria-label={`${t.renameFolder}: ${folder.title}`}
                title={t.renameFolder}
                className="ecs-btn-anim ecs-icon-pop flex h-5 w-5 items-center justify-center text-[#CFC6B4] hover:bg-[#1A1715] hover:text-[#F4ECDC]"
              >
                <Pencil className="h-2.5 w-2.5" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={() => onDeleteFolder(folder.id)}
                aria-label={`${t.deleteFolder}: ${folder.title}`}
                title={t.deleteFolder}
                className="ecs-btn-anim ecs-trash-wiggle flex h-5 w-5 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
              >
                <Trash2 className="h-3 w-3" strokeWidth={2.2} />
              </button>
            </div>
          )}
        </div>

        <div
          className={`ecs-folder-collapse ${isExpanded ? '' : 'pointer-events-none'}`}
          data-open={isExpanded ? 'true' : 'false'}
          aria-hidden={!isExpanded}
        >
          <div className="ecs-folder-collapse-inner relative">
            <span
              aria-hidden="true"
              style={{ left: `${14 + depth * 14}px` }}
              className="pointer-events-none absolute bottom-1 top-0 w-px bg-[rgba(244,236,220,0.1)]"
            />
            {isCreatingHere && renderInlineFolderForm(depth + 1)}
            {isAddingBmHere && renderInlineBookmarkForm(depth + 1)}
            {childFolders.map((sub) => renderFolderBranch(sub, depth + 1))}
            {childBookmarks.map((bm) => renderBookmarkRow(bm, depth + 1))}
            {!isCreatingHere &&
              !isAddingBmHere &&
              childFolders.length === 0 &&
              childBookmarks.length === 0 && (
                <div
                  style={{ paddingLeft: `${28 + depth * 14}px` }}
                  className="py-1 font-mono text-[10.5px] text-[#8C8478]"
                >
                  {t.emptyFolder}
                </div>
              )}
          </div>
        </div>
      </div>
    );
  };

  const rootFolders = folders.filter((f) => !f.parentId);
  const rootBookmarks = bookmarks.filter(
    (bm) => !bm.folderId && (!matchingBookmarkIds || matchingBookmarkIds.has(bm.id)),
  );
  const isRootDropOver = dropTargetId === null;
  const hasVisibleContent =
    rootFolders.some((f) => !visibleFolderIds || visibleFolderIds.has(f.id)) ||
    rootBookmarks.length > 0;

  const activeDropFolder = useMemo(
    () => (typeof dropTargetId === 'string' ? folders.find((f) => f.id === dropTargetId) ?? null : null),
    [dropTargetId, folders],
  );

  return (
    <div
      role="dialog"
      aria-label={t.bookmarkFolders}
      data-testid="bookmark-tree-popover"
      onMouseDown={(e) => e.stopPropagation()}
      onDragOver={(e) => {
        if (!canDropOnFolder(undefined, e.dataTransfer)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = dragItem ? 'move' : 'copy';
        setDropTargetId((prev) => (prev === undefined ? null : prev));
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDropTargetId(undefined);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        handleDrop(e, undefined);
      }}
      style={tabLayout === 'vertical' ? { left: `${verticalTabWidth + 6}px` } : undefined}
      className={`pixel-popover ecs-popover-enter fixed z-50 flex w-[384px] max-w-[calc(100vw-24px)] flex-col overflow-hidden text-[#F4ECDC] ${
        tabLayout === 'vertical'
          ? 'top-[56px] max-h-[calc(100vh-76px)]'
          : 'right-[88px] top-[90px] max-h-[calc(100vh-110px)]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[rgba(244,236,220,0.1)] px-3.5 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#8C8478]">
          <Folder className="h-3.5 w-3.5 text-[#FF3B2F]" strokeWidth={2.2} />
          <span>{t.foldersTitle}</span>
          <span className="font-bold tabular-nums text-[#F4ECDC]">{folders.length}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openCreateFolder(undefined)}
            data-testid="create-root-folder-btn"
            className="ecs-btn-anim ecs-folder-nudge pixel-btn-sm flex items-center gap-1 bg-[#F4ECDC] px-2 py-1 font-mono text-[10.5px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
          >
            <FolderPlus className="h-3 w-3" strokeWidth={2.3} />
            <span>{t.folderBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => openAddBookmark(undefined)}
            aria-label={t.addBookmark}
            title={t.addBookmark}
            className="ecs-btn-anim ecs-plus-spin pixel-btn-sm flex h-[24px] w-[24px] items-center justify-center border border-[#2A2522] bg-[#1A1715] text-[#F4ECDC] hover:border-[#B00203] hover:bg-[#B00203]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.3} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="ecs-btn-anim ecs-x-spin flex h-[24px] w-[24px] items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {/* Filter input */}
      <div className="border-b border-[rgba(244,236,220,0.08)] px-3 py-2">
        <div className="flex items-center gap-2 border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 focus-within:border-[#B00203]">
          <Search className="h-3.5 w-3.5 shrink-0 text-[#8C8478]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.filterFoldersPlaceholder}
            aria-label={t.filterFoldersPlaceholder}
            className="ecs-bare-input w-full bg-transparent font-mono text-[11.5px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478]"
          />
        </div>
      </div>

      {/* Recursive tree body */}
      <div
        data-testid="bookmark-tree-drop-root"
        onDragOver={(e) => {
          if (!canDropOnFolder(undefined, e.dataTransfer)) return;
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = dragItem ? 'move' : 'copy';
          // Only claim root when truly outside folder rows/branches (avoids nested drag flicker)
          const targetEl = e.target instanceof Element ? e.target : null;
          if (!targetEl || !targetEl.closest('[data-testid^="bookmark-folder-"]')) {
            setDropTargetId((prev) => (prev === null ? prev : null));
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const targetEl = e.target instanceof Element ? e.target : null;
          if (targetEl && targetEl.closest('[data-testid^="bookmark-folder-"]')) return;
          handleDrop(e, undefined);
        }}
        className={`pixel-scroll min-h-[220px] flex-1 overflow-y-auto p-1.5 ${
          isRootDropOver ? 'bg-[rgb(79,18,32)]/20 outline-1 outline-dashed outline-[#F2C811] -outline-offset-1' : ''
        }`}
      >
        {creatingFolderParentId === null && renderInlineFolderForm(0)}
        {addingBookmarkFolderId === null && renderInlineBookmarkForm(0)}

        {rootFolders.map((folder) => renderFolderBranch(folder, 0))}

        {rootBookmarks.length > 0 && (
          <div className={rootFolders.length > 0 ? 'mt-2 border-t border-[rgba(244,236,220,0.08)] pt-1.5' : ''}>
            <div className="px-2 pb-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#8C8478]">
              {t.unsorted}
            </div>
            {rootBookmarks.map((bm) => renderBookmarkRow(bm, 0))}
          </div>
        )}

        {!hasVisibleContent && creatingFolderParentId === undefined && addingBookmarkFolderId === undefined && (
          <div className="px-3 py-8 text-center font-mono text-[11.5px] text-[#8C8478]">
            {t.noMatchingFolders}
          </div>
        )}
      </div>

      {/* Footer hint (fixed height — live drop target never causes layout shift) */}
      <div className="flex items-center justify-between gap-2 border-t border-[rgba(244,236,220,0.08)] px-3.5 py-2 font-mono text-[10px] text-[#8C8478]">
        <span
          className={`min-w-0 truncate ${
            dropTargetId !== undefined ? 'font-bold text-[#F2C811]' : ''
          }`}
        >
          {activeDropFolder
            ? t.dropIntoFolder(activeDropFolder.title)
            : isRootDropOver
              ? t.dropIntoRoot
              : t.dragToOrganize}
        </span>
        <span className="shrink-0 tabular-nums text-[#CFC6B4]">{t.savedCount(bookmarks.length)}</span>
      </div>
    </div>
  );
}
