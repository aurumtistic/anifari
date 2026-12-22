import type { BookmarkStatus } from "./types";

export type Locale = "ru" | "en";

const RU = {
  // Navigation
  "nav.home": "Главная",
  "nav.explore": "Обзор",
  "nav.bookmarks": "Закладки",
  "nav.options": "Опции",
  "nav.profile": "Профиль",
  "nav.skip": "Перейти к содержимому",
  "nav.search_placeholder": "Поиск аниме...",
  "nav.search_clear": "Очистить поиск",
  "nav.search_label": "Поиск",

  // Home
  "home.title": "Anifari",
  "home.watching": "Сейчас смотрят",
  "home.collection": "Подборка",
  "home.random": "Случайное",
  "home.random_loading": "Подбор...",
  "home.open_title": "Открыть тайтл",
  "home.load_more": "Загрузить ещё",
  "home.loading": "Загрузка...",
  "home.retry": "Повторить запрос",
  "home.empty": "По выбранному фильтру ничего не найдено.",
  "home.filter_fresh": "Свежие",
  "home.filter_ongoing": "Онгоинги",
  "home.filter_rating": "По рейтингу",
  "home.filter_popular": "Популярные",
  "home.filter_completed": "Завершённые",
  "home.view_grid": "Карточки",
  "home.view_list": "Список",
  "home.slide": "Слайд",
  "home.prev_slide": "Предыдущий баннер",
  "home.next_slide": "Следующий баннер",

  // Explore / Search
  "search.heading": "Обзор",
  "search.tab_search": "Поиск",
  "search.tab_schedule": "Расписание",
  "search.tab_filters": "Фильтры",
  "search.input_label": "Название аниме",
  "search.placeholder": "Например: Наруто, Фрирен, Атака титанов",
  "search.submit": "Найти",
  "search.clear": "Очистить",
  "search.min_chars": "Введите минимум 2 символа, чтобы найти аниме в базе Anixart.",
  "search.not_found": "Ничего не найдено.",
  "search.sort": "Сортировка",
  "search.status": "Статус",
  "search.year_from": "Год от",
  "search.genres": "Жанры",
  "search.apply": "Применить",
  "search.reset": "Сбросить",
  "search.any": "Любой",

  // Statuses
  "status.0": "Не в списке",
  "status.1": "Смотрю",
  "status.2": "В планах",
  "status.3": "Просмотрено",
  "status.4": "Отложено",
  "status.5": "Брошено",
  "status.favorites": "Избранное",
  "status.history": "История",
  "status.soon": "скоро",

  // Bookmarks
  "bookmarks.total": "всего",
  "bookmarks.sort_added": "По добавлению",
  "bookmarks.sort_year": "По году",
  "bookmarks.sort_alpha": "По алфавиту",
  "bookmarks.sort_rating": "По рейтингу",
  "bookmarks.filter": "Фильтр",
  "bookmarks.filter_announce": "Анонсы",
  "bookmarks.filter_all": "Все",
  "bookmarks.filter_no_announce": "Без анонсов",
  "bookmarks.filter_only_announce": "Только анонсы",
  "bookmarks.random_list": "Случайное аниме из этого списка",
  "bookmarks.guest_title": "Войдите в аккаунт Anixart",
  "bookmarks.guest_desc":
    "После входа сюда подтянутся ваши списки «Смотрю», «В планах», «Просмотрено», избранное и облачная история. Без входа доступна только локальная история.",
  "bookmarks.guest_cta": "Перейти ко входу",
  "bookmarks.local_history": "Локальная история",
  "bookmarks.empty_history":
    "История пока пуста. Откройте любой тайтл и запустите серию.",
  "bookmarks.empty_tab":
    "В этом списке пока нет релизов. Откройте карточку аниме и выберите нужный статус.",
  "bookmarks.search_in": "Поиск в",
  "bookmarks.search_active": "Поиск по запросу:",
  "bookmarks.remove": "Удалить",

  // Release page
  "release.watch": "Смотреть",
  "release.continue": "Продолжить",
  "release.ep_short": "эп.",
  "release.min": "мин",
  "release.votes": "оценок",
  "release.favorite": "В избранное",
  "release.favorited": "В избранном",
  "release.rate": "Оценить",
  "release.comments": "Комментарии",
  "release.more": "Ещё",
  "release.collapse": "Свернуть",
  "release.in_lists": "В списках у людей",
  "release.details": "Подробности",
  "release.country": "Страна",
  "release.season": "Сезон",
  "release.episodes": "Эпизоды",
  "release.exit_status": "Выход",
  "release.studio": "Студия",
  "release.author": "Автор",
  "release.director": "Режиссёр",
  "release.source": "Источник",
  "release.genres": "Жанры",
  "release.related": "Связанное",
  "release.recommended": "Похожее",
  "release.watch_online": "Смотреть онлайн",
  "release.dub": "Озвучка или субтитры",
  "release.player_source": "Источник плеера",
  "release.sort_first": "Сначала первые",
  "release.sort_new": "Сначала новые",
  "release.episodes_count": "Серии",
  "release.comments_popular": "Популярные",
  "release.comments_new": "Новые",
  "release.comments_load": "Показать комментарии",
  "release.comments_empty": "Комментариев пока нет.",
  "release.spoiler": "Спойлер (нажмите, чтобы открыть)",
  "release.show_replies": "Показать ответы",
  "release.hide_replies": "Скрыть ответы",
  "release.no_episodes": "Для этого релиза пока нет доступных серий.",
  "release.open_poster": "Открыть постер",
  "release.filler": "Филлер",
  "release.watched_badge": "Просмотрена",
  "release.episode_range": "Диапазон серий",
  "release.lightbox_title": "Просмотр изображения",
  "release.lightbox_close": "Закрыть",
  "release.lightbox_prev": "Предыдущее изображение",
  "release.lightbox_next": "Следующее изображение",

  // Player
  "player.watched": "Просмотрено",
  "player.download": "Скачать",
  "player.download_mp4": "Скачать MP4",
  "player.download_hls_only": "Только HLS",
  "player.download_hls_hint": "Этот источник отдаёт только поток HLS, прямое скачивание MP4 недоступно.",
  "player.download_started": "Скачивание началось",

  // Profile
  "profile.title": "Профиль",
  "profile.logout": "Выйти",
  "profile.stats": "Статистика",
  "profile.genres": "Жанры",
  "profile.audience": "Аудитория",
  "profile.themes": "Тематика",
  "profile.watched_episodes": "Просмотрено серий",
  "profile.watched_time": "Время просмотра",
  "profile.dynamics": "Динамика просмотра серий",
  "profile.history": "История просмотра",
  "profile.show_all_history": "Показать всю историю",
  "profile.open_options": "Настройки",
  "profile.login_title": "Вход в Anixart",
  "profile.login_note": "Токен хранится в защищённой HttpOnly cookie только на вашем сервере.",
  "profile.tab_password": "Логин и пароль",
  "profile.tab_qr": "По QR-коду",
  "profile.login_field": "Логин или email",
  "profile.password_field": "Пароль",
  "profile.sign_in": "Войти в Anixart",
  "profile.signing_in": "Вход...",
  "profile.refresh_qr": "Обновить QR-код",

  // Options
  "options.title": "Опции",
  "options.appearance": "Внешний вид",
  "options.view_mode": "Вид списков",
  "options.theme": "Тема оформления",
  "options.theme_dark": "Тёмная",
  "options.theme_oled": "OLED",
  "options.theme_light": "Светлая",
  "options.language": "Язык интерфейса",
  "options.player": "Плеер",
  "options.default_quality": "Качество по умолчанию",
  "options.auto_next": "Автопереход к следующей серии",
  "options.auto_next_desc": "Автоматически запускать следующую серию по окончании",
  "options.proxy": "Проксировать видео через сервер",
  "options.proxy_desc": "Рекомендуется для iPhone Safari (обходит CORS и привязку IP Kodik)",
  "options.bookmarks_section": "Закладки",
  "options.auto_status": "Автоматически менять статус",
  "options.auto_status_desc": "Начал серию -> «Смотрю», последняя -> «Просмотрено»",
  "options.reset_sorts": "Сбросить сортировку вкладок",
  "options.sorts_reset_done": "Сортировка сброшена",
  "options.open_profile": "Открыть профиль",
  "options.sign_in_prompt": "Войти в аккаунт Anixart",
  "options.pwa_title": "Установка на экран iPhone",
  "options.pwa_step1": "Откройте адрес вашего сервера в Safari по HTTPS.",
  "options.pwa_step2": "Нажмите кнопку «Поделиться» в нижней панели Safari.",
  "options.pwa_step3": "Выберите пункт «На экран „Домой“» и подтвердите.",
  "options.filters_section": "Фильтрация контента",
  "options.filters_desc": "Применяется на главной и в обзоре. В закладках ваши тайтлы остаются видны.",
  "options.hide_donghua": "Скрыть дунхуа",
  "options.hide_donghua_desc": "Полностью убирает китайские тайтлы (страна «Китай» и жанр «дунхуа»)",
  "options.hidden_categories": "Скрыть категории",
  "options.cat_adult": "18+ / Этти",
  "options.cat_movies": "Фильмы",
  "options.cat_ova": "OVA / ONA",
  "options.cat_specials": "Спешлы",
  "options.cat_announces": "Анонсы",
  "options.hidden_genres": "Скрыть жанры",
  "options.hidden_lists": "Скрыть из моих закладок",
  "options.hidden_lists_desc": "Убирает из каталога и подборок аниме с выбранными статусами",
  "options.reset_filters": "Сбросить фильтры контента",
  "options.filters_reset_done": "Фильтры сброшены",
} as const;

export type TranslationKey = keyof typeof RU;

const EN: Record<TranslationKey, string> = {
  "nav.home": "Home",
  "nav.explore": "Explore",
  "nav.bookmarks": "Bookmarks",
  "nav.options": "Options",
  "nav.profile": "Profile",
  "nav.skip": "Skip to content",
  "nav.search_placeholder": "Search anime...",
  "nav.search_clear": "Clear search",
  "nav.search_label": "Search",

  "home.title": "Anifari",
  "home.watching": "Watching now",
  "home.collection": "Collection",
  "home.random": "Random",
  "home.random_loading": "Picking...",
  "home.open_title": "Open title",
  "home.load_more": "Load more",
  "home.loading": "Loading...",
  "home.retry": "Retry",
  "home.empty": "Nothing found for this filter.",
  "home.filter_fresh": "Fresh",
  "home.filter_ongoing": "Ongoing",
  "home.filter_rating": "Top rated",
  "home.filter_popular": "Popular",
  "home.filter_completed": "Completed",
  "home.view_grid": "Grid",
  "home.view_list": "List",
  "home.slide": "Slide",
  "home.prev_slide": "Previous slide",
  "home.next_slide": "Next slide",

  "search.heading": "Explore",
  "search.tab_search": "Search",
  "search.tab_schedule": "Schedule",
  "search.tab_filters": "Filters",
  "search.input_label": "Anime title",
  "search.placeholder": "For example: Naruto, Frieren, Attack on Titan",
  "search.submit": "Search",
  "search.clear": "Clear",
  "search.min_chars": "Type at least 2 characters to search Anixart.",
  "search.not_found": "Nothing found.",
  "search.sort": "Sort",
  "search.status": "Status",
  "search.year_from": "Year from",
  "search.genres": "Genres",
  "search.apply": "Apply",
  "search.reset": "Reset",
  "search.any": "Any",

  "status.0": "Not listed",
  "status.1": "Watching",
  "status.2": "Planned",
  "status.3": "Completed",
  "status.4": "On hold",
  "status.5": "Dropped",
  "status.favorites": "Favorites",
  "status.history": "History",
  "status.soon": "soon",

  "bookmarks.total": "total",
  "bookmarks.sort_added": "Date added",
  "bookmarks.sort_year": "Year",
  "bookmarks.sort_alpha": "Alphabetical",
  "bookmarks.sort_rating": "Rating",
  "bookmarks.filter": "Filter",
  "bookmarks.filter_announce": "Announcements",
  "bookmarks.filter_all": "All",
  "bookmarks.filter_no_announce": "No announcements",
  "bookmarks.filter_only_announce": "Only announcements",
  "bookmarks.random_list": "Random anime from this list",
  "bookmarks.guest_title": "Sign in to Anixart",
  "bookmarks.guest_desc":
    "Sign in to sync Watching, Planned, Completed, Favorites, and cloud watch history. Local history is available without signing in.",
  "bookmarks.guest_cta": "Go to sign in",
  "bookmarks.local_history": "Local history",
  "bookmarks.empty_history":
    "History is empty. Open any title and play an episode.",
  "bookmarks.empty_tab":
    "This list is empty. Open an anime page and pick a status.",
  "bookmarks.search_in": "Search in",
  "bookmarks.search_active": "Search query:",
  "bookmarks.remove": "Remove",

  "release.watch": "Watch",
  "release.continue": "Continue",
  "release.ep_short": "ep.",
  "release.min": "min",
  "release.votes": "votes",
  "release.favorite": "Favorite",
  "release.favorited": "Favorited",
  "release.rate": "Rate",
  "release.comments": "Comments",
  "release.more": "More",
  "release.collapse": "Collapse",
  "release.in_lists": "In people's lists",
  "release.details": "Details",
  "release.country": "Country",
  "release.season": "Season",
  "release.episodes": "Episodes",
  "release.exit_status": "Status",
  "release.studio": "Studio",
  "release.author": "Author",
  "release.director": "Director",
  "release.source": "Source",
  "release.genres": "Genres",
  "release.related": "Related",
  "release.recommended": "Recommended",
  "release.watch_online": "Watch online",
  "release.dub": "Dub or subtitles",
  "release.player_source": "Player source",
  "release.sort_first": "Oldest first",
  "release.sort_new": "Newest first",
  "release.episodes_count": "Episodes",
  "release.comments_popular": "Popular",
  "release.comments_new": "Newest",
  "release.comments_load": "Load comments",
  "release.comments_empty": "No comments yet.",
  "release.spoiler": "Spoiler (tap to reveal)",
  "release.show_replies": "Show replies",
  "release.hide_replies": "Hide replies",
  "release.no_episodes": "No episodes available for this release yet.",
  "release.open_poster": "Open poster",
  "release.filler": "Filler",
  "release.watched_badge": "Watched",
  "release.episode_range": "Episode range",
  "release.lightbox_title": "Image viewer",
  "release.lightbox_close": "Close",
  "release.lightbox_prev": "Previous image",
  "release.lightbox_next": "Next image",

  "player.watched": "Watched",
  "player.download": "Download",
  "player.download_mp4": "Download MP4",
  "player.download_hls_only": "HLS only",
  "player.download_hls_hint": "This source provides an HLS stream only; direct MP4 download is unavailable.",
  "player.download_started": "Download started",

  "profile.title": "Profile",
  "profile.logout": "Sign out",
  "profile.stats": "Statistics",
  "profile.genres": "Genres",
  "profile.audience": "Audience",
  "profile.themes": "Themes",
  "profile.watched_episodes": "Episodes watched",
  "profile.watched_time": "Watch time",
  "profile.dynamics": "Watch activity",
  "profile.history": "Watch history",
  "profile.show_all_history": "Show full history",
  "profile.open_options": "Options",
  "profile.login_title": "Sign in to Anixart",
  "profile.login_note": "Your token is stored in an HttpOnly cookie on your server only.",
  "profile.tab_password": "Login & password",
  "profile.tab_qr": "QR code",
  "profile.login_field": "Login or email",
  "profile.password_field": "Password",
  "profile.sign_in": "Sign in",
  "profile.signing_in": "Signing in...",
  "profile.refresh_qr": "Refresh QR code",

  "options.title": "Options",
  "options.appearance": "Appearance",
  "options.view_mode": "List view",
  "options.theme": "Theme",
  "options.theme_dark": "Dark",
  "options.theme_oled": "OLED",
  "options.theme_light": "Light",
  "options.language": "Interface language",
  "options.player": "Player",
  "options.default_quality": "Default quality",
  "options.auto_next": "Auto-play next episode",
  "options.auto_next_desc": "Start the next episode automatically when current finishes",
  "options.proxy": "Proxy video through server",
  "options.proxy_desc": "Recommended for iPhone Safari (bypasses CORS and Kodik IP lock)",
  "options.bookmarks_section": "Bookmarks",
  "options.auto_status": "Auto-update list status",
  "options.auto_status_desc": "Start episode -> Watching, finish last -> Completed",
  "options.reset_sorts": "Reset tab sorting",
  "options.sorts_reset_done": "Sorting reset",
  "options.open_profile": "Open profile",
  "options.sign_in_prompt": "Sign in to Anixart",
  "options.pwa_title": "Add to iPhone Home Screen",
  "options.pwa_step1": "Open your server URL in Safari over HTTPS.",
  "options.pwa_step2": "Tap Share in the bottom Safari toolbar.",
  "options.pwa_step3": "Select Add to Home Screen and confirm.",
  "options.filters_section": "Content filtering",
  "options.filters_desc": "Applies to Home and Explore. Your Bookmarks stay visible.",
  "options.hide_donghua": "Hide donghua",
  "options.hide_donghua_desc": "Removes Chinese titles (country China and donghua tag)",
  "options.hidden_categories": "Hide categories",
  "options.cat_adult": "18+ / Ecchi",
  "options.cat_movies": "Movies",
  "options.cat_ova": "OVA / ONA",
  "options.cat_specials": "Specials",
  "options.cat_announces": "Announcements",
  "options.hidden_genres": "Hide genres",
  "options.hidden_lists": "Hide from my bookmarks",
  "options.hidden_lists_desc": "Hides titles with selected bookmark statuses from catalog",
  "options.reset_filters": "Reset content filters",
  "options.filters_reset_done": "Filters reset",
};

export function t(locale: Locale, key: TranslationKey): string {
  return locale === "en" ? EN[key] : RU[key];
}

export interface StatusMeta {
  status: Exclude<BookmarkStatus, 0>;
  label: string;
  colorVar: string;
  bgVar: string;
  badgeBgVar: string;
  badgeFgVar: string;
}

export function getStatusMeta(
  status: BookmarkStatus | undefined,
  locale: Locale
): StatusMeta | null {
  if (!status || status < 1 || status > 5) return null;
  switch (status) {
    case 1:
      return {
        status: 1,
        label: t(locale, "status.1"),
        colorVar: "var(--cat-watching)",
        bgVar: "var(--cat-watching-bg)",
        badgeBgVar: "var(--badge-watching-bg)",
        badgeFgVar: "var(--badge-watching-fg)",
      };
    case 2:
      return {
        status: 2,
        label: t(locale, "status.2"),
        colorVar: "var(--cat-plan)",
        bgVar: "var(--cat-plan-bg)",
        badgeBgVar: "var(--badge-plan-bg)",
        badgeFgVar: "var(--badge-plan-fg)",
      };
    case 3:
      return {
        status: 3,
        label: t(locale, "status.3"),
        colorVar: "var(--cat-completed)",
        bgVar: "var(--cat-completed-bg)",
        badgeBgVar: "var(--badge-completed-bg)",
        badgeFgVar: "var(--badge-completed-fg)",
      };
    case 4:
      return {
        status: 4,
        label: t(locale, "status.4"),
        colorVar: "var(--cat-hold)",
        bgVar: "var(--cat-hold-bg)",
        badgeBgVar: "var(--badge-hold-bg)",
        badgeFgVar: "var(--badge-hold-fg)",
      };
    case 5:
      return {
        status: 5,
        label: t(locale, "status.5"),
        colorVar: "var(--cat-dropped)",
        bgVar: "var(--cat-dropped-bg)",
        badgeBgVar: "var(--badge-dropped-bg)",
        badgeFgVar: "var(--badge-dropped-fg)",
      };
  }
}

export function formatAgeRating(code?: number): string | null {
  switch (code) {
    case 1:
      return "0+";
    case 2:
      return "6+";
    case 3:
      return "12+";
    case 4:
      return "16+";
    case 5:
      return "18+";
    default:
      return null;
  }
}

export function formatSeason(season?: number, locale: Locale = "ru"): string | null {
  switch (season) {
    case 1:
      return locale === "en" ? "Winter" : "Зима";
    case 2:
      return locale === "en" ? "Spring" : "Весна";
    case 3:
      return locale === "en" ? "Summer" : "Лето";
    case 4:
      return locale === "en" ? "Autumn" : "Осень";
    default:
      return null;
  }
}

export function formatBroadcastDay(
  broadcast?: number | null,
  locale: Locale = "ru",
  style: "short" | "full" = "short"
): string | null {
  if (!broadcast || broadcast < 1 || broadcast > 7) return null;
  const ruShort = ["", "по пн", "по вт", "по ср", "по чт", "по пт", "по сб", "по вс"];
  const ruFull = [
    "",
    "по понедельникам",
    "по вторникам",
    "по средам",
    "по четвергам",
    "по пятницам",
    "по субботам",
    "по воскресеньям",
  ];
  const enShort = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const enFull = [
    "",
    "Mondays",
    "Tuesdays",
    "Wednesdays",
    "Thursdays",
    "Fridays",
    "Saturdays",
    "Sundays",
  ];
  if (locale === "en") {
    return style === "full" ? enFull[broadcast] : enShort[broadcast];
  }
  return style === "full" ? ruFull[broadcast] : ruShort[broadcast];
}

export function formatCompactCount(count: number, locale: Locale = "ru"): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(".", locale === "ru" ? "," : ".")}${locale === "ru" ? " млн" : "M"}`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(".", locale === "ru" ? "," : ".")}${locale === "ru" ? " тыс." : "K"}`;
  }
  return String(count);
}

export function formatRelativeTime(timestampSeconds?: number, locale: Locale = "ru"): string {
  if (!timestampSeconds) return "";
  const date = new Date(timestampSeconds > 10_000_000_000 ? timestampSeconds : timestampSeconds * 1000);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const timeStr = date.toLocaleTimeString(locale === "ru" ? "ru-RU" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (isToday) {
    return locale === "ru" ? `сегодня в ${timeStr}` : `today at ${timeStr}`;
  }
  const dateStr = date.toLocaleDateString(locale === "ru" ? "ru-RU" : "en-US", {
    day: "numeric",
    month: "short",
  });
  return locale === "ru" ? `${dateStr} в ${timeStr}` : `${dateStr} at ${timeStr}`;
}

export function formatWatchDuration(minutes: number, locale: Locale = "ru"): string {
  if (!minutes || minutes <= 0) return locale === "ru" ? "0 ч" : "0 h";
  const days = Math.floor(minutes / (60 * 24));
  const hours = Math.floor((minutes % (60 * 24)) / 60);
  if (locale === "en") {
    return days > 0 ? `~ ${days}d ${hours}h` : `~ ${hours}h`;
  }
  return days > 0 ? `~ ${days} дн. ${hours} ч` : `~ ${hours} ч`;
}

export function formatGrade(grade?: number | null, locale: Locale = "ru"): string {
  if (typeof grade !== "number" || !Number.isFinite(grade) || grade <= 0) {
    return "";
  }
  const formatted = grade.toFixed(2);
  return locale === "ru" ? formatted.replace(".", ",") : formatted;
}

export function getRatingColor(grade?: number | null, onDarkOverlay = false): string {
  const prefix = onDarkOverlay ? "--rating-overlay" : "--rating";
  if (typeof grade !== "number" || !Number.isFinite(grade) || grade <= 0) {
    return "var(--text-muted)";
  }
  if (grade >= 4.5) return `var(${prefix}-top)`;
  if (grade >= 4.0) return `var(${prefix}-high)`;
  if (grade >= 3.5) return `var(${prefix}-good)`;
  if (grade >= 2.8) return `var(${prefix}-mid)`;
  if (grade >= 2.0) return `var(${prefix}-low)`;
  return `var(${prefix}-bad)`;
}
