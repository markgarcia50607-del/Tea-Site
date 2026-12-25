import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ExternalLink,
  Film,
  FolderPlus,
  ImagePlus,
  Layers,
  Link2,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import {
  VideoComment,
  VideoEntry,
  VideoGroup,
  VideoGroupCategory,
  WrappedPersona,
} from '../types';
import { sounds } from '../utils/audio';
import { processAndDownscaleImage } from '../utils/imageCompressor';
import {
  getVideoThumbnailFallback,
  parseVideoLink,
} from '../utils/videoLinks';
import {
  addVideoComment,
  deleteVideoComment,
  deleteVideoEntry,
  deleteVideoGroup,
  saveVideoEntry,
  saveVideoGroup,
  subscribeToVideoComments,
} from '../firebase';

interface VideosForTingProps {
  groups: VideoGroup[];
  entries: VideoEntry[];
  initialGroupId?: string | null;
  initialOpenCreateGroup?: boolean;
  onBack: () => void;
}

const CATEGORY_META: Record<
  VideoGroupCategory,
  { label: string; badgeClass: string; icon: string }
> = {
  series: {
    label: 'SERIES',
    badgeClass: 'bg-rose-600 text-white border-rose-950',
    icon: '🎬',
  },
  single: {
    label: 'VIDEO',
    badgeClass: 'bg-purple-600 text-white border-purple-950',
    icon: '🎞️',
  },
  edit: {
    label: 'EDIT',
    badgeClass: 'bg-amber-500 text-white border-amber-950',
    icon: '✨',
  },
  surprise: {
    label: 'SURPRISE',
    badgeClass: 'bg-pink-600 text-white border-pink-950',
    icon: '🎁',
  },
};

const MAX_THUMBNAIL_LENGTH = 740000;

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface PosterFrameProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

const PosterFrame: React.FC<PosterFrameProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel = '🎬',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full bg-linear-to-br from-rose-950 via-pink-900 to-purple-950 flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <span className="text-4xl mb-2">{fallbackLabel}</span>
        <span className="font-pixel text-[10px] text-pink-200 line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full bg-linear-to-b from-slate-950 via-rose-950 to-slate-950 flex items-center justify-center overflow-hidden ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
};

export const VideosForTing: React.FC<VideosForTingProps> = ({
  groups,
  entries,
  initialGroupId = null,
  initialOpenCreateGroup = false,
  onBack,
}) => {
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(initialGroupId);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | VideoGroupCategory>('all');

  // Group modal state
  const [groupModalOpen, setGroupModalOpen] = useState<boolean>(initialOpenCreateGroup);
  const [editingGroup, setEditingGroup] = useState<VideoGroup | null>(null);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupSubtitle, setGroupSubtitle] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [groupCategory, setGroupCategory] = useState<VideoGroupCategory>('series');
  const [groupThumb, setGroupThumb] = useState('');
  const [groupError, setGroupError] = useState<string | null>(null);
  const [groupSaving, setGroupSaving] = useState(false);
  const [thumbProcessing, setThumbProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Video link modal state
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VideoEntry | null>(null);
  const [videoGroupId, setVideoGroupId] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoEpisode, setVideoEpisode] = useState('');
  const [videoNotes, setVideoNotes] = useState('');
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoSaving, setVideoSaving] = useState(false);

  // Inline delete confirmation states
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);
  const [confirmDeleteVideoId, setConfirmDeleteVideoId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Per-video comments state (synced live from Firestore)
  const [commentsByVideo, setCommentsByVideo] = useState<Record<string, VideoComment[]>>({});
  const [commentAuthor, setCommentAuthor] = useState<WrappedPersona>(() => {
    const saved = localStorage.getItem('pixel_romance_video_comment_author');
    return saved === 'tea' ? 'tea' : 'bony';
  });
  const [commentText, setCommentText] = useState('');
  const [commentPosting, setCommentPosting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<string | null>(null);

  useEffect(() => {
    const unsubComments = subscribeToVideoComments((grouped) => {
      setCommentsByVideo(grouped);
    });
    return () => unsubComments();
  }, []);

  useEffect(() => {
    setSelectedGroupId(initialGroupId);
  }, [initialGroupId]);

  useEffect(() => {
    if (initialOpenCreateGroup) {
      openCreateGroupModal();
    }
  }, [initialOpenCreateGroup]);

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  useEffect(() => {
    setCommentError(null);
    setConfirmDeleteCommentId(null);
  }, [activeVideoId]);

  const entriesByGroup = useMemo(() => {
    const map: Record<string, VideoEntry[]> = {};
    for (const e of entries) {
      if (!map[e.groupId]) map[e.groupId] = [];
      map[e.groupId].push(e);
    }
    return map;
  }, [entries]);

  const filteredGroups = useMemo(() => {
    if (categoryFilter === 'all') return groups;
    return groups.filter((g) => g.category === categoryFilter);
  }, [groups, categoryFilter]);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  const selectedGroupEntries = useMemo(() => {
    if (!selectedGroup) return [];
    return entriesByGroup[selectedGroup.id] || [];
  }, [selectedGroup, entriesByGroup]);

  // Keep active video synced with the currently open group
  useEffect(() => {
    if (!selectedGroup) {
      setActiveVideoId(null);
      return;
    }
    const list = entriesByGroup[selectedGroup.id] || [];
    if (list.length === 0) {
      setActiveVideoId(null);
    } else if (!activeVideoId || !list.some((v) => v.id === activeVideoId)) {
      setActiveVideoId(list[0].id);
    }
  }, [selectedGroup, entriesByGroup, activeVideoId]);

  const activeVideoIndex = useMemo(
    () => selectedGroupEntries.findIndex((v) => v.id === activeVideoId),
    [selectedGroupEntries, activeVideoId]
  );

  const activeVideo =
    activeVideoIndex >= 0 ? selectedGroupEntries[activeVideoIndex] : null;
  const activeParsed = activeVideo ? parseVideoLink(activeVideo.url) : null;
  const activeVideoComments = activeVideo ? commentsByVideo[activeVideo.id] || [] : [];

  const liveVideoPreview = useMemo(() => parseVideoLink(videoUrl), [videoUrl]);

  const openCreateGroupModal = () => {
    sounds.playBlip(700);
    setEditingGroup(null);
    setGroupTitle('');
    setGroupSubtitle('');
    setGroupDescription('');
    setGroupCategory('series');
    setGroupThumb('');
    setGroupError(null);
    setGroupModalOpen(true);
  };

  const openEditGroupModal = (group: VideoGroup) => {
    sounds.playBlip(680);
    setEditingGroup(group);
    setGroupTitle(group.title);
    setGroupSubtitle(group.subtitle || '');
    setGroupDescription(group.description || '');
    setGroupCategory(group.category);
    setGroupThumb(group.thumbnailUrl || '');
    setGroupError(null);
    setGroupModalOpen(true);
  };

  const handleThumbFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGroupError(null);
    setThumbProcessing(true);

    try {
      let res = await processAndDownscaleImage(file, 720, 1080, 0.8);
      if (res.dataUrl.length > MAX_THUMBNAIL_LENGTH) {
        res = await processAndDownscaleImage(file, 540, 810, 0.6);
      }
      if (res.dataUrl.length > MAX_THUMBNAIL_LENGTH) {
        res = await processAndDownscaleImage(file, 420, 630, 0.5);
      }
      if (res.dataUrl.length > MAX_THUMBNAIL_LENGTH) {
        setGroupError('That image is still too large. Please pick a smaller image or paste a URL.');
      } else {
        setGroupThumb(res.dataUrl);
      }
    } catch {
      setGroupError('Could not read that image file. Please try another picture.');
    } finally {
      setThumbProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = groupTitle.trim();
    if (!cleanTitle) {
      setGroupError('Please enter a title for the video or series.');
      return;
    }

    const cleanThumb = groupThumb.trim();
    if (cleanThumb.length > MAX_THUMBNAIL_LENGTH) {
      setGroupError('Thumbnail data is too large. Please upload a smaller picture or use an image URL.');
      return;
    }

    setGroupSaving(true);
    setGroupError(null);

    const payload: VideoGroup = {
      id: editingGroup ? editingGroup.id : generateId('vg'),
      title: cleanTitle.slice(0, 160),
      subtitle: groupSubtitle.trim().slice(0, 160) || undefined,
      description: groupDescription.trim().slice(0, 1000) || undefined,
      thumbnailUrl: cleanThumb || undefined,
      category: groupCategory,
      sortOrder: editingGroup?.sortOrder ?? groups.length,
      isDeleted: false,
      isPreset: editingGroup?.isPreset,
      createdAt: editingGroup ? editingGroup.createdAt : Date.now(),
      updatedAt: Date.now(),
    };

    try {
      await saveVideoGroup(payload);
      sounds.playVictory();
      setGroupModalOpen(false);
      setSelectedGroupId(payload.id);
      setStatusNotice(editingGroup ? 'Updated video group!' : 'New video group added!');
    } catch {
      setGroupError('Could not save right now. Please check your connection and try again.');
    } finally {
      setGroupSaving(false);
    }
  };

  const handleDeleteGroup = async (group: VideoGroup) => {
    try {
      await deleteVideoGroup(group);
      // Clean up child links belonging to a deleted non-preset group
      if (!group.isPreset) {
        const children = entriesByGroup[group.id] || [];
        await Promise.all(children.map((v) => deleteVideoEntry(v.id)));
      }
      sounds.playBlip(420);
      setConfirmDeleteGroupId(null);
      if (selectedGroupId === group.id) {
        setSelectedGroupId(null);
      }
      setStatusNotice(`Removed "${group.title}".`);
    } catch {
      setStatusNotice('Could not remove that group right now.');
    }
  };

  const openCreateVideoModal = (targetGroupId?: string) => {
    sounds.playBlip(720);
    setEditingVideo(null);
    const defaultGid = targetGroupId || selectedGroupId || groups[0]?.id || '';
    setVideoGroupId(defaultGid);
    const existingList = entriesByGroup[defaultGid] || [];
    setVideoEpisode(
      groups.find((g) => g.id === defaultGid)?.category === 'series'
        ? String(existingList.length + 1)
        : ''
    );
    setVideoTitle('');
    setVideoUrl('');
    setVideoNotes('');
    setVideoError(null);
    setVideoModalOpen(true);
  };

  const openEditVideoModal = (entry: VideoEntry) => {
    sounds.playBlip(680);
    setEditingVideo(entry);
    setVideoGroupId(entry.groupId);
    setVideoTitle(entry.title);
    setVideoUrl(entry.url);
    setVideoEpisode(
      typeof entry.episodeNumber === 'number' ? String(entry.episodeNumber) : ''
    );
    setVideoNotes(entry.notes || '');
    setVideoError(null);
    setVideoModalOpen(true);
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = videoTitle.trim();
    if (!videoGroupId) {
      setVideoError('Please choose a video group or series first.');
      return;
    }
    if (!cleanTitle) {
      setVideoError('Please give this video or episode a title.');
      return;
    }
    const parsed = parseVideoLink(videoUrl);
    if (!parsed) {
      setVideoError('Please paste a valid YouTube (youtube.com / youtu.be) or Bilibili (bilibili.com / b23.tv) link.');
      return;
    }

    let episodeNum: number | undefined;
    if (videoEpisode.trim() !== '') {
      const n = Number(videoEpisode.trim());
      if (Number.isNaN(n) || n < 0 || n > 9999) {
        setVideoError('Episode / part number must be between 0 and 9999.');
        return;
      }
      episodeNum = Math.round(n);
    }

    setVideoSaving(true);
    setVideoError(null);

    const payload: VideoEntry = {
      id: editingVideo ? editingVideo.id : generateId('vid'),
      groupId: videoGroupId,
      title: cleanTitle.slice(0, 200),
      platform: parsed.platform,
      url: parsed.safeUrl.slice(0, 1000),
      episodeNumber: episodeNum,
      notes: videoNotes.trim().slice(0, 800) || undefined,
      isDeleted: false,
      isPreset: editingVideo?.isPreset,
      createdAt: editingVideo ? editingVideo.createdAt : Date.now(),
      updatedAt: Date.now(),
    };

    try {
      await saveVideoEntry(payload);
      sounds.playVictory();
      setVideoModalOpen(false);
      setSelectedGroupId(payload.groupId);
      setActiveVideoId(payload.id);
      setStatusNotice(editingVideo ? 'Updated video link!' : 'Added video link!');
    } catch {
      setVideoError('Could not save that video link. Please try again.');
    } finally {
      setVideoSaving(false);
    }
  };

  const handleDeleteVideo = async (entry: VideoEntry) => {
    try {
      await deleteVideoEntry(entry);
      sounds.playBlip(420);
      setConfirmDeleteVideoId(null);
      if (activeVideoId === entry.id) {
        setActiveVideoId(null);
      }
      setStatusNotice(`Removed "${entry.title}".`);
    } catch {
      setStatusNotice('Could not remove that video right now.');
    }
  };

  const handleSelectCommentAuthor = (persona: WrappedPersona) => {
    sounds.playBlip(680);
    setCommentAuthor(persona);
    localStorage.setItem('pixel_romance_video_comment_author', persona);
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVideo) return;
    const cleanText = commentText.trim();
    if (!cleanText) return;

    setCommentPosting(true);
    setCommentError(null);

    const newComment: VideoComment = {
      id: generateId('vc'),
      videoId: activeVideo.id,
      author: commentAuthor,
      text: cleanText.slice(0, 1000),
      createdAt: Date.now(),
    };

    try {
      await addVideoComment(newComment);
      setCommentText('');
      sounds.playBlip(780);
    } catch {
      setCommentError('Could not post your comment right now. Please try again.');
    } finally {
      setCommentPosting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteVideoComment(commentId);
      setConfirmDeleteCommentId(null);
      sounds.playBlip(420);
    } catch {
      setCommentError('Could not delete that comment right now.');
    }
  };

  const formatCommentTime = (ts: number) => {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const totalVideosCount = entries.length;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-in fade-in">
      {/* Top Bar */}
      <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              id="videos-back-btn"
              onClick={() => {
                sounds.playBlip(600);
                if (selectedGroup) {
                  setSelectedGroupId(null);
                } else {
                  onBack();
                }
              }}
              className="px-3 py-2 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-[11px] rounded-xl border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{selectedGroup ? 'All Videos' : 'Hub'}</span>
            </button>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-pixel text-[9px] bg-rose-600 text-white px-2 py-0.5 rounded border border-rose-950">
                  FOR 婷
                </span>
                <span className="font-pixel text-[10px] text-pink-700">
                  {groups.length} {groups.length === 1 ? 'COLLECTION' : 'COLLECTIONS'} · {totalVideosCount}{' '}
                  {totalVideosCount === 1 ? 'LINK' : 'LINKS'}
                </span>
              </div>
              <h1 className="font-pixel text-lg sm:text-2xl text-pink-950 font-bold mt-1">
                VIDEOS MADE FOR 婷
              </h1>
              <p className="text-xs sm:text-sm text-pink-800 mt-0.5">
                Short dramas, edits, and surprises — grouped with YouTube & Bilibili links synced for both of us.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {groups.length > 0 && (
              <button
                id="videos-add-link-header-btn"
                onClick={() => openCreateVideoModal()}
                className="px-3.5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-pixel text-[11px] rounded-xl border-3 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>+ Add Video Link</span>
              </button>
            )}
            <button
              id="videos-add-group-btn"
              onClick={openCreateGroupModal}
              className="px-3.5 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-[11px] rounded-xl border-3 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>+ New Group</span>
            </button>
          </div>
        </div>

        {statusNotice && (
          <div className="mt-4 bg-emerald-100 border-2 border-emerald-700 text-emerald-950 rounded-xl px-3.5 py-2 text-xs font-pixel flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            <span>{statusNotice}</span>
          </div>
        )}
      </div>

      {/* Selected Series / Group Detail View */}
      {selectedGroup ? (
        <div className="space-y-6">
          {/* Group Header & Details Card */}
          <div className="bg-white/95 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-5 sm:p-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Poster */}
              <div className="w-full max-w-[240px] mx-auto md:mx-0 aspect-[3/5] rounded-2xl border-4 border-pink-950 overflow-hidden pixel-shadow shrink-0">
                <PosterFrame
                  src={selectedGroup.thumbnailUrl}
                  alt={selectedGroup.title}
                  fallbackLabel={CATEGORY_META[selectedGroup.category].icon}
                />
              </div>

              {/* Info & Actions */}
              <div className="flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <span
                      className={`font-pixel text-[9px] px-2 py-0.5 rounded border ${CATEGORY_META[selectedGroup.category].badgeClass}`}
                    >
                      {CATEGORY_META[selectedGroup.category].icon}{' '}
                      {CATEGORY_META[selectedGroup.category].label}
                    </span>
                    <span className="font-pixel text-[9px] bg-pink-100 text-pink-900 px-2 py-0.5 rounded border border-pink-700 flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      {selectedGroupEntries.length}{' '}
                      {selectedGroupEntries.length === 1 ? 'VIDEO' : 'VIDEOS'}
                    </span>
                  </div>

                  <h2 className="font-pixel text-lg sm:text-2xl text-pink-950 font-bold">
                    {selectedGroup.title}
                  </h2>
                  {selectedGroup.subtitle && (
                    <p className="text-sm sm:text-base font-bold text-rose-700 mt-1">
                      {selectedGroup.subtitle}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-pink-900/90 leading-relaxed mt-3">
                    {selectedGroup.description ||
                      'A collection of videos made with love for 婷. Add YouTube or Bilibili links below to watch them together anytime.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t-2 border-dashed border-pink-200">
                  <button
                    id="group-add-video-btn"
                    onClick={() => openCreateVideoModal(selectedGroup.id)}
                    className="px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-xs rounded-xl border-3 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add YouTube / Bilibili Link</span>
                  </button>

                  <button
                    id="group-edit-btn"
                    onClick={() => openEditGroupModal(selectedGroup)}
                    className="px-3.5 py-2.5 bg-amber-100 hover:bg-amber-200 text-amber-950 font-pixel text-[11px] rounded-xl border-2 border-amber-800 pixel-shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Group</span>
                  </button>

                  {confirmDeleteGroupId === selectedGroup.id ? (
                    <div className="flex items-center gap-1.5 bg-rose-100 border-2 border-rose-700 rounded-xl px-2.5 py-1.5">
                      <span className="font-pixel text-[10px] text-rose-950">Remove?</span>
                      <button
                        onClick={() => handleDeleteGroup(selectedGroup)}
                        className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white font-pixel text-[9px] rounded cursor-pointer"
                      >
                        Yes
                      </button>
                      <button
                        onClick={() => setConfirmDeleteGroupId(null)}
                        className="px-2 py-1 bg-white border border-rose-300 text-rose-900 font-pixel text-[9px] rounded cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      id="group-delete-btn"
                      onClick={() => setConfirmDeleteGroupId(selectedGroup.id)}
                      className="px-3 py-2.5 bg-white hover:bg-rose-50 text-rose-800 font-pixel text-[11px] rounded-xl border-2 border-rose-300 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Theater Player + Episode List */}
          {selectedGroupEntries.length > 0 ? (
            <div className="space-y-5">
              {/* Theater Player */}
              {activeVideo && activeParsed && (
                <div className="bg-slate-950 border-4 border-pink-900 rounded-2xl pixel-shadow-lg overflow-hidden">
                  <div className="px-4 py-3 bg-pink-950 border-b-2 border-pink-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-pixel text-[9px] px-2 py-0.5 rounded border shrink-0 ${
                          activeParsed.platform === 'youtube'
                            ? 'bg-red-600 text-white border-red-900'
                            : 'bg-sky-500 text-white border-sky-900'
                        }`}
                      >
                        {activeParsed.label.toUpperCase()}
                      </span>
                      {typeof activeVideo.episodeNumber === 'number' && (
                        <span className="font-pixel text-[10px] text-amber-300 shrink-0">
                          EP {activeVideo.episodeNumber}
                        </span>
                      )}
                      <h3 className="font-pixel text-xs sm:text-sm text-white truncate">
                        {activeVideo.title}
                      </h3>
                    </div>

                    <a
                      href={activeParsed.safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white font-pixel text-[10px] rounded-lg border border-white/25 flex items-center gap-1.5 shrink-0"
                    >
                      <span>Open on {activeParsed.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {/* Responsive Video Area (centered 9:16 for YouTube Shorts, 16:9 otherwise) */}
                  {activeParsed.embedUrl ? (
                    /\/shorts\//i.test(activeVideo.url) ? (
                      <div className="w-full bg-linear-to-b from-slate-950 via-rose-950/60 to-slate-950 py-4 px-3 flex justify-center">
                        <div className="relative w-full max-w-[360px] aspect-[9/16] rounded-xl overflow-hidden border-2 border-pink-400/30 shadow-2xl bg-black">
                          <iframe
                            key={activeVideo.id}
                            src={activeParsed.embedUrl}
                            title={activeVideo.title}
                            className="absolute inset-0 w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            referrerPolicy="strict-origin-when-cross-origin"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="relative w-full aspect-video bg-black">
                        <iframe
                          key={activeVideo.id}
                          src={activeParsed.embedUrl}
                          title={activeVideo.title}
                          className="absolute inset-0 w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                        />
                      </div>
                    )
                  ) : (
                    <div className="w-full aspect-video bg-linear-to-br from-slate-900 via-sky-950 to-slate-900 flex flex-col items-center justify-center p-6 text-center">
                      <Tv className="w-12 h-12 text-sky-300 mb-3" />
                      <p className="font-pixel text-sm text-white mb-2">
                        Ready to watch on {activeParsed.label}!
                      </p>
                      <p className="text-xs text-sky-200 max-w-md mb-5">
                        This shortlink can&apos;t be embedded directly, so tap below to open it right on {activeParsed.label}.
                      </p>
                      <a
                        href={activeParsed.safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-3 bg-sky-500 hover:bg-sky-600 text-white font-pixel text-xs rounded-xl border-2 border-white/30 flex items-center gap-2"
                      >
                        <span>Watch on {activeParsed.label}</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  )}

                  {/* Player Footer Controls */}
                  <div className="px-4 py-3 bg-slate-900 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-pink-100/90 flex-1 min-w-[200px]">
                      {activeVideo.notes ? (
                        <p className="italic">&ldquo;{activeVideo.notes}&rdquo;</p>
                      ) : (
                        <p className="text-pink-200/70">
                          Watching from <span className="font-bold text-white">{selectedGroup.title}</span>
                          {activeParsed.platform === 'bilibili' &&
                            ' · If Bilibili asks to verify, use "Open on Bilibili" above.'}
                        </p>
                      )}
                    </div>

                    {selectedGroupEntries.length > 1 && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            if (activeVideoIndex > 0) {
                              sounds.playBlip(620);
                              setActiveVideoId(selectedGroupEntries[activeVideoIndex - 1].id);
                            }
                          }}
                          disabled={activeVideoIndex <= 0}
                          className="px-3 py-1.5 bg-pink-800 hover:bg-pink-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-pixel text-[10px] rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Prev</span>
                        </button>
                        <span className="font-pixel text-[10px] text-pink-200">
                          {activeVideoIndex + 1} / {selectedGroupEntries.length}
                        </span>
                        <button
                          onClick={() => {
                            if (activeVideoIndex < selectedGroupEntries.length - 1) {
                              sounds.playBlip(660);
                              setActiveVideoId(selectedGroupEntries[activeVideoIndex + 1].id);
                            }
                          }}
                          disabled={activeVideoIndex >= selectedGroupEntries.length - 1}
                          className="px-3 py-1.5 bg-pink-800 hover:bg-pink-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-pixel text-[10px] rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <span>Next</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Per-Video Comments Card */}
              {activeVideo && (
                <div className="bg-white/95 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <MessageCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold truncate">
                        COMMENTS
                        {typeof activeVideo.episodeNumber === 'number'
                          ? ` · EP ${activeVideo.episodeNumber}`
                          : ''}
                        {' '}({activeVideoComments.length})
                      </h3>
                    </div>

                    {/* Persona Toggle */}
                    <div className="inline-flex items-center bg-pink-100 border-2 border-pink-900 rounded-xl p-0.5 shrink-0">
                      <button
                        type="button"
                        id="video-comment-author-bony"
                        onClick={() => handleSelectCommentAuthor('bony')}
                        className={`px-2.5 py-1 rounded-lg font-pixel text-[10px] transition-colors cursor-pointer ${
                          commentAuthor === 'bony'
                            ? 'bg-purple-600 text-white'
                            : 'text-pink-900 hover:bg-pink-200'
                        }`}
                      >
                        🦆 bony
                      </button>
                      <button
                        type="button"
                        id="video-comment-author-tea"
                        onClick={() => handleSelectCommentAuthor('tea')}
                        className={`px-2.5 py-1 rounded-lg font-pixel text-[10px] transition-colors cursor-pointer ${
                          commentAuthor === 'tea'
                            ? 'bg-rose-500 text-white'
                            : 'text-pink-900 hover:bg-pink-200'
                        }`}
                      >
                        🌸 Tea
                      </button>
                    </div>
                  </div>

                  {/* Comments List */}
                  {activeVideoComments.length > 0 ? (
                    <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                      {activeVideoComments.map((c) => {
                        const isTea = c.author === 'tea';
                        return (
                          <div
                            key={c.id}
                            className={`rounded-xl border-2 p-3 flex items-start gap-2.5 ${
                              isTea
                                ? 'bg-rose-50 border-rose-300'
                                : 'bg-purple-50 border-purple-300'
                            }`}
                          >
                            <div
                              className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm shrink-0 ${
                                isTea
                                  ? 'bg-rose-200 border-rose-800'
                                  : 'bg-purple-200 border-purple-800'
                              }`}
                            >
                              {isTea ? '🌸' : '🦆'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-pixel text-[10px] text-pink-950 font-bold">
                                    {isTea ? 'Tea (婷)' : 'bony'}
                                  </span>
                                  <span className="text-[10px] text-pink-700/80">
                                    {formatCommentTime(c.createdAt)}
                                  </span>
                                </div>

                                {confirmDeleteCommentId === c.id ? (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(c.id)}
                                      className="px-1.5 py-0.5 bg-rose-600 text-white font-pixel text-[9px] rounded cursor-pointer"
                                    >
                                      Del
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteCommentId(null)}
                                      className="px-1.5 py-0.5 bg-white border border-pink-300 text-pink-900 font-pixel text-[9px] rounded cursor-pointer"
                                    >
                                      No
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteCommentId(c.id)}
                                    title="Delete comment"
                                    className="text-pink-400 hover:text-rose-600 p-0.5 cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <p className="text-xs sm:text-sm text-pink-950 mt-1 whitespace-pre-wrap break-words">
                                {c.text}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="bg-pink-50 border-2 border-dashed border-pink-300 rounded-xl px-4 py-4 text-center text-xs text-pink-800">
                      No comments on <span className="font-bold">{activeVideo.title}</span> yet — leave the first reaction below!
                    </div>
                  )}

                  {/* Comment Composer */}
                  <form onSubmit={handlePostComment} className="space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="video-comment-input"
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        maxLength={1000}
                        placeholder={`Comment as ${commentAuthor === 'tea' ? 'Tea (婷)' : 'bony'} on this video...`}
                        className="flex-1 px-3.5 py-2.5 bg-pink-50 border-2 border-pink-900 rounded-xl text-xs sm:text-sm text-pink-950 placeholder:text-pink-500 focus:outline-none focus:ring-2 focus:ring-rose-400"
                      />
                      <button
                        id="video-comment-submit-btn"
                        type="submit"
                        disabled={commentPosting || !commentText.trim()}
                        className="px-4 py-2.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-pixel text-[11px] rounded-xl border-3 border-pink-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{commentPosting ? 'Posting...' : 'Post'}</span>
                      </button>
                    </div>
                    {commentError && (
                      <p className="text-xs text-rose-700 font-medium">{commentError}</p>
                    )}
                  </form>
                </div>
              )}

              {/* Grouped Episodes / Video List */}
              <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-5">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold flex items-center gap-2">
                    <Clapperboard className="w-4 h-4 text-rose-600" />
                    <span>
                      EPISODES & LINKS ({selectedGroupEntries.length})
                    </span>
                  </h3>
                  <button
                    onClick={() => openCreateVideoModal(selectedGroup.id)}
                    className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-[10px] rounded-lg border-2 border-pink-950 cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Link</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {selectedGroupEntries.map((vid, idx) => {
                    const isPlaying = activeVideoId === vid.id;
                    const parsed = parseVideoLink(vid.url);
                    const ytThumb = getVideoThumbnailFallback(vid.url, vid.platform);
                    const epLabel =
                      typeof vid.episodeNumber === 'number'
                        ? `EP ${vid.episodeNumber}`
                        : `#${idx + 1}`;

                    return (
                      <div
                        key={vid.id}
                        className={`rounded-xl border-3 p-3 flex flex-col sm:flex-row sm:items-center gap-3 transition-all ${
                          isPlaying
                            ? 'bg-rose-100 border-rose-700 pixel-shadow-sm'
                            : 'bg-white border-pink-900/30 hover:border-pink-700'
                        }`}
                      >
                        {/* Mini Thumbnail */}
                        <button
                          onClick={() => {
                            sounds.playBlip(720);
                            setActiveVideoId(vid.id);
                          }}
                          className="w-full sm:w-28 aspect-video rounded-lg border-2 border-pink-950 overflow-hidden bg-slate-900 relative shrink-0 cursor-pointer group"
                        >
                          {ytThumb ? (
                            <img
                              src={ytThumb}
                              alt={vid.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-linear-to-br from-sky-800 to-pink-900 flex items-center justify-center">
                              <span className="font-pixel text-[10px] text-white">
                                {vid.platform === 'bilibili' ? 'BILI' : 'YT'}
                              </span>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/15 transition-colors">
                            <span className="w-8 h-8 rounded-full bg-white/90 text-pink-950 flex items-center justify-center shadow">
                              <Play className="w-4 h-4 fill-pink-950 ml-0.5" />
                            </span>
                          </div>
                        </button>

                        {/* Metadata */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap mb-1">
                            <span className="font-pixel text-[9px] bg-pink-200 text-pink-950 px-1.5 py-0.5 rounded border border-pink-800">
                              {epLabel}
                            </span>
                            <span
                              className={`font-pixel text-[9px] px-1.5 py-0.5 rounded border ${
                                vid.platform === 'youtube'
                                  ? 'bg-red-600 text-white border-red-900'
                                  : 'bg-sky-500 text-white border-sky-900'
                              }`}
                            >
                              {vid.platform === 'youtube' ? 'YOUTUBE' : 'BILIBILI'}
                            </span>
                            {(commentsByVideo[vid.id]?.length || 0) > 0 && (
                              <span className="font-pixel text-[9px] bg-white text-rose-700 px-1.5 py-0.5 rounded border border-rose-300 inline-flex items-center gap-1">
                                <MessageCircle className="w-2.5 h-2.5" />
                                {commentsByVideo[vid.id].length}
                              </span>
                            )}
                            {isPlaying && (
                              <span className="font-pixel text-[9px] text-rose-700">
                                NOW SELECTED
                              </span>
                            )}
                          </div>
                          <h4 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold truncate">
                            {vid.title}
                          </h4>
                          {vid.notes && (
                            <p className="text-[11px] text-pink-800 line-clamp-1 mt-0.5">
                              {vid.notes}
                            </p>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => {
                              sounds.playBlip(740);
                              setActiveVideoId(vid.id);
                            }}
                            className="px-2.5 py-1.5 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-[10px] rounded-lg border-2 border-pink-950 cursor-pointer flex items-center gap-1"
                          >
                            <Play className="w-3 h-3 fill-white" />
                            <span>Watch</span>
                          </button>

                          {parsed && (
                            <a
                              href={parsed.safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Open on ${parsed.label}`}
                              className="p-1.5 bg-sky-100 hover:bg-sky-200 text-sky-900 border-2 border-sky-800 rounded-lg"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}

                          <button
                            onClick={() => openEditVideoModal(vid)}
                            title="Edit video link"
                            className="p-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border-2 border-amber-800 rounded-lg cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteVideoId === vid.id ? (
                            <div className="flex items-center gap-1 bg-rose-100 border border-rose-700 rounded-lg px-1.5 py-1">
                              <button
                                onClick={() => handleDeleteVideo(vid)}
                                className="px-1.5 py-0.5 bg-rose-600 text-white font-pixel text-[9px] rounded cursor-pointer"
                              >
                                Del
                              </button>
                              <button
                                onClick={() => setConfirmDeleteVideoId(null)}
                                className="px-1.5 py-0.5 bg-white text-rose-900 font-pixel text-[9px] rounded cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteVideoId(vid.id)}
                              title="Remove video link"
                              className="p-1.5 bg-white hover:bg-rose-50 text-rose-700 border-2 border-rose-300 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white/90 border-4 border-dashed border-pink-400 rounded-2xl p-8 text-center">
              <div className="text-4xl mb-3">🎬</div>
              <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold mb-1">
                No videos linked in this group yet
              </h3>
              <p className="text-xs sm:text-sm text-pink-800 max-w-md mx-auto mb-5">
                Paste your first YouTube or Bilibili link for{' '}
                <span className="font-bold">{selectedGroup.title}</span> — you can keep adding Episode 2, 3, and beyond anytime.
              </p>
              <button
                onClick={() => openCreateVideoModal(selectedGroup.id)}
                className="px-5 py-3 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-xs rounded-xl border-3 border-pink-950 pixel-button inline-flex items-center gap-2 cursor-pointer"
              >
                <Link2 className="w-4 h-4" />
                <span>Add First YouTube / Bilibili Link</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Groups Gallery Grid View */
        <div className="space-y-5">
          {/* Category Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All (${groups.length})` },
                {
                  id: 'series',
                  label: `Series (${groups.filter((g) => g.category === 'series').length})`,
                },
                {
                  id: 'single',
                  label: `Single (${groups.filter((g) => g.category === 'single').length})`,
                },
                {
                  id: 'edit',
                  label: `Edits (${groups.filter((g) => g.category === 'edit').length})`,
                },
                {
                  id: 'surprise',
                  label: `Surprises (${groups.filter((g) => g.category === 'surprise').length})`,
                },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  sounds.playBlip(640);
                  setCategoryFilter(cat.id);
                }}
                className={`px-3 py-1.5 rounded-xl border-2 font-pixel text-[10px] transition-colors cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-rose-500 text-white border-pink-950 pixel-shadow-sm'
                    : 'bg-white text-pink-950 border-pink-900/40 hover:bg-pink-100'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* 3-Column Poster Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGroups.map((group) => {
              const count = (entriesByGroup[group.id] || []).length;
              const meta = CATEGORY_META[group.category];
              return (
                <button
                  key={group.id}
                  id={`video-group-card-${group.id}`}
                  onClick={() => {
                    sounds.playBlip(740);
                    setSelectedGroupId(group.id);
                  }}
                  className="bg-white border-4 border-pink-900 rounded-2xl pixel-shadow-lg overflow-hidden text-left flex flex-col group hover:-translate-y-1 transition-all duration-200 cursor-pointer"
                >
                  <div className="relative w-full aspect-[3/5] border-b-4 border-pink-900 overflow-hidden">
                    <PosterFrame
                      src={group.thumbnailUrl}
                      alt={group.title}
                      fallbackLabel={meta.icon}
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span
                        className={`font-pixel text-[9px] px-2 py-0.5 rounded border shadow-sm ${meta.badgeClass}`}
                      >
                        {meta.icon} {meta.label}
                      </span>
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      <span className="font-pixel text-[9px] bg-pink-950/85 text-pink-50 px-2 py-0.5 rounded border border-pink-300/40">
                        {count} {count === 1 ? 'EP' : 'EPS'}
                      </span>
                    </div>
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity px-3.5 py-2 bg-rose-500 text-white font-pixel text-[10px] rounded-xl border-2 border-white flex items-center gap-1.5 shadow-lg">
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>OPEN GROUP</span>
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-pixel text-sm text-pink-950 font-bold line-clamp-1">
                        {group.title}
                      </h3>
                      {group.subtitle && (
                        <p className="text-xs font-bold text-rose-700 line-clamp-1 mt-0.5">
                          {group.subtitle}
                        </p>
                      )}
                      <p className="text-[11px] text-pink-800/90 line-clamp-2 mt-1.5 leading-relaxed">
                        {group.description || 'Tap to view or add YouTube & Bilibili links.'}
                      </p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t-2 border-dashed border-pink-200 flex items-center justify-between text-[10px] font-pixel text-pink-800">
                      <span>
                        {count > 0 ? `${count} linked video${count === 1 ? '' : 's'}` : 'Ready for links'}
                      </span>
                      <span className="text-rose-600">Open →</span>
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Add New Video Group Card */}
            <button
              id="video-gallery-add-slot"
              onClick={openCreateGroupModal}
              className="bg-pink-50/80 hover:bg-pink-100 border-4 border-dashed border-pink-400 hover:border-rose-500 rounded-2xl min-h-[360px] flex flex-col items-center justify-center p-6 text-center transition-all cursor-pointer group"
            >
              <div className="w-16 h-16 rounded-2xl bg-white border-3 border-pink-900 flex items-center justify-center mb-3 pixel-shadow-sm group-hover:scale-110 transition-transform">
                <Film className="w-8 h-8 text-rose-500" />
              </div>
              <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold mb-1">
                + ADD VIDEO OR SERIES
              </h3>
              <p className="text-xs text-pink-800 max-w-[210px]">
                Upload a new thumbnail and group multiple YouTube or Bilibili videos together.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Video Group Modal */}
      {groupModalOpen && (
        <div className="fixed inset-0 z-50 bg-pink-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-pixel text-base text-pink-950 font-bold">
                {editingGroup ? 'EDIT VIDEO GROUP' : 'NEW VIDEO / SERIES'}
              </h2>
              <button
                onClick={() => setGroupModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-pink-200 text-pink-950 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGroup} className="space-y-4">
              <div>
                <label className="block font-pixel text-[10px] text-pink-900 mb-1">
                  TITLE *
                </label>
                <input
                  type="text"
                  value={groupTitle}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  maxLength={160}
                  placeholder="e.g. Love Before Sunrise"
                  className="w-full px-3 py-2 bg-white border-2 border-pink-900 rounded-xl text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-rose-400"
                />
              </div>

              <div>
                <label className="block font-pixel text-[10px] text-pink-900 mb-1">
                  SUBTITLE / CHINESE TITLE (OPTIONAL)
                </label>
                <input
                  type="text"
                  value={groupSubtitle}
                  onChange={(e) => setGroupSubtitle(e.target.value)}
                  maxLength={160}
                  placeholder="e.g. 天亮之前娶她！"
                  className="w-full px-3 py-2 bg-white border-2 border-pink-900 rounded-xl text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-rose-400"
                />
              </div>

              <div>
                <label className="block font-pixel text-[10px] text-pink-900 mb-1">
                  TYPE
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['series', 'single', 'edit', 'surprise'] as VideoGroupCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGroupCategory(cat)}
                      className={`py-2 px-2 rounded-xl border-2 font-pixel text-[9px] cursor-pointer ${
                        groupCategory === cat
                          ? 'bg-rose-500 text-white border-pink-950'
                          : 'bg-white text-pink-950 border-pink-900/30 hover:bg-pink-100'
                      }`}
                    >
                      {CATEGORY_META[cat].icon} {CATEGORY_META[cat].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-pixel text-[10px] text-pink-900 mb-1">
                  DESCRIPTION (OPTIONAL)
                </label>
                <textarea
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  maxLength={1000}
                  rows={2}
                  placeholder="Short note about this video or drama series..."
                  className="w-full px-3 py-2 bg-white border-2 border-pink-900 rounded-xl text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-rose-400 resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="block font-pixel text-[10px] text-pink-900">
                  THUMBNAIL / POSTER
                </label>
                <div className="flex flex-col sm:flex-row gap-3 items-start">
                  <div className="w-24 aspect-[3/5] rounded-xl border-3 border-pink-950 overflow-hidden shrink-0">
                    <PosterFrame
                      src={groupThumb}
                      alt={groupTitle || 'Preview'}
                      fallbackLabel={CATEGORY_META[groupCategory].icon}
                    />
                  </div>
                  <div className="flex-1 space-y-2 w-full">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleThumbFileChange}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={thumbProcessing}
                        className="px-3 py-2 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-[10px] rounded-xl border-2 border-pink-900 cursor-pointer flex items-center gap-1.5"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>{thumbProcessing ? 'Processing...' : 'Upload Image'}</span>
                      </button>
                      {groupThumb && (
                        <button
                          type="button"
                          onClick={() => setGroupThumb('')}
                          className="px-3 py-2 bg-white hover:bg-rose-50 text-rose-800 font-pixel text-[10px] rounded-xl border-2 border-rose-300 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={groupThumb.startsWith('data:') ? '' : groupThumb}
                      onChange={(e) => setGroupThumb(e.target.value)}
                      placeholder="Or paste an image URL..."
                      className="w-full px-3 py-2 bg-white border-2 border-pink-900/50 rounded-xl text-xs text-pink-950 focus:outline-none focus:ring-2 focus:ring-rose-400"
                    />
                  </div>
                </div>
              </div>

              {groupError && (
                <div className="bg-rose-100 border-2 border-rose-700 text-rose-950 text-xs rounded-xl px-3 py-2 font-medium">
                  {groupError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGroupModalOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-pink-100 text-pink-950 font-pixel text-[11px] rounded-xl border-2 border-pink-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={groupSaving || thumbProcessing}
                  className="px-5 py-2 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white font-pixel text-[11px] rounded-xl border-3 border-pink-950 pixel-button cursor-pointer"
                >
                  {groupSaving ? 'Saving...' : editingGroup ? 'Save Changes' : 'Create Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Video Link Modal */}
      {videoModalOpen && (
        <div className="fixed inset-0 z-50 bg-pink-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-pixel text-base text-pink-950 font-bold">
                {editingVideo ? 'EDIT VIDEO LINK' : 'ADD YOUTUBE / BILIBILI LINK'}
              </h2>
              <button
                onClick={() => setVideoModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-pink-200 text-pink-950 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVideo} className="space-y-4">
              <div>
                <label className="block font-pixel text-[10px] text-pink-900 mb-1">
                  VIDEO GROUP / SERIES *
                </label>
                <select
                  value={videoGroupId}
                  onChange={(e) => setVideoGroupId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border-2 border-pink-900 rounded-xl text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-rose-400"
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                      {g.subtitle ? ` (${g.subtitle})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block font-pixel text-[10px] text-pink-900 mb-1">
                    VIDEO / EPISODE TITLE *
                  </label>
                  <input
                    type="text"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    maxLength={200}
                    placeholder="e.g. Episode 1 — The Rainy Night"
                    className="w-full px-3 py-2 bg-white border-2 border-pink-900 rounded-xl text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                </div>
                <div>
                  <label className="block font-pixel text-[10px] text-pink-900 mb-1">
                    PART / EP #
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={videoEpisode}
                    onChange={(e) => setVideoEpisode(e.target.value)}
                    placeholder="1"
                    className="w-full px-3 py-2 bg-white border-2 border-pink-900 rounded-xl text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-pixel text-[10px] text-pink-900">
                    YOUTUBE OR BILIBILI URL *
                  </label>
                  {liveVideoPreview && (
                    <span
                      className={`font-pixel text-[9px] px-2 py-0.5 rounded border ${
                        liveVideoPreview.platform === 'youtube'
                          ? 'bg-red-600 text-white border-red-900'
                          : 'bg-sky-500 text-white border-sky-900'
                      }`}
                    >
                      ✓ {liveVideoPreview.label} detected
                    </span>
                  )}
                </div>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  maxLength={1000}
                  placeholder="https://www.youtube.com/watch?v=... or https://www.bilibili.com/video/BV..."
                  className="w-full px-3 py-2 bg-white border-2 border-pink-900 rounded-xl text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-rose-400"
                />
              </div>

              <div>
                <label className="block font-pixel text-[10px] text-pink-900 mb-1">
                  NOTE FOR 婷 (OPTIONAL)
                </label>
                <textarea
                  value={videoNotes}
                  onChange={(e) => setVideoNotes(e.target.value)}
                  maxLength={800}
                  rows={2}
                  placeholder="A cute message or behind-the-scenes note..."
                  className="w-full px-3 py-2 bg-white border-2 border-pink-900 rounded-xl text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-rose-400 resize-none"
                />
              </div>

              {videoError && (
                <div className="bg-rose-100 border-2 border-rose-700 text-rose-950 text-xs rounded-xl px-3 py-2 font-medium">
                  {videoError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVideoModalOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-pink-100 text-pink-950 font-pixel text-[11px] rounded-xl border-2 border-pink-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={videoSaving}
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-pixel text-[11px] rounded-xl border-3 border-pink-950 pixel-button cursor-pointer"
                >
                  {videoSaving ? 'Saving...' : editingVideo ? 'Save Link' : 'Add Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
