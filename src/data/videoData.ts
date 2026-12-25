import { VideoEntry, VideoGroup } from '../types';

export const PRESET_VIDEO_GROUPS: VideoGroup[] = [
  {
    id: 'group-love-before-sunrise',
    title: 'Love Before Sunrise',
    subtitle: '天亮之前娶她！ · Marry Her Before Sunrise',
    description:
      'A short drama series made especially for 婷. Episodes from YouTube and Bilibili will be grouped right here as each chapter releases!',
    thumbnailUrl: '/assets/aistudio/Love_Before_Sunrise_3c7c3bca.png',
    category: 'series',
    sortOrder: 0,
    isPreset: true,
    createdAt: 1735084800000,
  },
];

export const PRESET_VIDEO_ENTRIES: VideoEntry[] = [
  {
    id: 'vid-lbs-ep01',
    groupId: 'group-love-before-sunrise',
    title: 'Episode 01 The Talking Dog voiced',
    platform: 'youtube',
    url: 'https://www.youtube.com/shorts/0k4slyQrL4Q',
    episodeNumber: 1,
    isPreset: true,
    createdAt: 1735084801000,
  },
  {
    id: 'vid-lbs-ep02',
    groupId: 'group-love-before-sunrise',
    title: 'Episode 02 voiced',
    platform: 'youtube',
    url: 'https://www.youtube.com/shorts/Wqg2BSHTphQ',
    episodeNumber: 2,
    isPreset: true,
    createdAt: 1735084802000,
  },
  {
    id: 'vid-lbs-ep03',
    groupId: 'group-love-before-sunrise',
    title: 'Episode 03 voiced',
    platform: 'youtube',
    url: 'https://www.youtube.com/shorts/hokODG1exzo',
    episodeNumber: 3,
    isPreset: true,
    createdAt: 1735084803000,
  },
  {
    id: 'vid-lbs-ep04',
    groupId: 'group-love-before-sunrise',
    title: 'Episode 04 voiced',
    platform: 'youtube',
    url: 'https://www.youtube.com/shorts/mMcf18r0oCw',
    episodeNumber: 4,
    isPreset: true,
    createdAt: 1735084804000,
  },
  {
    id: 'vid-lbs-ep05',
    groupId: 'group-love-before-sunrise',
    title: 'Episode 05 voiced',
    platform: 'youtube',
    url: 'https://www.youtube.com/shorts/stP1_CW5AWY',
    episodeNumber: 5,
    isPreset: true,
    createdAt: 1735084805000,
  },
];
