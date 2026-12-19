/**
 * 「다회 일정」 탭 데이터: 차 계정 인스타그램에서 모은 다회 공지.
 * `/dahoe` 스킬(.claude/skills/dahoe)이 새 게시물을 읽고 이 파일을 고칩니다.
 * 살펴보는 계정 목록은 저장소(dahoe_accounts)에 있고, 화면에서 관리자가 더하거나 뺄 수 있습니다.
 * 날짜가 지난 다회는 화면에서 자동으로 「지난 다회」로 내려갑니다.
 */

import type { DahoeAccount } from "@/lib/types";

export interface DahoeEvent {
  id: string;
  /** 열리는 날 (YYYY-MM-DD). 여러 회차·여러 날이면 모두 */
  dates: string[];
  /** 날짜가 정해지지 않은 경우: 이 날까지 수시로 (YYYY-MM-DD) */
  until?: string;
  /** 날짜 옆에 붙이는 말 (1박 2일, 네이버 예약에서 확인 등) */
  dateNote?: string;
  time?: string; // "14:00–16:00", "11:00 / 14:00"
  title: string;
  /** 무엇을 마시는지, 팽주 등 */
  detail?: string;
  /** 공지를 올린 계정 (accounts 의 id) */
  account: string;
  /** 다른 계정과 함께 올린 공지면 그 계정 */
  with?: string;
  place: string;
  address?: string;
  fee?: string;
  apply?: string;
  status?: "open" | "closed" | "waitlist";
  source: string; // 인스타그램 게시물 주소
}

export interface DahoeRegular {
  title: string;
  when: string;
  detail: string;
  account: string;
}

export interface DahoeTrip {
  from: string;
  to: string;
  title: string;
  fee: string;
  account: string;
  note?: string;
  source: string;
}

/** 마지막으로 계정들을 확인한 날 */
export const DAHOE_CHECKED_AT = "2026-12-19";

/** 처음 살펴보던 계정들: 저장소가 비었거나 테이블이 아직 없을 때 쓰고, 화면이 계정 목록을 받기 전에도 보여 줌 */
export const DAHOE_ACCOUNTS: DahoeAccount[] = [
  { id: "donggak_", name: "동각", note: "용산 · 무이암차·자사호 · 다회 신청은 네이버 예약" },
  { id: "lamgaheun", name: "람가헌", note: "보이차 · 차그램 수업(목·토)" },
  { id: "tea_hojin", name: "호진", note: "" },
  { id: "tea_mate_diary", name: "티메이트", note: "입문자 퇴근茶다회" },
  { id: "laoshanghai_official", name: "라오상하이", note: "논현·신촌 · 수요 아침茶 다회, 특별다회, 차산지 여행" },
  { id: "soon_saem", name: "순샘", note: "여주 다루 · 매달 초 일정표 고정 게시물" },
];

const LAO_NONHYEON = "라오상하이 논현점";
const LAO_NONHYEON_ADDR = "서울 강남구 학동로38길 6, 1층";
const DARU = "여주 다루";

export const DAHOE_EVENTS: DahoeEvent[] = [
  {
    id: "lao-wed-1216",
    dates: ["2026-12-16"],
    time: "오전",
    title: "수요 아침茶 다회",
    detail: "이무고수차(생), 만전고수차(생), 만전고수숙차, 육보차 · 팽주 라오반냥 · 찻자리 용어를 중국어로 익히는 시간",
    account: "laoshanghai_official",
    place: LAO_NONHYEON,
    address: LAO_NONHYEON_ADDR,
    fee: "3만 원",
    apply: "DM",
    source: "https://www.instagram.com/p/DgyyhAJzkJj/",
  },
  {
    id: "soon-soso-1216",
    dates: ["2026-12-16"],
    time: "15:00",
    title: "소소다회",
    detail: "무이암차 대홍포, 80년대 진년숙보이산차, 직접 만든 티푸드 · 같은 날 9:00–17:30 소소마켓(기물·차 소분 판매)",
    account: "soon_saem",
    with: "d_d_d_space",
    place: "DDD",
    address: "서울 동대문구 고미술로 43, 6동 126호",
    fee: "4.5만 원",
    apply: "@d_d_d_space DM",
    source: "https://www.instagram.com/p/Dgo12ptAeGT/",
  },
  {
    id: "sosodadam-1217",
    dates: ["2026-12-17"],
    time: "14:00–16:00",
    title: "소소다담 목요 정기다회",
    detail: "하동 무애산방의 한국차와 비슷한 중국차 비교(무애청홍·소심란, 무애잭살·기문), 소청감, 짜이, 와인 냉침 · 팽주 다정",
    account: "laoshanghai_official",
    with: "chaoolongtea",
    place: "라오상하이 신촌점",
    fee: "2만 원",
    apply: "@chaoolongtea 프로필 링크",
    status: "closed",
    source: "https://www.instagram.com/p/Dgww_fcSxqs/",
  },
  {
    id: "lao-taiwan-sinchon-1218",
    dates: ["2026-12-18"],
    time: "14:00–17:00",
    title: "대만차 특별다회 · 신촌",
    detail: "목책철관음, 문산포종, 동방미인 등 11종 시음, 일월담 홍차 두 가지 5g씩 선물, 시음한 차는 소분 구입 가능 · 팽주 해마",
    account: "laoshanghai_official",
    place: "라오상하이 신촌점",
    fee: "3.5만 원",
    apply: "DM",
    source: "https://www.instagram.com/p/Dg4ftNyTG78/",
  },
  {
    id: "acha-32",
    dates: ["2026-12-18"],
    time: "16:00–17:30 / 19:00–20:30",
    title: "아차茶! Ep.32 굿바이 2026",
    detail: "이솔 × 라오상하이 정기 다회의 송년회 · 팽주 김이솔",
    account: "laoshanghai_official",
    with: "soltea_time",
    place: LAO_NONHYEON,
    address: LAO_NONHYEON_ADDR,
    fee: "2만 원",
    apply: "@soltea_time 프로필 링크",
    source: "https://www.instagram.com/p/Dg4kBN5krux/",
  },
  {
    id: "teamate-teasangsik",
    dates: ["2026-12-18"],
    time: "19:00–21:00",
    title: "연말 다회 2026 TEA상식",
    detail: "차 테이블 3개에 20여 종, 다랑 다식 뷔페, 올해의 차 시상식, 차 교환 스테이션 · 여러 팽주 함께",
    account: "tea_mate_diary",
    with: "darang3317",
    place: "다랑",
    address: "서울 영등포구 국회대로53길 28, 지하 1층",
    fee: "3만 원",
    apply: "대기 신청은 @tea_mate_diary DM",
    status: "waitlist",
    source: "https://www.instagram.com/p/DgZno1co-5m/",
  },
  {
    id: "soon-dawn-1218",
    dates: ["2026-12-18", "2026-12-19"],
    dateNote: "1박 2일",
    title: "새벽차회 (티 스테이)",
    detail: "자연 속에서 차와 새벽 공기를 느끼는 맞춤형 티 스테이 · 상세 내용은 추후 공지",
    account: "soon_saem",
    place: DARU,
    fee: "22만 원",
    apply: "DM 또는 인스타 전화",
    source: "https://www.instagram.com/p/DgU3Vk-AX5B/",
  },
  {
    id: "soon-teacourse-dec",
    dates: ["2026-12-24", "2026-12-25", "2026-12-31"],
    time: "11:00 / 14:00",
    title: "겨울 티코스",
    account: "soon_saem",
    place: DARU,
    fee: "4.5만 원",
    apply: "DM 또는 인스타 전화",
    source: "https://www.instagram.com/p/DgU3Vk-AX5B/",
  },
  {
    id: "teamate-sam-ep07-1221",
    dates: ["2026-12-21"],
    time: "19:00–21:00",
    title: "취향의 샘 EP.07 「오만과 편견」",
    detail: "소설 「오만과 편견」 이야기와 함께하는 테마 다회 · 금훤, 서요량다원 동방미인, 주씨차창 정산소종, 루피시아 캐롤, 포트넘앤메이슨 남산블렌드 · 팽주 샘",
    account: "tea_mate_diary",
    place: LAO_NONHYEON,
    address: LAO_NONHYEON_ADDR,
    fee: "2만 원",
    apply: "@tea_mate_diary 프로필 링크",
    status: "closed",
    source: "https://www.instagram.com/p/Dg6-aIKOH7P/",
  },
  {
    id: "lao-taiwan-nonhyeon-a",
    dates: ["2026-12-27"],
    time: "11:00–13:00 (A반)",
    title: "대만차 특별다회 · 논현",
    detail: "대만 차산지 답사 이야기와 11종 시음, 일월담 홍차 두 가지 5g씩 선물 · 팽주 라오반장",
    account: "laoshanghai_official",
    place: LAO_NONHYEON,
    address: LAO_NONHYEON_ADDR,
    fee: "3.5만 원",
    apply: "DM",
    source: "https://www.instagram.com/p/DgwKmAQT_QX/",
  },
  {
    id: "lao-taiwan-nonhyeon-b",
    dates: ["2026-12-28"],
    time: "14:00–16:00 (B반)",
    title: "대만차 특별다회 · 논현",
    detail: "A반과 같은 구성 · 팽주 라오반장",
    account: "laoshanghai_official",
    place: LAO_NONHYEON,
    address: LAO_NONHYEON_ADDR,
    fee: "3.5만 원",
    apply: "DM",
    source: "https://www.instagram.com/p/DgwKmAQT_QX/",
  },
  {
    id: "sol-taiwan-cert-0115",
    dates: ["2027-01-15", "2027-01-22"],
    time: "11:00–18:00",
    title: "대만특색차 국제증서반 (2회차 클래스)",
    detail: "대만 농업부 차개장(TBRS) 주관 과정 · 대만차 산업·산지·우리는 법 12시간 강의, 한국어 진행 · 자격시험과 현지 다원 견학은 따로",
    account: "laoshanghai_official",
    with: "soltea_time",
    place: LAO_NONHYEON,
    address: LAO_NONHYEON_ADDR,
    fee: "50만 원",
    apply: "@soltea_time 프로필 링크 구글폼",
    source: "https://www.instagram.com/p/Dg8-i8gAVtj/",
  },
  {
    id: "donggak-yearend",
    dates: [],
    until: "2026-12-31",
    dateNote: "12월 중 · 날짜는 네이버 예약에서",
    title: "연말 특별 다회",
    detail:
      "2025 천심촌 투차절 장원 육계·대홍포, 2025 고정 노총수선, 빙도노채 대단주 또는 미지 일류고수, 복정 100년 채차 백호은침, 그날의 차 한 가지 · 4명 이상이면 따로 날짜를 잡아 줌",
    account: "donggak_",
    place: "동각",
    address: "서울 용산구 회나무로28길 1, 3층",
    fee: "12만 원",
    apply: "네이버 예약, DM",
    source: "https://www.instagram.com/p/Dgoz7ffD_1s/",
  },

  // 지난 다회 (2주 지나면 지움)
  {
    id: "soon-season-dec",
    dates: ["2026-12-11", "2026-12-12"],
    time: "11:00–14:00",
    title: "계절 다회 「머묾」",
    detail: "대홍포와 고구마 뺏데기죽, 무이산 야생홍차와 바스크 치즈케이크, 사찰 과일탕, 말차와 홍시 양갱",
    account: "soon_saem",
    place: DARU,
    fee: "9만 원",
    source: "https://www.instagram.com/p/DgjarhKAYss/",
  },
  {
    id: "acha-31",
    dates: ["2026-12-11"],
    time: "19:00–20:30",
    title: "아차茶! Ep.31 아재입맛 편",
    account: "laoshanghai_official",
    with: "soltea_time",
    place: LAO_NONHYEON,
    fee: "2만 원",
    status: "closed",
    source: "https://www.instagram.com/p/DgmPrisEnoC/",
  },
  {
    id: "lao-wed-1209",
    dates: ["2026-12-09"],
    time: "오전",
    title: "수요 아침茶 홍차다회",
    detail: "기문모봉, 금준미, 정산소종, 일월담 아쌈",
    account: "laoshanghai_official",
    place: LAO_NONHYEON,
    fee: "3만 원",
    source: "https://www.instagram.com/p/DglslONpK-L/",
  },
  {
    id: "teamate-1207",
    dates: ["2026-12-07"],
    time: "19:00–21:00",
    title: "12월의 퇴근茶다회",
    detail: "입문자 다회 · 백호은침, 군산은침, 봉황단총, 육계, 밀향홍차, 만전 고수 숙차",
    account: "tea_mate_diary",
    place: LAO_NONHYEON,
    fee: "2만 원",
    status: "closed",
    source: "https://www.instagram.com/p/DgcbyLKurCT/",
  },
];

/** 매주·매달 열려 그때그때 공지하는 모임 */
export const DAHOE_REGULARS: DahoeRegular[] = [
  {
    title: "수요 아침茶 다회",
    when: "매주 수요일 아침",
    detail: "라오상하이 논현점 · 3만 원 · 주 초에 공지",
    account: "laoshanghai_official",
  },
  {
    title: "아차茶! 이솔 × 라오상하이",
    when: "매주 금요일 저녁",
    detail: "라오상하이 논현점 · 2만 원 · @soltea_time 프로필 링크로 신청",
    account: "laoshanghai_official",
  },
  {
    title: "퇴근茶다회",
    when: "한 달에 한 번, 월요일 19–21시",
    detail: "입문자 다회 · 라오상하이 논현점 · 2만 원",
    account: "tea_mate_diary",
  },
  {
    title: "차그램(茶+에니어그램) 수업",
    when: "목요일 오전·저녁, 토요일 오전·격주 오후",
    detail: "람가헌",
    account: "lamgaheun",
  },
];

export const DAHOE_TRIPS: DahoeTrip[] = [
  {
    from: "2027-01-23",
    to: "2027-01-27",
    title: "대만 차산지 여행 (4박 5일)",
    fee: "200만 원",
    account: "laoshanghai_official",
    note: "항공·4성급 호텔·차량·식사 포함",
    source: "https://www.instagram.com/p/Ddk166ME24V/",
  },
  {
    from: "2027-03-24",
    to: "2027-03-30",
    title: "운남 서쌍판납 차산지 여행 (6박 7일)",
    fee: "220만 원",
    account: "laoshanghai_official",
    note: "고육대 차산·포랑산·경매 차산 · 출발 확정",
    source: "https://www.instagram.com/p/De5xmbTE1cS/",
  },
];
