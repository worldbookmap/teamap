import type { OriginDetail } from "@/lib/types";

/**
 * 지도에 산 모양으로 그려 두는 이름난 차산 (kind: "lake" 면 호수, "village" 면 차 마을 집 모양).
 * path 는 [성, 시·현, 향·진] adcode — 그중 한 곳의 지도를 볼 때 표시합니다.
 */
export interface Landmark {
  id: string;
  /** 간체 */
  zh: string;
  /** 번체 (대만은 지도에 번체로, 나머지는 마우스를 올렸을 때만) */
  trad?: string;
  ko: string;
  lng: number;
  lat: number;
  path: string[];
  /** 마우스를 올리면 보이는 설명 */
  note?: string;
  /** 기본은 산. 호수는 lng·lat 이 호수 가운데, 마을은 집 모양 */
  kind?: "mountain" | "lake" | "village";
}

export const LANDMARKS: Landmark[] = [
  {
    id: "dongding",
    zh: "冻顶山",
    trad: "凍頂山",
    ko: "동정산",
    // OpenStreetMap 봉우리 위치 (남투현 녹곡향, 기린담 서쪽)
    lng: 120.7654166,
    lat: 23.7506083,
    path: ["710000", "710700", "710707"],
    note: "동정오룡(凍頂烏龍)의 산지",
  },
  {
    id: "wudong",
    zh: "乌岽山",
    trad: "烏崬山",
    ko: "오동산",
    // OpenStreetMap 봉우리 위치 (광동성 조주시 조안구 봉황진)
    lng: 116.647901,
    lat: 23.955589,
    path: ["440000", "445100", "445103"],
    note: "봉황단총(鳳凰單欉)의 산지 · 봉황진",
  },
  {
    id: "wuyi",
    zh: "武夷山",
    ko: "무이산",
    // 무이산 풍경구 가운데 천유봉(天游峰) 자리 (OpenStreetMap) — 암차가 나는 정암(正岩) 지역
    lng: 117.948445,
    lat: 27.655581,
    path: ["350000", "350700", "350782"],
    note: "무이암차(武夷岩茶) · 대홍포(大紅袍)의 산지",
  },
  {
    id: "jiulongke",
    zh: "九龙窠",
    trad: "九龍窠",
    ko: "구룡과",
    // OpenStreetMap 대홍포 모수(大红袍 母树) 자리 (구룡과 골짜기 절벽 아래)
    lng: 117.955261,
    lat: 27.671373,
    path: ["350000", "350700", "350782"],
    note: "대홍포(大紅袍) 모수(母樹) 여섯 그루가 자라는 골짜기 · 정암",
  },
  {
    id: "huiyuankeng",
    zh: "慧苑坑",
    ko: "혜원갱",
    // OpenStreetMap 혜원사(慧苑寺) 자리 (삼갱양간의 하나)
    lng: 117.954588,
    lat: 27.67801,
    path: ["350000", "350700", "350782"],
    note: "삼갱양간(三坑兩澗)의 하나 · 정암 육계·수선",
  },
  {
    id: "niulankeng",
    zh: "牛栏坑",
    trad: "牛欄坑",
    ko: "우란갱",
    // OpenStreetMap '牛栏坑到天心寺' 길 가운데 (삼갱양간의 하나)
    lng: 117.969099,
    lat: 27.676762,
    path: ["350000", "350700", "350782"],
    note: "우란갱 육계 '우육(牛肉)'의 골짜기 · 삼갱양간(三坑兩澗)의 하나",
  },
  {
    id: "matouyan",
    zh: "马头岩",
    trad: "馬頭岩",
    ko: "마두암",
    // OpenStreetMap 마두암 자리 (천심영락선사 남서쪽)
    lng: 117.962025,
    lat: 27.667265,
    path: ["350000", "350700", "350782"],
    note: "마두암 육계 '마육(馬肉)'의 산지 · 정암",
  },
  {
    id: "tianxin",
    zh: "天心村",
    ko: "천심촌",
    // OpenStreetMap 마을 위치 (무이가도, 천심영락선사 북쪽)
    lng: 117.975674,
    lat: 27.681638,
    path: ["350000", "350700", "350782"],
    note: "정암(正岩) 암차 농가가 모인 마을 · 천심영락선사(天心永樂禪寺) 옆",
    kind: "village",
  },
  {
    id: "huangbo",
    zh: "黄柏村",
    trad: "黃柏村",
    ko: "황백촌",
    // OpenStreetMap 마을 위치 (무이산시 북쪽, 숭양계 가)
    lng: 117.962229,
    lat: 27.717583,
    path: ["350000", "350700", "350782"],
    note: "반암(半岩)·주차(洲茶) 암차가 나는 마을",
    kind: "village",
  },
  {
    id: "caodun",
    zh: "曹墩村",
    ko: "조돈촌",
    // OpenStreetMap 마을 위치 (성촌진 서쪽)
    lng: 117.846512,
    lat: 27.645762,
    path: ["350000", "350700", "350782"],
    note: "무이암차를 만드는 집안이 많은 차 마을 · 성촌진",
    kind: "village",
  },
  {
    id: "tongmu",
    zh: "桐木村",
    ko: "동목촌",
    // OpenStreetMap 마을 위치 (무이산 국가자연보호구, 동목계 가)
    lng: 117.675563,
    lat: 27.750692,
    path: ["350000", "350700", "350782"],
    note: "정산소종(正山小種)·금준미(金駿眉)의 고향 마을 · 동목관",
    kind: "village",
  },
  {
    id: "huangshan",
    zh: "黄山",
    ko: "황산",
    // OpenStreetMap 위치 (주봉 연화봉(蓮花峰))
    lng: 118.1652327,
    lat: 30.1271128,
    path: ["340000", "341000", "341003"],
    note: "황산모봉(黃山毛峰)의 산지",
  },
  {
    id: "alishan",
    zh: "阿里山",
    ko: "아리산",
    // OpenStreetMap 위치 (가의현 아리산향, 아리산역 자리)
    lng: 120.8043442,
    lat: 23.5100028,
    path: ["710000", "710900", "710918"],
    note: "아리산 고산차(阿里山高山茶)의 산지",
  },
  {
    id: "shifeng",
    zh: "狮峰山",
    trad: "獅峰山",
    ko: "사자봉",
    // OpenStreetMap 위치 (항주 서호구)
    lng: 120.0925096,
    lat: 30.2158137,
    path: ["330000", "330100", "330106"],
    note: "서호용정(西湖龍井) 사·룡·운·호·매 중 '사(獅)'",
  },
  {
    id: "wuyun",
    zh: "五云山",
    trad: "五雲山",
    ko: "오운산",
    // OpenStreetMap 위치 (항주 서호구)
    lng: 120.0952294,
    lat: 30.1983844,
    path: ["330000", "330100", "330106"],
    note: "서호용정(西湖龍井) 사·룡·운·호·매 중 '운(雲)'",
  },
  {
    id: "longjing",
    zh: "龙井村",
    trad: "龍井村",
    ko: "용정촌",
    // OpenStreetMap 마을 위치 (항주 서호구, 사자봉 동쪽)
    lng: 120.098065,
    lat: 30.2218656,
    path: ["330000", "330100", "330106"],
    note: "서호용정(西湖龍井) 사·룡·운·호·매 중 '룡(龍)'",
  },
  {
    id: "hupao",
    zh: "虎跑",
    ko: "호포",
    // OpenStreetMap 대자산(大慈山) 봉우리 — 그 아래에 호포천(虎跑泉)
    lng: 120.1326046,
    lat: 30.2109222,
    path: ["330000", "330100", "330106"],
    note: "서호용정(西湖龍井) 사·룡·운·호·매 중 '호(虎)' · 대자산 기슭 호포천 일대",
  },
  {
    id: "meijiawu",
    zh: "梅家坞",
    trad: "梅家塢",
    ko: "매가오",
    // OpenStreetMap 마을 안 위치 (항주 서호구 매령남로)
    lng: 120.0804342,
    lat: 30.195272,
    path: ["330000", "330100", "330106"],
    note: "서호용정(西湖龍井) 사·룡·운·호·매 중 '매(梅)'",
  },
  {
    id: "fenghuang",
    zh: "凤凰山",
    trad: "鳳凰山",
    ko: "봉황산",
    // OpenStreetMap 위치 (주봉 봉조계(鳳鳥髻), 조안구 봉황진)
    lng: 116.598501,
    lat: 23.9120944,
    path: ["440000", "445100", "445103"],
    note: "봉황단총(鳳凰單欉)의 산지",
  },
  {
    id: "junshan",
    zh: "君山",
    ko: "군산",
    // OpenStreetMap 위치 (악양시 군산구 군산도)
    lng: 113.0001083,
    lat: 29.3551941,
    path: ["430000", "430600", "430611"],
    note: "군산은침(君山銀針)의 산지 · 동정호 안의 섬",
  },
  {
    id: "jingmai",
    zh: "景迈山",
    trad: "景邁山",
    ko: "징마이산",
    // OpenStreetMap 위치 (란창현 혜민진 징마이산 고차림)
    lng: 99.9884761,
    lat: 22.1846532,
    path: ["530000", "530800", "530828"],
    note: "징마이산 고차림(古茶林) · 보이차 산지 (세계유산)",
  },
  {
    id: "yiwu",
    zh: "易武山",
    ko: "이우산",
    // OpenStreetMap 위치 (멍라현 이우진 자리)
    lng: 101.4693972,
    lat: 21.9811738,
    path: ["530000", "532800", "532823"],
    note: "이우 보이차(易武普洱)의 산지",
  },
  {
    id: "xigui",
    zh: "昔归山",
    trad: "昔歸山",
    ko: "석귀산",
    // OpenStreetMap 봉우리 위치 (임창시 임상구 방동향, 란창강 기슭)
    lng: 100.3842124,
    lat: 23.922328,
    path: ["530000", "530900", "530902"],
    note: "석귀(昔歸) 보이차의 산지 · 방동향",
  },
  {
    id: "mengku-daxueshan",
    zh: "勐库大雪山",
    trad: "勐庫大雪山",
    ko: "맹고 대설산",
    // OpenStreetMap 봉우리 위치 (쌍강현 맹고진 서쪽)
    lng: 99.7893532,
    lat: 23.7038967,
    path: ["530000", "530900", "530925"],
    note: "맹고 대설산 야생 고차수 군락 · 쌍강현 맹고진",
  },
  {
    id: "bingdao",
    zh: "冰岛老寨",
    trad: "冰島老寨",
    ko: "빙도노채",
    // 빙도노채(冰岛老寨): 북위 23°42′24″, 동경 99°53′35″ (사용자 제공, 쌍강현 맹고진)
    lng: 99.893056,
    lat: 23.706667,
    path: ["530000", "530900", "530925"],
    note: "빙도(冰島) 보이차의 산지 · 빙도노채, 쌍강현 맹고진",
    kind: "village",
  },
  {
    id: "baiying",
    zh: "白莺山",
    trad: "白鶯山",
    ko: "백앵산",
    // 대략 북위 24°32′, 동경 100°20′ (사용자 제공, 운현 만만진 란창강 서쪽)
    lng: 100.333333,
    lat: 24.533333,
    path: ["530000", "530900", "530922"],
    note: "백앵산(白鶯山) 고차원 · 운현 만만진",
  },
  {
    id: "laobanzhang",
    zh: "老班章",
    ko: "노반장",
    // OpenStreetMap 마을 위치 (맹해현 포랑산향)
    lng: 100.49711,
    lat: 21.73172,
    path: ["530000", "532800", "532822"],
    note: "'보이차의 왕' 노반장(老班章) 고수차의 마을 · 맹해현 포랑산향",
    kind: "village",
  },
  {
    id: "xinbanzhang",
    zh: "新班章",
    ko: "신반장",
    // OpenStreetMap 마을 위치 (맹해현 포랑산향, 노반장 남서쪽)
    lng: 100.45238,
    lat: 21.69708,
    path: ["530000", "532800", "532822"],
    note: "신반장(新班章) 고수차의 마을 · 맹해현 포랑산향",
    kind: "village",
  },
  {
    id: "laomane",
    zh: "老曼峨",
    ko: "노만아",
    // OpenStreetMap 마을 위치 (맹해현 포랑산향)
    lng: 100.41609,
    lat: 21.66012,
    path: ["530000", "532800", "532822"],
    note: "쓴맛이 센 노만아(老曼峨) 고수차의 마을 · 맹해현 포랑산향",
    kind: "village",
  },
  {
    id: "pasha",
    zh: "帕沙",
    ko: "파사",
    // OpenStreetMap 마을 위치 (맹해현 격랑화향)
    lng: 100.55043,
    lat: 21.82949,
    path: ["530000", "532800", "532822"],
    note: "파사(帕沙) 고수차의 마을 · 맹해현 격랑화향",
    kind: "village",
  },
  {
    id: "xiaomengsong",
    zh: "小勐宋",
    ko: "소맹송",
    // OpenStreetMap 勐宋村 위치 (경홍시 맹룡진, 맹해현 맹송향의 '대맹송'과 구분해 소맹송이라 부름)
    lng: 100.50834,
    lat: 21.49496,
    path: ["530000", "532800", "532801"],
    note: "소맹송(小勐宋) 고수차의 마을 · 경홍시 맹룡진 맹송촌",
    kind: "village",
  },
  {
    id: "guafengzhai",
    zh: "刮风寨",
    trad: "颳風寨",
    ko: "괄풍채",
    // OpenStreetMap 마을 위치 (맹랍현 이무진, 라오스 국경 가까이)
    lng: 101.60173,
    lat: 22.03489,
    path: ["530000", "532800", "532823"],
    note: "괄풍채(刮風寨) 고수차의 마을 · 맹랍현 이무진",
    kind: "village",
  },
  {
    id: "mahei",
    zh: "麻黑",
    ko: "마흑",
    // OpenStreetMap 마을 위치 (맹랍현 이무진)
    lng: 101.49,
    lat: 22.01756,
    path: ["530000", "532800", "532823"],
    note: "이무 마흑(麻黑) 고수차의 마을 · 맹랍현 이무진",
    kind: "village",
  },
  {
    id: "luoshuidong",
    zh: "落水洞",
    ko: "낙수동",
    // OpenStreetMap 마을 위치 (맹랍현 이무진, 차마고도 옛길)
    lng: 101.48194,
    lat: 22.00709,
    path: ["530000", "532800", "532823"],
    note: "이무 낙수동(落水洞) 고수차의 마을 · 차마고도 옛길",
    kind: "village",
  },
  {
    id: "yibang",
    zh: "倚邦",
    ko: "의방",
    // OpenStreetMap 마을 위치 (맹랍현 상명향)
    lng: 101.32391,
    lat: 22.20989,
    path: ["530000", "532800", "532823"],
    note: "고육대차산 의방(倚邦)의 옛 마을 · 맹랍현 상명향",
    kind: "village",
  },
  {
    id: "mengding",
    zh: "蒙顶山",
    trad: "蒙頂山",
    ko: "몽정산",
    // OpenStreetMap 위치 (아안시 명산구)
    lng: 103.0459664,
    lat: 30.0839973,
    path: ["510000", "511800", "511803"],
    note: "몽정감로(蒙頂甘露)·몽정황아(蒙頂黃芽)의 산지",
  },
  {
    id: "lushan",
    zh: "庐山",
    trad: "廬山",
    ko: "여산",
    // OpenStreetMap 위치 (주봉 한양봉(漢陽峰))
    lng: 115.9553713,
    lat: 29.5009084,
    path: ["360000", "360400", "360483"],
    note: "여산운무(廬山雲霧)의 산지",
  },
  {
    id: "dongting-east",
    zh: "洞庭东山",
    trad: "洞庭東山",
    ko: "동정동산",
    // OpenStreetMap 위치 (주봉 막리봉(莫釐峰), 소주 오중구)
    lng: 120.3894991,
    lat: 31.1003028,
    path: ["320000", "320500", "320506"],
    note: "동정벽라춘(洞庭碧螺春)의 산지 · 태호 동산",
  },
  {
    id: "dongting-west",
    zh: "洞庭西山",
    ko: "동정서산",
    // OpenStreetMap 위치 (주봉 표묘봉(縹緲峰), 소주 오중구)
    lng: 120.2558923,
    lat: 31.113541,
    path: ["320000", "320500", "320506"],
    note: "동정벽라춘(洞庭碧螺春)의 산지 · 태호 서산(섬)",
  },
  {
    id: "houkeng",
    zh: "猴坑",
    ko: "후갱",
    // OpenStreetMap 마을 위치 (황산구 신명향, 태평호 북쪽)
    lng: 118.171973,
    lat: 30.370375,
    path: ["340000", "341000", "341003"],
    note: "태평후괴(太平猴魁)가 처음 난 마을 · 황산구 신명향",
    kind: "village",
  },
  {
    id: "fuxi",
    zh: "富溪村",
    ko: "부계촌",
    // OpenStreetMap 마을 위치 (휘주구 부계향, 황산 남쪽 기슭)
    lng: 118.21831,
    lat: 30.00089,
    path: ["340000", "341000", "341004"],
    note: "황산모봉(黃山毛峰)의 산지 마을 · 휘주구 부계향",
    kind: "village",
  },
  {
    id: "anji-daxi",
    zh: "大溪村",
    ko: "대계촌",
    // OpenStreetMap 마을 위치 (안길현 천황평진)
    lng: 119.60346,
    lat: 30.447309,
    path: ["330000", "330500", "330523"],
    note: "안길백차(安吉白茶) '백차조(白茶祖)' 고목이 있는 마을 · 천황평진",
    kind: "village",
  },
  {
    id: "songyan",
    zh: "松岩村",
    trad: "松巖村",
    ko: "송암촌",
    // OpenStreetMap 마을 위치 (안계현 서평진)
    lng: 117.92026,
    lat: 25.001936,
    path: ["350000", "350500", "350524"],
    note: "철관음(鐵觀音) 위음설(魏蔭說)의 마을 · 안계현 서평진",
    kind: "village",
  },
  {
    id: "yaoyang",
    zh: "尧阳村",
    trad: "堯陽村",
    ko: "요양촌",
    // OpenStreetMap 마을 위치 (안계현 서평진)
    lng: 117.945812,
    lat: 25.004724,
    path: ["350000", "350500", "350524"],
    note: "철관음(鐵觀音) 왕사양설(王士讓說)의 마을 · 안계현 서평진",
    kind: "village",
  },
  {
    id: "lingshan",
    zh: "灵山村",
    trad: "靈山村",
    ko: "영산촌",
    // OpenStreetMap 마을 위치 (서호구 쌍포진, 전당강 가)
    lng: 120.036479,
    lat: 30.125338,
    path: ["330000", "330100", "330106"],
    note: "구곡홍매(九曲紅梅)의 산지 마을 · 서호구 쌍포진",
    kind: "village",
  },
  {
    id: "wengji",
    zh: "翁基",
    ko: "옹기",
    // OpenStreetMap 마을 위치 (란창현 혜민진 망경촌, 경매산)
    lng: 99.9894,
    lat: 22.173676,
    path: ["530000", "530800", "530828"],
    note: "경매산 포랑족 옛 마을 · 천년 고차원 속 경매 보이차",
    kind: "village",
  },
  {
    id: "nuogang",
    zh: "糯岗",
    trad: "糯崗",
    ko: "나강",
    // OpenStreetMap 마을 위치 (란창현 혜민진, 경매산 북쪽)
    lng: 99.99987,
    lat: 22.216683,
    path: ["530000", "530800", "530828"],
    note: "경매산 태족 옛 마을 · 경매 보이차",
    kind: "village",
  },
  {
    id: "guadun",
    zh: "挂墩",
    trad: "掛墩",
    ko: "괘돈",
    // OpenStreetMap 마을 위치 (무이산시 성촌진 동목촌 서쪽)
    lng: 117.636177,
    lat: 27.736988,
    path: ["350000", "350700", "350782"],
    note: "정산소종(正山小種)이 나는 동목관 안쪽 옛 마을",
    kind: "village",
  },
  {
    id: "miaowan",
    zh: "庙湾",
    trad: "廟灣",
    ko: "묘만",
    // OpenStreetMap 마을 위치 (무이산시 성촌진 동목촌)
    lng: 117.689084,
    lat: 27.775239,
    path: ["350000", "350700", "350782"],
    note: "정산소종(正山小種)·금준미(金駿眉)의 산지 마을 · 동목",
    kind: "village",
  },
  {
    id: "jiangdun",
    zh: "江墩",
    ko: "강돈",
    // OpenStreetMap 마을 위치 (무이산시 성촌진 동목촌)
    lng: 117.68692,
    lat: 27.770804,
    path: ["350000", "350700", "350782"],
    note: "정산소종(正山小種)을 대대로 만든 강씨(江氏) 마을 · 동목",
    kind: "village",
  },
  {
    id: "bajiao",
    zh: "芭蕉村",
    ko: "파초촌",
    // OpenStreetMap 마을 위치 (은시시 파초동족향)
    lng: 109.395329,
    lat: 30.122414,
    path: ["420000", "422800", "422801"],
    note: "은시옥로(恩施玉露)의 산지 · 은시시 파초동족향",
    kind: "village",
  },
  {
    id: "tangjiaguan",
    zh: "唐家观",
    trad: "唐家觀",
    ko: "당가관",
    // OpenStreetMap 마을 위치 (안화현, 자수 가)
    lng: 111.33088,
    lat: 28.40232,
    path: ["430000", "430900", "430923"],
    note: "안화흑차(安化黑茶)를 실어 나르던 자수(資水) 가 옛 차 거리",
    kind: "village",
  },
  {
    id: "shanping",
    zh: "山坪村",
    ko: "산평촌",
    // OpenStreetMap 마을 위치 (창오현 육보진)
    lng: 111.27165,
    lat: 23.80689,
    path: ["450000", "450400", "450421"],
    note: "육보차(六堡茶)의 산지 마을 · 창오현 육보진",
    kind: "village",
  },
  {
    id: "emei",
    zh: "峨眉山",
    ko: "아미산",
    // OpenStreetMap 산 위치 (아미산시)
    lng: 103.336863,
    lat: 29.522665,
    path: ["510000", "511100", "511181"],
    note: "죽엽청(竹葉青)의 산지",
  },
  {
    id: "taimu",
    zh: "太姥山",
    ko: "태모산",
    // OpenStreetMap 봉우리 위치 (복정시)
    lng: 120.182819,
    lat: 27.12458,
    path: ["350000", "350900", "350982"],
    note: "복정 대백차(福鼎大白茶) · 백호은침(白毫銀針)·백모란의 산지",
  },
  {
    id: "xihu",
    kind: "lake",
    zh: "西湖",
    ko: "서호",
    // 항주 서호 가운데 (소영주(小瀛洲) 북쪽)
    lng: 120.1445,
    lat: 30.2445,
    path: ["330000", "330100", "330106"],
    note: "서호용정(西湖龍井)의 이름이 된 호수 · 항주",
  },
  {
    id: "taihu",
    kind: "lake",
    zh: "太湖",
    ko: "태호",
    // 태호 가운데쯤 (서산섬 북서쪽, 소주 오중구)
    lng: 120.15,
    lat: 31.24,
    path: ["320000", "320500", "320506"],
    note: "동정벽라춘(洞庭碧螺春)이 나는 동산·서산을 품은 호수",
  },
  {
    id: "dongtinghu",
    kind: "lake",
    zh: "洞庭湖",
    ko: "동정호",
    // 동정호(동동정호) 가운데쯤, 군산도 남서쪽 (악양시)
    lng: 112.93,
    lat: 29.28,
    // 호수 자리는 악양현에 들지만 군산(군산구)과 함께 보이도록 두 곳 다
    path: ["430000", "430600", "430611", "430621"],
    note: "군산은침(君山銀針)이 나는 군산섬을 품은 호수",
  },
  {
    id: "riyuetan",
    kind: "lake",
    zh: "日月潭",
    ko: "일월담",
    // OpenStreetMap 일월담 저수지 안 (남투현 어지향, 라루섬 북쪽)
    lng: 120.913,
    lat: 23.862,
    path: ["710000", "710700", "710709"],
    note: "일월담 홍차(日月潭紅茶) · 홍옥(紅玉)의 산지 · 어지향",
  },
  {
    id: "qiandaohu",
    kind: "lake",
    zh: "千岛湖",
    trad: "千島湖",
    ko: "천도호",
    // OpenStreetMap 천도호 저수지 자리 (항주 순안현)
    lng: 119.07,
    lat: 29.569,
    path: ["330000", "330100", "330127"],
    note: "천도옥엽(千島玉葉)·구갱모봉(鳩坑毛峰)이 나는 순안현의 호수",
  },
  {
    id: "taipinghu",
    kind: "lake",
    zh: "太平湖",
    ko: "태평호",
    // OpenStreetMap 태평호 저수지 자리 (황산시 황산구)
    lng: 118.0045,
    lat: 30.3656,
    path: ["340000", "341000", "341003"],
    note: "태평후괴(太平猴魁)가 나는 후갱(猴坑) 일대를 품은 호수",
  },
  {
    id: "tianmuhu",
    kind: "lake",
    zh: "天目湖",
    ko: "천목호",
    // OpenStreetMap 사하 저수지(천목호) 자리 (상주시 율양시)
    lng: 119.4155,
    lat: 31.28,
    path: ["320000", "320400", "320481"],
    note: "천목호 백차(天目湖白茶)의 산지 · 율양시",
  },
];

export const LANDMARK_KIND_KO = { mountain: "차산", lake: "호수", village: "차 마을" } as const;

/** 지역 검색용: 간체·번체·한글 이름으로 차 마을·차산·호수 찾기 (simplify 는 번체 → 간체) */
export function searchLandmarks(query: string, simplify: (s: string) => string, limit = 8) {
  const q = query.trim().replace(/\s+/g, "");
  if (!q) return [];
  const qs = simplify(q);
  const starts: Landmark[] = [];
  const contains: Landmark[] = [];
  for (const m of LANDMARKS) {
    const names = [m.zh, m.trad ?? "", m.ko.replace(/\s+/g, "")];
    if (names.some((n) => n.startsWith(q) || n.startsWith(qs))) starts.push(m);
    else if (names.some((n) => n.includes(q) || n.includes(qs))) contains.push(m);
  }
  return [...starts, ...contains].slice(0, limit);
}

/** 차 마을·차산이 속한 현·구 (산지로 고를 때 이 구역의 세부 산지가 됨) */
export const landmarkCounty = (m: Landmark) => m.path[2];

/** 이 현·구 안의 차 마을·차산·호수 */
export const landmarksIn = (county: string) => LANDMARKS.filter((m) => landmarkCounty(m) === county);

/** 차 마을·차산을 세부 산지로: 이름과 지도 위치 */
export const landmarkDetail = (m: Landmark): OriginDetail => ({
  kind: "place",
  name_zh: m.zh,
  name_ko: m.ko,
  lng: m.lng,
  lat: m.lat,
});
