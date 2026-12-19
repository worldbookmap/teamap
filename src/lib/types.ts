export const TEA_CATEGORIES = ["green", "white", "yellow", "oolong", "black", "dark"] as const;
export type TeaCategory = (typeof TEA_CATEGORIES)[number];

export type RegionLevel = "province" | "city" | "district";

/** 현·구보다 세부 산지: 향·진(乡镇) 또는 차산·마을 등 직접 입력한 곳 */
export interface OriginDetail {
  kind: "town" | "place";
  /** 향·진 코드 (kind=town 일 때, 9자리) */
  code?: string;
  name_zh: string;
  name_ko: string;
  /** 지도에 찍은 위치 (경도, 위도) */
  lng?: number;
  lat?: number;
}

/** 차의 산지. path 는 [성, 시, 현] 순서의 adcode 목록 (지정한 단계까지만) */
export interface TeaOrigin {
  adcode: string;
  path: string[];
  name_zh: string;
  name_ko: string;
  level: RegionLevel;
  detail?: OriginDetail;
}

/** 차 설명을 돕는 사진 (찻잎·탕색·엽저·포장·차밭 등) 과 그 설명 */
export interface TeaFigure {
  src: string;
  caption: string;
}

export interface Tea {
  id: string;
  name_zh: string; // 간체
  name_zh_trad: string; // 번체
  name_ko: string; // 한글 독음
  category: TeaCategory;
  description: string;
  images: string[];
  /** 설명용 사진 (대표 사진과 따로, 설명 아래에 캡션과 함께 표시) */
  figures: TeaFigure[];
  origins: TeaOrigin[];
  /** 상위 차 (예: 7542 → 普洱茶). 없으면 대표 차 */
  parent_id: string | null;
  /** 제조사·차창 (예: 勐海茶厂) */
  maker: string;
  /**
   * 연결한 thetea.app 백과사전 글 (예: xihu-longjing).
   * null 이면 이름으로 자동으로 찾고, 빈 문자열이면 연결하지 않음
   */
  thetea_slug: string | null;
  created_at: string;
  updated_at: string;
}

export type TeaInput = Omit<Tea, "id" | "created_at" | "updated_at">;

/** 내가 마신 기록 (시음 노트) */
export interface Tasting {
  id: string;
  tea_id: string;
  tasted_on: string; // YYYY-MM-DD
  rating: number | null; // 0.5 ~ 5
  price: number | null; // 원
  amount: string; // 가격 기준 양 (예: 50g, 1편 357g)
  shop: string; // 구매처
  vintage: string; // 생산 연도·시기 (예: 2023 명전)
  brewing: string; // 우림 정보 (예: 95℃ · 5g · 110ml · 10초)
  aroma: string; // 향
  taste: string; // 맛
  note: string; // 메모
  photos: string[];
  created_at: string;
  updated_at: string;
}

export type TastingInput = Omit<Tasting, "id" | "created_at" | "updated_at">;

/** 지역마다 붙이는 참고 지도 (차산 지도, 옛 지도, 외부 지도 링크 등) */
export interface RegionMap {
  id: string;
  adcode: string; // 지역 (성·시·현)
  title: string;
  description: string; // 설명·출처
  images: string[];
  link: string; // 외부 지도 주소 (선택)
  created_at: string;
  updated_at: string;
}

export type RegionMapInput = Omit<RegionMap, "id" | "created_at" | "updated_at">;

/** 티끌 모임 종류: 정기모임 · 벙개모임 */
export const GATHERING_KINDS = ["regular", "casual"] as const;
export type GatheringKind = (typeof GATHERING_KINDS)[number];

/** 모임에서 마신 차. tea_id 가 있으면 등록된 차와 연결, name 은 표시용 이름(연결이 끊겨도 남음) */
export interface GatheringTea {
  tea_id: string | null;
  name: string;
  /** 고른 차 뒤에 덧붙이는 말 (예: 2006년산). 연결된 차는 그대로 */
  note?: string;
}

/** 티끌 모임 기록 */
export interface Gathering {
  id: string;
  kind: GatheringKind;
  held_on: string; // YYYY-MM-DD
  time: string; // HH:MM (선택, 없으면 "")
  title: string; // 선택
  place: string;
  photos: string[];
  teas: GatheringTea[];
  note: string;
  created_at: string;
  updated_at: string;
}

export type GatheringInput = Omit<Gathering, "id" | "created_at" | "updated_at">;

/** 「다회 일정」 탭에서 다회 공지를 모으는 인스타그램 계정 */
export interface DahoeAccount {
  id: string; // 인스타그램 계정 (@ 없이, 소문자)
  name: string; // 보여 줄 이름 (가게·팽주)
  note: string; // 위치·주력 차 등 한 줄 (없으면 "")
  created_at?: string;
}

export type DahoeAccountInput = Omit<DahoeAccount, "created_at">;

/** 다회 일정 갱신 한 번 (자동 일정이나 관리자의 「지금 갱신」). 맥의 scripts/dahoe-runner.mts 가 실행합니다 */
export interface DahoeRun {
  id: string;
  trigger: "manual" | "schedule";
  status: "requested" | "running" | "done" | "failed";
  requested_at: string;
  started_at: string | null;
  finished_at: string | null;
  /** 마친 뒤 결과 요약이나 실패 이유 */
  message: string;
}
