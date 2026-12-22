export type BookmarkStatus = 0 | 1 | 2 | 3 | 4 | 5;

export type BookmarkSortId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export const BOOKMARK_STATUS_LABELS: Record<Exclude<BookmarkStatus, 0>, string> = {
  1: "Смотрю",
  2: "В планах",
  3: "Просмотрено",
  4: "Отложено",
  5: "Брошено",
};

export const BOOKMARK_TAB_TO_STATUS: Record<string, Exclude<BookmarkStatus, 0>> = {
  watching: 1,
  plan: 2,
  completed: 3,
  hold_on: 4,
  dropped: 5,
};

export interface NamedEntity {
  id: number;
  name: string;
}

export interface Release {
  id: number;
  title_ru: string;
  title_original: string;
  title_alt?: string;
  image?: string;
  poster?: string;
  description?: string;
  year?: string;
  genres?: string;
  country?: string;
  director?: string;
  author?: string;
  studio?: string;
  source?: string;
  duration?: number;
  season?: number;
  broadcast?: number;
  grade?: number;
  rating?: number;
  status?: NamedEntity | null;
  status_id?: number;
  category?: NamedEntity | null;
  episodes_released?: number | null;
  episodes_total?: number | null;
  age_rating?: number;
  is_adult?: boolean;
  is_favorite?: boolean;
  is_viewed?: boolean;
  is_play_disabled?: boolean;
  is_view_blocked?: boolean;
  profile_list_status?: BookmarkStatus;
  your_vote?: number | null;
  vote_1_count?: number;
  vote_2_count?: number;
  vote_3_count?: number;
  vote_4_count?: number;
  vote_5_count?: number;
  vote_count?: number;
  comment_count?: number;
  comments_count?: number;
  favorites_count?: number;
  watching_count?: number;
  plan_count?: number;
  completed_count?: number;
  hold_on_count?: number;
  dropped_count?: number;
  last_view_episode?: Episode | null;
  last_view_episode_name?: string;
  last_view_episode_type_name?: string;
  last_view_timestamp?: number;
  related_releases?: Release[];
  recommended_releases?: Release[];
  screenshot_images?: string[];
  note?: string;
  aired_on_date?: number;
  last_update_date?: number;
}

export interface InterestingItem {
  id: number;
  title: string;
  description?: string;
  image?: string;
  type: number;
  action?: string;
}

export interface DubType {
  id: number;
  name: string;
  episodes_count: number;
  view_count?: number;
  icon?: string | null;
  workers?: string | null;
  is_sub?: boolean;
}

export interface EpisodeSource {
  id: number;
  name: string;
  episodes_count: number;
  type?: DubType;
}

export interface Episode {
  release_id?: number;
  releaseId?: number;
  source_id?: number;
  sourceId?: number;
  position: number;
  name?: string;
  url?: string;
  iframe?: boolean;
  is_filler?: boolean;
  is_watched?: boolean;
  playback_position?: number;
  playback_duration?: number;
  added_date?: number;
  source?: EpisodeSource;
  release?: Release;
}

export interface ProfileGenre {
  name: string;
  percentage: number;
}

export interface ProfileWatchDynamics {
  id: number;
  day: number;
  count: number;
  timestamp: number;
}

export interface Profile {
  id: number;
  login: string;
  avatar?: string;
  status?: string;
  rating_score?: number;
  watching_count?: number;
  plan_count?: number;
  completed_count?: number;
  hold_on_count?: number;
  dropped_count?: number;
  favorite_count?: number;
  watched_episode_count?: number;
  watched_time?: number;
  preferred_genres?: ProfileGenre[];
  preferred_audiences?: ProfileGenre[];
  preferred_themes?: ProfileGenre[];
  watch_dynamics?: ProfileWatchDynamics[];
  history?: Release[];
  is_verified?: boolean;
  is_sponsor?: boolean;
}

export interface ProfileToken {
  id: number;
  token: string;
}

export interface ReleaseComment {
  id: number;
  profile?: {
    id: number;
    login: string;
    avatar?: string;
    is_verified?: boolean;
    is_sponsor?: boolean;
  };
  message: string;
  timestamp: number;
  vote?: number;
  vote_count?: number;
  likes_count?: number;
  is_spoiler?: boolean;
  is_edited?: boolean;
  is_deleted?: boolean;
  is_reply?: boolean;
  reply_count?: number;
  can_like?: boolean;
  posted_at_episode?: number | null;
}

export interface DiscoverHubResponse {
  code: number;
  interesting: InterestingItem[];
  recommendations: Release[];
  watching: Release[];
}

export interface ScheduleResponse {
  code: number;
  monday: Release[];
  tuesday: Release[];
  wednesday: Release[];
  thursday: Release[];
  friday: Release[];
  saturday: Release[];
  sunday: Release[];
}

export type StreamQuality = "2160p" | "1080p" | "720p" | "480p" | "360p" | "Default";

export interface ResolvedStream {
  mode: "hls" | "mp4" | "iframe";
  provider: string;
  iframeUrl: string;
  referer?: string;
  qualities: Record<string, string>;
  directQualities: Record<string, string>;
  downloadQualities?: Record<string, string>;
}

export interface LocalHistoryEntry {
  releaseId: number;
  title: string;
  image?: string;
  sourceId: number;
  typeId: number;
  position: number;
  episodeName?: string;
  typeName?: string;
  updatedAt: number;
}
