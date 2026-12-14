"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, CupSoda, Loader2, LogIn, LogOut, Map as MapIcon, Moon, Plus, Search, Sparkles, Star, Sun, Users } from "lucide-react";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CLUB, ClubFollowButton } from "@/components/club";
import { formatDate, Landing, markUpdatesSeen, useUnseenUpdates } from "@/components/landing";
import { CHANGELOG, type ChangelogEntry } from "@/data/changelog";
import { GatheringDetailDialog } from "@/components/gathering/gathering-detail-dialog";
import { GatheringFormDialog } from "@/components/gathering/gathering-form-dialog";
import { regularOrdinals } from "@/components/gathering/gathering-utils";
import { GatheringsView } from "@/components/gathering/gatherings-view";
import { DahoeView } from "@/components/dahoe/dahoe-view";
import { ChinaMap } from "@/components/map/china-map";
import { RegionSearch } from "@/components/map/region-search";
import { TownCard } from "@/components/map/town-card";
import { MapViewer } from "@/components/region-maps/map-viewer";
import { MapsButton, regionLabel, RegionMapsDialog, relatedMaps } from "@/components/region-maps/region-maps-dialog";
import { LoginDialog } from "@/components/login-dialog";
import { TeaCard } from "@/components/tea/tea-card";
import { TastingFormDialog } from "@/components/tasting/tasting-form-dialog";
import { tastingSummary } from "@/components/tasting/tasting-list";
import { TastingTimelineSheet } from "@/components/tasting/tasting-timeline-sheet";
import { TeaDetailDialog, type DetailTab } from "@/components/tea/tea-detail-dialog";
import { TeaFormDialog } from "@/components/tea/tea-form-dialog";
import { TodayTeaBar, TodayTeaPicker, useTodayTeas } from "@/components/tea/today-teas";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useConverter } from "@/hooks/use-converter";
import { api } from "@/lib/api";
import { CATEGORY_META } from "@/lib/categories";
import { buildRegionSearch, CHINA, makeOrigin, regionPath } from "@/lib/regions";
import { categoryCounts, matchesQuery, teasInRegion } from "@/lib/tea-utils";
import { fold } from "@/lib/thetea";
import { useTheteaIndex } from "@/hooks/use-thetea";
import { TEA_CATEGORIES, type Gathering, type RegionMap, type Tasting, type Tea, type TeaCategory, type TeaOrigin } from "@/lib/types";
import { originKey, type TownFocus } from "@/lib/towns";
import { cn } from "@/lib/utils";

type Me = Awaited<ReturnType<typeof api.me>>;
/** 맨 위 탭: 차 지도 · 티끌 모임 */
type View = "map" | "club" | "dahoe";
/** 브라우저 방문 기록·주소에 남기는 화면 상태 */
interface NavState {
  view: View;
  viewCode: string;
  focusCode: string | null;
  detailId: string | null;
  gatheringId: string | null;
}

/**
 * 화면 상태를 주소로: 링크를 공유하면 같은 화면이 열림.
 * 예) /?region=530000&area=530802&tea=…  ·  /?gathering=…#club (모임 탭)
 */
function navUrl(n: NavState) {
  const q = new URLSearchParams();
  if (n.viewCode !== CHINA) q.set("region", n.viewCode);
  if (n.focusCode) q.set("area", n.focusCode);
  if (n.detailId) q.set("tea", n.detailId);
  if (n.gatheringId) q.set("gathering", n.gatheringId);
  const qs = q.toString();
  return `${window.location.pathname}${qs ? `?${qs}` : ""}${n.view === "map" ? "" : `#${n.view}`}`;
}
function navFromUrl(loc: Location): NavState {
  const q = new URLSearchParams(loc.search);
  const code = (k: string) => {
    const v = q.get(k);
    return v && /^\d{6}(_\w+)?$/.test(v) ? v : null;
  };
  return {
    view: loc.hash === "#club" ? "club" : loc.hash === "#dahoe" ? "dahoe" : "map",
    viewCode: code("region") ?? CHINA,
    focusCode: code("area"),
    detailId: q.get("tea") || null,
    gatheringId: q.get("gathering") || null,
  };
}

/** 모바일에서 차 목록을 한 번에 보여 줄 개수 */
const MOBILE_PAGE = 5;

export function TeaMapApp() {
  const bundle = useConverter();
  const conv = bundle?.conv ?? null;
  const regions = bundle?.regions ?? null;
  const thetea = useTheteaIndex(conv);

  const [teas, setTeas] = useState<Tea[]>([]);
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<Me | null>(null);

  const [viewCode, setViewCode] = useState(CHINA);
  const [focusCode, setFocusCode] = useState<string | null>(null);
  const [cats, setCats] = useState<Set<TeaCategory>>(new Set());
  const [query, setQuery] = useState("");
  const [hoverTeaId, setHoverTeaId] = useState<string | null>(null);
  /** 차 정보에서 산지를 눌러 지도로 왔을 때 그 차 (여러 산지를 잇는 선을 진하게) */
  const [shownTeaId, setShownTeaId] = useState<string | null>(null);

  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<{
    open: boolean;
    tea?: Tea | null;
    parent?: Tea | null;
    origins?: TeaOrigin[];
    /** 지도에서 길게 눌러 열었을 때: 세부 산지 편집부터 */
    fromMap?: boolean;
  }>({ open: false });
  const [mapResetKey, setMapResetKey] = useState(0);
  /** 지역 검색에서 고른 향·진 */
  const [focusTown, setFocusTown] = useState<TownFocus | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  /** TV·프로젝터용: 지도만 화면 가득 */
  const [presenting, setPresenting] = useState(false);
  /** 지도의 차 개수 표식을 눌러 연 차 목록 (self: 그 구역 자체로 등록된 차만) */
  const [countList, setCountList] = useState<{ code: string; self?: boolean } | null>(null);
  /** 세미나용 오늘의 차 (고른 순서, 이 브라우저에 저장) */
  const { ids: todayIds, setIds: setTodayIds, shown: todayShown, setShown: setTodayShown } = useTodayTeas();
  const [todayPicker, setTodayPicker] = useState(false);
  /** 전체 화면에서 맨 위 오늘의 차 띠가 왼쪽 위 지역 경로와 겹치지 않도록, 경로가 끝나는 자리 (px) */
  const crumbsRef = useRef<HTMLElement>(null);
  const [crumbsRight, setCrumbsRight] = useState(0);
  useEffect(() => {
    const el = crumbsRef.current;
    if (!el || !presenting) return;
    const measure = () => {
      const box = el.parentElement?.getBoundingClientRect();
      const last = el.querySelector("ol")?.getBoundingClientRect();
      if (box && last) setCrumbsRight(Math.round(last.right - box.left));
    };
    const ro = new ResizeObserver(measure);
    for (const c of el.children) ro.observe(c);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, [presenting]);

  // 마신 기록
  const [tastings, setTastings] = useState<Tasting[]>([]);
  const [tastingError, setTastingError] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>("info");
  const [tastingForm, setTastingForm] = useState<{ open: boolean; tasting?: Tasting | null }>({ open: false });
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [drunkOnly, setDrunkOnly] = useState(false);

  // 티끌 모임 기록
  const [view, setView] = useState<View>("map");
  const [gatherings, setGatherings] = useState<Gathering[]>([]);
  const [gatheringsLoading, setGatheringsLoading] = useState(true);
  const [gatheringsError, setGatheringsError] = useState<string | null>(null);
  const [gatheringId, setGatheringId] = useState<string | null>(null);
  const [gatheringForm, setGatheringForm] = useState<{ open: boolean; gathering?: Gathering | null }>({ open: false });

  // 지역 참고 지도
  const [regionMaps, setRegionMaps] = useState<RegionMap[]>([]);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [mapsOpen, setMapsOpen] = useState(false);
  const [viewingMap, setViewingMap] = useState<RegionMap | null>(null);
  const [editingMap, setEditingMap] = useState<RegionMap | null>(null);
  /** 목록에서 연 지도면 닫을 때 목록으로 돌아감 */
  const [viewFromList, setViewFromList] = useState(false);
  /** 시작 화면 (업데이트 내용) */
  // 새 업데이트가 있을 때만 시작 화면을 띄움 (본 기록은 이 브라우저에만 저장). 헤더 버튼으로 다시 열기
  const unseen = useUnseenUpdates();
  const [landingDismissed, setLandingDismissed] = useState(false);
  const [landingManual, setLandingManual] = useState<ChangelogEntry[] | null>(null);
  const landing = landingManual ?? (!landingDismissed && unseen.length ? unseen : null);

  const refreshMe = useCallback(() => api.me().then(setMe).catch(() => setMe(null)), []);

  useEffect(() => {
    api
      .listTeas()
      .then(setTeas)
      .catch((e) => toast.error(`차 목록을 불러오지 못했습니다: ${e.message}`))
      .finally(() => setLoading(false));
    api
      .listTastings()
      .then(setTastings)
      .catch((e) => setTastingError(e.message));
    api
      .listGatherings()
      .then(setGatherings)
      .catch((e) => setGatheringsError(e.message))
      .finally(() => setGatheringsLoading(false));
    api
      .listRegionMaps()
      .then(setRegionMaps)
      .catch((e) => setMapsError(e.message));
    refreshMe();
  }, [refreshMe]);

  const changeView = useCallback((v: View) => {
    setView(v);
    window.scrollTo({ top: 0 });
  }, []);

  // 브라우저 뒤로·앞으로: 탭·지역·고른 구역·열어 본 차·모임을 방문 기록에 쌓아, 뒤로 가면 앞서 보던 화면으로.
  // 주소 끝 #club 은 모임 탭 (공유용)
  const nav = useMemo<NavState>(
    () => ({ view, viewCode, focusCode, detailId, gatheringId }),
    [view, viewCode, focusCode, detailId, gatheringId],
  );
  /** 기록에 남은 화면으로 되돌림 */
  const applyNav = useCallback((n: NavState) => {
    setView(n.view);
    setViewCode(n.viewCode);
    setFocusCode(n.focusCode);
    setDetailId(n.detailId);
    setGatheringId(n.gatheringId);
    setFocusTown(null);
    setShownTeaId(null);
  }, []);
  /** 이 페이지에서 쌓은 기록 (키) 과 지금 위치. 바로 앞 기록으로 돌아가는 변화면 새로 쌓지 않고 뒤로 감 */
  const navStack = useRef<{ keys: string[]; idx: number } | null>(null);
  useEffect(() => {
    const key = JSON.stringify(nav);
    const st = navStack.current;
    if (!st) {
      // 처음: 주소에 담긴 화면을 엶 (공유받은 링크·새로고침). SSR 과 맞추려고 첫 렌더 뒤에 읽음
      const start = navFromUrl(window.location);
      navStack.current = { keys: [JSON.stringify(start)], idx: 0 };
      window.history.replaceState({ ...window.history.state, teamap: start }, "", navUrl(start));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 첫 렌더 뒤 주소에서 한 번 읽음 (SSR 과 맞추기 위해)
      if (JSON.stringify(start) !== key) applyNav(start);
      return;
    }
    if (key === st.keys[st.idx]) return;
    if (st.idx > 0 && key === st.keys[st.idx - 1]) {
      // 창을 닫거나 위 단계로 돌아가는 것처럼 바로 앞 화면으로 돌아가면, 기록도 한 칸 뒤로
      st.idx -= 1;
      window.history.back();
      return;
    }
    st.keys = [...st.keys.slice(0, st.idx + 1), key];
    st.idx += 1;
    window.history.pushState({ teamap: nav }, "", navUrl(nav));
  }, [nav, applyNav]);
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      // 주소를 직접 고쳐 #club 등으로 옮긴 기록에는 상태가 없으니 주소에서 읽음
      const n = (e.state as { teamap?: NavState } | null)?.teamap ?? navFromUrl(window.location);
      const st = navStack.current;
      if (!st) return;
      const key = JSON.stringify(n);
      // 앞뒤로 움직인 자리를 찾아 맞춤 (없으면 새로고침 전 기록: 그 자리부터 다시 쌓음)
      const near = [st.idx, st.idx - 1, st.idx + 1].find((i) => st.keys[i] === key);
      if (near != null) st.idx = near;
      else {
        st.keys = [key];
        st.idx = 0;
      }
      applyNav(n);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [applyNav]);
  const ordinals = useMemo(() => regularOrdinals(gatherings), [gatherings]);
  const places = useMemo(() => [...new Set(gatherings.map((g) => g.place).filter(Boolean))], [gatherings]);
  const openGathering = gatherings.find((g) => g.id === gatheringId) ?? null;
  const saveGathering = (saved: Gathering) =>
    setGatherings((list) =>
      [saved, ...list.filter((g) => g.id !== saved.id)].sort(
        (a, b) => b.held_on.localeCompare(a.held_on) || b.time.localeCompare(a.time) || b.created_at.localeCompare(a.created_at),
      ),
    );

  const byTea = useMemo(() => {
    const m = new Map<string, Tasting[]>();
    for (const t of tastings) m.set(t.tea_id, [...(m.get(t.tea_id) ?? []), t]);
    return m;
  }, [tastings]);

  // 제품(하위 차)은 지도·목록에서 상위 차에 묶어서 보여줍니다
  const productsOf = useMemo(() => {
    const m = new Map<string, Tea[]>();
    for (const t of teas) if (t.parent_id) m.set(t.parent_id, [...(m.get(t.parent_id) ?? []), t]);
    return m;
  }, [teas]);
  /** 차 + 그 제품들의 마신 기록 (최근 날짜 순) */
  const familyTastings = useCallback(
    (id: string) =>
      [id, ...(productsOf.get(id) ?? []).map((p) => p.id)]
        .flatMap((x) => byTea.get(x) ?? [])
        .sort((a, b) => b.tasted_on.localeCompare(a.tasted_on) || b.created_at.localeCompare(a.created_at)),
    [byTea, productsOf],
  );
  const summaries = useMemo(
    () => new Map(teas.map((t) => [t.id, tastingSummary(t.parent_id ? (byTea.get(t.id) ?? []) : familyTastings(t.id))])),
    [teas, byTea, familyTastings],
  );
  /** 목록·지도용 대표 차: 제품의 산지까지 합친 산지 목록 */
  const topTeas = useMemo(
    () =>
      teas
        .filter((t) => !t.parent_id)
        .map((t) => {
          const extra = (productsOf.get(t.id) ?? []).flatMap((p) => p.origins);
          const origins = [...t.origins, ...extra].filter(
            (o, i, all) => all.findIndex((x) => originKey(x) === originKey(o)) === i,
          );
          return { ...t, origins };
        }),
    [teas, productsOf],
  );
  /** 오늘의 차: 대표 차는 제품 산지까지 합친 것, 산지가 없는 제품은 상위 차의 산지로 */
  const todayTeas = useMemo(
    () =>
      todayIds.flatMap((id) => {
        const t = teas.find((x) => x.id === id);
        if (!t) return [];
        if (!t.parent_id) return [topTeas.find((x) => x.id === id) ?? t];
        if (t.origins.length) return [t];
        const parent = teas.find((x) => x.id === t.parent_id);
        return [{ ...t, origins: parent?.origins ?? [] }];
      }),
    [todayIds, teas, topTeas],
  );
  /** 목록 카드에 붙일 오늘의 차 번호 (제품을 골랐으면 상위 차 카드에) */
  const todayNumber = useMemo(() => {
    const m = new Map<string, number>();
    if (!todayShown) return m;
    todayTeas.forEach((t, i) => {
      const top = t.parent_id ?? t.id;
      if (!m.has(top)) m.set(top, i + 1);
    });
    return m;
  }, [todayTeas, todayShown]);
  /** 검색은 제품 이름·제조사와 백과사전 이름(한국어·병음)으로도 */
  const matchesFamily = useCallback(
    (t: Tea) => {
      const simplify = conv?.simplify.bind(conv);
      const q = fold(query);
      const entry = q && thetea.index?.linked(t).entry;
      return (
        matchesQuery(t, query, simplify) ||
        (!!entry && (fold(entry.k).includes(q) || fold(entry.t).includes(q))) ||
        (productsOf.get(t.id) ?? []).some(
          (p) => matchesQuery(p, query, simplify) || (!!query.trim() && p.maker.includes(query.trim())),
        )
      );
    },
    [conv, query, productsOf, thetea.index],
  );

  // 등록된 차 이름도 한글→한자 사전에 넣어 둡니다
  useEffect(() => {
    if (conv) conv.addWords(teas.filter((t) => t.name_zh && t.name_ko).map((t) => [t.name_zh, t.name_zh_trad, t.name_ko]));
  }, [conv, teas]);

  const regionSearch = useMemo(() => (regions && conv ? buildRegionSearch(regions, conv) : []), [regions, conv]);

  const filtered = useMemo(
    () =>
      topTeas.filter(
        (t) =>
          (cats.size === 0 || cats.has(t.category)) &&
          (!drunkOnly || (summaries.get(t.id)?.count ?? 0) > 0) &&
          matchesFamily(t),
      ),
    [topTeas, cats, drunkOnly, summaries, matchesFamily],
  );
  // 주소에 없는 지역 번호가 들어오면(잘못된 링크) 전체 지도로
  if (regions && viewCode !== CHINA && !regions[viewCode]) {
    setViewCode(CHINA);
    setFocusCode(null);
  } else if (regions && focusCode && !regions[focusCode]) {
    setFocusCode(null);
  }
  const regionCode = focusCode ?? viewCode;
  /** 목록 순서: 다류 순으로 묶고, 다류 안에서는 최근에 고친 차(제품 수정 포함)가 먼저 */
  const sortTeas = useCallback(
    (list: Tea[]) => {
      const updated = (t: Tea) =>
        [t, ...(productsOf.get(t.id) ?? [])].reduce((max, x) => (x.updated_at > max ? x.updated_at : max), "");
      return list
        .map((t) => ({ t, at: updated(t) }))
        .sort(
          (a, b) =>
            TEA_CATEGORIES.indexOf(a.t.category) - TEA_CATEGORIES.indexOf(b.t.category) || b.at.localeCompare(a.at),
        )
        .map(({ t }) => t);
    },
    [productsOf],
  );
  const inRegion = useMemo(() => sortTeas(teasInRegion(filtered, regionCode)), [sortTeas, filtered, regionCode]);
  const countTeas = useMemo(() => {
    if (!countList) return [];
    const { code, self } = countList;
    return sortTeas(self ? filtered.filter((t) => t.origins.some((o) => o.adcode === code)) : teasInRegion(filtered, code));
  }, [countList, sortTeas, filtered]);
  // 모바일은 페이지 전체가 스크롤되므로 목록을 MOBILE_PAGE 개씩만 보여 주고 '더보기'로 늘림.
  // 지역·검색·필터가 바뀌면 처음 개수로 (데스크톱은 목록만 스크롤되니 전부 보여 줌)
  const listKey = `${regionCode}|${query}|${[...cats].join()}|${drunkOnly}`;
  const [shown, setShown] = useState({ key: listKey, n: MOBILE_PAGE });
  const mobileLimit = shown.key === listKey ? shown.n : MOBILE_PAGE;
  const counts = useMemo(
    () => categoryCounts(teasInRegion(topTeas.filter(matchesFamily), regionCode)),
    [topTeas, matchesFamily, regionCode],
  );

  /** 지역으로 이동: 하위 지도가 있으면 그 지도로, 말단이면 상위 지도에서 선택 */
  const goTo = useCallback(
    (code: string) => {
      if (!regions || code === CHINA || !regions[code]) {
        setViewCode(CHINA);
        setFocusCode(null);
        return;
      }
      if (regions[code].k > 0) {
        setViewCode(code);
        setFocusCode(null);
      } else {
        setViewCode(regions[code].p ?? CHINA);
        setFocusCode(code);
      }
    },
    [regions],
  );

  const onRegionClick = (code: string, hasChildren: boolean) => {
    setFocusTown(null);
    setShownTeaId(null);
    if (hasChildren) goTo(code);
    else setFocusCode((f) => (f === code ? null : code));
  };

  const crumbs = regions ? [CHINA, ...regionPath(regions, regionCode)] : [CHINA];
  const parentOf = (code: string) => (code === CHINA ? null : (regions?.[code]?.p ?? CHINA));
  const back = () => {
    setFocusTown(null);
    setShownTeaId(null);
    if (focusCode) setFocusCode(null);
    else goTo(parentOf(viewCode) ?? CHINA);
  };

  /** 맨 위 단계는 중국·대만·일본을 함께 보여 주는 전체 지도 */
  const regionName = (code: string) => (code === CHINA ? "全部" : (regions?.[code]?.n ?? ""));
  const curName = regionName(regionCode);
  const mapCount = useMemo(() => {
    const r = relatedMaps(regionMaps, regions, regionCode);
    return r.here.length + r.below.length + r.above.length;
  }, [regionMaps, regions, regionCode]);
  const detail = teas.find((t) => t.id === detailId) ?? null;
  const detailParent = detail?.parent_id ? (teas.find((t) => t.id === detail.parent_id) ?? null) : null;
  const teaName = (id: string) => {
    const t = teas.find((x) => x.id === id);
    return t ? t.name_zh || t.name_ko : "";
  };

  /** 처음 화면으로: 지도·검색·필터 초기화 */
  const goHome = () => {
    changeView("map");
    setViewCode(CHINA);
    setFocusCode(null);
    setQuery("");
    setCats(new Set());
    setDrunkOnly(false);
    setFocusTown(null);
    setMapResetKey((k) => k + 1);
  };
  const admin = !!me?.admin;

  // 화면 크기가 크게 바뀌므로 확대 상태는 처음으로 되돌림
  const stopPresenting = useCallback(() => {
    setPresenting(false);
    setCountList(null);
    setMapResetKey((k) => k + 1);
  }, []);
  const togglePresent = () => {
    if (presenting) {
      stopPresenting();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      return;
    }
    setPresenting(true);
    setMapResetKey((k) => k + 1);
    // 문서 전체를 전체 화면으로 (지도 칸만 올리면 차 정보 창이 그 뒤로 숨음).
    // 지원하지 않는 기기(iPhone 등)에서는 브라우저 창 안에서만 지도를 꽉 채움
    document.documentElement.requestFullscreen?.().catch(() => {});
  };
  useEffect(() => {
    if (!presenting) return;
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) stopPresenting();
    };
    // 전체 화면이 아닐 때는 브라우저가 Esc 를 처리하지 않음 (열린 창이 있으면 그 창부터 닫힘)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement && !document.querySelector('[role="dialog"]')) stopPresenting();
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [presenting, stopPresenting]);

  const openNewTea = () => {
    const origin = regionCode !== CHINA && regions && conv ? makeOrigin(regions, conv, regionCode) : null;
    setForm({ open: true, tea: null, origins: origin ? [origin] : [] });
  };

  /** 지도에서 현·구를 길게 누름: 그 구역 + 누른 위치로 새 차 등록 */
  const onMapLongPress = (adcode: string, [lng, lat]: [number, number]) => {
    if (!regions || !conv) return;
    const origin = makeOrigin(regions, conv, adcode);
    if (!origin) return;
    origin.detail = { kind: "place", name_zh: "", name_ko: "", lng, lat };
    setFocusCode(adcode);
    setForm({ open: true, tea: null, parent: null, origins: [origin], fromMap: true });
  };

  const onSaved = (saved: Tea) => {
    setTeas((list) => (list.some((t) => t.id === saved.id) ? list.map((t) => (t.id === saved.id ? saved : t)) : [...list, saved]));
  };

  const onDelete = async (tea: Tea) => {
    try {
      await api.deleteTea(tea.id);
      // 제품도 함께 삭제됩니다
      const gone = new Set([tea.id, ...(productsOf.get(tea.id) ?? []).map((p) => p.id)]);
      setTeas((list) => list.filter((t) => !gone.has(t.id)));
      setTastings((list) => list.filter((t) => !gone.has(t.tea_id)));
      setDetailId(tea.parent_id);
      toast.success("삭제했습니다.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className={cn("flex flex-col", presenting ? "h-dvh overflow-hidden" : "min-h-dvh lg:h-dvh lg:overflow-hidden")}>
      <AnimatePresence>
        {landing && (
          <Landing
            entries={landing}
            onEnter={() => {
              markUpdatesSeen();
              setLandingDismissed(true);
              setLandingManual(null);
            }}
          />
        )}
      </AnimatePresence>
      {!presenting && (
        <Header
          admin={admin}
          me={me}
          onLogin={() => setLoginOpen(true)}
          onLogout={async () => {
            await api.logout();
            refreshMe();
          }}
          onAdd={openNewTea}
          drunkCount={tastings.length}
          onTimeline={() => setTimelineOpen(true)}
          onHome={goHome}
          onUpdates={() => setLandingManual(CHANGELOG)}
          todayCount={todayTeas.length}
          onToday={() => setTodayPicker(true)}
          view={view}
          onView={changeView}
          gatheringCount={gatherings.length}
        />
      )}

      {view === "club" && !presenting && (
        <main className="flex-1 lg:min-h-0 lg:overflow-y-auto">
          <GatheringsView
            gatherings={gatherings}
            teas={teas}
            loading={gatheringsLoading || loading}
            error={gatheringsError}
            admin={admin}
            onOpen={setGatheringId}
            onAdd={() => setGatheringForm({ open: true, gathering: null })}
          />
        </main>
      )}

      {view === "dahoe" && !presenting && (
        <main className="flex-1 lg:min-h-0 lg:overflow-y-auto">
          <DahoeView admin={admin} />
        </main>
      )}

      {/* 모임 탭에 있는 동안에도 지도는 그대로 두어 확대·위치를 기억 */}
      <main
        className={cn(
          "flex flex-1 flex-col lg:flex-row",
          presenting ? "min-h-0" : "lg:min-h-0",
          view !== "map" && !presenting && "hidden",
        )}
      >
        {/* 지도 */}
        <section
          className={cn(
            "relative",
            presenting ? "min-h-0 flex-1" : "h-[52svh] shrink-0 border-b lg:h-auto lg:flex-1 lg:border-r lg:border-b-0",
          )}
        >
          <ChinaMap
            viewCode={viewCode}
            focusCode={focusCode}
            teas={filtered}
            conv={conv}
            highlightTeaId={hoverTeaId ?? shownTeaId}
            onRegionClick={onRegionClick}
            resetKey={mapResetKey}
            focusTown={focusTown}
            onTownClick={(t) => {
              setFocusCode(t.county);
              setFocusTown((f) => (f?.code === t.code ? null : t));
            }}
            onLongPress={admin ? onMapLongPress : undefined}
            onTeaClick={setDetailId}
            loading={loading}
            presenting={presenting}
            onTogglePresent={togglePresent}
            onCountClick={presenting ? (code) => setCountList({ code }) : undefined}
            onSelfTeasClick={(code) => setCountList({ code, self: true })}
            todayTeas={todayShown ? todayTeas : undefined}
            nameOf={(code) =>
              code === CHINA ? { zh: "全部", ko: "전체" } : regions?.[code] ? { zh: regions[code].n, ko: conv?.toHangul(regions[code].n) ?? "" } : null
            }
            extraControls={
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={() => (todayTeas.length ? setTodayShown(!todayShown) : setTodayPicker(true))}
                aria-label={!todayTeas.length ? "오늘의 차 고르기" : todayShown ? "오늘의 차 숨기기" : "오늘의 차 보기"}
                aria-pressed={todayTeas.length ? todayShown : undefined}
                title={!todayTeas.length ? "오늘의 차 고르기" : todayShown ? "오늘의 차 숨기기" : "오늘의 차 보기"}
                className={cn(todayTeas.length > 0 && todayShown && "bg-today/15 hover:bg-today/25")}
              >
                <Star className={cn("text-today-ink", todayTeas.length > 0 && todayShown && "fill-today")} />
              </Button>
            }
          />

          {/* 오늘의 차: 전체 화면에서는 맨 위 가운데 (멀리서도 먼저 보이게), 평소에는 아래 (왼쪽 다류 안내·오른쪽 확대 버튼을 비켜서) */}
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 z-10 flex justify-center pr-14 pl-3",
              presenting ? "top-3" : "bottom-3 sm:pl-44",
            )}
            // 경로가 길어지면 띠가 그만큼 오른쪽으로 비켜 섬 (남은 자리의 가운데)
            style={presenting && crumbsRight ? { paddingLeft: crumbsRight + 12 } : undefined}
          >
            <TodayTeaBar
              teas={todayShown ? todayTeas : []}
              large={presenting}
              fromTop={presenting}
              onOpen={(id) => {
                setDetailTab("info");
                setDetailId(id);
              }}
              onHover={setHoverTeaId}
              onEdit={() => setTodayPicker(true)}
              onHide={() => setTodayShown(false)}
            />
          </div>

          <div className="absolute top-3 right-3 z-20">
            <RegionSearch
              search={regionSearch}
              conv={conv}
              regions={regions}
              onSelect={(code) => {
                setFocusTown(null);
                goTo(code);
              }}
              onSelectTown={(t) => {
                goTo(t.county);
                setFocusTown({ code: t.code, county: t.county, zh: t.zh, ko: t.ko, lng: t.lng, lat: t.lat });
              }}
              onSelectLandmark={(m) => {
                const county = m.path[2] ?? m.path[m.path.length - 1];
                goTo(county);
                setFocusTown({
                  code: `lm-${m.id}`,
                  county,
                  zh: m.path[0] === "710000" ? (m.trad ?? m.zh) : m.zh,
                  ko: m.ko,
                  lng: m.lng,
                  lat: m.lat,
                  landmark: { kind: m.kind ?? "mountain", note: m.note },
                });
              }}
            />
          </div>

          <nav ref={crumbsRef} className="absolute top-3 right-14 left-3 flex items-center gap-1 lg:right-auto">
            <AnimatePresence>
              {regionCode !== CHINA && (
                <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}>
                  <Button size="icon-sm" variant="outline" className="bg-card/90 backdrop-blur" onClick={back} aria-label="뒤로">
                    <ChevronLeft />
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
            <ol
              className={cn(
                "flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-lg border bg-card/90 px-2 py-1 shadow-sm backdrop-blur",
                presenting ? "text-xl" : "text-sm",
              )}
            >
              {crumbs.map((code, i) => (
                <li key={code} className="flex shrink-0 items-center">
                  {i > 0 && <ChevronRight className="size-3.5 text-muted-foreground" />}
                  <button
                    onClick={() => (code === regionCode ? null : goTo(code))}
                    className={cn("rounded px-1 text-muted-foreground hover:bg-muted", code === regionCode && "font-medium text-foreground")}
                  >
                    {/* 한글 독음을 먼저, 한자는 작게 */}
                    {code === CHINA ? "전체" : (conv?.toHangul(regionName(code)) ?? "")}
                    <span className="ml-1 font-zh text-xs font-normal text-muted-foreground">{regionName(code)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          <Legend large={presenting} />

          <div className="absolute top-14 left-3 z-20">
            <AnimatePresence>
              {focusTown && (
                <TownCard
                  town={focusTown}
                  teas={teas}
                  regions={regions}
                  conv={conv}
                  admin={admin}
                  onClose={() => setFocusTown(null)}
                  onOpenTea={(id) => {
                    setDetailTab("info");
                    setDetailId(id);
                  }}
                  onAddTea={() => {
                    if (!regions || !conv) return;
                    const origin = makeOrigin(regions, conv, focusTown.county);
                    if (!origin) return;
                    origin.detail = {
                      kind: focusTown.landmark ? "place" : "town",
                      ...(focusTown.landmark ? {} : { code: focusTown.code }),
                      name_zh: focusTown.zh,
                      name_ko: focusTown.ko,
                      ...(focusTown.lng != null && focusTown.lat != null ? { lng: focusTown.lng, lat: focusTown.lat } : {}),
                    };
                    setForm({ open: true, tea: null, parent: null, origins: [origin] });
                  }}
                />
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 목록 */}
        <aside className={cn("flex-col bg-background lg:min-h-0 lg:w-[420px] lg:flex-none", presenting ? "hidden" : "flex")}>
          <div className="space-y-3.5 border-b border-border/70 p-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={regionCode}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-baseline gap-2">
                  <h2 className="font-zh text-[1.75rem] leading-tight font-normal tracking-tight">{curName}</h2>
                  <span className="text-sm font-medium text-muted-foreground">
                    {regionCode === CHINA ? "중국 · 대만 · 일본" : conv?.toHangul(curName)}
                  </span>
                </div>
                {(admin || mapCount > 0) && <MapsButton className="mt-2" count={mapCount} onClick={() => setMapsOpen(true)} />}
              </motion.div>
            </AnimatePresence>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-10"
                placeholder="차·지역 검색 (용정, 龍井, 龙井…)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <FilterChip
                active={drunkOnly}
                color="var(--seal)"
                soft="color-mix(in oklch, var(--seal) 12%, transparent)"
                onClick={() => setDrunkOnly((v) => !v)}
              >
                <CupSoda className="size-3" />
                마신 차
                <span className="opacity-60">
                  {teasInRegion(topTeas, regionCode).filter((t) => (summaries.get(t.id)?.count ?? 0) > 0).length}
                </span>
              </FilterChip>
              <FilterChip active={cats.size === 0} onClick={() => setCats(new Set())}>
                전체
              </FilterChip>
              {TEA_CATEGORIES.map((c) => {
                const m = CATEGORY_META[c];
                const active = cats.has(c);
                return (
                  <FilterChip
                    key={c}
                    active={active}
                    color={m.color}
                    soft={m.soft}
                    onClick={() =>
                      setCats((s) => {
                        const n = new Set(s);
                        if (n.has(c)) n.delete(c);
                        else n.add(c);
                        return n;
                      })
                    }
                  >
                    <span className="size-2 rounded-full" style={{ background: m.color }} />
                    {m.ko.replace(/\(.*\)/, "")}
                    <span className="opacity-60">{counts[c]}</span>
                  </FilterChip>
                );
              })}
            </div>
          </div>

          {/* 모바일은 페이지 전체가 스크롤, 데스크톱은 목록만 스크롤 */}
          <div className="p-4 pb-6 sm:px-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {inRegion.length > 0 ? (
              <motion.ul layout className="space-y-2">
                <AnimatePresence initial={false} mode="popLayout">
                  {inRegion.map((t, i) => (
                    <TeaCard
                      key={t.id}
                      className={i >= mobileLimit ? "max-lg:hidden" : undefined}
                      tea={t}
                      drunk={summaries.get(t.id)}
                      productCount={productsOf.get(t.id)?.length ?? 0}
                      today={todayNumber.get(t.id)}
                      onOpen={(x) => {
                        setDetailTab("info");
                        setDetailId(x.id);
                      }}
                      onHover={setHoverTeaId}
                    />
                  ))}
                </AnimatePresence>
                {inRegion.length > mobileLimit && (
                  <li className="pt-1 lg:hidden">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => setShown({ key: listKey, n: mobileLimit + MOBILE_PAGE * 2 })}
                    >
                      더보기
                      <span className="text-muted-foreground">
                        {mobileLimit} / {inRegion.length}
                      </span>
                      <ChevronDown />
                    </Button>
                  </li>
                )}
              </motion.ul>
            ) : loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground" role="status">
                <Loader2 className="size-4 animate-spin" />
                차 목록을 불러오는 중…
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-muted-foreground">
                <span className="font-zh text-5xl text-border">茶</span>
                <p>{query || cats.size || drunkOnly ? "조건에 맞는 차가 없습니다." : "이 지역에 등록된 차가 없습니다."}</p>
                {admin && (
                  <Button size="sm" variant="outline" onClick={openNewTea}>
                    <Plus /> 이 지역에 차 등록
                  </Button>
                )}
              </div>
            )}
          </div>
        </aside>
      </main>

      {!presenting && <Footer />}

      {/* 차를 고르면 세부 정보가 뜨는 동안 숨었다가, 닫으면 목록으로 돌아옴 */}
      <Dialog open={countTeas.length > 0 && !detailId} onOpenChange={(o) => !o && setCountList(null)}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-baseline gap-2">
              <span className="font-zh text-2xl font-normal">{countList && regionName(countList.code)}</span>
              <span className="font-heading text-lg text-muted-foreground">
                {countList && conv?.toHangul(regionName(countList.code))}
              </span>
            </DialogTitle>
            <DialogDescription>
              {countList?.self ? "이 지역 전역으로 등록된 차" : "등록된 차"} {countTeas.length}종
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2">
            {countTeas.map((t) => (
              <TeaCard
                key={t.id}
                tea={t}
                drunk={summaries.get(t.id)}
                productCount={productsOf.get(t.id)?.length ?? 0}
                today={todayNumber.get(t.id)}
                onOpen={(x) => {
                  setDetailTab("info");
                  setDetailId(x.id);
                }}
                onHover={() => {}}
              />
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      {/* 차를 고르면 그 차 정보가 뜨는 동안 숨었다가, 닫으면 모임 기록으로 돌아옴 */}
      <GatheringDetailDialog
        gathering={detailId || gatheringForm.open ? null : openGathering}
        ordinal={gatheringId ? ordinals.get(gatheringId) : undefined}
        teas={teas}
        admin={admin}
        onOpenChange={(o) => !o && setGatheringId(null)}
        onOpenTea={(id) => {
          setDetailTab("info");
          setDetailId(id);
        }}
        onEdit={(g) => setGatheringForm({ open: true, gathering: g })}
        onDelete={async (g) => {
          try {
            await api.deleteGathering(g.id);
            setGatherings((list) => list.filter((x) => x.id !== g.id));
            setGatheringId(null);
            toast.success("모임 기록을 삭제했습니다.");
          } catch (e) {
            toast.error((e as Error).message);
          }
        }}
      />
      <GatheringFormDialog
        open={gatheringForm.open}
        onOpenChange={(open) => setGatheringForm((f) => ({ ...f, open }))}
        gathering={gatheringForm.gathering}
        teas={teas}
        places={places}
        conv={conv}
        onSaved={(g) => {
          saveGathering(g);
          setGatheringId(g.id);
        }}
      />

      <TeaDetailDialog
        tea={detail}
        onOpenChange={(o) => !o && setDetailId(null)}
        regions={regions}
        admin={admin}
        onEdit={(t) => setForm({ open: true, tea: t, parent: detailParent })}
        onDelete={onDelete}
        thetea={{
          index: thetea.index,
          error: thetea.error,
          onLink: async (t, slug) => onSaved(await api.updateTea(t.id, { thetea_slug: slug })),
        }}
        product={{
          parent: detailParent,
          products: detail && !detail.parent_id ? (productsOf.get(detail.id) ?? []) : [],
          stats: summaries,
          onOpen: (id) => {
            setDetailTab("info");
            setDetailId(id);
          },
          onAdd: () => setForm({ open: true, tea: null, parent: detail }),
        }}
        tasting={{
          tastings: detail ? (detail.parent_id ? (byTea.get(detail.id) ?? []) : familyTastings(detail.id)) : [],
          labelOf: (t) => (detail && t.tea_id !== detail.id ? teaName(t.tea_id) : null),
          error: tastingError,
          tab: detailTab,
          onTabChange: setDetailTab,
          onAdd: () => setTastingForm({ open: true, tasting: null }),
          onEdit: (t) => setTastingForm({ open: true, tasting: t }),
          onDelete: async (t) => {
            try {
              await api.deleteTasting(t.id);
              setTastings((list) => list.filter((x) => x.id !== t.id));
              toast.success("기록을 삭제했습니다.");
            } catch (e) {
              toast.error((e as Error).message);
            }
          },
        }}
        onShowOrigin={(o) => {
          setShownTeaId(detailId);
          setCountList(null);
          setDetailId(null);
          setGatheringId(null);
          changeView("map");
          goTo(o.adcode);
        }}
        club={{
          gatherings: detail
            ? (() => {
                const family = new Set([detail.id, ...(productsOf.get(detail.id) ?? []).map((p) => p.id)]);
                return gatherings.filter((g) => g.teas.some((t) => t.tea_id && family.has(t.tea_id)));
              })()
            : [],
          onOpen: (id) => {
            setDetailId(null);
            setGatheringId(id);
          },
        }}
      />
      <TeaFormDialog
        open={form.open}
        onOpenChange={(open) => setForm((f) => ({ ...f, open }))}
        tea={form.tea}
        parent={form.parent}
        initialOrigins={form.origins}
        editFirstOriginDetail={form.fromMap}
        conv={conv}
        regions={regions}
        regionSearch={regionSearch}
        theteaIndex={thetea.index}
        onSaved={onSaved}
      />
      <TastingFormDialog
        tea={detail}
        tasting={tastingForm.tasting}
        open={tastingForm.open}
        onOpenChange={(open) => setTastingForm((f) => ({ ...f, open }))}
        onSaved={(saved) =>
          setTastings((list) =>
            [saved, ...list.filter((t) => t.id !== saved.id)].sort(
              (a, b) => b.tasted_on.localeCompare(a.tasted_on) || b.created_at.localeCompare(a.created_at),
            ),
          )
        }
      />
      <TastingTimelineSheet
        open={timelineOpen}
        onOpenChange={setTimelineOpen}
        tastings={tastings}
        teas={teas}
        error={tastingError}
        onOpenTea={(id) => {
          setTimelineOpen(false);
          setDetailTab("tastings");
          setDetailId(id);
        }}
      />
      <RegionMapsDialog
        open={mapsOpen}
        onOpenChange={setMapsOpen}
        regionCode={regionCode}
        maps={regionMaps}
        error={mapsError}
        regions={regions}
        regionSearch={regionSearch}
        conv={conv}
        admin={admin}
        editing={editingMap}
        onEditingDone={() => setEditingMap(null)}
        onView={(m) => {
          setMapsOpen(false);
          setViewFromList(true);
          setViewingMap(m);
        }}
        onSaved={(m) => setRegionMaps((list) => (list.some((x) => x.id === m.id) ? list.map((x) => (x.id === m.id ? m : x)) : [...list, m]))}
      />
      <MapViewer
        map={viewingMap}
        regionLabel={viewingMap ? regionLabel(regions, conv, viewingMap.adcode) : ""}
        admin={admin}
        onClose={() => {
          setViewingMap(null);
          if (viewFromList) setMapsOpen(true);
          setViewFromList(false);
        }}
        onEdit={(m) => {
          setViewingMap(null);
          setViewFromList(false);
          setEditingMap(m);
          setMapsOpen(true);
        }}
        onDelete={async (m) => {
          try {
            await api.deleteRegionMap(m.id);
            setRegionMaps((list) => list.filter((x) => x.id !== m.id));
            setViewingMap(null);
            if (viewFromList) setMapsOpen(true);
            setViewFromList(false);
            toast.success("참고 지도를 삭제했습니다.");
          } catch (e) {
            toast.error((e as Error).message);
          }
        }}
      />
      <TodayTeaPicker
        open={todayPicker}
        onOpenChange={setTodayPicker}
        teas={teas}
        selected={todayIds.filter((id) => teas.some((t) => t.id === id))}
        onChange={setTodayIds}
        conv={conv}
      />
      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} onLoggedIn={refreshMe} />
    </div>
  );
}

function Header({
  admin,
  me,
  onLogin,
  onLogout,
  onAdd,
  drunkCount,
  onTimeline,
  onHome,
  onUpdates,
  todayCount,
  onToday,
  view,
  onView,
  gatheringCount,
}: {
  admin: boolean;
  me: Me | null;
  onLogin: () => void;
  onLogout: () => void;
  onAdd: () => void;
  drunkCount: number;
  onTimeline: () => void;
  onHome: () => void;
  onUpdates: () => void;
  todayCount: number;
  onToday: () => void;
  view: View;
  onView: (v: View) => void;
  gatheringCount: number;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <header className="relative z-30 flex flex-wrap items-center gap-x-4 gap-y-2 border-b bg-background px-4 py-2 sm:min-h-16 sm:px-5">
      <button
        type="button"
        onClick={onHome}
        aria-label="처음 지도로"
        className="flex min-w-0 items-center gap-2.5 rounded-lg text-left outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring max-sm:flex-1 max-sm:basis-0"
      >
        <motion.img
          src="/teaggle.jpg"
          alt="Teaggle Club"
          width={36}
          height={36}
          initial={{ rotate: -12, scale: 0.8, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="size-9 shrink-0 rounded-full bg-white object-cover ring-1 ring-border"
        />
        <div className="min-w-0 leading-none">
          <h1 className="truncate font-display text-[1.6rem] sm:text-[2rem] leading-[0.9] whitespace-nowrap">
            Teaggle<span className="text-seal">.</span>
          </h1>
          <p className="mt-1.5 truncate text-[10px] font-medium tracking-[0.18em] whitespace-nowrap text-muted-foreground uppercase">
            Tea map <span className="font-zh tracking-[0.25em] max-sm:hidden">· 中國茶地圖</span>
          </p>
        </div>
      </button>

      <ViewTabs view={view} onView={onView} gatheringCount={gatheringCount} />

      <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5">
        {me?.store === "local" && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="hidden rounded-full border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground sm:inline">
                로컬 저장소
              </span>
            </TooltipTrigger>
            <TooltipContent>Supabase 미설정 — .data/ 폴더에 저장 중</TooltipContent>
          </Tooltip>
        )}
        {CHANGELOG[0] && (
          <Button
            size="sm"
            variant="ghost"
            className="gap-1 px-1 sm:px-2.5"
            onClick={onUpdates}
            aria-label={`${formatDate(CHANGELOG[0].date)} 업데이트 보기`}
          >
            <Sparkles className="text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              {CHANGELOG[0].date.slice(5).replace("-", ".")}
              <span className="hidden sm:inline"> 업데이트</span>
            </span>
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={onToday}
          className={cn("max-sm:px-2", todayCount > 0 && "border-today/60 bg-today/10 hover:bg-today/15")}
          aria-label="오늘의 차 고르기"
        >
          <Star className={cn("text-today-ink", todayCount > 0 && "fill-today")} />
          <span className="hidden sm:inline">오늘의 차</span>
          {todayCount > 0 && <span className="font-medium text-today-ink">{todayCount}</span>}
        </Button>
        <Button size="sm" variant="outline" className="max-sm:px-2" onClick={onTimeline}>
          <CupSoda /> <span className="hidden sm:inline">마신 기록</span>
          {drunkCount > 0 && <span className="text-seal">{drunkCount}</span>}
        </Button>
        {admin && (
          <Button size="sm" className="max-sm:px-2" aria-label="차 등록" onClick={onAdd}>
            <Plus /> <span className="max-sm:hidden">차 등록</span>
          </Button>
        )}
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="테마 전환"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <Sun className="hidden dark:block" />
          <Moon className="dark:hidden" />
        </Button>
        {!me?.authDisabled &&
          (admin ? (
            <Button size="icon-sm" variant="ghost" aria-label="로그아웃" onClick={onLogout}>
              <LogOut />
            </Button>
          ) : (
            <Button size="sm" variant="ghost" className="max-sm:px-2" onClick={onLogin} aria-label="관리자 로그인">
              <LogIn /> <span className="hidden sm:inline">관리자</span>
            </Button>
          ))}
      </div>
    </header>
  );
}

/** 맨 위 탭. 모바일에서는 헤더 아래 줄에 꽉 차게 */
function ViewTabs({ view, onView, gatheringCount }: { view: View; onView: (v: View) => void; gatheringCount: number }) {
  const tabs = [
    { id: "map" as const, label: "차 지도", icon: MapIcon },
    { id: "club" as const, label: "티끌 모임", icon: Users },
    { id: "dahoe" as const, label: "다회 일정", icon: CalendarDays },
  ];
  return (
    <div role="tablist" aria-label="화면" className="flex gap-1 max-sm:order-last max-sm:w-full">
      {tabs.map(({ id, label, icon: Icon }) => {
        const active = view === id;
        return (
          <button
            key={id}
            role="tab"
            aria-selected={active}
            onClick={() => onView(id)}
            className={cn(
              "relative flex items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium transition-colors max-sm:flex-1",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="view-tab"
                className="absolute inset-0 rounded-md bg-secondary"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <Icon className="relative size-3.5" />
            <span className="relative">{label}</span>
            {id === "club" && gatheringCount > 0 && (
              <span className={cn("relative text-xs font-normal tabular-nums", "text-muted-foreground")}>{gatheringCount}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function FilterChip({
  active,
  color,
  soft,
  onClick,
  children,
}: {
  active: boolean;
  color?: string;
  soft?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition",
        active ? "border-transparent" : "border-border/80 bg-card text-foreground/80 hover:border-foreground/20 hover:text-foreground",
        active && !color && "bg-accent text-accent-foreground",
      )}
      style={active && color ? { background: soft, color, boxShadow: `inset 0 0 0 1px ${color}` } : undefined}
    >
      {children}
    </motion.button>
  );
}

function Legend({ large }: { large?: boolean }) {
  return (
    <div
      className={cn(
        "absolute bottom-3 left-3 hidden origin-bottom-left flex-col gap-1 rounded-lg border border-border/70 bg-card/85 px-3 py-2.5 text-xs shadow-sm backdrop-blur-md sm:flex",
        large && "scale-150",
      )}
    >
      <span className="mb-1 text-[10px] font-medium tracking-[0.15em] text-muted-foreground uppercase">6대 다류 · 六大茶類</span>
      {TEA_CATEGORIES.map((c) => (
        <span key={c} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: CATEGORY_META[c].color }} />
          <span className="font-zh">{CATEGORY_META[c].zh}</span>
          <span className="text-muted-foreground">{CATEGORY_META[c].ko}</span>
        </span>
      ))}
    </div>
  );
}

function Footer() {
  return (
    <footer className="shrink-0 border-t border-surface-dark bg-surface-dark px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] text-on-dark dark:border-border">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:justify-between">
        {/* 운영 클럽 */}
        <a href={CLUB.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2.5">
          <motion.img
            src={CLUB.logo}
            alt=""
            width={32}
            height={32}
            className="size-7 rounded-full bg-white object-cover ring-1 ring-on-dark/20"
          />
          <span className="leading-tight">
            <span className="block text-[10px] text-on-dark-soft">이 지도를 운영하는 차 모임</span>
            <span className="text-sm font-medium">
              {CLUB.name} {CLUB.en}
            </span>
          </span>
        </a>
        <div className="flex items-center gap-3">
          <ClubFollowButton size="sm" onDark />
          <span className="text-[11px] text-on-dark-soft">
            만든이 <b className="font-medium text-on-dark">고릴라닷컴</b>
          </span>
        </div>
      </div>
    </footer>
  );
}
