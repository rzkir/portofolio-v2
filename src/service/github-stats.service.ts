import {
  DEFAULT_LOCALE,
  getMessages,
  localeToBcp47,
  type Locale,
} from "@/lib/i18n";

import { fetchGithubStats } from "@/utils/FetchGithubStats";

type CodingStatsMessages = ReturnType<typeof getMessages>["codingStats"];

function localeTag(locale: Locale): string {
  return localeToBcp47(locale);
}

function fill(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (text, [name, replacement]) =>
      text.replaceAll(`{${name}}`, String(replacement)),
    template,
  );
}

function formatMonthYear(dateStr: string, locale: Locale): string {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;

  return new Intl.DateTimeFormat(localeTag(locale), {
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatShortDate(dateStr: string, locale: Locale): string {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;

  return new Intl.DateTimeFormat(localeTag(locale), {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatPushedAt(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(localeTag(locale), {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatFetchedAt(
  iso: string,
  locale: Locale,
  fallback: string,
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;

  return new Intl.DateTimeFormat(localeTag(locale), {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function heatLevel(count: number, color: string, palette: string[]): number {
  if (count <= 0) return 0;
  const index = palette.findIndex(
    (swatch) => swatch.toLowerCase() === color.toLowerCase(),
  );
  if (index < 0) return 1;
  return Math.min(index + 1, 4);
}

function flattenContributionWeeks(
  weeks: ContributionDay[][],
  palette: string[],
): HeatmapCell[] {
  const cells: HeatmapCell[] = [];

  for (const week of weeks) {
    for (let day = 0; day < 7; day++) {
      const cell = week[day] ?? {
        date: "",
        count: 0,
        color: "#ebedf0",
      };
      cells.push({
        ...cell,
        level: heatLevel(cell.count, cell.color, palette),
      });
    }
  }

  return cells;
}

function formatCount(value: number, locale: Locale): string {
  return value.toLocaleString(localeTag(locale));
}

function formatUsd(value: number, locale: Locale): string {
  const amount = value.toLocaleString(localeTag(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `$${amount}`;
}

function formatWakaText(text: string, locale: Locale): string {
  const hours = Number(
    (text.match(/([\d,]+)\s*hrs?/)?.[1] ?? "0").replaceAll(",", ""),
  );
  const minutes = Number(
    (text.match(/([\d,]+)\s*mins?/)?.[1] ?? "0").replaceAll(",", ""),
  );

  if (!hours && !minutes) {
    const seconds = text.match(/([\d,]+)\s*secs?/);
    if (seconds) {
      const value = seconds[1].replaceAll(",", "");
      if (locale === "ja") return `${value}秒`;
      return `${value}s`;
    }
    return text;
  }

  const hourLabel = hours.toLocaleString(localeTag(locale));
  if (locale === "ja") {
    if (hours >= 100 || !minutes) return hours ? `${hourLabel}時間` : `${minutes}分`;
    if (!hours) return `${minutes}分`;
    return `${hourLabel}時間${minutes}分`;
  }

  const hourUnit = locale === "id" ? "j" : "h";
  if (hours >= 100) return `${hourLabel}${hourUnit}`;
  if (hours && minutes) return `${hourLabel}${hourUnit} ${minutes}m`;
  if (hours) return `${hourLabel}${hourUnit}`;
  return `${minutes}m`;
}

function formatDuration(totalSeconds: number, locale: Locale): string {
  const total = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.round((total % 3600) / 60);
  const hourLabel = hours.toLocaleString(localeTag(locale));

  if (locale === "ja") {
    if (hours && minutes) return `${hourLabel}時間${minutes}分`;
    if (hours) return `${hourLabel}時間`;
    return `${minutes}分`;
  }

  const hourUnit = locale === "id" ? "j" : "h";
  if (hours && minutes) return `${hourLabel}${hourUnit} ${minutes}m`;
  if (hours) return `${hourLabel}${hourUnit}`;
  return `${minutes}m`;
}

function formatPercent(value: number, locale: Locale): string {
  const rounded = Math.round(value * 10) / 10;
  return rounded.toLocaleString(localeTag(locale), {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 1,
    maximumFractionDigits: 1,
  });
}

function formatTimezoneLabel(timeZone: string): string {
  let offset = "UTC";
  try {
    const part = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
    })
      .formatToParts(new Date())
      .find((item) => item.type === "timeZoneName")?.value;
    if (part) offset = part.replace("GMT", "UTC");
  } catch {
    offset = "UTC";
  }

  return `${timeZone.replaceAll("_", " ").toUpperCase()} · ${offset}`;
}

function formatSnapshotDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(localeTag(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  })
    .format(date)
    .toLocaleUpperCase(localeTag(locale));
}

function weekdayLabel(dateStr: string, locale: Locale): string {
  const date = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return dateStr;

  return new Intl.DateTimeFormat(localeTag(locale), {
    weekday: "short",
    timeZone: "UTC",
  }).format(date);
}

function mapBoardLanguages(
  languages: WakatimeLanguage[],
  cs: CodingStatsMessages,
  locale: Locale,
): CodingBoardLanguage[] {
  const active = languages.filter((language) => language.percent > 0);
  const top = active.slice(0, 5).map((language) => ({
    name: language.name,
    percent: Math.round(language.percent * 10) / 10,
    percentLabel: formatPercent(language.percent, locale),
    time: formatWakaText(language.text, locale),
  }));

  const rest = active.slice(5);
  if (rest.length === 0) return top;

  const percent = rest.reduce((sum, language) => sum + language.percent, 0);
  const seconds = rest.reduce((sum, language) => sum + language.totalSeconds, 0);

  return [
    ...top,
    {
      name: cs.languageOther,
      percent: Math.round(percent * 10) / 10,
      percentLabel: formatPercent(percent, locale),
      time: formatDuration(seconds, locale),
    },
  ];
}

function mapRhythmDays(
  weeks: ContributionDay[][],
  locale: Locale,
): CodingBoardDay[] {
  const dated: ContributionDay[] = [];
  for (const week of weeks) {
    for (const day of week) {
      if (day?.date) dated.push(day);
    }
  }

  const recent = dated.slice(-7);
  const max = Math.max(...recent.map((day) => day.count), 1);

  return recent.map((day) => ({
    label: weekdayLabel(day.date, locale),
    count: day.count,
    height: day.count === 0 ? 4 : Math.max((day.count / max) * 100, 10),
  }));
}

function mapBoard(
  data: GithubStatsResponse,
  locale: Locale,
  cs: CodingStatsMessages,
): CodingBoard {
  const { github, insights, last7Days, allTimeSinceToday, today, contributionGraph } =
    data;
  const { weeks } = contributionGraph.lastYear;
  const range = getHeatmapRangeLabels(weeks, locale);
  const currentYear = contributionGraph.years.reduce(
    (latest, year) => Math.max(latest, year),
    0,
  );
  const yearTotal =
    contributionGraph.byYear[String(currentYear)]?.totalContributions ??
    contributionGraph.lastYear.totalContributions;
  const activeLanguages = last7Days.languages.filter(
    (language) => language.percent > 0,
  );
  const days = mapRhythmDays(weeks, locale);
  const busiest = days.reduce(
    (peak, day) => Math.max(peak, day.count),
    0,
  );

  return {
    lede: cs.lede,
    snapshot: fill(cs.snapshot, {
      date: formatSnapshotDate(data.fetchedAt, locale),
    }),
    timezoneLabel: formatTimezoneLabel(data.user.timezone),
    metrics: [
      {
        label: cs.summaryCommits,
        value: formatCount(github.totalCommits, locale),
        note: cs.noteCommits,
        icon: "commits",
      },
      {
        label: cs.summaryCoding7d,
        value: formatWakaText(last7Days.totalText, locale),
        note: fill(cs.summaryCoding7dSub, { days: insights.daysCoded }),
        icon: "clock",
      },
      {
        label: cs.summaryContributions,
        value: formatCount(contributionGraph.lastYear.totalContributions, locale),
        note: cs.summaryContributionsSub,
        icon: "activity",
      },
      {
        label: cs.activityAllTime,
        value: formatWakaText(allTimeSinceToday.text, locale),
        note: fill(cs.noteAllTime, {
          time: formatWakaText(today.text, locale),
        }),
        icon: "sparkles",
      },
    ],
    heatmapAria: fill(cs.heatmapAria, { count: weeks.length }),
    yearBadge: `${currentYear} · ${formatCount(yearTotal, locale)}`,
    rangeLabel: `${range.start} — ${range.end}`.toLocaleUpperCase(
      localeTag(locale),
    ),
    consistency: cs.consistency,
    languagesHeading: cs.languagesHeading,
    languages: mapBoardLanguages(last7Days.languages, cs, locale),
    languageTotalLabel: fill(cs.languageTotal, {
      count: activeLanguages.length,
    }),
    dailyRhythm: cs.dailyRhythm,
    perDay: cs.perDay,
    rhythmAverage: formatWakaText(insights.dailyAverage, locale),
    bestLabel: cs.bestLabel,
    rhythmBest: `${formatWakaText(insights.bestDay.text, locale)} · ${formatShortDate(insights.bestDay.date, locale).toLocaleUpperCase(localeTag(locale))}`,
    rhythmAria: fill(cs.rhythmAria, { count: busiest }),
    days,
    recentReposLabel: cs.recentRepos,
    viewGithub: cs.viewGithubLink,
    repos: data.recentRepos.slice(0, 5).map((repo) => ({
      name: repo.name,
      url: repo.url,
      date: formatShortDate(repo.pushedAt.slice(0, 10), locale),
      meta: [
        repo.language ?? "—",
        fill(cs.commitCount, { count: formatCount(repo.totalCommits, locale) }),
        repo.isPrivate ? cs.private : "",
      ]
        .filter(Boolean)
        .join(" · "),
    })),
    footerRepos: fill(cs.footerRepos, {
      public: formatCount(github.publicRepos, locale),
      private: formatCount(data.commitsMeta.privateRepoCount, locale),
    }),
    footerSocial: fill(cs.footerSocial, {
      followers: formatCount(github.followers, locale),
      following: formatCount(github.following, locale),
    }),
    footerAi: fill(cs.footerAi, {
      sessions: formatCount(insights.aiSessions, locale),
      cost: formatUsd(insights.aiAgentTotalCost, locale),
    }),
  };
}

function getHeatmapRangeLabels(
  weeks: ContributionDay[][],
  locale: Locale,
): {
  start: string;
  end: string;
} {
  const firstWeek = weeks[0];
  const lastWeek = weeks[weeks.length - 1];
  const firstDay = firstWeek?.find((day) => day.date)?.date ?? "";
  const lastDay =
    [...(lastWeek ?? [])].reverse().find((day) => day.date)?.date ?? "";

  return {
    start: firstDay ? formatMonthYear(firstDay, locale) : "—",
    end: lastDay ? formatMonthYear(lastDay, locale) : "—",
  };
}

function mapProfile(data: GithubStatsResponse): ProfileView {
  const { github, user } = data;

  return {
    name: github.name,
    username: github.username,
    avatarUrl: github.avatarUrl,
    profileUrl: github.profileUrl,
    followers: github.followers,
    following: github.following,
    wakatimePhoto: user.photo,
    wakatimeProfileUrl: user.profileUrl,
    lastProject: user.lastProject,
    lastBranch: user.lastBranch,
    lastLanguage: user.lastLanguage,
    lastEditor: user.lastEditor,
    timezone: user.timezone,
  };
}

function mapSummaryStats(
  data: GithubStatsResponse,
  cs: CodingStatsMessages,
): CodingStatItem[] {
  const { github, contributionGraph, last7Days, insights } = data;

  return [
    {
      label: cs.summaryRepos,
      value: String(github.publicRepos),
      sub: cs.summaryReposSub,
    },
    {
      label: cs.summaryContributions,
      value: String(contributionGraph.lastYear.totalContributions),
      sub: cs.summaryContributionsSub,
    },
    {
      label: cs.summaryCommits,
      value: String(github.totalCommits),
      sub: cs.summaryCommitsSub,
    },
    {
      label: cs.summaryCoding7d,
      value: last7Days.totalText,
      sub: fill(cs.summaryCoding7dSub, { days: insights.daysCoded }),
    },
  ];
}

function mapSecondaryStats(
  data: GithubStatsResponse,
  cs: CodingStatsMessages,
): CodingStatItem[] {
  const { github, insights, allTimeSinceToday } = data;

  return [
    {
      label: cs.secondaryFollowers,
      value: String(github.followers),
      sub: cs.secondaryFollowersSub,
    },
    {
      label: cs.secondaryFollowing,
      value: String(github.following),
      sub: cs.secondaryFollowingSub,
    },
    {
      label: cs.secondaryDailyAvg,
      value:
        typeof allTimeSinceToday.dailyAverage === "number"
          ? `${Math.round(allTimeSinceToday.dailyAverage / 3600)} ${cs.secondaryDailyAvgSuffix}`
          : String(allTimeSinceToday.dailyAverage ?? "—"),
      sub: cs.secondaryDailyAvgSub,
    },
    {
      label: cs.secondaryAiSessions,
      value: String(insights.aiSessions),
      sub: fill(cs.secondaryAiSessionsSub, {
        cost: `$${insights.aiAgentTotalCost.toFixed(2)}`,
      }),
    },
  ];
}

function mapLanguages(data: GithubStatsResponse): LanguageStat[] {
  return data.last7Days.languages
    .filter((lang) => lang.percent > 0)
    .map((lang) => ({
      name: lang.name,
      pct: Math.round(lang.percent * 10) / 10,
      text: lang.text,
    }));
}

function mapProjects(data: GithubStatsResponse): ProjectStat[] {
  return data.last7Days.projects
    .filter((project) => project.percent > 0)
    .map((project) => ({
      name: project.name,
      pct: Math.round(project.percent * 10) / 10,
      text: project.text,
    }));
}

function mapStreaks(
  data: GithubStatsResponse,
  cs: CodingStatsMessages,
  locale: Locale,
): StreakStat[] {
  const { insights } = data;

  return [
    {
      label: cs.streakDailyAvg,
      value: insights.dailyAverage,
      desc: cs.streakDailyAvgDesc,
    },
    {
      label: cs.streakBestDay,
      value: insights.bestDay.text,
      desc: formatShortDate(insights.bestDay.date, locale),
    },
  ];
}

function mapActivityStats(
  data: GithubStatsResponse,
  cs: CodingStatsMessages,
): ActivityStat[] {
  return [
    { label: cs.activityToday, value: data.today.text },
    { label: cs.activity7d, value: data.last7Days.totalText },
    { label: cs.activityAllTime, value: data.allTimeSinceToday.text },
  ];
}

function mapAiStats(data: GithubStatsResponse): AiStatItem[] {
  const { insights } = data;

  return [
    {
      label: "AI Additions",
      value: insights.aiAdditions.toLocaleString("en-US"),
    },
    {
      label: "AI Deletions",
      value: insights.aiDeletions.toLocaleString("en-US"),
    },
    {
      label: "Human Additions",
      value: insights.humanAdditions.toLocaleString("en-US"),
    },
    {
      label: "Human Deletions",
      value: insights.humanDeletions.toLocaleString("en-US"),
    },
    { label: "AI Sessions", value: String(insights.aiSessions) },
    {
      label: "AI Cost",
      value: `$${insights.aiAgentTotalCost.toFixed(3)}`,
    },
  ];
}

function mapDailyActivity(
  data: GithubStatsResponse,
  cs: CodingStatsMessages,
): DailyActivityView[] {
  return data.dailyActivity.map((day, index) => ({
    text: day.text,
    label: fill(cs.dayLabel, { n: index + 1 }),
  }));
}

function mapYearContributions(
  data: GithubStatsResponse,
): YearContributionStat[] {
  return data.contributionGraph.years
    .map((year) => ({
      year,
      total:
        data.contributionGraph.byYear[String(year)]?.totalContributions ?? 0,
    }))
    .sort((a, b) => b.year - a.year);
}

function mapRepo(
  repo: GithubStatsResponse["recentRepos"][number],
  locale: Locale,
): RepoView {
  return {
    name: repo.name,
    url: repo.url,
    language: repo.language,
    stars: repo.stars,
    forks: repo.forks,
    totalCommits: repo.totalCommits,
    pushedLabel: formatPushedAt(repo.pushedAt, locale),
    isPrivate: repo.isPrivate,
  };
}

function mapGoals(data: GithubStatsResponse): GoalView[] {
  return data.goals.map((goal) => ({
    title: goal.title,
    status: goal.status,
  }));
}

function mapTrophies(
  data: GithubStatsResponse,
  cs: CodingStatsMessages,
): string[] {
  const trophies = new Set<string>();

  for (const goal of data.goals) {
    if (goal.status === "success") trophies.add(goal.title);
  }

  if (data.insights.topLanguage.name) {
    trophies.add(
      fill(cs.trophyTopLanguage, { name: data.insights.topLanguage.name }),
    );
  }

  if (data.insights.topProject.name) {
    trophies.add(
      fill(cs.trophyTopProject, { name: data.insights.topProject.name }),
    );
  }

  for (const agent of data.insights.aiAgents) {
    trophies.add(
      fill(cs.trophyAiAgent, { name: agent.name, lines: agent.lines }),
    );
  }

  return [...trophies];
}

function mapGithubStats(
  data: GithubStatsResponse,
  locale: Locale,
): CodingStatsView {
  const cs = getMessages(locale).codingStats;
  const { weeks } = data.contributionGraph.lastYear;
  const range = getHeatmapRangeLabels(weeks, locale);

  return {
    updatedLabel: formatFetchedAt(data.fetchedAt, locale, cs.updatedFallback),
    profile: mapProfile(data),
    summaryStats: mapSummaryStats(data, cs),
    secondaryStats: mapSecondaryStats(data, cs),
    heatmapCells: flattenContributionWeeks(
      weeks,
      data.contributionGraph.lastYear.colors,
    ),
    heatmapWeekCount: weeks.length,
    heatmapColors: data.contributionGraph.lastYear.colors,
    heatmapStartLabel: range.start,
    heatmapEndLabel: range.end,
    heatmapNote: data.contributionGraph.note,
    streaks: mapStreaks(data, cs, locale),
    languages: mapLanguages(data),
    projects: mapProjects(data),
    activityStats: mapActivityStats(data, cs),
    aiStats: mapAiStats(data),
    dailyActivity: mapDailyActivity(data, cs),
    yearContributions: mapYearContributions(data),
    commitsMetaMessage: data.commitsMeta.message,
    privateRepoCount: data.commitsMeta.privateRepoCount,
    recentRepos: data.recentRepos.map((repo) => mapRepo(repo, locale)),
    commitsByRepo: data.commitsByRepo.map((repo) => mapRepo(repo, locale)),
    goals: mapGoals(data),
    trophies: mapTrophies(data, cs),
    board: mapBoard(data, locale, cs),
  };
}

/** Metrik coding dari GitHub + WakaTime — di-fetch saat SSR/build. */
export async function getCodingStatsView(
  locale: Locale = DEFAULT_LOCALE,
): Promise<CodingStatsView | null> {
  const data = await fetchGithubStats();
  if (!data) return null;

  return mapGithubStats(data, locale);
}
