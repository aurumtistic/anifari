import type { BookmarkStatus, Release } from "./types";

export type FilterCategoryKey = "adult" | "movies" | "ova" | "specials" | "announces";

export interface ContentFilterPrefs {
  hideDonghua: boolean;
  hiddenCategories: FilterCategoryKey[];
  hiddenGenres: string[];
  hiddenListStatuses: Exclude<BookmarkStatus, 0>[];
}

export const DEFAULT_CONTENT_FILTERS: ContentFilterPrefs = {
  hideDonghua: false,
  hiddenCategories: [],
  hiddenGenres: [],
  hiddenListStatuses: [],
};

export const FILTER_CATEGORY_KEYS: FilterCategoryKey[] = [
  "adult",
  "movies",
  "ova",
  "specials",
  "announces",
];

export const COMMON_FILTER_GENRES: { id: string; ru: string; en: string; match: string }[] = [
  { id: "ecchi", ru: "Этти", en: "Ecchi", match: "этти" },
  { id: "harem", ru: "Гарем", en: "Harem", match: "гарем" },
  { id: "horror", ru: "Ужасы", en: "Horror", match: "ужасы" },
  { id: "mecha", ru: "Меха", en: "Mecha", match: "меха" },
  { id: "sports", ru: "Спорт", en: "Sports", match: "спорт" },
  { id: "isekai", ru: "Исекай", en: "Isekai", match: "исекай" },
  { id: "romance", ru: "Романтика", en: "Romance", match: "романтика" },
  { id: "comedy", ru: "Комедия", en: "Comedy", match: "комедия" },
  { id: "drama", ru: "Драма", en: "Drama", match: "драма" },
  { id: "fantasy", ru: "Фэнтези", en: "Fantasy", match: "фэнтези" },
  { id: "music", ru: "Музыкальный", en: "Music", match: "музыкальный" },
  { id: "slice", ru: "Повседневность", en: "Slice of Life", match: "повседневность" },
  { id: "shoujo", ru: "Сёдзё", en: "Shoujo", match: "сёдзё" },
  { id: "shounen", ru: "Сёнен", en: "Shounen", match: "сёнен" },
];

export function isDonghua(release: Pick<Release, "country" | "genres" | "category">): boolean {
  const country = (release.country || "").toLowerCase();
  if (country.includes("китай") || country.includes("china")) {
    return true;
  }
  const genres = (release.genres || "").toLowerCase();
  if (genres.includes("дунхуа") || genres.includes("donghua")) {
    return true;
  }
  const category = (release.category?.name || "").toLowerCase();
  if (category.includes("дунхуа") || category.includes("donghua")) {
    return true;
  }
  return false;
}

function matchesCategory(release: Release, key: FilterCategoryKey): boolean {
  const catName = (release.category?.name || "").toLowerCase();
  const statusName = (release.status?.name || "").toLowerCase();
  const genres = (release.genres || "").toLowerCase();

  switch (key) {
    case "adult":
      return (
        Boolean(release.is_adult) ||
        release.age_rating === 5 ||
        genres.includes("этти") ||
        genres.includes("хентай")
      );
    case "movies":
      return catName.includes("фильм") || catName.includes("movie");
    case "ova":
      return catName.includes("ova") || catName.includes("ona");
    case "specials":
      return catName.includes("спешл") || catName.includes("special");
    case "announces":
      return (
        release.status_id === 3 ||
        release.status?.id === 3 ||
        statusName.includes("анонс") ||
        catName.includes("анонс")
      );
  }
}

export function shouldHideRelease(release: Release, filters: ContentFilterPrefs): boolean {
  if (filters.hideDonghua && isDonghua(release)) {
    return true;
  }

  if (
    filters.hiddenCategories.length > 0 &&
    filters.hiddenCategories.some((cat) => matchesCategory(release, cat))
  ) {
    return true;
  }

  if (filters.hiddenGenres.length > 0) {
    const genres = (release.genres || "").toLowerCase();
    if (genres && filters.hiddenGenres.some((g) => genres.includes(g.toLowerCase()))) {
      return true;
    }
  }

  if (
    filters.hiddenListStatuses.length > 0 &&
    release.profile_list_status &&
    filters.hiddenListStatuses.includes(release.profile_list_status)
  ) {
    return true;
  }

  return false;
}

export function filterReleases(releases: Release[], filters: ContentFilterPrefs): Release[] {
  if (
    !filters.hideDonghua &&
    filters.hiddenCategories.length === 0 &&
    filters.hiddenGenres.length === 0 &&
    filters.hiddenListStatuses.length === 0
  ) {
    return releases;
  }
  return releases.filter((r) => !shouldHideRelease(r, filters));
}

export function hasActiveContentFilters(filters: ContentFilterPrefs): boolean {
  return (
    filters.hideDonghua ||
    filters.hiddenCategories.length > 0 ||
    filters.hiddenGenres.length > 0 ||
    filters.hiddenListStatuses.length > 0
  );
}

export function appendFilterQueryParams(
  params: URLSearchParams,
  filters: ContentFilterPrefs
): void {
  if (filters.hideDonghua) {
    params.set("hide_donghua", "1");
  }
  if (filters.hiddenListStatuses.length > 0) {
    params.set("exclude_lists", filters.hiddenListStatuses.join(","));
  }
}
