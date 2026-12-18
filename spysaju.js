/*!
 * spysaju.js v1.0.0 — 통합 정통명리 · 물상(物象) · 신살 분석 엔진
 * ------------------------------------------------------------------
 *  · 외부 의존성 0건 · 단일 파일(UMD)
 *      브라우저 : <script src="spysaju.js"></script>  →  window.SpySaju
 *      Node.js  : const SpySaju = require('./spysaju.js')
 *  · 안에는 자평진전(子平眞詮) 격국 · 적천수(滴天髓) 억부·통관 ·
 *    궁통보감(窮通寶鑑) 조후 · 지장간 · 합충형해파 · 대운/세운/월운 ·
 *    직업 4갈래 · 이동수·해외운 · 이성/결혼운 · 건강 주의기 판정이 들어 있다.
 *  · 그 위에 확장 신살(귀인·12신살·특수살·공망·삼재)과
 *    60갑자 일주 물상 · 일간×월지 계절 물상 · 원국 장면(Scene) 스토리텔링을 얹었다.
 *
 *  기본값은 한국 기준이다.
 *      solarCorrection : true  (진태양시 −30분)
 *      nextDayAt23     : false (야자시 — 23시 이후에도 일주를 바꾸지 않음)
 *  두 값 모두 호출할 때 바꿀 수 있다.
 * ------------------------------------------------------------------
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else if (typeof define === "function" && define.amd) {
    define([], factory);
  } else {
    root.SpySaju = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function () {
  var SPY_VERSION = "1.0.0";

/* =====================================================================
   정통명리 사주분석기 — 子平眞詮 格局 · 適天髓 抑扶/通關 · 窮通寶鑑 調候
   단일 HTML · 외부 의존성 없음
   ===================================================================== */

/* ---------------------------------------------------------------
   0. 유틸
   --------------------------------------------------------------- */
const mod = (n, m) => ((n % m) + m) % m;
const pad2 = (n) => (n < 10 ? "0" : "") + n;
/* 지지 한자의 한국어 읽기(자·축·인…)에 맞춰 조사를 고쳐 쓴다.
   화면·상담 문장 양쪽에서 같은 규칙을 쓰도록 esc·chClean에서 한 번씩 거른다. */
function fixJosa(s) {
  const t = String(s === null || s === undefined ? "" : s);
  return t.replace(/([子丑寅卯辰巳午未申酉戌亥])\s*(으로|로|은|는|이|가|와|과|을|를)/g, function (m, br, j) {
    const bi = BRANCHES.indexOf(br);
    if (bi < 0) return m;
    const ko = BRANCH_KO[bi];
    const jong = ko.charCodeAt(ko.length - 1) - 0xAC00;
    const has = jong % 28 !== 0;
    const rieul = (jong % 28) === 8;
    if (j === "은" || j === "는") return br + (has ? "은" : "는");
    if (j === "이" || j === "가") return br + (has ? "이" : "가");
    if (j === "와" || j === "과") return br + (has ? "과" : "와");
    if (j === "을" || j === "를") return br + (has ? "을" : "를");
    if (j === "으로" || j === "로") return br + (rieul || !has ? "로" : "으로");
    return m;
  });
}
function esc(s) {
  return fixJosa(String(s === null || s === undefined ? "" : s)).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;

/* ---------------------------------------------------------------
   1. 기본 상수
   --------------------------------------------------------------- */
const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const STEM_KO = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const BRANCH_KO = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
const STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const STEM_YANG = [true, false, true, false, true, false, true, false, true, false];
const BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
const BRANCH_MAIN = [8, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];
const EL_KO = ["목", "화", "토", "금", "수"];
const EL_HANJA = ["木", "火", "土", "金", "水"];
const EL_VAR = ["--el-mok", "--el-hwa", "--el-to", "--el-geum", "--el-su"];
const TG = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];
const TG_EL_DELTA = { "비견": 0, "겁재": 0, "식신": 1, "상관": 1, "편재": 2, "정재": 2, "편관": 3, "정관": 3, "편인": 4, "정인": 4 };

/* 지장간 — [천간index, 역할] 역할: 본/중/여 (四庫支는 本·餘·中 순으로 전승) */
const HIDDEN_ROLE = [
  [[9, "본"]],
  [[5, "본"], [9, "여"], [7, "중"]],
  [[0, "본"], [2, "중"], [4, "여"]],
  [[1, "본"]],
  [[4, "본"], [1, "여"], [9, "중"]],
  [[2, "본"], [6, "중"], [4, "여"]],
  [[3, "본"], [5, "중"], [2, "여"]],
  [[5, "본"], [3, "여"], [1, "중"]],
  [[6, "본"], [8, "중"], [4, "여"]],
  [[7, "본"]],
  [[4, "본"], [7, "여"], [3, "중"]],
  [[8, "본"], [0, "중"]]
];
const ROLE_KO = { "본": "본기", "중": "중기", "여": "여기" };
const ROLE_ORDER = { "본": 0, "중": 1, "여": 2 };
const ROLE_W = { "본": 1.0, "중": 0.45, "여": 0.25 };
const ROLE_SHARE = { "본": 0.7, "중": 0.2, "여": 0.1 };

/* 지지 관계 */
const YUKHAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
const CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
const HAE = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
const PA = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];
const SAMHAP = [
  { set: [8, 0, 4], el: 4, n: "申子辰 水局" },
  { set: [11, 3, 7], el: 0, n: "亥卯未 木局" },
  { set: [2, 6, 10], el: 1, n: "寅午戌 火局" },
  { set: [5, 9, 1], el: 3, n: "巳酉丑 金局" }
];
const HYEONG_PAIR = [[0, 3], [2, 5], [2, 8], [5, 8], [1, 10], [1, 7], [10, 7]];
const SAMHYEONG = [[2, 5, 8], [1, 10, 7]];
const JAHYUNG = [4, 6, 9, 11];
const CHEONGAN_HAP = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]];
const CHEONGAN_CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9]];

/* 神煞 표 */
const CHEONEUL = { 0: [1, 7], 1: [0, 8], 2: [11, 9], 3: [11, 9], 4: [1, 7], 5: [0, 8], 6: [1, 7], 7: [2, 6], 8: [3, 5], 9: [3, 5] };
const WENCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];          // 文昌貴人 (日干→支)
const XUETANG = [11, 2, 8, 5, 8];                           // 學堂貴人 (日干五行 長生: 木火土金水)
const CHEONDEOK = [                                          // 天德貴人 (월지→{t:'s'천간, v} | {t:'b'지지, v})
  { t: "b", v: 5 }, { t: "s", v: 6 }, { t: "s", v: 3 }, { t: "b", v: 8 },
  { t: "s", v: 8 }, { t: "s", v: 7 }, { t: "b", v: 11 }, { t: "s", v: 0 },
  { t: "s", v: 9 }, { t: "b", v: 2 }, { t: "s", v: 2 }, { t: "s", v: 1 }
];
const WOLDDEOK = [8, 6, 2, 0, 8, 6, 2, 0, 8, 6, 2, 0];       // 月德貴人 (월지→천간)
const SAMHAP_LS = [8, 5, 2, 11, 8, 5, 2, 11, 8, 5, 2, 11];   // 支→三合局 長生支
const S12_NAMES = ["겁살", "재살", "천살", "지살", "도화살", "월살", "망신살", "장성살", "반안살", "역마살", "육해살", "화개살"];
const S12_HANJA = ["劫煞", "災煞", "天煞", "地煞", "桃花", "月煞", "亡身", "將星", "攀鞍", "驛馬", "六害", "華蓋"];
const WONJIN = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];
const GWIMUN = [[0, 9], [1, 6], [2, 7], [3, 8], [4, 11], [5, 10]];
const HYEONCHIM_S = [0, 7, 8];        // 현침 천간 甲辛壬
const HYEONCHIM_B = [3, 6, 7];        // 현침 지지 卯午未
const BAEKHO = ["甲辰", "乙未", "丙戌", "丁丑", "戊辰", "壬戌", "癸丑"];
const GOEGANG = ["庚辰", "庚戌", "壬辰", "壬戌", "戊戌"];

/* 十二運星 */
const SS_NAMES = ["장생", "목욕", "관대", "건록", "제왕", "쇠", "병", "사", "묘", "절", "태", "양"];
const SS_HANJA = ["長生", "沐浴", "冠帶", "建祿", "帝旺", "衰", "病", "死", "墓", "絶", "胎", "養"];
const SS_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];   // 일간별 長生支

/* 十二運星을 생활어로 — 표의 이름 옆에 ‘그래서 어떻게 되는지’를 붙여 쓴다 */
const SS_PLAIN = [
  "장생 — 이제 태어나 자라기 시작하는 자리예요. 새 일을 열고 배우기에 좋고, 도움을 받아 빠르게 늘어요.",
  "목욕 — 물에 씻기는 자리예요. 매력이 드러나 사람을 끌지만 감정 기복과 구설이 따라붙어요.",
  "관대 — 옷을 갖춰 입는 자리예요. 이름과 평판이 중요해지고 예절·체면을 세우게 돼요.",
  "건록 — 제 힘으로 서는 자리예요. 실무와 수입이 안정되고 맡은 일이 제자리를 잡아요.",
  "제왕 — 기세가 꼭대기인 자리예요. 힘은 세지만 부딪히면 크게 다치니 속도를 조절하세요.",
  "쇠 — 한풀 꺾여 거두는 자리예요. 벌이기보다 정리하고, 무리하면 체력으로 갚아요.",
  "병 — 기운이 눌려 돌봄이 필요한 자리예요. 잔병과 신경 쓸 일이 늘어요.",
  "사 — 끝맺음의 자리예요. 미련을 놓아야 다음이 열리고, 마무리와 정리에 힘이 실려요.",
  "묘 — 창고에 드는 자리예요. 돈·서류는 쌓이지만 몸과 마음이 답답해지기 쉬워요.",
  "절 — 끊어지는 자리예요. 새 판을 짜기 전의 공백이라 혼자 정리하는 시간이 필요해요.",
  "태 — 잉태의 자리예요. 아직 작지만 계획과 준비가 싹을 틔워요.",
  "양 — 길러지는 자리예요. 보호와 후원을 받아 천천히 힘을 길러요."
];
const SS_TONE = ["차오름", "차오름", "차오름", "차오름", "차오름", "갈무리", "갈무리", "갈무리", "갈무리", "갈무리", "차오름", "차오름"];
function ssPlain(u) { return SS_PLAIN[u] || ""; }
function ssWhy(u) { const t = SS_PLAIN[u] || ""; const i = t.indexOf("— "); return i >= 0 ? t.slice(i + 2) : t; }
function ssLine(u) { return SS_NAMES[u] + "(" + SS_HANJA[u] + ") — " + ssWhy(u); }
/* 단계별 태도 — 차오름/갈무리만으로 뭉뚱그리지 않고 목욕·태·양은 따로 짚는다 */
function ssAdvice(u) {
  if (SS_TONE[u] === "갈무리") return "벌이기보다 거두고 정리하는 편이 낫습니다.";
  if (u === 0 || u === 2 || u === 3 || u === 4) return "일을 벌이고 밀어붙이기 좋습니다.";
  return "새 일을 시작하되 감정 기복과 체력을 함께 살피세요.";
}

/* 四庫 */
const WAREHOUSE = { 4: { el: 4, n: "水庫", holds: "癸乙戊" }, 10: { el: 1, n: "火庫", holds: "丁辛戊" }, 1: { el: 3, n: "金庫", holds: "辛癸己" }, 7: { el: 0, n: "木庫", holds: "乙丁己" } };
const MYO_OF_EL = { 0: 7, 1: 10, 2: 4, 3: 1, 4: 4 };  // 五行 墓支: 木未 火戌 土辰 金丑 水辰

/* 調候 (窮通寶鑑 月令 寒暖燥濕) */
const COLD = [10, 11, 0, 1];    // 戌亥子丑 — 火 필요
const HOT = [5, 6, 7];          // 巳午未 — 水 필요
const JOHU_NOTE = {
  0: "子月 隆冬 水旺 木寒 — 丙火 解凍이 急務",
  1: "丑月 凍土 寒極 — 丙火 溫土, 甲木 疏土",
  2: "寅月 木旺 火相 — 丙火 透出, 癸水 滋潤",
  3: "卯月 木旺 火相 — 庚金 劈甲, 丙火 向陽",
  4: "辰月 濕土 季春 — 甲木 疏土, 癸水 潤澤",
  5: "巳月 火旺 木燥 — 癸水 解炎",
  6: "午月 炎熱 木焦 — 癸水 爲急",
  7: "未月 燥土 季夏 — 癸水 調候",
  8: "申月 金旺 木衰 — 丁火 制金, 壬水 通關",
  9: "酉月 金旺 木凋 — 丙丁火 溫木制金",
  10: "戌月 深秋 木枯 土燥 — 丁火 溫養, 壬癸 潤燥",
  11: "亥月 水旺 木寒 — 丙火 解凍"
};

/* ---------------------------------------------------------------
   1-b. 쉬운 용어 풀이 — 고전 용어는 그대로 두고 생활어를 붙인다
   --------------------------------------------------------------- */
const GLOSSARY = [
  { g: "기본 구조", items: [
    ["四柱(사주)", "태어난 연·월·일·시를 각각 두 글자로 적은 네 기둥 — 여덟 글자"],
    ["原局(원국)", "태어날 때 정해진 여덟 글자 원본 — 운(運)을 읽는 기준표"],
    ["日干(일간)", "태어난 날의 천간 — 사주 해석의 중심이자 ‘나’"],
    ["天干(천간)", "하늘의 기운을 나타내는 위쪽 글자(甲乙丙丁…) — 겉으로 드러난 작용"],
    ["地支(지지)", "땅의 기운을 나타내는 아래쪽 글자(子丑寅卯…) — 실제 생활의 바탕"],
    ["藏干(장간)", "지지 속에 숨어 있는 천간 기운 — 겉으로 드러나지 않은 속내"],
    ["透干(투간)", "숨어 있던 기운이 천간으로 드러나 힘을 쓰는 것"],
    ["月令(월령)", "태어난 달의 지지 — 그 사주의 계절과 주된 기운"],
    ["十星(십성)", "일간과 다른 글자의 관계를 열 가지로 부르는 이름(비견~정인)"],
    ["得令·得地·得生·得勢", "태어난 달의 기운·땅의 뿌리·생해 주는 기운·천간의 도움을 각각 얻었는지 보는 네 가지 기준"]
  ] },
  { g: "궁(자리) — 사주에서 무엇을 보는 자리", items: [
    ["年柱(년주)", "조상·부모·사회적 배경"],
    ["月柱(월주)", "직업·사회 활동·부모형제 — 일의 판"],
    ["日支(일지)", "내 몸·생활 기반·배우자궁"],
    ["時柱(시주)", "자식·부하·노후의 자리"]
  ] },
  { g: "십성 — 일간과의 관계", items: [
    ["비견", "나와 같은 기운 — 동료·파트너·경쟁자"],
    ["겁재", "나와 같은 기운의 강한 쪽 — 경쟁과 지출"],
    ["식신", "내가 낳는 기운 — 표현·창작·먹을복"],
    ["상관", "재주가 밖으로 드러남 — 기획·영업, 말실수 주의"],
    ["편재", "뜻밖에 크게 들어오는 재물 — 사업 기회"],
    ["정재", "꾸준하고 정당한 재물 — 월급·계약, 남자 사주에서는 배우자"],
    ["편관", "강한 압박과 책임 — 승부·위기관리"],
    ["정관", "반듯한 직장·직위 — 승진·계약·자격, 여자 사주에서는 배우자"],
    ["편인", "기획·정보·공부, 생각이 많아짐"],
    ["정인", "배움·자격·후원·문서"]
  ] },
  { g: "관계 — 합·충·형·파·해", items: [
    ["合(합)", "서로 묶여 한 덩어리로 뭉침 — 일이 붙고 사람이 이어짐"],
    ["沖(충)", "정면으로 부딪힘 — 변화·이동·다툼"],
    ["刑(형)", "서로 찌르고 얽혀 마찰이 생김 — 일이 꼬임"],
    ["破(파)", "관계가 깨지고 흠이 생김"],
    ["害(해)", "은근한 방해와 서운함"],
    ["自刑(자형)", "자기 안에서 생기는 마찰"],
    ["三合(삼합)", "세 글자가 모여 한 오행의 큰 세력을 이룸"],
    ["半合(반합)", "삼합의 두 글자만 만나 부분적으로 뭉침"],
    ["三刑(삼형)", "세 글자가 얽혀 마찰이 커지고 일이 꼬임"],
    ["天干合·天干沖", "천간끼리 합하여 묶이거나 정면으로 부딪힘"],
    ["怨嗔(원진)·鬼門(귀문)", "은근히 서먹해지고 예민해지는 관계"]
  ] },
  { g: "운(運)", items: [
    ["大運(대운)", "10년 단위로 바뀌는 큰 운 — 인생의 계절"],
    ["歲運(세운)", "그 해(1년)의 운"],
    ["月運(월운)", "그 달의 운"],
    ["交運期(교운기)", "10년 대운이 바뀌는 큰 전환점 — 앞뒤 1년은 일·거처·인연의 틀이 정리됨"],
    ["節入(절입)", "24절기의 시작 시각 — 월주가 바뀌는 기준"],
    ["大運數(대운수)", "대운이 시작되는 나이 — 절입까지의 일수를 3으로 나눠 정함"]
  ] },
  { g: "용신 계열 — 필요한 기운과 피할 기운", items: [
    ["抑扶(억부)", "넘치는 기운을 누르고 모자란 기운을 북돋는 원칙"],
    ["調候(조후)", "계절의 춥고 더움을 맞춰 주는 보정"],
    ["通關(통관)", "부딪히는 두 오행 사이를 이어주는 기운"],
    ["用神(용신)", "내게 꼭 필요한 핵심 기운 — 약점을 메우는 열쇠"],
    ["喜神(희신)", "용신을 도와 힘을 보태는 기운"],
    ["忌神(기신)", "일을 방해하고 흐름을 막는 기운"],
    ["仇神(구신)", "기신을 도와 방해를 키우는 기운"],
    ["閑神(한신)", "좋지도 나쁘지도 않은 기운"],
    ["相神(상신)", "격을 살리는 협력 기운"],
    ["救神(구신)", "격의 막힘을 풀어주는 기운 — 상신을 도움"],
    ["成格·敗格", "격이 제대로 서서 힘을 쓰는지, 어긋나 힘을 못 쓰는지"]
  ] },
  { g: "신살(神煞) — 특별한 별", items: [
    ["천을귀인", "어려울 때 돕는 귀인 — 막힌 일을 풀어주는 사람"],
    ["문창귀인", "글·공부·표현의 재능"],
    ["학당귀인", "배움의 자리 — 공부 인연"],
    ["천덕귀인·월덕귀인", "큰 어려움을 덜어 주는 덕"],
    ["도화살", "매력과 인기 — 이성 인연"],
    ["역마살", "이동·출장·변화가 많은 결"],
    ["화개살", "고요·종교·예술 — 혼자만의 자리"],
    ["장성살·반안살", "지휘력과 안정된 자리·명예"],
    ["양인살", "강한 추진력, 칼날 같은 기세"],
    ["백호대살", "기세가 세고 급한 변동"],
    ["괴강살", "강한 자존심과 승부욕"],
    ["원진살", "은근히 서먹해지고 서운함이 쌓임"],
    ["귀문관살", "생각이 많아지고 예민해짐"],
    ["현침살", "바늘처럼 날카롭고 섬세한 재주"]
  ] },
  { g: "특수 작용", items: [
    ["開庫(개고)", "충으로 닫힌 창고가 열려 발용함 — 갇혀 있던 돈·문서·기회가 드러남"],
    ["入墓(입묘)", "기운이 창고에 갇혀 답답해짐 — 활동이 줄고 안으로 갈무리됨"],
    ["入庫(입고)", "오행 기운이 창고로 들어가 작용이 둔해짐"],
    ["四庫(사고)", "辰戌丑未 네 개의 창고 지지 — 물·불·쇠·나무가 갇히는 곳"],
    ["空亡(공망)", "기운이 비어 있는 자리 — 힘이 제대로 쓰이지 않음"],
    ["解空(해공)", "충·합으로 비어 있던 자리가 풀려 다시 살아남"],
    ["物象(물상)", "사주를 사물과 풍경에 빗대어 보는 상"]
  ] }
];

const GLOSS = {};
GLOSSARY.forEach(function (grp) {
  grp.items.forEach(function (it) {
    GLOSS[it[0]] = it[1];
    const m = /^([^(]+)\(([^)]+)\)/.exec(it[0]);
    if (m) { GLOSS[m[1].trim()] = it[1]; GLOSS[m[2].trim()] = it[1]; }
  });
});
function glossOf(k) { return GLOSS[k] || ""; }
/* 짧은 괄호 부연 — ‘용어(쉬운 말)’ 형태로 본문에 바로 붙인다 */
function glShort(k) {
  const v = GLOSS[k];
  return v ? k + "(" + v.split(" — ")[0] + ")" : k;
}

/* ---------------------------------------------------------------
   2. 천문 (태양 겉보기 황경 · 24절기)
   --------------------------------------------------------------- */
const KST = 9 * 3600 * 1000;
const DAY = 86400000;
const TERMS = [
  { n: "입춘", lon: 315 }, { n: "경칩", lon: 345 }, { n: "청명", lon: 15 }, { n: "입하", lon: 45 },
  { n: "망종", lon: 75 }, { n: "소서", lon: 105 }, { n: "입추", lon: 135 }, { n: "백로", lon: 165 },
  { n: "한로", lon: 195 }, { n: "입동", lon: 225 }, { n: "대설", lon: 255 }, { n: "소한", lon: 285 }
];

function sunLong(ts) {
  const jd = ts / DAY + 2440587.5;
  const T = (jd - 2451545.0) / 36525;
  const rad = Math.PI / 180;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * rad;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const Om = (125.04 - 1934.136 * T) * rad;
  return mod(L0 + C - 0.00569 - 0.00478 * Math.sin(Om), 360);
}

function termTime(year, idx) {
  const target = TERMS[idx].lon;
  let doy;
  if (target >= 280) doy = 5 + (target - 285) * 1.0146;
  else doy = 79 + target * 1.0146;
  let ts = Date.UTC(year, 0, 1) + doy * DAY - KST;
  for (let k = 0; k < 20; k++) {
    const lon = sunLong(ts);
    const diff = mod(target - lon + 180, 360) - 180;
    ts += (diff / 0.985647) * DAY;
    if (Math.abs(diff) < 1e-7) break;
  }
  return ts;
}

function termTable(fromYear, toYear) {
  const list = [];
  for (let y = fromYear; y <= toYear; y++) {
    for (let i = 0; i < 12; i++) {
      list.push({ year: y, idx: i, lon: TERMS[i].lon, n: TERMS[i].n, ts: termTime(y, i) });
    }
  }
  list.sort((a, b) => a.ts - b.ts);
  return list;
}

function kstParts(ts) {
  const d = new Date(ts + KST);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes() };
}
const fmtMD = (ts) => { const p = kstParts(ts); return p.m + "/" + p.d; };
const fmtDate = (ts) => { const p = kstParts(ts); return p.y + "." + pad2(p.m) + "." + pad2(p.d); };
const fmtDateTime = (ts) => {
  const p = kstParts(ts);
  return p.y + "." + pad2(p.m) + "." + pad2(p.d) + " " + pad2(p.hh) + ":" + pad2(p.mm);
};

function monthBranchFromTs(ts) {
  const off = mod(sunLong(ts) - 315, 360);
  return mod(2 + Math.floor(off / 30), 12);
}

/* ---------------------------------------------------------------
   3. 간지 · 십성 · 십이운성 · 공망
   --------------------------------------------------------------- */
function ganjiIndex(s, b) {
  for (let i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i;
  return -1;
}

function tenGod(dayStem, otherStem) {
  const d = mod(STEM_EL[otherStem] - STEM_EL[dayStem], 5);
  const same = STEM_YANG[dayStem] === STEM_YANG[otherStem];
  let base;
  if (d === 0) base = 0;
  else if (d === 1) base = 2;
  else if (d === 2) base = 4;
  else if (d === 3) base = 6;
  else base = 8;
  return TG[base + (same ? 0 : 1)];
}

function unseong(stem, branch) {
  const dir = STEM_YANG[stem] ? 1 : -1;
  return mod((branch - SS_START[stem]) * dir, 12);
}

function xunKong(gi) {
  const stem = gi % 10;
  const start = gi - stem;
  const sb = mod(start, 12);
  return [mod(sb + 10, 12), mod(sb + 11, 12)];
}

const PAIR = (list, a, b) => list.some((p) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));

function relations(a, b) {
  const r = [];
  if (PAIR(CHUNG, a, b)) r.push("충");
  if (PAIR(YUKHAP, a, b)) r.push("합");
  if (PAIR(HYEONG_PAIR, a, b)) r.push("형");
  if (a === b && JAHYUNG.indexOf(a) >= 0) r.push("자형");
  if (PAIR(HAE, a, b)) r.push("해");
  if (PAIR(PA, a, b)) r.push("파");
  if (!r.length && a !== b) {
    for (const g of SAMHAP) {
      if (g.set.indexOf(a) >= 0 && g.set.indexOf(b) >= 0) { r.push("반합"); break; }
    }
  }
  return r;
}

const KIND_KO = { "충": "沖", "합": "六合", "형": "刑", "해": "害", "파": "破", "자형": "自刑", "반합": "半合" };

/* ---------------------------------------------------------------
   4. 신살
   --------------------------------------------------------------- */
function branchSinsal(c, bi) {
  const out = [];
  const ds = c.day.stem, ys = c.year.stem;
  if (CHEONEUL[ds].indexOf(bi) >= 0) out.push({ n: "천을귀인", good: true });
  else if (CHEONEUL[ys].indexOf(bi) >= 0) out.push({ n: "년 천을귀인", good: true });
  if (WENCHANG[ds] === bi) out.push({ n: "문창귀인", good: true });
  if (XUETANG[STEM_EL[ds]] === bi) out.push({ n: "학당귀인", good: true });
  if (CHEONDEOK[c.month.branch].t === "b" && CHEONDEOK[c.month.branch].v === bi) out.push({ n: "천덕귀인", good: true });

  const base = mod(SAMHAP_LS[bi] - 3, 12);
  [["년지", c.year.branch], ["일지", c.day.branch]].forEach(([pos, ref]) => {
    const idx = mod(bi - mod(SAMHAP_LS[ref] - 3, 12), 12);
    const nm = S12_NAMES[idx];
    if (["역마살", "도화살", "화개살", "장성살", "반안살"].indexOf(nm) >= 0) out.push({ n: nm + "(" + pos + ")", good: nm === "장성살" || nm === "반안살" });
    else out.push({ n: nm + "(" + pos + ")", good: false });
  });

  if (HYEONCHIM_B.indexOf(bi) >= 0) out.push({ n: "현침살", good: false });
  if (PAIR(WONJIN, bi, c.day.branch) && bi !== c.day.branch) out.push({ n: "원진살(일지)", good: false });
  if (PAIR(GWIMUN, bi, c.day.branch) && bi !== c.day.branch) out.push({ n: "귀문관살(일지)", good: false });
  return out;
}

function analyzeSinsal(c) {
  const ds = c.day.stem, ys = c.year.stem;
  const list = [];
  const byPos = { "년지": [], "월지": [], "일지": [], "시지": [] };

  c.natal.forEach((n) => {
    branchSinsal(c, n.b).forEach((s) => {
      byPos[n.pos].push(s.n);
      list.push({ name: s.n, pos: n.pos, bi: n.b, good: s.good });
    });
  });

  /* 羊刃 · 飛刃 */
  const yinBranch = mod(SS_START[ds] + (STEM_YANG[ds] ? 4 : -4), 12);
  c.natal.forEach((n) => {
    if (n.b === yinBranch) {
      byPos[n.pos].push("양인살"); list.push({ name: "양인살", pos: n.pos, bi: n.b, good: false });
    }
    if (n.b === mod(yinBranch + 6, 12)) {
      byPos[n.pos].push("비인살"); list.push({ name: "비인살", pos: n.pos, bi: n.b, good: false });
    }
  });

  /* 白虎 · 魁罡 · 懸針 (일주) */
  const dayGz = STEMS[ds] + BRANCHES[c.day.branch];
  if (BAEKHO.indexOf(dayGz) >= 0) list.push({ name: "백호대살", pos: "일주", bi: c.day.branch, good: false });
  if (GOEGANG.indexOf(dayGz) >= 0) list.push({ name: "괴강살", pos: "일주", bi: c.day.branch, good: false });
  if (HYEONCHIM_S.indexOf(ds) >= 0) list.push({ name: "현침살(일간)", pos: "일간", bi: null, good: false });

  /* 天德 · 月德 (천간/지지 전수 검사) */
  const cd = CHEONDEOK[c.month.branch];
  const wd = WOLDDEOK[c.month.branch];
  const stemSlots = [{ pos: "년간", s: c.year.stem }, { pos: "월간", s: c.month.stem }, { pos: "일간", s: ds }];
  if (c.hour) stemSlots.push({ pos: "시간", s: c.hour.stem });
  stemSlots.forEach((x) => {
    if (cd.t === "s" && cd.v === x.s) list.push({ name: "천덕귀인", pos: x.pos, bi: null, good: true });
    if (wd === x.s) list.push({ name: "월덕귀인", pos: x.pos, bi: null, good: true });
  });
  if (cd.t === "b") {
    const hit = c.natal.find((n) => n.b === cd.v);
    if (hit) list.push({ name: "천덕귀인", pos: hit.pos, bi: hit.b, good: true });
  }

  /* 중복 제거 */
  const seen = {};
  const uniq = [];
  list.forEach((x) => {
    const k = x.name + "|" + x.pos;
    if (seen[k]) return;
    seen[k] = 1; uniq.push(x);
  });
  const byPosU = {};
  Object.keys(byPos).forEach((p) => { byPosU[p] = byPos[p].filter((v, i, a) => a.indexOf(v) === i); });
  return { list: uniq, byPos: byPosU };
}

/* ---------------------------------------------------------------
   4-b. 대표 신살 → 육친·길흉으로 옮겨 쓰는 문장
   귀문·원진·괴강·백호·도화·화개 + 천을귀인·역마·양인을
   직장·재물·배우자·자식·부모·건강별 결과 문장으로 바로 잇는다.
   --------------------------------------------------------------- */
const SIN_NOTE = {
  "천을": {
    kind: "good",
    job: "{pos}에 천을귀인이 앉아 막힐 때 나를 끌어 주는 사람이 일 자리에서 나타나요 — 추천과 소개로 기회가 오는 구조예요.",
    money: "돈이 막힐 때 {pos}의 천을귀인이 소개와 상담으로 풀어 줘요. 보증·대출은 사람을 통해 정리하는 쪽이 안전해요.",
    spouse: "천을귀인이 배우자 자리에 비껴 인연이 사람 소개로 이어지고, 어려울 때 곁을 지켜 줘요.",
    child: "귀인이 자녀 자리에 닿아 자녀가 어려울 때 도움을 받고 자라요.",
    parents: "{pos}의 천을귀인이 부모·웃사람의 후원으로 이어져 집안의 도움을 받는 자리예요.",
    health: "{pos}의 천을귀인은 큰 병을 덜어 주는 별이라, 아플 때 좋은 의사를 만나기 쉬워요.",
    luck: "천을귀인 덕에 막힌 일은 결국 사람을 통해 풀려요."
  },
  "문창": {
    kind: "good",
    job: "문창귀인이 {pos}에 앉아 글·문서·강의로 이름을 남기는 일이 잘 붙어요.",
    child: "자녀 자리의 문창귀인은 공부 재주로 이어져요.",
    luck: "문창귀인이 있어 배우고 정리해 남기는 힘이 좋아요."
  },
  "천덕": {
    kind: "good",
    job: "천덕·월덕이 받쳐 큰 어려움을 덜어 주는 덕이 일 자리에 있어요.",
    health: "천덕·월덕은 큰 병을 덜어 주는 덕이에요.",
    luck: "천덕·월덕이 있어 큰 어려움은 덜어집니다."
  },
  "도화": {
    kind: "strong",
    job: "{pos}의 도화는 사람을 끄는 힘이라 영업·강의·상담처럼 얼굴을 내미는 일에서 성과가 붙어요.",
    money: "도화가 돈을 부르는 통로라 사람을 통해 매출이 나요. 다만 접대·유흥으로 새는 지출을 먼저 막으세요.",
    spouse: "도화가 {pos}에 앉아 이성의 인연이 끊이지 않아요. 매력이 큰 대신 선을 분명히 그어야 관계가 흔들리지 않아요.",
    child: "자녀 자리의 도화는 자녀가 인기가 많고 표현이 앞서요.",
    health: "도화는 잠과 피부가 예민해지는 별이라 늦은 술자리를 줄이세요.",
    luck: "도화가 있어 사람이 모이는 자리에는 강해요."
  },
  "화개": {
    kind: "strong",
    job: "{pos}의 화개는 혼자 깊이 파고드는 힘이라 연구·기술·문서·예술처럼 전문성이 곧 값이 되는 일에 맞아요.",
    money: "화개는 돈이 크게 도는 별은 아니지만, 한 우물을 파서 이름이 붙으면 값이 올라가요.",
    spouse: "화개가 배우자 자리에 있으면 각자의 시간을 존중하는 관계가 오래가요. 다만 혼자만의 세계로 너무 들어가지 마세요.",
    child: "자녀 자리의 화개는 자녀가 혼자 있는 시간을 좋아하고 몰입이 깊어요.",
    parents: "{pos}의 화개는 집안이 조용하고 정신적인 결이 강한 편이에요.",
    health: "화개는 마음을 안으로 닫기 쉬운 별이라 혼자 삭이지 말고 말로 꺼내세요.",
    luck: "화개는 고독과 몰입의 별 — 전문성과 정신적인 결이 강해져요."
  },
  "역마": {
    kind: "strong",
    job: "{pos}의 역마는 출장·발령·이동이 잦은 자리예요. 한곳에 묶이는 일보다 움직이며 성과를 내는 일이 맞아요.",
    money: "역마가 재물에 붙어 이동·무역·온라인처럼 거리가 돈이 되는 구조예요.",
    spouse: "역마가 배우자 자리에 닿아 인연이 먼 곳에서 오거나, 두 사람 중 한 사람이 자주 움직여요.",
    child: "자녀 자리의 역마는 자녀가 유학·이사처럼 자리를 옮기는 일로 이어져요.",
    parents: "{pos}의 역마는 집안이 고향을 떠나 자리 잡은 결이에요.",
    health: "역마는 몸이 움직이는 만큼 무리가 쌓여요. 이동 뒤 회복 시간을 먼저 넣으세요.",
    luck: "역마가 있어 변화와 이동이 많은 결이에요."
  },
  "양인": {
    kind: "care",
    job: "{pos}의 양인은 칼날 같은 추진력이라 결단이 필요한 자리에서 강해요. 다만 상사·동료와 부딪히면 크게 다치니 말을 낮추세요.",
    money: "양인은 돈을 크게 벌고 크게 쓰는 결이라 지출 상한을 정해 두는 장치가 필요해요.",
    spouse: "양인이 배우자 자리에 있으면 서로 주도권을 잡으려 해요. 한 걸음 물러서는 쪽이 이깁니다.",
    health: "양인은 칼·수술·교통과 인연이 있는 별이라, 운전·운동에서 무리를 피하세요.",
    luck: "양인의 센 기세가 있어 밀어붙이는 힘은 좋아요."
  },
  "괴강": {
    kind: "care",
    job: "{pos}의 괴강은 자존심이 세고 남 밑에 있기 싫어하는 별이라, 조직에서는 자기 몫을 인정받는 자리를 확보해야 오래가요.",
    money: "괴강은 큰돈을 한 번에 다루는 결이지만 고집이 세어 판단이 늦으면 기회를 놓쳐요.",
    spouse: "괴강이 배우자 자리에 있으면 부부가 서로 지지 않으려 해요. 결정을 나눠 갖는 것이 처방이에요.",
    child: "자녀 자리의 괴강은 자녀가 자기 주장이 또렷해요.",
    health: "괴강은 기세가 세 대신 급하게 몰아붙이면 몸이 먼저 지쳐요.",
    luck: "괴강이 있어 자존심과 승부욕이 강해요."
  },
  "백호": {
    kind: "care",
    job: "{pos}의 백호는 급하고 센 기세라 위기 대응에는 강하지만, 조직에서는 과감한 결정이 탈이 되기 쉬워요.",
    money: "백호는 한 번에 큰돈이 오가는 별이라 충동 결제와 보증을 가장 조심해야 해요.",
    spouse: "백호가 배우자 자리에 있으면 감정이 급해져 말이 세게 나가요. 한 박자 쉬고 말하세요.",
    child: "자녀 자리의 백호는 다칠 일이 없도록 어릴 때 안전을 먼저 챙기세요.",
    health: "백호는 사고·수술과 인연이 있는 별이라, 몸에 이상이 느껴지면 미루지 말고 검사하세요.",
    luck: "백호의 센 기세가 섞여 있어 급할 때 앞서지 않게 하세요."
  },
  "원진": {
    kind: "care",
    job: "{pos}의 원진은 은근히 서먹해지는 별이라 직장에서 말이 오가면 오해가 쌓여요. 구두 약속은 글로 남기세요.",
    money: "원진은 거래처와 서운함이 쌓이는 별이라 정산은 감정 없이 문서로 끝내세요.",
    spouse: "배우자 자리의 원진은 사소한 말에 서운함이 쌓이기 쉬워요. 고맙다는 말을 먼저 꺼내세요.",
    child: "자녀 자리의 원진은 자녀와 서먹해지는 때가 와요. 먼저 안부를 물으세요.",
    parents: "{pos}의 원진은 집안과 서먹한 결이에요. 명절·생일 같은 자리를 거르지 마세요.",
    health: "원진은 잠과 소화가 예민해지는 별이라 신경 쓰는 일이 몸으로 내려와요.",
    luck: "원진이 있어 관계에서 서운함이 쌓이기 쉬워요."
  },
  "귀문": {
    kind: "care",
    job: "{pos}의 귀문관살은 직관과 몰입이 강한 대신 말이 앞서면 오해를 사요. 기획·분석처럼 혼자 깊이 파는 일에서 강해요.",
    money: "귀문은 돈을 직감으로 만지는 결이라, 확신이 설 때만 들어가고 아니면 비켜서세요.",
    spouse: "배우자 자리의 귀문은 마음이 예민해 서운함이 쌓이기 쉬워요. 짐작하지 말고 물어보세요.",
    child: "자녀 자리의 귀문은 자녀가 생각이 많고 예민해요. 성적보다 마음을 먼저 봐 주세요.",
    parents: "{pos}의 귀문은 집안의 결이 조용하고 신경이 예민한 편이에요.",
    health: "귀문은 잠이 얕고 신경성 증상이 오기 쉬운 별이라 밤늦은 일을 줄이세요.",
    luck: "귀문관살이 있어 사람 마음을 읽는 힘은 좋지만, 혼자 삭이지 않게 하세요."
  },
  "현침": {
    kind: "strong",
    job: "현침살은 날카로운 섬세함의 별이라 설계·검수·의료·문서처럼 정밀한 일에 강해요.",
    health: "현침은 예민한 신경과 잔병의 별이라 검진 주기를 지키세요.",
    luck: "현침이 있어 손끝이 야무지고 디테일에 강해요."
  }
};
const SIN_KEYS = [
  [/귀문/, "귀문"], [/원진/, "원진"], [/괴강/, "괴강"], [/백호/, "백호"],
  [/도화/, "도화"], [/화개/, "화개"], [/천을/, "천을"], [/문창|학당/, "문창"],
  [/역마/, "역마"], [/양인|비인/, "양인"], [/현침/, "현침"], [/천덕|월덕/, "천덕"]
];
function sinKeyOf(name) {
  const s = String(name || "");
  for (let i = 0; i < SIN_KEYS.length; i++) if (SIN_KEYS[i][0].test(s)) return SIN_KEYS[i][1];
  return null;
}
function sinPosKo(pos) {
  const m = { "년지": "년지(집안·부모 자리)", "월지": "월지(직장·형제 자리)", "일지": "일지(배우자·내 몸 자리)", "시지": "시지(자녀·말년 자리)", "일주": "태어난 날", "일간": "일간", "년간": "년간", "월간": "월간", "시간": "시간" };
  return m[pos] || (pos || "원국");
}
/* 원국 신살 → 영역별 문장 (job·money·spouse·child·parents·health·luck)
   같은 신살은 그 영역에서 가장 가까운 자리 한 곳만 골라 문장이 겹치지 않게 한다. */
function natalSinNotes(c, domain) {
  const PREF = {
    job: ["월지", "년지", "일지", "시지"], money: ["월지", "일지", "년지", "시지"],
    spouse: ["일지", "시지", "년지", "월지"], child: ["시지", "일지", "년지", "월지"],
    parents: ["년지", "월지", "일지", "시지"], health: ["일지", "년지", "월지", "시지"],
    luck: ["일지", "월지", "년지", "시지"]
  }[domain] || [];
  const best = {};
  ((c && c.sinsal && c.sinsal.list) || []).forEach(function (x) {
    const k = sinKeyOf(x.name);
    const rec = k ? SIN_NOTE[k] : null;
    if (!rec || !rec[domain]) return;
    const rank = PREF.indexOf(x.pos) >= 0 ? PREF.indexOf(x.pos) : 9;
    if (!best[k] || rank < best[k].rank) best[k] = { rank: rank, pos: x.pos };
  });
  return Object.keys(best).sort(function (a, b) { return best[a].rank - best[b].rank; }).map(function (k) {
    return SIN_NOTE[k][domain].replace(/\{pos\}/g, sinPosKo(best[k].pos));
  });
}
/* 大運·歲運·月運의 지지 신살 — 그 시점의 간지에서 다시 본다 */
function yinBranchOf(c) { return mod(SS_START[c.day.stem] + (STEM_YANG[c.day.stem] ? 4 : -4), 12); }
function flowSinList(c, stem, branch) {
  const out = [];
  branchSinsal(c, branch).forEach(function (s) { if (out.indexOf(s.n) < 0) out.push(s.n); });
  const gz = STEMS[stem] + BRANCHES[branch];
  if (BAEKHO.indexOf(gz) >= 0) out.push("백호대살");
  if (GOEGANG.indexOf(gz) >= 0) out.push("괴강살");
  if (branch === yinBranchOf(c)) out.push("양인살");
  if (branch === mod(yinBranchOf(c) + 6, 12)) out.push("비인살");
  return out;
}
function flowSinNotes(c, stem, branch, domain, where) {
  const out = [];
  flowSinList(c, stem, branch).forEach(function (n) {
    const k = sinKeyOf(n);
    const rec = k ? SIN_NOTE[k] : null;
    if (!rec || !rec[domain]) return;
    const t = rec[domain].replace(/\{pos\}/g, where || "이 자리");
    if (out.indexOf(t) < 0) out.push(t);
  });
  return out;
}

/* ---------------------------------------------------------------
   5. 원국
   --------------------------------------------------------------- */
function computeChart(inp) {
  const timeKnown = !!inp.timeKnown;
  let ts = Date.UTC(inp.y, inp.m - 1, inp.d, timeKnown ? inp.hh : 12, timeKnown ? inp.mm : 0) - KST;
  if (inp.solarCorrection) ts -= 30 * 60000;
  const p = kstParts(ts);
  const notes = [];
  if (inp.solarCorrection) notes.push("한국 표준시에서 −30분 보정한 진태양시로 계산했습니다.");

  const ipchunTs = termTime(p.y, 0);
  const sajuYear = ts < ipchunTs ? p.y - 1 : p.y;
  const ys = mod(sajuYear - 4, 10);
  const yb = mod(sajuYear - 4, 12);

  const mb = monthBranchFromTs(ts);
  const monthOffset = mod(mb - 2, 12);
  const ms = mod(2 + 2 * ys + monthOffset, 10);

  const jdn = 2440588 + Math.round(Date.UTC(p.y, p.m - 1, p.d) / DAY);
  let dayIdx = mod(jdn + 49, 60);
  if (timeKnown && inp.nextDayAt23 && p.hh >= 23) dayIdx = mod(dayIdx + 1, 60);
  const ds = dayIdx % 10;
  const db = dayIdx % 12;

  let hour = null;
  if (timeKnown) {
    const hb = Math.floor((((p.hh * 60 + p.mm) + 60) % 1440) / 120);
    hour = { stem: mod(ds * 2 + hb, 10), branch: hb };
  }

  const els = [0, 0, 0, 0, 0];
  [ys, ms, ds].forEach((s) => els[STEM_EL[s]]++);
  [yb, mb, db].forEach((b) => els[BRANCH_EL[b]]++);
  if (hour) { els[STEM_EL[hour.stem]]++; els[BRANCH_EL[hour.branch]]++; }

  const table = termTable(p.y - 1, p.y + 1);
  let t0 = table[0], t1 = table[1] || null;
  for (let i = 0; i < table.length; i++) {
    if (table[i].ts <= ts) { t0 = table[i]; t1 = table[i + 1] || null; }
  }

  const chart = {
    name: inp.name, gender: inp.gender,
    birth: { y: inp.y, m: inp.m, d: inp.d, hh: timeKnown ? inp.hh : null, mm: timeKnown ? inp.mm : null, timeKnown: timeKnown },
    ts: ts, kst: p, sajuYear: sajuYear,
    year: { stem: ys, branch: yb }, month: { stem: ms, branch: mb },
    day: { stem: ds, branch: db }, hour: hour,
    elements: els, monthTerm: { cur: t0, next: t1 }, notes: notes
  };

  if (!timeKnown) {
    const ip = kstParts(ipchunTs);
    if (ip.m === p.m && ip.d === p.d) notes.push("출생일이 입춘일과 같아 태어난 시각에 따라 년주·월주가 달라질 수 있습니다.");
    if (t0) {
      const tp = kstParts(t0.ts);
      if (tp.m === p.m && tp.d === p.d) notes.push("출생일이 " + t0.n + " 절입일과 같아 태어난 시각에 따라 월주가 달라질 수 있습니다.");
    }
  }

  const natal = [{ pos: "년지", b: yb }, { pos: "월지", b: mb }, { pos: "일지", b: db }];
  if (hour) natal.push({ pos: "시지", b: hour.branch });
  chart.natal = natal;

  /* 공망 */
  const dayGi = ganjiIndex(ds, db);
  const yearGi = ganjiIndex(ys, yb);
  chart.gongmang = {
    day: xunKong(dayGi), dayXun: STEMS[mod(dayGi - dayGi % 10, 10)] + BRANCHES[mod(dayGi - dayGi % 10, 12)],
    year: xunKong(yearGi), yearXun: STEMS[mod(yearGi - yearGi % 10, 10)] + BRANCHES[mod(yearGi - yearGi % 10, 12)]
  };
  chart.natal.forEach((n) => {
    n.kongDay = chart.gongmang.day.indexOf(n.b) >= 0;
    n.kongYear = chart.gongmang.year.indexOf(n.b) >= 0;
    n.us = unseong(ds, n.b);
  });

  chart.sinsal = analyzeSinsal(chart);
  chart.strength = calcStrength(chart);
  chart.gyeok = gyeokguk(chart);
  chart.yong = yongsinAnalysis(chart);
  chart.relations = natalRelations(chart);
  return chart;
}

/* ---------------------------------------------------------------
   6. 신강·신약 (得令 · 得地 · 得勢 + 通根/透干)
   --------------------------------------------------------------- */
const MAX_S = 10.5;
function calcStrength(c) {
  const dm = c.day.stem, dEl = STEM_EL[dm], inEl = mod(dEl + 4, 5);
  const details = [];

  /* 得令 — 월지 본기 */
  const mMain = HIDDEN_ROLE[c.month.branch].filter((x) => x[1] === "본")[0][0];
  const mMainEl = STEM_EL[mMain];
  let deukRyeong = 0, ryeongTxt;
  if (mMainEl === dEl) { deukRyeong = 3.0; ryeongTxt = "월령 " + BRANCHES[c.month.branch] + " 本氣 " + STEMS[mMain] + "가 일간과 같은 " + EL_KO[dEl] + " — 得令(旺)"; }
  else if (mMainEl === inEl) { deukRyeong = 2.0; ryeongTxt = "월령 " + BRANCHES[c.month.branch] + " 本氣 " + STEMS[mMain] + "가 인성 — 得令(相), 生助를 받음"; }
  else { deukRyeong = 0; ryeongTxt = "월령 " + BRANCHES[c.month.branch] + " 本氣 " + STEMS[mMain] + "(" + EL_KO[mMainEl] + ")가 일간을 洩剋 — 失令"; }

  /* 得地 — 통근 */
  const brW = { "년지": 0.7, "월지": 1.0, "일지": 1.0, "시지": 0.7 };
  let rootScore = 0, saengScore = 0;
  const roots = [], saengs = [];
  c.natal.forEach((n) => {
    HIDDEN_ROLE[n.b].forEach(([s, r]) => {
      const el = STEM_EL[s];
      const w = brW[n.pos] * ROLE_W[r];
      if (el === dEl) { rootScore += w; roots.push(n.pos + " " + BRANCHES[n.b] + "·" + STEMS[s] + "(" + ROLE_KO[r] + ")"); }
      else if (el === inEl) { saengScore += w * 0.55; saengs.push(n.pos + " " + BRANCHES[n.b] + "·" + STEMS[s] + "(" + ROLE_KO[r] + ")"); }
    });
  });

  /* 得勢 — 천간 */
  const stW = { "년간": 0.9, "월간": 1.1, "시간": 0.9 };
  let stemScore = 0;
  const allies = [];
  [["년간", c.year.stem], ["월간", c.month.stem], ["시간", c.hour ? c.hour.stem : null]].forEach(([pos, s]) => {
    if (s === null || s === undefined) return;
    const t = tenGod(dm, s);
    if (t === "비견" || t === "겁재") { stemScore += stW[pos]; allies.push(pos + " " + STEMS[s] + " " + t); }
    else if (t === "정인" || t === "편인") { stemScore += stW[pos] * 0.75; allies.push(pos + " " + STEMS[s] + " " + t); }
  });

  const score = deukRyeong + rootScore + saengScore + stemScore;
  const pct = Math.round((score / MAX_S) * 1000) / 10;
  let label, grade;
  if (pct >= 70) { label = "신강"; grade = 5; }
  else if (pct >= 56) { label = "중강"; grade = 4; }
  else if (pct >= 42) { label = "중화"; grade = 3; }
  else if (pct >= 28) { label = "중약"; grade = 2; }
  else { label = "신약"; grade = 1; }

  details.push({ k: "得令", v: r1(deukRyeong) + " / 3.0", t: ryeongTxt });
  details.push({ k: "得地(通根)", v: r1(rootScore) + " / 3.4", t: roots.length ? "지지 장간에 同氣 根 — " + roots.join(", ") : "地支 藏干에 일간 同氣의 根이 전혀 없음 (無根)" });
  details.push({ k: "得生(印助)", v: r1(saengScore) + " / 1.8", t: saengs.length ? "印星이 지지에서 生助 — " + saengs.join(", ") : "지지에 印星 根 없음" });
  details.push({ k: "得勢(透干)", v: r1(stemScore) + " / 2.9", t: allies.length ? "천간의 比劫·印星 — " + allies.join(", ") : "천간에 比劫·印星 없음" });

  return { deukRyeong, rootScore, saengScore, stemScore, score, pct, label, grade, details, roots, saengs, allies, ryeongTxt };
}

/* ---------------------------------------------------------------
   7. 格局 (子平眞詮)
   --------------------------------------------------------------- */
const GYEOK_NAME = {
  "비견": "건록격(建祿格)", "겁재": "겁재격(月劫)", "식신": "식신격(食神格)", "상관": "상관격(傷官格)",
  "편재": "편재격(偏財格)", "정재": "정재격(正財格)", "편관": "편관격(七殺格)", "정관": "정관격(正官格)",
  "편인": "편인격(梟神格)", "정인": "정인격(正印格)"
};

function gyeokguk(c) {
  const ds = c.day.stem, mb = c.month.branch;
  const others = [{ pos: "년간", s: c.year.stem }, { pos: "월간", s: c.month.stem }];
  if (c.hour) others.push({ pos: "시간", s: c.hour.stem });

  const hid = HIDDEN_ROLE[mb].slice().sort((a, b) => ROLE_ORDER[a[1]] - ROLE_ORDER[b[1]]);
  let chosen = null, via = null, viaRole = null;
  for (const [s, r] of hid) {
    const hit = others.find((o) => o.s === s);
    if (hit) { chosen = s; via = hit.pos; viaRole = r; break; }
  }
  let tou = true;
  if (chosen === null) { chosen = hid[0][0]; viaRole = hid[0][1]; tou = false; }

  const tg = tenGod(ds, chosen);
  const yinB = mod(SS_START[ds] + (STEM_YANG[ds] ? 4 : -4), 12);
  const rokB = mod(SS_START[ds] + (STEM_YANG[ds] ? 3 : -3), 12);

  let name = GYEOK_NAME[tg] || tg + "격";
  if (mb === yinB) name = "양인격(羊刃格)";
  else if (mb === rokB) name = "건록격(建祿格)";

  const gz = STEMS[chosen] + BRANCHES[mb];
  const baseEl = STEM_EL[chosen];
  const isWealth = baseEl === mod(STEM_EL[ds] + 2, 5);
  const isOfficer = baseEl === mod(STEM_EL[ds] + 3, 5);
  const isOutput = baseEl === mod(STEM_EL[ds] + 1, 5);
  const isResource = baseEl === mod(STEM_EL[ds] + 4, 5);

  const strong = c.strength.grade >= 3;
  const lines = [];
  lines.push("월령 " + BRANCHES[mb] + "의 藏干 " + hid.map((x) => STEMS[x[0]] + "(" + ROLE_KO[x[1]] + ")").join("·") + " 가운데 " +
    (tou ? STEMS[chosen] + "가 " + via + "에 透出하여 " : "어느 것도 天干에 透出하지 않아 ") +
    "本氣 " + STEMS[chosen] + "(" + tg + ")로 격을 세웠습니다.");
  lines.push("이 격은 " + (isWealth ? "財格" : isOfficer ? "官格" : isOutput ? "食傷格" : isResource ? "印格" : "祿刃格") + "으로, " + gz + " " + EL_KO[baseEl] + "의 기운이 한 해의 뼈대가 됩니다.");

  /* 상신 · 구신 · 기신 */
  let sang, gu, gi, verdict;
  if (isWealth) {
    if (strong) {
      sang = "식상(" + EL_HANJA[mod(STEM_EL[ds] + 1, 5)] + ") — 身强하니 食傷이 財를 生하여 격을 이룹니다";
      gu = "비겁(" + EL_HANJA[STEM_EL[ds]] + ") — 財를 奪하는 것을 制함";
      gi = "인성(" + EL_HANJA[mod(STEM_EL[ds] + 4, 5)] + ") — 身을 더 旺하게 하여 財를 감당 못함";
      verdict = "財旺身强 — 격이 成格되어 富를 이룰 수 있는 구조입니다.";
    } else {
      sang = "인성·비겁(" + EL_HANJA[mod(STEM_EL[ds] + 4, 5)] + "·" + EL_HANJA[STEM_EL[ds]] + ") — 財多身弱을 받쳐 격을 지탱함";
      gu = "식상(" + EL_HANJA[mod(STEM_EL[ds] + 1, 5)] + ") — 財를 生하는 것을 制함";
      gi = "관성(" + EL_HANJA[mod(STEM_EL[ds] + 3, 5)] + ") — 身을 剋하여 財를 감당 못하게 함";
      verdict = "財旺身弱 — 격은 서지만 身이 財를 감당하지 못하는 有敗之象입니다. 大運에서 印·比運을 만나면 發하고, 財官運에서는 滯합니다.";
    }
  } else if (isOfficer) {
    if (strong) {
      sang = "財星(" + EL_HANJA[mod(STEM_EL[ds] + 2, 5)] + ") — 財生官하여 官을 有情하게 함";
      gu = "인성(" + EL_HANJA[mod(STEM_EL[ds] + 4, 5)] + ") — 官을 化하여 身을 生함";
      gi = "상관(" + EL_HANJA[mod(STEM_EL[ds] + 1, 5)] + ") — 官을 傷함";
      verdict = "官星이 旺하고 身이 强하니 貴格에 가깝습니다.";
    } else {
      sang = "인성(" + EL_HANJA[mod(STEM_EL[ds] + 4, 5)] + ") — 官印相生으로 身을 도움";
      gu = "비겁(" + EL_HANJA[STEM_EL[ds]] + ") — 官을 分勞";
      gi = "상관(" + EL_HANJA[mod(STEM_EL[ds] + 1, 5)] + ") — 官을 傷하여 貴氣를 깨뜨림";
      verdict = "官旺身弱 — 官이 무거워 身이 눌립니다. 印星으로 官을 化해 身을 生하는 것이 관건입니다.";
    }
  } else if (isOutput) {
    sang = "재성(" + EL_HANJA[mod(STEM_EL[ds] + 2, 5)] + ") — 食傷이 生한 것을 財로 收斂";
    gu = "인성(" + EL_HANJA[mod(STEM_EL[ds] + 4, 5)] + ") — 食傷을 制";
    gi = "관성(" + EL_HANJA[mod(STEM_EL[ds] + 3, 5)] + ") — 食傷과 충돌";
    verdict = strong ? "食傷이 旺하고 身도 强하니 재주가 크게 드러나는 구조입니다." : "食傷이 旺한데 身이 약해 氣가 새어나갑니다. 印星으로 收斂해야 합니다.";
  } else if (isResource) {
    sang = "비겁(" + EL_HANJA[STEM_EL[ds]] + ") — 印의 生助를 받아 身을 세움";
    gu = "재성(" + EL_HANJA[mod(STEM_EL[ds] + 2, 5)] + ") — 過旺한 印을 制";
    gi = "관성(" + EL_HANJA[mod(STEM_EL[ds] + 3, 5)] + ") — 印을 生하여 더 旺하게 함";
    verdict = "印星이 旺하니 學問·文書에 밝습니다. 財星으로 印을 덜어내야 실속이 생깁니다.";
  } else {
    sang = "관성(" + EL_HANJA[mod(STEM_EL[ds] + 3, 5)] + ") 또는 재성 — 祿刃의 旺氣를 써서 事業으로 轉化";
    gu = "식상(" + EL_HANJA[mod(STEM_EL[ds] + 1, 5)] + ") — 旺氣를 洩出";
    gi = "인성(" + EL_HANJA[mod(STEM_EL[ds] + 4, 5)] + ") — 旺氣를 더함";
    verdict = "祿刃格은 身이 旺하므로 官星으로 制하거나 食傷으로 洩하는 것이 좋습니다.";
  }

  return { name, tg, chosen, via, viaRole, tou, gz, isWealth, isOfficer, isOutput, isResource, sang, gu, gi, verdict, lines };
}

/* ---------------------------------------------------------------
   8. 用神 · 喜神 · 忌神 · 仇神 · 閑神 (抑扶 + 調候 + 通關)
   --------------------------------------------------------------- */
function yongsinAnalysis(c) {
  const ds = c.day.stem, dEl = STEM_EL[ds];
  const inEl = mod(dEl + 4, 5), biEl = dEl, sikEl = mod(dEl + 1, 5), jaeEl = mod(dEl + 2, 5), gwanEl = mod(dEl + 3, 5);
  const st = c.strength.grade;
  const els = c.elements;
  const mb = c.month.branch;

  /* 抑扶 */
  let ukBu, ukWhy;
  if (st >= 4) { ukBu = sikEl; ukWhy = "身이 旺하여 食傷으로 洩出하는 것이 근본"; }
  else if (st === 3) {
    if (els[sikEl] === 0) { ukBu = sikEl; ukWhy = "中和에 가깝고 食傷이 없어 洩出이 균형을 잡음"; }
    else { ukBu = jaeEl; ukWhy = "中和하니 財로 流通시키는 것이 무난"; }
  } else { ukBu = inEl; ukWhy = "身이 약하여 印星으로 生助하는 것이 근본"; }

  /* 調候 (窮通寶鑑 月令 寒暖燥濕) */
  let johu = null, johuWhy = null, johuUrgent = false;
  if (COLD.indexOf(mb) >= 0) {
    johu = 1; johuUrgent = true;
    johuWhy = JOHU_NOTE[mb] + " — " + BRANCHES[mb] + "月은 火로 溫養해야 木氣가 살아납니다.";
  } else if (HOT.indexOf(mb) >= 0) {
    johu = 4; johuUrgent = true;
    johuWhy = JOHU_NOTE[mb] + " — " + BRANCHES[mb] + "月은 水로 潤澤해야 합니다.";
  } else {
    johuWhy = JOHU_NOTE[mb] + " — 寒暖이 크게 치우치지 않아 調候는 補助的입니다.";
  }

  /* 通關 — 相剋하는 두 오행이 모두 旺할 때 그 사이를 잇는 오행 */
  let tongGwan = null, tongWhy = null;
  for (let X = 0; X < 5; X++) {
    const Y = mod(X + 2, 5), Z = mod(X + 1, 5);
    if (els[X] >= 2 && els[Y] >= 2 && tongGwan === null) {
      tongGwan = Z;
      tongWhy = EL_HANJA[X] + "剋" + EL_HANJA[Y] + " 相戰 — " + EL_HANJA[Z] + "가 通關(" + EL_HANJA[X] + "生" + EL_HANJA[Z] + "生" + EL_HANJA[Y] + ")";
      tongWhy += els[Z] === 0 ? ", 하나 原局에 " + EL_HANJA[Z] + "가 全無하여 相戰이 풀리지 않습니다" : ", 原局에 " + EL_HANJA[Z] + "가 " + els[Z] + "개 있어 通關이 가능합니다";
    }
  }

  /* 抑扶 점수 (用神·喜神·忌神·仇神·閑神) */
  const score = [0, 0, 0, 0, 0];
  const why = ["", "", "", "", ""];
  const add = (el, v, t) => {
    if (el === null || el === undefined || el < 0) return;
    score[el] += v;
    if (t) why[el] = why[el] ? why[el] + " / " + t : t;
  };
  if (st <= 2) {
    add(inEl, 2.0, "身弱 → 印星 生助"); add(biEl, 1.9, "비겁 扶身");
    add(sikEl, -0.6, "食傷 洩身"); add(jaeEl, -1.6, "財星 耗身"); add(gwanEl, -1.2, "官星 剋身");
  } else if (st === 3) {
    add(sikEl, 1.2, "中和 → 食傷 流通"); add(jaeEl, 1.0, "財로 實利"); add(inEl, 0.2, "印星 補助");
    add(biEl, -0.3, "비겁 偏重"); add(gwanEl, -0.2, "官星 拘束");
  } else {
    add(sikEl, 1.8, "身强 → 食傷 洩出"); add(jaeEl, 1.8, "財星 耗身"); add(gwanEl, 1.4, "官星 制身");
    add(biEl, -1.4, "비겁 過旺"); add(inEl, -1.4, "印星 過旺");
  }
  for (let e = 0; e < 5; e++) {
    if (els[e] === 0) add(e, 1.2, "原局 全無 — 補充이 필요");
    if (els[e] >= 4) add(e, -1.2, "原局 過多");
  }

  const order = [0, 1, 2, 3, 4].sort((a, b) => score[b] - score[a]);
  const yongEl = order[0], huiEl = order[1];
  const giEl = order[4], guEl = order[3], hanEl = order[2];

  /* 實践 補完 — 調候가 急하고 그 오행이 原局에 없으면 調候를 우선 채운다 */
  let boWan = yongEl, boWanWhy = "抑扶用神을 主로 채웁니다";
  if (johu !== null && johuUrgent && els[johu] <= 1) {
    boWan = johu;
    boWanWhy = "月令이 " + (COLD.indexOf(mb) >= 0 ? "寒燥" : "燥熱") + "한데 " + EL_HANJA[johu] + "가 原局에 " + els[johu] + "개뿐 — 調候가 急하여 " + EL_HANJA[johu] + " 기운을 主로 채우고 " + EL_HANJA[yongEl] + "·" + EL_HANJA[huiEl] + " 기운을 輔로 함께 가져갑니다";
  }

  return {
    ukgbu: ukBu, ukBuWhy: ukWhy,
    johu: johu, johuWhy: johuWhy, johuUrgent: johuUrgent,
    tongGwan: tongGwan, tongWhy: tongWhy,
    yong: yongEl, hui: huiEl, gi: giEl, gu: guEl, han: hanEl,
    score: score, why: why, order: order,
    boWan: boWan, boWanWhy: boWanWhy
  };
}

/* ---------------------------------------------------------------
   9. 원국 형충합해
   --------------------------------------------------------------- */
const BR_BATCHIM = [false, true, true, false, true, false, false, false, true, false, true, false];
const EL_BATCHIM = [true, false, false, true, false];
function bJ(b, kind) {
  const h = BR_BATCHIM[b] === true;
  if (kind === "i") return h ? "이" : "가";
  if (kind === "eul") return h ? "을" : "를";
  if (kind === "eun") return h ? "은" : "는";
  return h ? "과" : "와";
}
function eJ(el, kind) {
  const h = EL_BATCHIM[el] === true;
  if (kind === "i") return h ? "이" : "가";
  if (kind === "eul") return h ? "을" : "를";
  return h ? "은" : "는";
}
const STEM_BATCHIM = [true, true, true, true, false, false, true, true, true, false];
function sJ(s, kind) {
  const h = STEM_BATCHIM[s] === true;
  if (kind === "i") return h ? "이" : "가";
  if (kind === "eul") return h ? "을" : "를";
  if (kind === "eun") return h ? "은" : "는";
  return h ? "과" : "와";
}
function bnm(b) { return BRANCHES[b] + "(" + BRANCH_KO[b] + ")"; }
function holdsOf(b) {
  return HIDDEN_ROLE[b].slice().sort((a, c) => ROLE_ORDER[a[1]] - ROLE_ORDER[c[1]]).map((x) => STEMS[x[0]]).join("·");
}

const POS_FIELD = { "년지": "조상·부모·사회적 배경", "월지": "직장·사업장·부모형제", "일지": "배우자·몸·생활기반", "시지": "자녀·부하·말년·현장" };

function natalRelations(c) {
  const out = [];
  const items = c.natal;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const r = relations(items[i].b, items[j].b);
      if (!r.length) continue;
      out.push({ a: items[i].pos, b: items[j].pos, sa: BRANCHES[items[i].b], sb: BRANCHES[items[j].b], kinds: r });
    }
  }
  const set = items.map((x) => x.b);
  SAMHAP.forEach((g) => {
    if (g.set.every((v) => set.indexOf(v) >= 0)) {
      out.push({ a: "원국", b: "", sa: g.set.map((v) => BRANCHES[v]).join(""), sb: "", kinds: ["삼합(" + EL_KO[g.el] + ")"] });
    }
  });
  SAMHYEONG.forEach((g) => {
    if (g.every((v) => set.indexOf(v) >= 0)) {
      out.push({ a: "원국", b: "", sa: g.map((v) => BRANCHES[v]).join(""), sb: "", kinds: ["삼형"] });
    }
  });
  const stems = [{ pos: "년간", s: c.year.stem }, { pos: "월간", s: c.month.stem }];
  if (c.hour) stems.push({ pos: "시간", s: c.hour.stem });
  stems.forEach((st) => {
    if (PAIR(CHEONGAN_HAP, st.s, c.day.stem)) out.push({ a: "일간", b: st.pos, sa: STEMS[c.day.stem], sb: STEMS[st.s], kinds: ["천간합"] });
    if (PAIR(CHEONGAN_CHUNG, st.s, c.day.stem)) out.push({ a: "일간", b: st.pos, sa: STEMS[c.day.stem], sb: STEMS[st.s], kinds: ["천간충"] });
  });
  return out;
}

/* ---------------------------------------------------------------
   10. 開庫 · 入墓 · 入庫
   --------------------------------------------------------------- */
function graveAnalysis(c, bi, label) {
  const out = [];
  const seen = {};
  const push = (kind, text) => { const k = kind + "|" + text; if (!seen[k]) { seen[k] = 1; out.push({ kind, text }); } };
  const natal = c.natal.map((n) => n.b);
  const wh = WAREHOUSE[bi];
  const opp = mod(bi + 6, 12);

  if (wh && natal.indexOf(opp) >= 0) {
    const ow = WAREHOUSE[opp];
    push("개고", label + " " + bnm(bi) + bJ(bi, "i") + " 원국 " + bnm(opp) + bJ(opp, "gwa") + " " +
      (bi < opp ? BRANCHES[bi] + BRANCHES[opp] : BRANCHES[opp] + BRANCHES[bi]) + "沖을 이루어 " + (ow ? wh.n + "와 " + ow.n + "가 함께 열립니다" : wh.n + "가 열립니다") +
      " — 藏干(" + holdsOf(bi) + (ow ? " / " + holdsOf(opp) : "") + ")이 發用하여 재물·문서·거처에 움직임이 생깁니다.");
  } else if (!wh) {
    natal.forEach((nb) => {
      if (WAREHOUSE[nb] && bi === mod(nb + 6, 12)) {
        push("개고", label + " " + bnm(bi) + bJ(bi, "i") + " 원국 " + bnm(nb) + bJ(nb, "eul") + " 沖하여 " +
          WAREHOUSE[nb].n + "가 열립니다 — 藏干(" + holdsOf(nb) + ")이 發揮합니다.");
      }
    });
  }

  SAMHYEONG.forEach((g) => {
    if (g.indexOf(bi) >= 0 && g.filter((v) => v !== bi).every((v) => natal.indexOf(v) >= 0)) {
      push("개고", label + " " + bnm(bi) + bJ(bi, "i") + " 三刑(" + g.map((v) => BRANCHES[v]).join("") + ")을 이루어 四庫가 刑으로 열립니다 — 開庫되나 破損을 동반합니다.");
    }
  });

  const myo = MYO_OF_EL[STEM_EL[c.day.stem]];
  if (bi === myo) {
    push("입묘", label + " " + bnm(bi) + bJ(bi, "eun") + " 일간 " + STEMS[c.day.stem] + "의 墓地 — 入墓. 日干의 氣가 갈무리되어 활동력이 줄고 안으로 收斂하는 시기입니다.");
  }
  Object.keys(MYO_OF_EL).forEach((k) => {
    const el = +k;
    if (el === STEM_EL[c.day.stem]) return;
    if (bi === MYO_OF_EL[el] && c.elements[el] >= 1) {
      const where = ["년간", "월간", "일간", "시간"].filter((pos) => {
        const st = pos === "년간" ? c.year.stem : pos === "월간" ? c.month.stem : pos === "일간" ? c.day.stem : (c.hour ? c.hour.stem : null);
        return st !== null && STEM_EL[st] === el;
      });
      if (where.length) push("입고", label + " " + bnm(bi) + bJ(bi, "i") + " " + EL_HANJA[el] + "(" + EL_KO[el] + ")의 墓庫 — " + where.join("·") + " " + EL_HANJA[el] + " 기운이 入庫하여 作用이 둔해집니다.");
    }
  });

  const whCount = natal.filter((b) => WAREHOUSE[b]).length + (wh ? 1 : 0);
  if (wh && whCount >= 3) {
    push("토기", label + " 기준 四庫支가 " + whCount + "개 — 土氣가 板塞하여 倉庫의 作用이 무거워지고, 沖·刑으로만 열립니다.");
  }

  return out;
}

/* ---------------------------------------------------------------
   11. 物象 (60갑자)
   --------------------------------------------------------------- */
const MULSANG = [
  "물 위에 뜬 큰 나무 — 배를 띄워 강을 건너는 형상", "얼어붙은 땅의 새싹 — 겨울을 견디는 풀",
  "아침 해가 솟는 숲 — 새벽빛이 나무 끝을 물들이는 모습", "봄밤의 등불 — 어린 풀잎 곁의 따뜻한 불빛",
  "물을 머금은 큰 언덕 — 흙 속에 잠긴 보배", "여름 들판의 기름진 흙 — 불기운을 품은 밭",
  "뜨거운 불에 벼려진 칼날 — 달구어진 쇠", "모래 위의 보석 — 더운 흙에 박힌 옥",
  "폭포 아래 못 — 바위를 감싸 도는 큰 물", "가을 새벽의 이슬 맺힌 칼날 — 서늘한 물방울",
  "단풍 든 산마루의 고목 — 언덕 위에 선 큰 나무", "물가의 갈대 — 겨울 강에 뿌리 내린 풀",
  "물 위의 아침 해 — 어둠을 밀어내는 등불", "눈 속의 등불 — 얼음 밑에서 피어오르는 온기",
  "봄 산의 흙 언덕 — 새순을 품은 자리", "밭두렁의 기름진 흙 — 봄비에 젖은 땅",
  "물속에 잠긴 칼 — 용이 깃든 못의 쇠", "여름 햇빛 아래 빛나는 옥 — 불에 단련된 보석",
  "끓어오르는 물기둥 — 뜨거운 하늘 아래 솟는 물", "마르는 샘 — 더운 땅 밑으로 스미는 물",
  "바위에 뿌리내린 소나무 — 절벽의 노송", "서리 내린 풀잎 — 가을 들의 국화",
  "산등성이에 지는 해 — 저녁 노을", "안개 낀 강의 등불 — 물 위에 뜬 등명",
  "물을 품은 산 — 저수지 같은 언덕", "얼어붙은 논바닥 — 겨울 논의 흙",
  "봄 숲의 도끼날 — 새 나무를 베는 쇠", "새벽 풀잎의 서리 — 반짝이는 가위날",
  "용이 오르는 큰 물 — 폭포", "더운 땅에 내리는 여름비 — 스며드는 물",
  "불타는 숲 — 여름 산의 큰 나무", "더운 흙에 시든 풀 — 마른 풀밭",
  "저녁 햇빛에 빛나는 칼 — 노을 진 쇠", "가을밤의 등불 — 촛불 앞의 은장식",
  "겹겹이 쌓인 언덕 — 산성(山城)", "물을 머금은 논흙 — 진흙탕",
  "못에 가라앉은 쇠 — 물속의 칼", "겨울 창고의 보석 — 얼음 속의 옥",
  "얼음 풀린 강의 큰 물 — 봄 강물", "새싹에 내리는 이슬 — 봄비",
  "물을 머금은 큰 나무 — 용이 사는 못가의 나무", "뜨거운 들판의 덩굴 — 여름 풀",
  "하늘 한가운데의 불 — 한낮의 태양", "더운 흙 속의 잔불 — 모닥불의 재",
  "쇠를 품은 큰 흙산 — 바위산", "서리 내린 마른 땅 — 가을 논",
  "산 속에 갈무리된 쇠 — 무기 창고", "얼음장 밑의 칼 — 겨울 못가의 쇠",
  "밤의 깊은 물 — 큰 바다", "겨울 땅속의 물 — 얼음 밑의 샘",
  "숲의 우두머리 — 봄 산의 큰 나무", "파릇한 들판 — 봄 풀밭",
  "물 위에 뜬 아침 햇살 — 용의 못", "뜨거운 불꽃 — 여름 화로",
  "불을 품은 산 — 화산", "여름 끝의 흙 — 마른 언덕",
  "두 자루의 쇠 — 벼려진 칼", "서늘한 보석 — 가을 달빛의 바늘",
  "산 아래 고인 큰 물 — 가을 호수", "깊고 넓은 물 — 겨울 바다"
];

const SEASON_OF = { 2: "초봄", 3: "한봄", 4: "늦봄", 5: "초여름", 6: "한여름", 7: "늦여름", 8: "초가을", 9: "한가을", 10: "늦가을", 11: "초겨울", 0: "한겨울", 1: "늦겨울" };

function mulsangText(c) {
  const ds = c.day.stem, db = c.day.branch;
  const gi = ganjiIndex(ds, db);
  const img = MULSANG[gi >= 0 ? gi : 0];
  const mb = c.month.branch;
  const season = SEASON_OF[mb];
  const els = c.elements;
  const dom = [];
  let minE = 99;
  for (let i = 0; i < 5; i++) { if (els[i] >= 3) dom.push(EL_HANJA[i] + "(" + EL_KO[i] + ")"); if (els[i] < minE) minE = els[i]; }
  const miss = [];
  for (let i = 0; i < 5; i++) if (els[i] === 0) miss.push(EL_HANJA[i] + "(" + EL_KO[i] + ")");

  const lines = [];
  lines.push("日柱 " + STEMS[ds] + BRANCHES[db] + " — " + img + ".");
  lines.push(season + "(" + BRANCHES[mb] + "월)에 태어나 " + EL_HANJA[BRANCH_EL[mb]] + "(" + EL_KO[BRANCH_EL[mb]] + ") 기운이 계절을 주관합니다. "
    + STEMS[ds] + EL_HANJA[STEM_EL[ds]] + " 일간은 " + (dom.length ? dom.join("·") + "의 기세 속에서" : "고른 오행 위에서") + " 자리를 잡고 있습니다.");
  if (miss.length) lines.push("原局에 " + miss.join("·") + " 기운이 전혀 없어, 그 자리는 비어 있는 채로 大運·歲運을 기다립니다.");
  else lines.push("五行이 모두 갖추어져 흐름이 끊기지 않는 상(象)입니다.");
  if (dom.length) lines.push(dom.join("·") + "이 지나치게 무거우면 " + (miss.length ? miss.join("·") + "을 불러와" : "흐름을 나누어") + " 균형을 맞추는 것이 상생의 길입니다.");
  return { img: img, lines: lines, season: season, dom: dom, miss: miss };
}

/* ---------------------------------------------------------------
   12. 大運
   --------------------------------------------------------------- */
function buildDaeun(c) {
  const yang = STEM_YANG[c.year.stem];
  const male = c.gender === "남";
  const forward = (yang && male) || (!yang && !male);

  const table = termTable(c.birth.y - 1, c.birth.y + 2);
  let prev = null, next = null;
  for (let i = 0; i < table.length; i++) {
    if (table[i].ts <= c.ts) prev = table[i];
    if (table[i].ts > c.ts && next === null) next = table[i];
  }
  const days = forward ? (next.ts - c.ts) / DAY : (c.ts - prev.ts) / DAY;
  let num = Math.round(days / 3);
  if (num < 1) num = 1;
  if (num > 10) num = 10;

  const monthGi = ganjiIndex(c.month.stem, c.month.branch);
  const step = forward ? 1 : -1;
  const list = [];
  for (let i = 0; i < 10; i++) {
    const gi = mod(monthGi + step * (i + 1), 60);
    const s = gi % 10, b = gi % 12;
    list.push({
      i: i, age: num + i * 10, year: c.birth.y + (num - 1) + i * 10,
      stem: s, branch: b, gz: STEMS[s] + BRANCHES[b],
      tgS: tenGod(c.day.stem, s), tgB: tenGod(c.day.stem, BRANCH_MAIN[b]),
      us: unseong(c.day.stem, b)
    });
  }
  const total = forward ? (next.ts - c.ts) : (c.ts - prev.ts);
  const dd = Math.floor(total / DAY);
  const hh = Math.floor((total % DAY) / 3600000);
  const mm = Math.floor(((total % DAY) % 3600000) / 60000);

  return {
    forward, yang, male, days: days, num: num,
    refTerm: forward ? next : prev, refDir: forward ? "다음 節" : "앞선 節",
    totalText: dd + "일 " + hh + "시간 " + mm + "분",
    list: list
  };
}

function currentDaeun(d, birthYear, year) {
  const ageSe = year - birthYear + 1;
  for (let i = 0; i < d.list.length; i++) {
    if (ageSe >= d.list[i].age && ageSe < d.list[i].age + 10) return i;
  }
  return ageSe < d.list[0].age ? -1 : d.list.length - 1;
}

/* ---------------------------------------------------------------
   13. 운(運) 평가 — 대운·세운·월운 공통
   --------------------------------------------------------------- */
const TG_SCORE = { "비견": -0.3, "겁재": -0.9, "식신": 0.8, "상관": -0.5, "편재": 0.5, "정재": 1.0, "편관": 0.2, "정관": 1.0, "편인": -0.1, "정인": 0.8 };

const TG_FLOW = {
  "비견": "동업·동료·경쟁이 함께 움직여 성과 배분이 관건인 흐름",
  "겁재": "지출과 경쟁이 늘어 새는 돈을 먼저 막아야 하는 흐름",
  "식신": "표현·창작·베풀기가 살아나 강의·홍보·요식이 붙는 흐름",
  "상관": "기획·영업·설득에 재능이 드러나되 말실수를 조심해야 하는 흐름",
  "편재": "뜻밖의 수익과 사업 기회가 보이되 확장은 검증된 것부터 해야 하는 흐름",
  "정재": "꾸준한 수입과 안정된 계약이 붙어 실속이 남는 흐름",
  "편관": "압박과 책임이 커 무리한 승부보다 안전 확보가 먼저인 흐름",
  "정관": "공식 절차·승진·계약·자격에 유리한 흐름",
  "편인": "정보·공부·기획이 풀리나 생각이 많아지고 리듬이 흐트러지기 쉬운 흐름",
  "정인": "배움·자격·후원·문서에 좋고 윗사람의 도움을 받는 흐름"
};
const EL_CARE = [
  "간·눈·근육과 스트레칭(과로·무리한 운동)", "심장·혈압·수면(과열·과음·불면)",
  "위장·소화기(식사 시간·과식·스트레스성 위염)", "폐·기관지·피부(건조함·호흡기·알레르기)",
  "신장·방광·허리(냉기·과로·수면 부족)"
];

/* ---------------------------------------------------------------
   궁성(宮星) × 관계 → 실제 삶의 결과
   "刑·破" 같은 원문 태그를 그대로 늘어놓지 않고,
   어느 자리(년=집안·오랜 인연, 월=직장·사회, 일=몸·배우자, 시=자녀·말년)가
   어떤 글자와 부딪혀 무엇이 생기는지로 번역한다.
   --------------------------------------------------------------- */
const PALACE_LIFE = { "년지": "집안·오랜 인연", "월지": "직장·사업장", "일지": "내 몸·배우자", "시지": "자녀·말년" };
const PALACE_EFFECT = {
  work: {
    "충": "일의 판이 바뀜 — 이직·거래처 교체·발주 취소",
    "형": "서류·절차가 얽힘 — 순서와 근거를 갖춰야 풀림",
    "해": "확인 절차에서 새는 부분 — 말이 오해로 번짐",
    "파": "계약 조건의 작은 균열 — 특약을 다시 봐야 함",
    "자형": "같은 자리에서 되풀이되는 마찰",
    "합": "거래·계약이 묶여 실제로 성사됨",
    "반합": "일부만 맞물려 절반의 성사",
    "삼합": "일의 판이 한 덩어리로 크게 뭉침"
  },
  self: {
    "충": "몸의 리듬과 거처가 흔들림 — 검진·이사",
    "형": "잔병과 말투의 마찰 — 회복이 더딤",
    "해": "서운함이 쌓이고 피로가 남음",
    "파": "일정이 틀어지고 관절이 결림",
    "자형": "혼자 삭히는 마찰",
    "합": "생활 기반이 안정되고 부부가 공조함",
    "반합": "생활의 일부만 맞물려 반쪽 안정",
    "삼합": "생활 기반이 통째로 재편됨"
  },
  root: {
    "충": "오래된 인연·집안 일로 자리를 옮김",
    "형": "집안 서류·형제 문제가 얽힘",
    "해": "집안의 은근한 잔소리·서먹함",
    "파": "오래된 약속에 균열",
    "자형": "집안 안에서 되풀이되는 갈등",
    "합": "오래된 인연이 실제로 다시 붙음",
    "반합": "옛 인맥이 부분적으로 도움",
    "삼합": "집안·인맥이 한 편으로 뭉침"
  },
  child: {
    "충": "자녀·부하가 자리를 옮기고 현장이 바뀜",
    "형": "자녀 진로·부하 문제로 조율",
    "해": "자녀와 서먹해지고 말이 줄어듦",
    "파": "현장 일정이 틀어짐",
    "자형": "자녀 일로 혼자 앓음",
    "합": "자녀·부하가 실제로 도움을 줌",
    "반합": "자녀·부하와 부분적으로 손잡음",
    "삼합": "자녀·현장 일이 한꺼번에 움직임"
  }
};
function palaceCat(pos) { return pos === "월지" ? "work" : pos === "일지" ? "self" : pos === "년지" ? "root" : "child"; }
/* "직장 자리 戌과 害 — 확인 절차에서 새는 부분" */
function palaceEffect(pos, kind) {
  const t = PALACE_EFFECT[palaceCat(pos)] || {};
  return t[kind] || "";
}
function palaceRelText(pos, otherBi, kinds) {
  const k = kinds.filter(function (x) { return PALACE_EFFECT[palaceCat(pos)][x]; })[0];
  return (PALACE_LIFE[pos] || pos) + " 자리 " + BRANCHES[otherBi] + chGzPaSafe(otherBi, "gwa") + " " +
    kinds.map(function (x) { return KIND_KO[x] || x; }).join("·") + (k ? " — " + palaceEffect(pos, k) : "");
}
/* 지지 번호로 조사를 고른다 (PALACE 표에서 쓰려고 bJ와 같은 규칙) */
function chGzPaSafe(bi, kind) {
  const has = BR_BATCHIM[bi];
  if (kind === "i") return has ? "이" : "가";
  if (kind === "eun") return has ? "은" : "는";
  if (kind === "eul") return has ? "을" : "를";
  if (kind === "ro") return has ? "으로" : "로";
  return has ? "과" : "와";
}
function clampNum(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

/* 이 간지가 원국·대운과 함께 만드는 三合局 (세 글자가 다 모인 경우만) */
function flowSamhap(c, branch, du) {
  const pool = c.natal.map(function (n) { return n.b; });
  if (du) pool.push(du.branch);
  const out = [];
  SAMHAP.forEach(function (g) {
    if (g.set.indexOf(branch) < 0) return;
    const others = g.set.filter(function (v) { return v !== branch; });
    if (others.every(function (v) { return pool.indexOf(v) >= 0; })) out.push(g);
  });
  return out;
}
/* 三刑 완성 — 세 글자가 다 모여야 刑이 온전해진다 */
function flowSamhyeong(c, branch, du) {
  const pool = c.natal.map(function (n) { return n.b; });
  if (du) pool.push(du.branch);
  const out = [];
  SAMHYEONG.forEach(function (g) {
    if (g.indexOf(branch) < 0) return;
    const others = g.filter(function (v) { return v !== branch; });
    if (others.every(function (v) { return pool.indexOf(v) >= 0; })) out.push(g);
  });
  return out;
}
/* 生剋 사슬 — 財生官·官印相生·食神生財를 천간·지지·원국을 한 줄로 이어 판단 */
function flowChains(c, sTG, bTG) {
  const out = [];
  const g = elGroupCounts(c);
  const dEl = STEM_EL[c.day.stem];
  const inEl = mod(dEl + 4, 5), gwanEl = mod(dEl + 3, 5), jaeEl = mod(dEl + 2, 5);
  const re = function (tg, r) { return r.test(tg || ""); };
  const inFlow = function (r) { return re(sTG, r) || re(bTG, r); };
  const isJae = function (tg) { return /정재|편재/.test(tg || ""); };
  const isGwan = function (tg) { return /정관|편관/.test(tg || ""); };

  if ((isJae(sTG) && isGwan(bTG)) || (isGwan(sTG) && isJae(bTG))) {
    const good = (c.yong.yong === gwanEl || c.yong.hui === gwanEl);
    out.push({ k: "재생관", v: good ? 0.7 : 0.4, t: "財生官 — 돈이 직책·계약·자격으로 이어지는 흐름" });
  }
  if (inFlow(/정관|편관/) && c.elements[inEl] > 0) {
    const good = (c.yong.yong === inEl || c.yong.hui === inEl) || c.strength.grade <= 2;
    out.push({ k: "관인상생", v: good ? 0.7 : 0.25, t: "官印相生 — 책임이 서류·자격으로 남는 흐름" });
  }
  if (inFlow(/식신|상관/)) {
    const hasJae = g.jae > 0 || isJae(sTG) || isJae(bTG);
    if (hasJae) {
      const good = (c.yong.yong === jaeEl || c.yong.hui === jaeEl);
      out.push({ k: "식신생재", v: good ? 0.5 : 0.3, t: "食神生財 — 내 기술·말이 수입으로 바뀌는 흐름" });
    }
  }
  return out;
}

function elTag(c, el) {
  if (el === c.yong.yong) return { t: "용신", v: 1.0, good: true };
  if (el === c.yong.hui) return { t: "희신", v: 0.6, good: true };
  if (el === c.yong.gi) return { t: "기신", v: -1.0, good: false };
  if (el === c.yong.gu) return { t: "구신", v: -0.6, good: false };
  return { t: "한신", v: 0, good: false };
}

const SG_NAME = { "比和": "比和 — 같은 五行", "生": "일간이 生하는 食傷", "受生": "일간이 生받는 印星", "剋": "일간이 剋하는 財星", "受剋": "일간이 剋받는 官星" };
function sgVoice(from, to) {
  if (from === to) return "比和";
  if (mod(from + 1, 5) === to) return "生";
  if (mod(to + 1, 5) === from) return "受生";
  if (mod(from + 2, 5) === to) return "剋";
  return "受剋";
}
function saengGeukText(c, stem, branch) {
  const dEl = STEM_EL[c.day.stem], sEl = STEM_EL[stem], bEl = BRANCH_EL[branch];
  const v1 = sgVoice(dEl, sEl), v2 = sgVoice(dEl, bEl), inner = sgVoice(sEl, bEl);
  const innerTxt =
    inner === "比和" ? "同氣로 比和하여 기운이 겹쳐 무거워짐" :
    inner === "生" ? "天干이 地支를 生하는 上生下로 氣가 洩出됨" :
    inner === "受生" ? "地支가 天干을 生하는 下生上으로 根이 받쳐짐" :
    inner === "剋" ? "天干이 地支를 剋하는 上剋下로 抑制이 걸림" :
    "地支가 天干을 剋하는 下剋上으로 不安이 생김";
  return "生剋制化 · 天干 " + STEMS[stem] + "(" + EL_HANJA[sEl] + ") — " + SG_NAME[v1] +
    " / 地支 " + BRANCHES[branch] + "(" + EL_HANJA[bEl] + ") — " + SG_NAME[v2] +
    ". 干支 內에서는 " + innerTxt + ".";
}

function evalFlow(c, stem, branch, label, du) {
  const ds = c.day.stem;
  const sTG = tenGod(ds, stem), bTG = tenGod(ds, BRANCH_MAIN[branch]);
  const us = unseong(ds, branch);
  const tags = [];
  let score = (TG_SCORE[sTG] || 0) * 0.8 + (TG_SCORE[bTG] || 0) * 0.8;

  /* 용희신 — 한 간지가 통째로 눌리거나 부풀지 않게 ±2.2로 묶는다.
     오행 하나가 나쁘다는 이유만으로 계약·인연이 통째로 ‘주의’가 되면 안 된다. */
  const tS = elTag(c, STEM_EL[stem]), tB = elTag(c, BRANCH_EL[branch]);
  score += clampNum(tS.v * 1.6 + tB.v * 1.4, -2.2, 2.4);
  if (tS.v !== 0) tags.push({ t: "천간 " + tS.t + "(" + EL_HANJA[STEM_EL[stem]] + ")", good: tS.good });
  if (tB.v !== 0) tags.push({ t: "지지 " + tB.t + "(" + EL_HANJA[BRANCH_EL[branch]] + ")", good: tB.good });

  /* 귀인 */
  if (CHEONEUL[ds].indexOf(branch) >= 0) { score += 2.2; tags.push({ t: "천을귀인", good: true }); }
  else if (CHEONEUL[c.year.stem].indexOf(branch) >= 0) { score += 1.2; tags.push({ t: "년 천을귀인", good: true }); }
  if (WENCHANG[ds] === branch) { score += 0.5; tags.push({ t: "문창귀인", good: true }); }
  if (XUETANG[STEM_EL[ds]] === branch) { score += 0.4; tags.push({ t: "학당귀인", good: true }); }

  /* 천간 합충 — 합은 ‘무엇이 묶이는지’에 따라 뜻이 달라진다 */
  if (PAIR(CHEONGAN_HAP, ds, stem)) {
    const tg = tenGod(ds, stem);
    let bonus = 1.0, why = "동업·경쟁이 묶여 한 판이 됨";
    if (/정재|편재/.test(tg)) {
      /* 재다신약이면 넘치는 財가 합으로 묶이는 것이 실속 — 합거(合去)의 뜻 */
      const heavy = elGroupCounts(c).jae >= 3 && c.strength.grade <= 2;
      bonus = heavy ? 1.8 : 1.3;
      why = heavy ? "넘치던 재성이 나에게 묶여 실속이 남음" : "거래·계약이 나에게 묶여 옴";
    } else if (/정관|편관/.test(tg)) { bonus = 1.3; why = "직책·계약이 나에게 붙음"; }
    else if (/정인|편인/.test(tg)) { bonus = 1.1; why = "문서·후원이 붙음"; }
    else if (/식신|상관/.test(tg)) { bonus = 1.0; why = "내 재주가 일로 묶임"; }
    score += bonus;
    tags.push({ t: "일간 " + STEMS[ds] + STEMS[stem] + "合", good: true, e: why });
  }
  if (PAIR(CHEONGAN_CHUNG, ds, stem)) { score -= 0.9; tags.push({ t: "일간 천간충", good: false, e: "몸과 일이 정면으로 부딪힘" }); }

  /* 지지 관계 — 궁성마다 결과가 다르다 */
  const rels = [];
  c.natal.forEach((n) => {
    if (n.b === branch) {
      score -= (n.pos === "년지" ? 0.25 : 0.4);
      tags.push({ t: n.pos + " 伏吟", good: null, e: PALACE_LIFE[n.pos] + " 자리가 겹쳐 같은 일이 되풀이됨" });
    }
    const r = relations(n.b, branch);
    const w = { "일지": 1.0, "월지": 0.9, "년지": 0.7, "시지": 0.6 }[n.pos] || 0.6;
    if (!r.length) { rels.push({ pos: n.pos, bi: n.b, kinds: [] }); return; }
    rels.push({ pos: n.pos, bi: n.b, kinds: r });
    if (r.indexOf("충") >= 0) { score -= 2.0 * w; tags.push({ t: n.pos + " 충", good: false, e: palaceEffect(n.pos, "충") }); }
    if (r.indexOf("형") >= 0) { score -= 1.1 * w; tags.push({ t: n.pos + " 형", good: false, e: palaceEffect(n.pos, "형") }); }
    if (r.indexOf("해") >= 0) { score -= 0.45 * w; tags.push({ t: n.pos + " 해", good: false, e: palaceEffect(n.pos, "해") }); }
    if (r.indexOf("합") >= 0) { score += 1.1 * w; tags.push({ t: n.pos + " 합", good: true, e: palaceEffect(n.pos, "합") }); }
    else if (r.indexOf("반합") >= 0) { score += 0.35; tags.push({ t: n.pos + " 반합", good: null, e: palaceEffect(n.pos, "반합") }); }
    if (r.indexOf("파") >= 0) { score -= 0.2; tags.push({ t: n.pos + " 파", good: null, e: palaceEffect(n.pos, "파") }); }
    if (r.indexOf("자형") >= 0) {
      score -= (n.pos === "년지" || n.pos === "시지" ? 0.3 : 0.5);
      tags.push({ t: n.pos + " 자형", good: false, e: palaceEffect(n.pos, "자형") });
    }
  });

  /* 三合局 완성 · 三刑 완성 — 원국+대운 글자가 함께 모여야 성립 */
  const samhap = flowSamhap(c, branch, du);
  samhap.forEach((g) => {
    const good = (g.el === c.yong.yong || g.el === c.yong.hui), bad = (g.el === c.yong.gi);
    score += good ? 2.2 : bad ? 0.3 : 1.4;
    tags.push({
      t: g.set.map((v) => BRANCHES[v]).join("") + " 三合 " + EL_HANJA[g.el] + "局", good: good ? true : null,
      e: "세 글자가 " + EL_KO[g.el] + " 기운 한 덩어리로 뭉쳐 " + (good ? "일이 밀어 올려짐" : bad ? "한쪽으로 쏠려 과해짐" : "판이 한 방향으로 정리됨")
    });
  });
  const samhyeong = flowSamhyeong(c, branch, du);
  samhyeong.forEach((g) => {
    score -= 1.6;
    tags.push({
      t: g.map((v) => BRANCHES[v]).join("") + " 三刑", good: false,
      e: "돈·서류·거처가 한꺼번에 얽혀 순서를 정해야 함"
    });
  });

  /* 대운과의 작용 — 10년 판과 이 글자가 맞물리는지 */
  let duRel = null;
  if (du && du.branch !== branch) {
    const dr = relations(du.branch, branch);
    const wmap = { "충": -1.4, "형": -0.8, "해": -0.3, "파": -0.2, "합": 1.0, "반합": 0.5, "자형": -0.4 };
    dr.forEach((k) => { score += (wmap[k] || 0); });
    if (dr.length) {
      tags.push({
        t: "대운 " + BRANCHES[du.branch] + " " + dr.map((k) => KIND_KO[k] || k).join("·"),
        good: dr.indexOf("합") >= 0 ? true : null,
        e: "10년 판(" + du.gz + " 대운)과 " + (dr.indexOf("충") >= 0 ? "부딪히는" : dr.indexOf("합") >= 0 ? "맞물리는" : "얽히는") + " 해"
      });
    }
    duRel = { b: du.branch, gz: du.gz, kinds: dr };
    if (PAIR(CHEONGAN_HAP, du.stem, stem)) { score += 0.4; tags.push({ t: "대운 천간합", good: true }); }
    else if (PAIR(CHEONGAN_CHUNG, du.stem, stem)) { score -= 0.4; tags.push({ t: "대운 천간충", good: false }); }
  }

  /* 生剋 사슬 — 재생관·관인상생·식신생재 */
  const chains = flowChains(c, sTG, bTG);
  chains.forEach((ch) => {
    score += ch.v;
    tags.push({ t: ch.k, good: ch.v >= 0.5 ? true : null, e: ch.t });
  });

  /* 공망 해공 */
  let kong = null;
  if (c.gongmang.day.indexOf(branch) >= 0) kong = "일";
  else if (c.gongmang.year.indexOf(branch) >= 0) kong = "년";
  if (kong) {
    const released = rels.some((r) => r.kinds.indexOf("충") >= 0 || r.kinds.indexOf("합") >= 0);
    if (released) { tags.push({ t: kong + "공망 解空", good: true, e: "비어 있던 자리가 풀려 힘이 살아남" }); score += 0.3; }
    else { tags.push({ t: kong + "공망", good: false, e: "힘이 제대로 쓰이지 않는 자리" }); score -= 0.8; }
  }

  /* 十二神煞 (년지·일지 基準) */
  [["년지", c.year.branch], ["일지", c.day.branch]].forEach((pair) => {
    const idx = mod(branch - mod(SAMHAP_LS[pair[1]] - 3, 12), 12);
    const nm = S12_NAMES[idx];
    if (nm === "역마살" || nm === "도화살" || nm === "화개살") tags.push({ t: nm + "(" + pair[0] + ")", good: null });
    else if (nm === "장성살" || nm === "반안살") tags.push({ t: nm + "(" + pair[0] + ")", good: true });
  });

  /* 개고 · 입묘 */
  const grave = graveAnalysis(c, branch, label);
  grave.forEach((g) => {
    if (g.kind === "개고") { score += 0.5; tags.push({ t: "開庫", good: true }); }
    else if (g.kind === "입묘") { score -= 0.9; tags.push({ t: "入墓", good: false }); }
    else if (g.kind === "입고") { tags.push({ t: "入庫", good: false }); }
    else if (g.kind === "토기") { tags.push({ t: "土氣 板塞", good: false }); }
  });

  /* 12운성 */
  if (us === 0) { score += 0.8; tags.push({ t: "장생", good: true }); }
  else if (us === 4) { score += 0.6; tags.push({ t: "제왕", good: true }); }
  else if (us === 3) { score += 0.4; }
  else if (us === 8) { score -= 0.6; }
  else if (us === 7 || us === 9) { score -= 0.5; }

  let grade, tone;
  if (score <= -1.4) { grade = "주의"; tone = "warn"; }
  else if (score >= 2.4) { grade = "최적기"; tone = "good"; }
  else if (CHEONEUL[ds].indexOf(branch) >= 0) { grade = "귀인"; tone = "gwiin"; }
  else { grade = "무난"; tone = "neutral"; }

  /* 중복 태그 정리 */
  const seen = {};
  const tagsU = [];
  tags.forEach((x) => { if (!seen[x.t]) { seen[x.t] = 1; tagsU.push(x); } });

  return {
    stem, branch, gz: STEMS[stem] + BRANCHES[branch], sTG, bTG, us, usName: SS_NAMES[us], usHanja: SS_HANJA[us],
    score: r2(score), grade, tone, tags: tagsU, rels, grave, kong,
    chains: chains, samhap: samhap, samhyeong: samhyeong, duRel: duRel
  };
}

/* ---------------------------------------------------------------
   14. 세운 · 월운
   --------------------------------------------------------------- */
function yearSummary(c, year) {
  const ys = mod(year - 4, 10), yb = mod(year - 4, 12);
  const d = buildDaeun(c);
  const di = currentDaeun(d, c.birth.y, year);
  const du = di >= 0 ? d.list[di] : null;
  const f = evalFlow(c, ys, yb, year + "년 세운", du);
  const lines = [];
  lines.push(year + "년 " + STEMS[ys] + BRANCHES[yb] + "년 — 日干 " + STEMS[c.day.stem] + " 기준으로 천간 " + f.sTG + " · 지지 " + f.bTG + "입니다.");
  lines.push("한 해의 결은 " + TG_FLOW[f.sTG] + "입니다. 지지로는 " + TG_FLOW[f.bTG] + "이 겹칩니다.");
  lines.push("세운 지지 " + bnm(yb) + bJ(yb, "eun") + " 일간의 " + f.usName + " 자리입니다. " + ssWhy(f.us));
  if (du) lines.push("대운 " + du.gz + "(" + du.age + "세) 위에 놓여, 대운의 " + du.tgS + "·" + du.tgB + " 기운과 겹쳐 작용합니다.");
  f.grave.forEach((g) => lines.push(g.text));
  /* 태그를 늘어놓지 않고 ‘무엇이 생기는지’까지 붙여 쓴다 */
  const withE = (list) => list.slice(0, 4).map((x) => x.t + (x.e ? " — " + x.e : "")).join("; ");
  const good = f.tags.filter((x) => x.good === true);
  const bad = f.tags.filter((x) => x.good === false);
  if (good.length) lines.push("길한 작용 — " + withE(good));
  if (bad.length) lines.push("주의할 작용 — " + withE(bad));
  lines.push("건강은 " + EL_CARE[BRANCH_EL[yb]] + " 쪽을 살피세요.");
  return { year, ys, yb, gz: STEMS[ys] + BRANCHES[yb], flow: f, daeun: du, daeunIndex: di, lines };
}

function buildMonths(c, year) {
  const table = termTable(year - 1, year + 1);
  const out = [];
  const d = buildDaeun(c);
  for (let i = 0; i < 13; i++) {
    const yy = year + Math.floor(i / 12);
    const mm = (i % 12) + 1;
    const start = Date.UTC(yy, mm - 1, 1) - KST;
    const end = Date.UTC(yy, mm, 1) - KST;
    let idx = -1;
    for (let k = 0; k < table.length; k++) {
      if (table[k].ts >= start && table[k].ts < end) { idx = k; break; }
    }
    if (idx < 0) continue;
    const t0 = table[idx], t1 = table[idx + 1];
    const b = mod(t0.idx + 2, 12);
    const sajuYear = mm === 1 ? yy - 1 : yy;
    const ys = mod(sajuYear - 4, 10);
    const mo = mod(b - 2, 12);
    const s = mod(2 + 2 * ys + mo, 10);
    /* 그 달이 놓인 10년(/대운)까지 함께 본다 — 달의 합충은 대운 위에서 작용한다 */
    const duIdx = currentDaeun(d, c.birth.y, yy);
    const du = duIdx >= 0 ? d.list[duIdx] : null;
    const f = evalFlow(c, s, b, yy + "년 " + mm + "월", du);
    out.push({
      id: yy + "-" + pad2(mm), yy: yy, mm: mm, ym: yy + "." + pad2(mm),
      stem: s, branch: b, gz: f.gz, sajuYear: sajuYear, daeun: du,
      t0: t0, t1: t1,
      termText: t0.n + " " + fmtMD(t0.ts) + " ~ " + t1.n + " " + fmtMD(t1.ts),
      termTitle: t0.n + " " + fmtDateTime(t0.ts) + " KST / " + t1.n + " " + fmtDateTime(t1.ts) + " KST",
      flow: f, sTG: f.sTG, bTG: f.bTG, us: f.us, usName: f.usName,
      grade: f.grade, tone: f.tone, score: f.score, tags: f.tags, rels: f.rels, grave: f.grave,
      deal: dealScore(c, f)
    });
  }
  return out;
}

/* 계약·서류·성사 전용 점수 — 일반 흐름 점수와 따로 본다.
   ‘오행이 기신이라 주의’와 ‘계약이 성사되는가’는 다른 질문이기 때문이다.
   합(묶임)·재관 투출·재생관·관인상생은 성사력, 충·형·해는 세부 조항의 위험으로 나눈다. */
function dealScore(c, f) {
  let s = (f.score || 0) * 0.4;
  const why = [];
  const jg = (tg) => /정재|편재|정관|편관/.test(tg || "");
  if (jg(f.sTG)) { s += 1.4; why.push("천간 " + f.sTG); }
  if (jg(f.bTG)) { s += 1.0; why.push("지지 " + f.bTG); }
  (f.tags || []).forEach((t) => {
    if (/일간 .+合$/.test(t.t)) { s += 1.6; why.push("일간합"); }
    if (/三合/.test(t.t)) { s += 1.0; why.push("삼합"); }
    if (/三刑/.test(t.t)) { s -= 2.0; }
    if (/일간 천간충/.test(t.t)) { s -= 1.2; }
    if (/공망$/.test(t.t)) s -= 0.8;
  });
  (f.chains || []).forEach((ch) => {
    if (ch.k === "재생관") { s += 1.0; why.push("재생관"); }
    else if (ch.k === "관인상생") { s += 1.0; why.push("관인상생"); }
  });
  (f.rels || []).forEach((r) => {
    if (r.pos === "월지") {
      if (r.kinds.indexOf("합") >= 0) { s += 1.4; why.push("직장 자리 합"); }
      else if (r.kinds.indexOf("반합") >= 0) { s += 0.7; }
      if (r.kinds.indexOf("충") >= 0) s -= 1.6;
      if (r.kinds.indexOf("형") >= 0) s -= 0.8;
      if (r.kinds.indexOf("해") >= 0) s -= 0.5;
    }
    if (r.pos === "일지" && r.kinds.indexOf("합") >= 0) { s += 0.6; why.push("일지 합"); }
  });
  const grade = s >= 3.0 ? "성사" : s >= 1.4 ? "무난" : "회피";
  return { score: r2(s), grade: grade, why: why };
}

/* ---------------------------------------------------------------
   14-b. 세운 4대 영역 정밀분석 (직업·재물 / 신상·건강 / 배우자 / 자식)
   --------------------------------------------------------------- */
const REL_GLOSS = { "충": "정면 충돌", "합": "서로 묶임", "형": "얽혀 서로 찌름", "해": "은근한 방해", "파": "깨짐", "자형": "자기 안의 마찰", "반합": "부분적으로 뭉침" };
const EL_CARE_SHORT = ["간·눈", "심장·혈압", "위장·소화", "폐·기관지", "신장·허리"];
const TG_KEY = {
  "비견": "동업·경쟁", "겁재": "지출·경쟁", "식신": "표현·창작", "상관": "기획·영업",
  "편재": "사업·기회", "정재": "계약·안정", "편관": "압박·책임", "정관": "승진·계약",
  "편인": "공부·기획", "정인": "배움·후원"
};

function pairKo(a, b, kind) { return BRANCH_KO[a] + BRANCH_KO[b] + (kind || ""); }

/* 성별에 따른 배우자성·자식성 — 남: 재성=배우자, 관살=자식 / 여: 관살=배우자, 식상=자식 */
function sexRole(c) {
  const male = c.gender !== "여";
  const dEl = STEM_EL[c.day.stem];
  const jaeEl = mod(dEl + 2, 5), gwanEl = mod(dEl + 3, 5), sikEl = mod(dEl + 1, 5);
  return {
    male: male,
    spouseEl: male ? jaeEl : gwanEl,
    spouseTG: male ? ["정재", "편재"] : ["정관", "편관"],
    spouseLabel: male ? "재성(정재·편재)" : "관살(정관·편관)",
    spouseShort: male ? "재성" : "관살",
    childEl: male ? gwanEl : sikEl,
    childTG: male ? ["정관", "편관"] : ["식신", "상관"],
    childLabel: male ? "관살(정관·편관)" : "식상(식신·상관)",
    childShort: male ? "관살" : "식상"
  };
}

function tgInStem(c, s, tgs) { return tgs.indexOf(tenGod(c.day.stem, s)) >= 0; }
function tgInBranch(c, b, tgs) {
  const ds = c.day.stem;
  if (tgs.indexOf(tenGod(ds, BRANCH_MAIN[b])) >= 0) return true;
  const hs = HIDDEN_ROLE[b];
  for (let i = 0; i < hs.length; i++) if (tgs.indexOf(tenGod(ds, hs[i][0])) >= 0) return true;
  return false;
}
function rootsIn(c, b, el) {
  const hs = HIDDEN_ROLE[b];
  for (let i = 0; i < hs.length; i++) if (STEM_EL[hs[i][0]] === el) return true;
  return false;
}

/* 세운 간지 · 원국 · 대운의 합충형해 · 삼합 · 삼형 · 개고입묘 */
function seunLinks(c, ys, yb, du) {
  const natalRels = [];
  c.natal.forEach(function (n) {
    const r = relations(n.b, yb);
    if (r.length) natalRels.push({ pos: n.pos, b: n.b, kinds: r });
  });
  const duRel = du ? { b: du.branch, kinds: relations(du.branch, yb) } : null;
  const stemRels = [];
  const slots = [["일간", c.day.stem], ["월간", c.month.stem], ["년간", c.year.stem]];
  if (c.hour) slots.push(["시간", c.hour.stem]);
  if (du) slots.push(["대운", du.stem]);
  slots.forEach(function (s) {
    if (PAIR(CHEONGAN_HAP, s[1], ys)) stemRels.push({ pos: s[0], s: s[1], kind: "천간합" });
    else if (PAIR(CHEONGAN_CHUNG, s[1], ys)) stemRels.push({ pos: s[0], s: s[1], kind: "천간충" });
  });
  const pool = c.natal.map(function (n) { return n.b; });
  if (du) pool.push(du.branch);
  const samhap = [];
  SAMHAP.forEach(function (g) {
    if (g.set.indexOf(yb) < 0) return;
    const others = g.set.filter(function (v) { return v !== yb; });
    if (others.every(function (v) { return pool.indexOf(v) >= 0; })) samhap.push(g);
  });
  const samhyeong = [];
  SAMHYEONG.forEach(function (g) {
    if (g.indexOf(yb) < 0) return;
    const others = g.filter(function (v) { return v !== yb; });
    if (others.every(function (v) { return pool.indexOf(v) >= 0; })) samhyeong.push(g);
  });
  return {
    natalRels: natalRels, duRel: duRel, stemRels: stemRels,
    samhap: samhap, samhyeong: samhyeong,
    grave: graveAnalysis(c, yb, "세운"), pool: pool
  };
}

/* 교운기 — 대운이 바뀌는 해의 앞뒤 1년 */
function gyounInfo(d, year) {
  let hit = null;
  for (let i = 0; i < d.list.length; i++) {
    if (Math.abs(year - d.list[i].year) <= 1) { hit = { i: i, x: d.list[i], delta: year - d.list[i].year }; break; }
  }
  if (!hit) return null;
  const prev = hit.i > 0 ? d.list[hit.i - 1] : null;
  const when = hit.delta === 0 ? "시작되는 해" : hit.delta < 0 ? "시작되기 한 해 전" : "시작된 다음 해";
  return {
    delta: hit.delta, from: prev ? prev.gz : "원국", to: hit.x.gz,
    atYear: hit.x.year, atAge: hit.x.age,
    label: year + "년은 " + hit.x.gz + " 대운(" + hit.x.age + "세·" + hit.x.year + "년 시작)이 " + when +
      " — 10년 대운이 바뀌는 큰 전환점입니다. " +
      (prev ? "10년의 결이 " + prev.gz + "의 " + prev.tgS + "·" + prev.tgB + "에서 " + hit.x.gz + "의 " + hit.x.tgS + "·" + hit.x.tgB + "로 갈아타므로, 일·거처·인연의 틀이 한 번 정리되고 새 판이 깔립니다." : "")
  };
}

/* 관계 문구 — 여러 개면 모두 나열 (예: 丑未沖·丑未刑) */
function relPhrase(a, b, kinds) {
  return kinds.map(function (k) { return pairKo(a, b, k) + "(" + (REL_GLOSS[k] || k) + ")"; }).join("·");
}
function domKind(kinds) {
  const order = ["충", "자형", "형", "해", "파", "합", "반합"];
  for (let i = 0; i < order.length; i++) if (kinds.indexOf(order[i]) >= 0) return order[i];
  return kinds.length ? kinds[0] : "";
}

/* ① 직업 · 재물 — 월주·대운과의 합충형해, 개고입묘, 재성·관살의 흐름 */
function blockJob(c, ys, yb, f, L, du) {
  const out = [];
  const ds = c.day.stem, sEl = STEM_EL[ys], bEl = BRANCH_EL[yb];
  const yS = STEMS[ys], yB = BRANCHES[yb];

  let a = "천간 " + yS + "(" + EL_HANJA[sEl] + EL_KO[sEl] + ")은 일간 " + STEMS[ds] + " 기준 " + f.sTG + " — " + TG_FLOW[f.sTG] + ".";
  if (f.sTG === "정관" || f.sTG === "편관") a += " 직업성(관살: 직장·직책·책임)이 천간에 드러나 일의 자리가 겉으로 움직이는 해입니다.";
  else if (f.sTG === "정재" || f.sTG === "편재") a += " 재물성(재성: 돈·거래·성과)이 천간에 드러나 수입과 지출이 눈에 보이게 움직입니다.";
  else if (f.sTG === "식신" || f.sTG === "상관") a += " 내 기술과 말이 밖으로 나가는 해라 새 일을 벌이거나 알리는 데 유리합니다.";
  else if (f.sTG === "정인" || f.sTG === "편인") a += " 배움·자격·문서·후원이 들어오는 해라 준비와 정리에 힘이 실립니다.";
  else a += " 동료·경쟁이 함께 움직여 성과 배분과 역할 조정이 관건입니다.";
  out.push(a);

  let b = "지지 " + yB + "(" + EL_HANJA[bEl] + EL_KO[bEl] + ")는 " + f.bTG + " — " + TG_FLOW[f.bTG] + ".";
  const monthGz = STEMS[c.month.stem] + BRANCHES[c.month.branch];
  const mRel = L.natalRels.filter(function (x) { return x.pos === "월지"; })[0];
  if (mRel) {
    const d0 = domKind(mRel.kinds);
    b += " 월주 " + monthGz + "(직업·사회궁)의 " + BRANCHES[mRel.b] + bJ(mRel.b, "gwa") + " " + relPhrase(mRel.b, yb, mRel.kinds) + " 관계라, " +
      (d0 === "충" ? "일의 판이 크게 흔들려 자리를 옮기거나 거래처가 바뀔 일이 생깁니다." :
        d0 === "형" ? "일이 얽히고 마찰이 생기니 서두르지 말고 순서와 서류를 갖춰 진행하세요." :
          d0 === "해" ? "은근히 걸리는 일이 생기니 확인 절차를 한 번 더 거치세요." :
            d0 === "파" ? "작은 균열이 생기니 계약 조건을 다시 확인하세요." :
              "일이 부드럽게 풀려 사람을 통해 기회가 이어집니다.");
  } else {
    b += " 월주 " + monthGz + "(직업·사회궁)" + bJ(c.month.branch, "gwa") + "는 직접 부딪히는 합충이 없어 일의 틀이 크게 흔들리지는 않습니다.";
  }
  out.push(b);

  if (L.samhyeong.length) {
    const g = L.samhyeong[0];
    const others = g.filter(function (v) { return v !== yb; });
    const inMonth = g.indexOf(c.month.branch) >= 0, inDay = g.indexOf(c.day.branch) >= 0;
    out.push("원국의 " + others.map(function (v) { return BRANCHES[v]; }).join("·") + "에 세운 " + yB + "가 더해져 " +
      g.map(function (v) { return BRANCH_KO[v]; }).join("") + " 三刑(삼형: 세 글자가 서로를 찔러 마찰이 커짐)이 완성됩니다. " +
      (inMonth
        ? "직업·사회궁(월지)이 刑에 들어 기존 직장·서류·재물 기반이 함께 부딪히는 해입니다. 고정비와 보증을 늘리지 말고, 자문·문서처럼 가볍게 움직이는 체제로 가는 편이 안전합니다."
        : inDay
          ? "내 몸·생활궁(일지)이 刑에 들어 거처·생활 기반이 흔들리는 해입니다. 이사·계약은 서류 순서를 정해 하나씩 처리하세요."
          : "돈·문서·거처가 한꺼번에 움직이는 해라 순서를 정해 하나씩 처리해야 합니다."));
  }
  if (L.samhap.length) {
    const g = L.samhap[0];
    out.push(g.set.map(function (v) { return BRANCHES[v]; }).join("·") + "가 모여 " + g.n + " 三合(세 글자가 한 오행으로 뭉침)을 이룹니다. " + EL_KO[g.el] +
      " 기운이 한 덩어리로 서서 " + (g.el === c.yong.yong || g.el === c.yong.hui ? "일과 재물을 밀어 올리는 힘이 됩니다." : "일이 한 방향으로 쏠리니 균형을 잃지 않게 살피세요."));
  }

  if (du) {
    let t = "대운 " + du.gz + "(" + du.age + "~" + (du.age + 9) + "세) 위에 놓여";
    const r = L.duRel ? L.duRel.kinds : [];
    if (r.length) t += ", 대운 " + BRANCHES[du.branch] + bJ(du.branch, "gwa") + " " + relPhrase(du.branch, yb, r) + " 관계로 10년 흐름과 " +
      (r.indexOf("충") >= 0 ? "정면으로 부딪힙니다" : r.indexOf("형") >= 0 ? "함께 얽힙니다" : "맞물립니다") + ".";
    else t += ", 대운 " + BRANCHES[du.branch] + bJ(du.branch, "gwa") + "는 직접 합충이 없어 10년 흐름 위에 새 기운이 곧게 얹힙니다.";
    const sr = L.stemRels.filter(function (x) { return x.pos === "대운"; })[0];
    if (sr) t += " 대운 천간 " + STEMS[du.stem] + sJ(du.stem, "gwa") + "는 " + sr.kind + "(" + (sr.kind === "천간합" ? "서로 묶임" : "정면 충돌") + ")이라 장기 계획의 방향이 한 번 조정됩니다.";
    const jr = L.stemRels.filter(function (x) { return x.pos === "일간"; })[0];
    if (jr) t += " 일간 " + STEMS[c.day.stem] + sJ(c.day.stem, "gwa") + " 세운 천간 " + yS + sJ(ys, "eun") + " " + jr.kind + "(" + (jr.kind === "천간합" ? "사람과 일이 나에게로 묶여 옴" : "몸과 일이 부딪힘") + ")입니다.";
    out.push(t);
  }

  const gk = { "개고": [], "입묘": [], "입고": [] };
  L.grave.forEach(function (g) { if (gk[g.kind]) gk[g.kind].push(g.text); });
  ["개고", "입묘", "입고"].forEach(function (k) {
    if (!gk[k].length) return;
    out.push(glShort(k) + " — " + gk[k][0]);
    gk[k].slice(1, 3).forEach(function (t) { out.push(t); });
  });

  const jaeEl = mod(STEM_EL[ds] + 2, 5);
  const jaeCnt = c.elements[jaeEl];
  const yongGood = (sEl === c.yong.yong || sEl === c.yong.hui || bEl === c.yong.yong || bEl === c.yong.hui);
  const yongBad = (sEl === c.yong.gi || bEl === c.yong.gi || sEl === c.yong.gu || bEl === c.yong.gu);
  let m = "재물 전략 — 원국의 재성(" + EL_HANJA[jaeEl] + EL_KO[jaeEl] + ")은 " + jaeCnt + "개. ";
  if (jaeCnt === 0) m += "재성이 아예 없어 벌어도 새기 쉬운 구조입니다. 이번 해에는 통장을 나누고 고정 수입원 하나를 확실히 만드는 데 집중하세요.";
  else if (jaeCnt >= 4) m += "재성이 과해 돈이 크게 돌지만 손에 남기 어렵습니다. 들어오는 만큼 자동이체로 먼저 묶어 두는 방식이 안전합니다.";
  else m += "재성이 고르게 있어 들어온 돈을 지키는 힘이 있습니다.";
  if (L.grave.some(function (g) { return g.kind === "개고"; })) m += " 게다가 四庫(辰戌丑未 창고)가 충으로 열리는 해라 밀린 정산·보증금·퇴직금 같은 돈이 움직이기 좋습니다.";
  if (f.sTG === "정재" || f.sTG === "편재" || f.bTG === "정재" || f.bTG === "편재") m += " 세운 자체에 재성이 들어와 계약·수금·정산이 실제 행동으로 이어집니다.";
  else if (f.sTG === "정관" || f.sTG === "편관" || f.bTG === "정관" || f.bTG === "편관") m += " 세운에 관성이 들어와 직책·계약·자격이 재물의 통로가 됩니다.";
  if (yongGood) m += " 세운의 오행이 用神(내게 필요한 기운)·喜神(그를 돕는 기운)에 들어 일이 뜻대로 풀리는 편입니다.";
  else if (yongBad) m += " 세운의 오행이 忌神(일을 막는 기운)·仇神(그를 돕는 기운)에 들어 성과가 나도 체력과 비용이 많이 드니 확장보다 지키는 쪽이 낫습니다.";
  out.push(m);

  out.push("정리 — " + (f.score >= 2.4 ? "일과 돈이 함께 열리는 해입니다. 잡히는 기회는 미루지 말고 계약서로 확정하세요." : f.score <= -1.4 ? "일이 더디고 지출이 많은 해입니다. 새로 벌이기보다 지키는 쪽에 무게를 두세요." : "무난하게 흐르는 해입니다. 큰 승부보다 한두 개 확실한 과제에 집중하면 남는 것이 있습니다."));
  const sinJ = flowSinNotes(c, ys, yb, "job", "세운")[0] || flowSinNotes(c, ys, yb, "money", "세운")[0];
  if (sinJ) out.push("대표 신살 — " + sinJ);
  return out;
}

/* ② 신상 · 건강 — 일간·일지 충극, 삼형·원진, 오행 과다/결핍 */
function blockHealth(c, ys, yb, f, L, du) {
  const out = [];
  const dayB = c.day.branch, yB = BRANCHES[yb];
  const hit = L.natalRels.filter(function (x) { return x.pos === "일지"; })[0];
  if (hit) {
    const dk = hit.kinds, d0 = domKind(dk);
    const head = "일지 " + BRANCHES[dayB] + bJ(dayB, "i") + " 세운 " + yB + bJ(yb, "gwa") + " ";
    if (d0 === "충") {
      out.push(head + pairKo(dayB, yb, "충") + "(내 몸·배우자궁과 정면 충돌) 관계입니다. 몸의 이상이 드러나거나 거처·생활 리듬이 크게 바뀌는 해라, 검진과 치료를 미리 받아 털고 가면 그대로 액땜이 됩니다.");
    } else if (d0 === "형") {
      out.push(head + pairKo(dayB, yb, "형") + "(얽혀 서로 찌름) 관계입니다. 큰 병보다 잔병·염증·근육 뭉침처럼 오래 끄는 증상이 오기 쉬우니 스트레칭과 수면 시간을 먼저 지키세요.");
    } else if (d0 === "해") {
      out.push(head + pairKo(dayB, yb, "해") + "(은근한 방해)" + (PAIR(WONJIN, dayB, yb) ? "·원진(서먹함이 쌓임)" : "") + " 관계입니다. 겉으로는 괜찮아 보여도 피로가 쌓이고 잔병이 오래가는 해라 일정을 몰아 잡지 마세요.");
    } else if (d0 === "파") {
      out.push(head + pairKo(dayB, yb, "파") + "(깨짐) 관계입니다. 크게 다치지는 않지만 관절이 결리거나 일정이 자꾸 틀어지니 여유를 두세요.");
    } else {
      out.push(head + relPhrase(dayB, yb, dk) + " 관계입니다. 몸과 생활 기반이 안정되는 해라 컨디션이 회복되고 생활 리듬도 잡힙니다.");
    }
    const extra = dk.filter(function (k) { return k !== d0; });
    if (extra.length) out.push("여기에 " + extra.map(function (k) { return pairKo(dayB, yb, k) + "(" + (REL_GLOSS[k] || k) + ")"; }).join("·") + "까지 겹칩니다.");
  }
  if (L.samhyeong.length) {
    const g = L.samhyeong[0];
    const others = g.filter(function (v) { return v !== yb; });
    out.push("원국의 " + others.map(function (v) { return BRANCHES[v]; }).join("·") + "에 세운 " + yB + "가 더해져 " +
      g.map(function (v) { return BRANCH_KO[v]; }).join("") + " 三刑(삼형: 세 글자가 서로를 찔러 마찰이 커짐)이 완성됩니다. 몸으로는 소화기·혈압·신경성 증상, 생활로는 일정이 겹치고 서류·계약이 꼬이는 일이 함께 옵니다.");
  }
  if (PAIR(WONJIN, dayB, yb) && !(hit && hit.kinds.indexOf("해") >= 0)) out.push("일지 " + BRANCHES[dayB] + bJ(dayB, "gwa") + " 세운 " + yB + bJ(yb, "eun") + " 원진(怨嗔: 은근히 서먹해지고 신경이 날카로워짐) 관계라 잠과 소화가 예민해지는 달이 생깁니다.");

  const bEl = BRANCH_EL[yb];
  if (c.elements[bEl] >= 4) out.push("원국에 " + EL_HANJA[bEl] + EL_KO[bEl] + " 기운이 " + c.elements[bEl] + "개로 이미 넘치는데 세운이 같은 기운을 더합니다. " + EL_CARE[bEl] + " 쪽이 과열되기 쉬우니 열·야식·과음을 줄이세요.");
  else if (c.elements[bEl] === 0) out.push("원국에 없던 " + EL_HANJA[bEl] + EL_KO[bEl] + " 기운이 세운으로 처음 들어옵니다. 몸에 낯선 기운이라 " + EL_CARE[bEl] + " 쪽에 갑작스러운 신호가 올 수 있으니 미리 검진해 두세요.");

  const usBad = [6, 7, 8, 9].indexOf(f.us) >= 0;
  const usGood = [0, 3, 4].indexOf(f.us) >= 0;
  out.push("일간 " + STEMS[c.day.stem] + "이 세운 지지 " + yB + "에서 " + f.usName + " 자리에 놓입니다. " + ssWhy(f.us) + " " +
    (usBad ? "기운이 갈무리되는 자리라 의욕보다 피로가 먼저 오니 회복 시간을 일정에 먼저 넣으세요." :
      usGood ? "기운이 차오르는 자리라 몸이 가볍고 일을 밀어붙이기 좋습니다." :
        "무난한 자리라 큰 무리만 피하면 컨디션이 유지됩니다."));
  const myo = L.grave.filter(function (g) { return g.kind === "입묘"; })[0];
  if (myo) out.push(glShort("입묘") + " — 기운이 안으로 갈무리되어 밖으로 뻗기보다 안을 정리하는 해입니다. 무리한 운동보다 산책과 수면이 약이 됩니다.");

  let care = "주의 부위 — " + EL_CARE[bEl];
  if (hit && hit.kinds.indexOf("충") >= 0) care += ", 그리고 " + EL_CARE[BRANCH_EL[dayB]];
  out.push(care + ".");
  const sinH = flowSinNotes(c, ys, yb, "health", "세운")[0];
  if (sinH) out.push("대표 신살 — " + sinH);
  return out;
}

/* ③ 배우자 — 일지(배우자궁) · 성별 배우자성의 합충형해 · 교운기 */
function blockSpouse(c, ys, yb, f, L, du, rol, gy) {
  const out = [];
  const dayB = c.day.branch, yB = BRANCHES[yb];
  out.push((rol.male ? "남자 사주는 재성(정재·편재)이 배우자성" : "여자 사주는 관살(정관·편관)이 배우자성") +
    "입니다. 이 사주의 배우자성은 " + rol.spouseLabel + "(" + EL_HANJA[rol.spouseEl] + EL_KO[rol.spouseEl] + ")이고 원국에 " + c.elements[rol.spouseEl] + "개 있습니다.");
  const yHas = tgInStem(c, ys, rol.spouseTG);
  const bHas = tgInBranch(c, yb, rol.spouseTG);
  if (yHas && bHas) out.push("세운 " + STEMS[ys] + BRANCHES[yb] + "에는 천간과 지지 모두 배우자성(" + rol.spouseShort + ")이 들어와, 부부 사이의 일이 한 해의 중심 주제로 떠오릅니다.");
  else if (yHas) out.push("세운 천간 " + STEMS[ys] + "이 곧 배우자성(" + f.sTG + ")으로 드러나, 배우자와 관련된 결정과 대화가 표면으로 나옵니다.");
  else if (bHas) out.push("세운 지지 " + yB + "에 배우자성 기운이 숨어 들어와, 크게 드러나지 않아도 배우자와의 생활 조건·일정이 조금씩 조정됩니다.");
  else out.push("이번 해는 배우자성이 세운에 직접 드러나지 않아, 부부 문제가 새로 크게 불거지지는 않습니다.");

  const hit = L.natalRels.filter(function (x) { return x.pos === "일지"; })[0];
  if (hit) {
    const dk = hit.kinds, d0 = domKind(dk);
    const head = "배우자궁인 일지 " + BRANCHES[dayB] + bJ(dayB, "i") + " 세운 " + yB + bJ(yb, "gwa") + " ";
    if (d0 === "충") out.push(head + pairKo(dayB, yb, "충") + "(정면 충돌) 관계라, 진로·거처·생활 방식을 두고 조율할 일이 커집니다. 결정은 서두르지 말고 하루 두고 다시 이야기하세요.");
    else if (d0 === "해") out.push(head + pairKo(dayB, yb, "해") + "(은근한 방해)와 원진(서먹함) 관계라, 사소한 말에 서운함이 쌓이기 쉽습니다. 고맙다는 말을 먼저 꺼내는 것이 이 해의 처방입니다.");
    else if (d0 === "형") out.push(head + pairKo(dayB, yb, "형") + "(얽혀 마찰) 관계라, 생활 습관과 말투에서 부딪히기 쉽습니다. 지적보다 부탁으로 말을 바꾸세요.");
    else if (d0 === "파") out.push(head + pairKo(dayB, yb, "파") + "(깨짐) 관계라, 약속과 일정이 자꾸 틀어집니다. 확인 문자를 습관으로 두세요.");
    else if (d0 === "합") out.push(head + pairKo(dayB, yb, "합") + "(서로 묶임) 관계라, 부부가 한 팀처럼 안정됩니다. 함께 결정하면 일이 두 배로 풀립니다.");
    else out.push(head + relPhrase(dayB, yb, dk) + " 관계라, 관계가 부드럽게 이어집니다.");
  }
  if (du) {
    const r = relations(dayB, du.branch);
    if (r.length) out.push("10년 흐름으로 보면 대운 " + du.gz + "의 " + BRANCHES[du.branch] + bJ(du.branch, "i") + " 일지 " + BRANCHES[dayB] + bJ(dayB, "gwa") + " " + relPhrase(dayB, du.branch, r) + " 관계입니다. " +
      (r.indexOf("형") >= 0 ? "오래된 말버릇이 문제로 떠오르니 표현을 다듬을 10년입니다." : r.indexOf("충") >= 0 ? "배우자궁이 흔들리는 10년이라 거처와 역할을 다시 정하게 됩니다." : "부부의 생활 기반이 서로 맞물려 안정됩니다."));
  }
  if (gy) out.push("교운기(10년 대운이 바뀌는 큰 전환점)에는 배우자궁이 함께 흔들립니다. 이사·은퇴·역할 변화처럼 생활의 틀이 바뀌는 일을 부부가 미리 상의해 두면 다툼이 줄어듭니다.");
  const sinS = flowSinNotes(c, ys, yb, "spouse", "세운")[0];
  if (sinS) out.push("대표 신살 — " + sinS);
  return out;
}

/* ④ 자식 — 시주(자식궁) · 성별 자식성의 합충형해 · 대운 통근 */
function blockChild(c, ys, yb, f, L, du, rol, gy) {
  const out = [];
  const yB = BRANCHES[yb];
  out.push((rol.male ? "남자 사주는 관살(정관·편관)이 자식성" : "여자 사주는 식상(식신·상관)이 자식성") +
    "입니다. 이 사주의 자식성은 " + rol.childLabel + "(" + EL_HANJA[rol.childEl] + EL_KO[rol.childEl] + ")이고 원국에 " + c.elements[rol.childEl] + "개 있습니다.");
  if (c.hour) {
    const hourGz = STEMS[c.hour.stem] + BRANCHES[c.hour.branch];
    const hr = L.natalRels.filter(function (x) { return x.pos === "시지"; })[0];
    if (hr) {
      const dk = hr.kinds, d0 = domKind(dk);
      const head = "시주 " + hourGz + "(자식·노후궁)의 " + BRANCHES[hr.b] + bJ(hr.b, "i") + " 세운 " + yB + bJ(yb, "gwa") + " ";
      if (d0 === "충") out.push(head + pairKo(hr.b, yb, "충") + "(정면 충돌) 관계라, 자녀가 이사·유학·독립처럼 자리를 옮기는 일이 생기기 쉽습니다.");
      else if (d0 === "형") out.push(head + pairKo(hr.b, yb, "형") + "(얽혀 마찰) 관계라, 자녀의 진로·직장·이동 문제로 조율할 일이 생깁니다.");
      else if (d0 === "해") out.push(head + pairKo(hr.b, yb, "해") + "(은근한 방해) 관계라, 자녀 일에 신경 쓸 일이 조용히 늘어납니다.");
      else if (d0 === "합") out.push(head + pairKo(hr.b, yb, "합") + "(서로 묶임) 관계라, 자녀와의 관계가 가까워지고 좋은 소식이 붙습니다.");
      else out.push(head + relPhrase(hr.b, yb, dk) + " 관계라, 자식궁이 가볍게 흔들립니다.");
    } else {
      out.push("시주 " + hourGz + "(자식·노후궁)에 세운 " + yB + "가 직접 부딪히지 않아, 자녀 문제는 잔잔하게 흐릅니다.");
    }
  } else {
    out.push("출생시각을 몰라 시주(자식·노후궁)가 비어 있습니다. 자식 문제는 월지(생활·가정)와 대운의 흐름으로 대신 읽습니다.");
  }
  const yHas = tgInStem(c, ys, rol.childTG);
  const bHas = tgInBranch(c, yb, rol.childTG);
  if (yHas || bHas) out.push("세운에는 자식성이 " + (yHas && bHas ? "천간과 지지에 모두" : yHas ? "천간에" : "지지에") + " 들어와(" + rol.childShort + "), 자녀의 자리가 실제로 움직입니다. " +
    (rol.male ? "자녀의 사회 진출·직장·책임" : "자녀의 표현·진로·출산·양육") + " 관련 이야기가 나오기 쉽습니다.");
  else out.push("세운에 자식성이 직접 드러나지 않아, 자녀 문제로 새로 크게 부딪힐 일은 적습니다.");
  if (du) {
    const rooted = rootsIn(c, du.branch, rol.childEl);
    out.push("대운 " + du.gz + "의 " + BRANCHES[du.branch] + "에는 자식성(" + EL_KO[rol.childEl] + ") " + (rooted ? "뿌리가 있어 10년 동안 자녀의 자리가 단단합니다" : "뿌리가 없어 해마다 세운으로 다시 채워집니다") + ".");
  }
  if (gy) out.push("교운기에는 자녀의 독립·분가와 부모 역할의 변화가 겹치기 쉽습니다. 금전 지원은 미리 선을 정해 두면 관계가 오래갑니다.");
  const sinC = flowSinNotes(c, ys, yb, "child", "세운")[0];
  if (sinC) out.push("대표 신살 — " + sinC);
  return out;
}

/* 5년 요약용 짧은 키 */
function keyJob(f, L, gy) {
  let k = TG_KEY[f.sTG] || "완만";
  if (L.grave.some(function (g) { return g.kind === "개고"; })) k += "·개고";
  if (gy) k = "교운 " + k;
  return k;
}
function keyHealth(yb, f, L) {
  let k = EL_CARE_SHORT[BRANCH_EL[yb]];
  const bad = L.natalRels.some(function (x) { return x.pos === "일지" && (x.kinds.indexOf("충") >= 0 || x.kinds.indexOf("형") >= 0 || x.kinds.indexOf("해") >= 0); });
  if (L.samhyeong.length || bad) k += " 주의";
  else if (f.score >= 2.4) k += " 양호";
  return k;
}
function keySpouse(L) {
  const hit = L.natalRels.filter(function (x) { return x.pos === "일지"; })[0];
  if (!hit) return "무난";
  const k = hit.kinds;
  if (k.indexOf("충") >= 0) return "조율·충돌";
  if (k.indexOf("해") >= 0 || k.indexOf("형") >= 0) return "서운함·마찰";
  if (k.indexOf("합") >= 0) return "화합·안정";
  if (k.indexOf("파") >= 0) return "깨짐·정리";
  return "완만";
}
function keyChild(L) {
  const hit = L.natalRels.filter(function (x) { return x.pos === "시지"; })[0];
  if (!hit) return "무난";
  const k = hit.kinds;
  if (k.indexOf("충") >= 0) return "진로·이동";
  if (k.indexOf("형") >= 0) return "진로·조율";
  if (k.indexOf("해") >= 0) return "신경 쓸 일";
  if (k.indexOf("합") >= 0) return "안정·소식";
  return "완만";
}

function seunDeep(c, year, daeunObj) {
  const d = daeunObj || buildDaeun(c);
  const di = currentDaeun(d, c.birth.y, year);
  const du = di >= 0 ? d.list[di] : null;
  const rol = sexRole(c);
  const ys = mod(year - 4, 10), yb = mod(year - 4, 12);
  const f = evalFlow(c, ys, yb, year + "년 세운", du);
  const L = seunLinks(c, ys, yb, du);
  const gy = gyounInfo(d, year);
  return {
    year: year, ys: ys, yb: yb, gz: STEMS[ys] + BRANCHES[yb],
    age: year - c.birth.y + 1, daeun: du, daeunIndex: di,
    flow: f, links: L, gyoun: gy, role: rol,
    blocks: {
      job: blockJob(c, ys, yb, f, L, du),
      health: blockHealth(c, ys, yb, f, L, du),
      spouse: blockSpouse(c, ys, yb, f, L, du, rol, gy),
      child: blockChild(c, ys, yb, f, L, du, rol, gy)
    },
    keys: {
      job: keyJob(f, L, gy),
      health: keyHealth(yb, f, L),
      spouse: keySpouse(L),
      child: keyChild(L)
    }
  };
}

function seunFiveYear(c, year, daeunObj) {
  const d = daeunObj || buildDaeun(c);
  const rows = [];
  for (let i = 0; i < 5; i++) {
    const y = year + i;
    const s = seunDeep(c, y, d);
    rows.push({
      year: y, gz: s.gz, age: s.age,
      daeun: s.daeun ? s.daeun.gz : "—",
      daeunAge: s.daeun ? s.daeun.age : null,
      gyoun: s.gyoun, keys: s.keys,
      grade: s.flow.grade, tone: s.flow.tone, score: s.flow.score
    });
  }
  return rows;
}

/* ---------------------------------------------------------------
   15. 저장소
   --------------------------------------------------------------- */
const MEM = {};
const store = (function () {
  try {
    if (typeof localStorage === "undefined") throw new Error("no ls");
    const k = "__saju_probe__";
    localStorage.setItem(k, "1");
    localStorage.removeItem(k);
    return localStorage;
  } catch (e) {
    return {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(MEM, k) ? MEM[k] : null),
      setItem: (k, v) => { MEM[k] = String(v); },
      removeItem: (k) => { delete MEM[k]; }
    };
  }
})();

/* ---------------------------------------------------------------
   16. 렌더링
   --------------------------------------------------------------- */
/* 원국(원국·대운) 해석과 세운(연도)을 분리한다 —
   선택한 세운 연도는 STATE.year 하나로만 관리하고,
   현재 나이·지금 대운은 언제나 실제 오늘(realYear)을 기준으로 잡는다. */
const SEUN_YEARS = [2026, 2027, 2028, 2029, 2030];
function realYear() {
  let y = 0;
  try { y = new Date().getFullYear(); } catch (e) { y = 0; }
  return (y >= 1900 && y <= 2100) ? y : 2026;
}
function isSeunYear(y) { return SEUN_YEARS.indexOf(parseInt(y, 10)) >= 0; }
function defaultSeunYear() { const y = realYear(); return SEUN_YEARS.indexOf(y) >= 0 ? y : SEUN_YEARS[0]; }

function personKey(c) {
  const raw = [c.name || "무명", c.birth.y, c.birth.m, c.birth.d,
    c.birth.timeKnown ? pad2(c.birth.hh) + pad2(c.birth.mm) : "x", c.gender].join("|");
  return "saju:" + raw.replace(/[^0-9A-Za-z가-힣|:_-]/g, "").slice(0, 80);
}

function buildState(c, year, st) {
  const daeun = buildDaeun(c);
  const nowY = realYear();
  const sy = isSeunYear(year) ? parseInt(year, 10) : defaultSeunYear();
  return {
    chart: c, now: nowY, year: sy, daeun: daeun,
    daeunIndex: currentDaeun(daeun, c.birth.y, nowY),
    summary: yearSummary(c, sy),
    months: buildMonths(c, sy),
    key: personKey(c),
    store: st || store
  };
}

function gzPair(gi) { return STEMS[gi % 10] + BRANCHES[gi % 12]; }

function cellHead(t) { return '<div class="cell head">' + t + "</div>"; }
function cellLabel(t) { return '<div class="cell label">' + t + "</div>"; }

function renderChartTable(S) {
  const c = S.chart, ds = c.day.stem;
  const cols = [];
  if (c.hour) cols.push({ k: "시주", s: c.hour.stem, b: c.hour.branch, mine: false });
  cols.push({ k: "일주", s: ds, b: c.day.branch, mine: true });
  cols.push({ k: "월주", s: c.month.stem, b: c.month.branch, mine: false });
  cols.push({ k: "년주", s: c.year.stem, b: c.year.branch, mine: false });
  const n = cols.length;

  let h = '<div class="chart-scroll"><div class="ctable" style="grid-template-columns:36px repeat(' + n + ',minmax(58px,1fr))">';
  h += cellLabel("") + cols.map((x) => cellHead(x.k)).join("");

  h += cellLabel("天干");
  cols.forEach((x) => {
    h += '<div class="cell"><div class="tg' + (x.mine ? " mine" : "") + '">' + (x.mine ? "日干" : esc(tenGod(ds, x.s))) + "</div>" +
      '<div class="big">' + STEMS[x.s] + '<span class="ko">' + STEM_KO[x.s] + "</span></div></div>";
  });

  h += cellLabel("地支");
  cols.forEach((x) => {
    h += '<div class="cell"><div class="tg">' + esc(tenGod(ds, BRANCH_MAIN[x.b])) + "</div>" +
      '<div class="big">' + BRANCHES[x.b] + '<span class="ko">' + BRANCH_KO[x.b] + "</span></div></div>";
  });

  h += cellLabel("藏干");
  cols.forEach((x) => {
    const hs = HIDDEN_ROLE[x.b].slice().sort((a, b) => ROLE_ORDER[a[1]] - ROLE_ORDER[b[1]]);
    h += '<div class="cell small">' + hs.map(([s, r]) =>
      '<div class="hid"><span class="hs">' + STEMS[s] + "</span><span class=\"hr\">" + ROLE_KO[r] + "</span><span class=\"ht\">" + tenGod(ds, s) + "</span></div>"
    ).join("") + "</div>";
  });

  h += cellLabel("十二運星");
  cols.forEach((x) => {
    const u = unseong(ds, x.b);
    h += '<div class="cell"><div class="us">' + SS_NAMES[u] + '</div><div class="mini">' + SS_HANJA[u] + "</div></div>";
  });

  h += cellLabel("神煞");
  cols.forEach((x) => {
    const list = (c.sinsal.byPos[x.k.replace("주", "지")] || []).slice(0, 3);
    h += '<div class="cell small">' + (list.length ? list.map((v) => '<span class="ss">' + esc(v) + "</span>").join("") : '<span class="mini">—</span>') + "</div>";
  });

  h += cellLabel("空亡");
  cols.forEach((x) => {
    const nd = c.natal.find((v) => v.pos === x.k.replace("주", "지"));
    const marks = [];
    if (nd && nd.kongDay) marks.push("日空");
    if (nd && nd.kongYear) marks.push("年空");
    h += '<div class="cell small">' + (marks.length ? '<span class="ss bad">' + marks.join(" ") + "</span>" : '<span class="mini">—</span>') + "</div>";
  });

  h += "</div></div>";
  return h;
}

/* ---------------------------------------------------------------
   16. 렌더링 — 일반인용 본문 · 전문분석(접힘) · 용어사전(팝업)
   --------------------------------------------------------------- */

/* ---------- 16-a. 쉬운 말 문구 사전 ---------- */
const EL_PERSON = [
  "나무처럼 곧게 자라 위로 뻗는 기운입니다. 시작하고 키우는 힘, 계획을 세워 밀고 나가는 추진력이 강합니다. 다만 고집이 세고 남의 느린 속도를 답답해할 수 있습니다.",
  "불처럼 밝게 퍼지는 기운입니다. 열정과 표현력이 좋아 사람을 끌어당기고 분위기를 살립니다. 다만 급하고 감정 기복이 오면 체력이 먼저 상합니다.",
  "흙처럼 받쳐 주고 담아내는 기운입니다. 믿음직하고 중심이 잡혀 주변이 기대는 자리가 됩니다. 다만 걱정이 많아지고 변화를 미루기 쉽습니다.",
  "쇠처럼 결단하고 기준을 세우는 기운입니다. 맺고 끊는 힘과 원칙이 분명해 일이 깔끔합니다. 다만 융통성이 떨어져 사람과 부딪히기 쉽습니다.",
  "물처럼 흐르고 스며드는 기운입니다. 지혜와 적응력이 좋아 어디서든 길을 찾습니다. 다만 생각이 많아 결정이 늦고 마음이 쉽게 흔들립니다."
];
const EL_HELP = [
  "새로운 걸 배우고 시작하는 일, 산책이나 화초처럼 자라나는 것을 곁에 두는 생활이 기운을 살립니다.",
  "사람을 만나 말하고 드러내는 자리, 햇빛 아래에서 몸을 움직이는 일이 기운을 살립니다.",
  "정해진 시간에 먹고 자는 규칙, 땅을 밟고 걷는 일이 중심을 잡아 줍니다.",
  "정리하고 매듭짓는 일, 도구와 기록을 다루는 습관이 기운을 세웁니다.",
  "혼자 생각을 가다듬는 시간, 물과 가까운 곳, 충분한 잠이 기운을 채웁니다."
];
const STRENGTH_TXT = {
  "신강": "스스로 결정하고 밀어붙이는 힘이 좋습니다. 대신 내 방식이 강해 주변 의견을 흘리기 쉽고, 일을 크게 벌였다가 체력으로 갚는 일이 생깁니다.",
  "중강": "추진력과 중심이 함께 있어 맡은 일을 끝까지 끌고 갑니다. 힘이 남아도는 때는 한 번씩 일을 크게 벌이려 하니, 속도를 조절하는 것이 관건입니다.",
  "중화": "한쪽으로 치우치지 않아 어떤 환경에서도 자기 자리를 찾습니다. 큰 파도 없이 꾸준히 쌓는 방식이 가장 잘 맞습니다.",
  "중약": "혼자 밀기보다 사람·제도·배움의 도움을 받을 때 성과가 커집니다. 든든한 뒷받침을 먼저 만드는 것이 요령입니다.",
  "신약": "주변과 맞추는 감각이 좋은 대신, 결정을 미루면 기운이 새어 나갑니다. 배움·자격·사람처럼 나를 받쳐 주는 기반을 먼저 세우면 훨씬 편해집니다."
};
const GROUP_JOB = {
  "비겁": "영업·현장·동업처럼 사람과 몸으로 직접 부딪히는 일",
  "식상": "강의·글·콘텐츠·기술·요식처럼 만들어 내고 알리는 일",
  "재성": "거래·영업·자산관리·유통처럼 돈을 직접 다루는 일",
  "관성": "관리·행정·공공·법규·조직 운영처럼 책임과 절차가 있는 일",
  "인성": "교육·연구·자격·문서·기획처럼 배움과 기록이 무기인 일"
};
const GROUP_PLAIN = {
  "비겁": { job: "동료·경쟁과 함께 일이 움직여 역할과 몫을 나누는 일이 생깁니다", money: "들어오는 돈보다 나가는 돈이 늘기 쉬워 지출을 먼저 막는 게 좋습니다" },
  "식상": { job: "내 기술과 말이 밖으로 나가 새 일을 벌이거나 알리기 좋습니다", money: "기술·콘텐츠·강의처럼 내 손으로 만든 것이 돈이 됩니다" },
  "재성": { job: "계약·거래·정산이 눈에 보이게 움직입니다", money: "수입과 지출이 함께 커지니 들어온 돈을 지키는 관리가 관건입니다" },
  "관성": { job: "직책·책임·자격이 걸린 일이 표면으로 나옵니다", money: "직책·계약·자격이 돈의 통로가 됩니다" },
  "인성": { job: "배움·자격·문서·후원이 들어와 준비와 정리에 힘이 실립니다", money: "공부·자격·문서를 통해 돈의 길이 열립니다" }
};
const TG_PLAIN = {
  "비견": "동료·경쟁과 함께 일이 움직입니다. 역할과 몫을 미리 정해 두면 탈이 없습니다.",
  "겁재": "지출과 경쟁이 늘어나는 때입니다. 큰 결제와 보증은 한 번 미루세요.",
  "식신": "내 기술과 말이 먹고사는 길로 이어집니다. 알리고 권하는 일에 좋습니다.",
  "상관": "기획·영업·설득이 잘 풀립니다. 다만 말이 앞서 나가지 않게 하세요.",
  "편재": "뜻밖의 수입과 사업 기회가 보입니다. 검증된 것부터 시작하세요.",
  "정재": "계약·수금·정산처럼 꾸준한 돈의 흐름이 붙습니다.",
  "편관": "압박과 책임이 커집니다. 무리한 승부보다 안전 확보가 먼저입니다.",
  "정관": "승진·계약·자격처럼 공식 절차에 힘이 실립니다.",
  "편인": "공부·기획·정보가 풀립니다. 생각이 많아져 잠이 흐트러지기 쉽습니다.",
  "정인": "배움·자격·문서·후원이 들어옵니다. 윗사람의 도움이 따릅니다."
};
const TG_BASE = {
  "비견": "동료·경쟁의 바탕", "겁재": "지출·경쟁의 바탕", "식신": "표현·창작의 바탕",
  "상관": "기획·영업의 바탕", "편재": "사업·기회의 바탕", "정재": "계약·안정의 바탕",
  "편관": "압박·책임의 바탕", "정관": "승진·자격의 바탕", "편인": "공부·기획의 바탕",
  "정인": "배움·후원의 바탕"
};
const GRADE_KO = { "최적기": "좋은 달", "무난": "무난한 달", "주의": "주의할 달", "귀인": "귀인의 달" };
const GRADE_KO_Y = { "최적기": "힘이 실리는 해", "무난": "무난하게 흐르는 해", "주의": "속도를 늦출 해", "귀인": "귀인의 도움을 받는 해" };
const REL_PLAIN = {
  "충": "정면으로 부딪힘", "합": "서로 묶임", "형": "얽혀 마찰", "해": "은근한 방해",
  "파": "깨짐", "자형": "자기 안의 마찰", "반합": "부분적으로 뭉침",
  "삼합": "한 기운으로 크게 뭉침", "천간합": "사람과 일이 묶여 옴", "천간충": "정면 충돌"
};

function groupOfTG(tg) {
  if (/비견|겁재/.test(tg)) return "비겁";
  if (/식신|상관/.test(tg)) return "식상";
  if (/편재|정재/.test(tg)) return "재성";
  if (/편관|정관/.test(tg)) return "관성";
  return "인성";
}
function mainGyeokName(c) { return String(c.gyeok.name || "").replace(/\(.*\)$/, ""); }
function elGroupCounts(c) {
  const dEl = STEM_EL[c.day.stem];
  return {
    bi: c.elements[dEl], sik: c.elements[mod(dEl + 1, 5)], jae: c.elements[mod(dEl + 2, 5)],
    gwan: c.elements[mod(dEl + 3, 5)], in: c.elements[mod(dEl + 4, 5)]
  };
}
function tgPositions(c, tgs) {
  const out = [];
  const ds = c.day.stem;
  const slots = [["년간", c.year.stem], ["월간", c.month.stem]];
  if (c.hour) slots.push(["시간", c.hour.stem]);
  slots.forEach(function (x) {
    if (tgs.indexOf(tenGod(ds, x[1])) >= 0) out.push(x[0] + " " + STEMS[x[1]]);
  });
  c.natal.forEach(function (n) {
    if (tgs.indexOf(tenGod(ds, BRANCH_MAIN[n.b])) >= 0) { out.push(n.pos + " " + BRANCHES[n.b]); return; }
    const hid = HIDDEN_ROLE[n.b].filter(function (h) { return tgs.indexOf(tenGod(ds, h[0])) >= 0; });
    if (hid.length) out.push(n.pos + " " + BRANCHES[n.b] + "(" + hid.map(function (h) { return STEMS[h[0]]; }).join("") + ")");
  });
  return out;
}
function plainRel(k) { return REL_PLAIN[k] || k; }
function relLabel(k) {
  const h = KIND_KO[k];
  return plainRel(k) + (h && h !== k ? "(" + h + ")" : "");
}
/* 지지 한 글자(Hanja) 뒤 조사 — 한국어 읽기 받침 기준 */
function biJosa(ch, kind) {
  const bi = BRANCHES.indexOf(String(ch || "").slice(-1));
  if (bi < 0) return chPa(ch, kind);
  return chBrPa(bi, kind);
}
function relSentence(c, pos) {
  const hits = c.relations.filter(function (r) { return r.a === pos || r.b === pos; });
  if (!hits.length) return "다른 자리와 부딪히거나 얽히는 관계가 없어 흐름이 잔잔한 편입니다.";
  return hits.map(function (r) {
    const other = r.a === pos ? r.b : r.a;
    const otherB = r.a === pos ? r.sb : r.sa;
    return other + " " + otherB + biJosa(otherB, "gwa") + " " + r.kinds.map(relLabel).join("·");
  }).join(", ") + " 관계입니다.";
}

/* ---------- 16-b. 영역별 무게 ---------- */
function domainWeights(c, du) {
  const g = elGroupCounts(c);
  const relOf = function (pos) {
    return c.relations.filter(function (r) { return r.a === pos || r.b === pos; }).length;
  };
  const mx = Math.max.apply(null, c.elements);
  const zero = c.elements.filter(function (x) { return x === 0; }).length;
  const w = {
    job: 1 + g.gwan * 1.2 + g.sik * 0.8 + g.jae * 0.6 + relOf("월지") * 1.4,
    money: 1 + g.jae * 1.5 + relOf("월지") * 0.8 + (c.gyeok.isWealth ? 1.5 : 0),
    spouse: 1 + g.jae * 0.7 + relOf("일지") * 2.2 + (c.sinsal.list.some(function (x) { return x.name.indexOf("도화") >= 0; }) ? 0.8 : 0),
    health: 1 + (mx >= 4 ? 2.6 : mx >= 3 ? 1.2 : 0) + zero * 2.0 + relOf("일지") * 1.5,
    parents: 1 + g.in * 1.2 + g.jae * 0.5 + (relOf("년지") + relOf("월지")) * 0.7,
    child: 1 + g.gwan * 0.9 + relOf("시지") * 1.8 + (c.hour ? 0.5 : 0)
  };
  if (du) {
    const t = elTag(c, STEM_EL[du.stem]), b = elTag(c, BRANCH_EL[du.branch]);
    const dv = t.v + b.v;
    w.job += Math.max(0, dv);
    w.money += Math.max(0, dv * 0.8);
    w.spouse += relations(c.day.branch, du.branch).length * 1.2;
    if (dv < 0) w.health += 1;
  }
  return w;
}

/* ---------- 16-c. 성향 · 진로 종합 ---------- */
function mulsangPersona(c) {
  const s = STEM_EL[c.day.stem], b = BRANCH_EL[c.day.branch];
  const v = sgVoice(b, s);
  const rel = v === "比和" ? "같은 기운이 겹쳐 힘이 한쪽으로 무거워지는 상입니다"
    : v === "生" ? "바탕이 나를 밀어 올려 주는 상이라 재주가 밖으로 자연스럽게 드러납니다"
      : v === "受生" ? "내 힘이 바탕으로 흘러나가는 상이라 베풀고 표현하는 자리에서 빛납니다"
        : v === "剋" ? "내가 바탕을 누르는 상이라 통제력이 세고 사람과 일을 다루는 힘이 있습니다"
          : "바탕이 나를 누르는 상이라 혼자 밀어붙이기보다 때와 사람을 곁에 두는 편이 좋습니다";
  return "바탕이 " + EL_KO[b] + "이고 그 위에 " + EL_KO[s] + "이 서 있는 모습 — " + rel + ".";
}
/* ---------- 16-c-1. 진로 판정 — 네 갈래(조직 · 사업 · 1인 전문직 · 병행) ---------- */
/* 한 사주를 한 갈래로 잘라 말하지 않는다. 세 갈래(조직·사업·1인 전문직)를
   같은 잣대로 재어 백분율로 놓고, 1위와 2위의 차가 작으면 ‘병행’으로 남긴다.
   판정 문구·사업 형태·상담 답변이 모두 이 판정 하나를 따르게 한다. */
const CAREER_KIND_LABEL = {
  "조직": "조직형이 잘 맞습니다",
  "사업": "사업형(팀·법인 확장)이 잘 맞습니다",
  "1인전문직": "1인 전문직형이 잘 맞습니다",
  "병행": "조직 + 자기 영역 병행형이 잘 맞습니다"
};
const CAREER_TRACK_KIND = { org: "조직", biz: "사업", solo: "1인전문직" };
const CAREER_KIND_KEY = { "조직": "org", "사업": "biz", "1인전문직": "solo" };
/* 1위와 2위의 차가 이보다 작으면 어느 쪽이 낫다고 잘라 말하지 않는다 */
const CAREER_MARGIN = 6;
function careerVerdict(P) {
  const s = (P || []).slice().sort(function (a, b) { return b.pct - a.pct; });
  if (!s.length || !s[1]) return "병행";
  return (s[0].pct - s[1].pct < CAREER_MARGIN) ? "병행" : (CAREER_TRACK_KIND[s[0].key] || "병행");
}
function careerKind(c) { return careerVerdict(careerPersp(c, null)); }

function careerSynth(c, du) {
  const g = elGroupCounts(c);
  const persp = careerPersp(c, du);
  const kind = careerVerdict(persp);
  const label = CAREER_KIND_LABEL[kind] || CAREER_KIND_LABEL["병행"];
  const ranked = persp.slice().sort(function (a, b) { return b.pct - a.pct; });
  const pctLine = ranked.map(function (x) { return x.label + " " + x.pct + "%"; }).join(" · ");
  const head = (kind === "조직"
    ? "정해진 틀 안에서 책임을 지고 단계를 밟아 올라가는 일이 잘 맞습니다. 공공·대기업·관리·교육처럼 절차와 평가가 분명한 자리에서 강합니다."
    : kind === "사업"
      ? "자기 판을 만들어 사람과 자금을 모아 키우는 일이 잘 맞습니다. 법인·팀·지점처럼 규모를 키우는 사업과 수주·유통처럼 거래가 도는 자리에서 힘이 납니다."
      : kind === "1인전문직"
        ? "자기 이름으로 전문성을 파는 일이 잘 맞습니다. 자문·강의·기술 계약·1인 법인처럼 실력이 곧 값이 되는 자리에서 힘이 납니다."
        : "한 갈래로 잘라 말하기 어려운 사주입니다. 조직에서 기본과 자격을 익힌 뒤 자기 영역을 넓히는 2단계가 가장 안전하고, 재직 중 겸업으로 먼저 검증하는 방식도 잘 맞습니다.") +
    " 세 갈래로 재 보면 " + pctLine + " 순입니다.";
  const paras = [];
  paras.push(head);
  if (g.gwan >= 2) paras.push("책임과 직책을 뜻하는 기운(관성)이 " + g.gwan + "개로 두터워, 맡은 자리를 끝까지 지키는 힘이 있습니다. 대신 위에서 누르는 일이 많아지면 답답해지니, 혼자 결정할 수 있는 몫을 확보해 두는 게 좋습니다.");
  else if (g.gwan === 0) paras.push("책임·직책을 뜻하는 기운(관성)이 원국에 없어, 정해진 틀에 묶이기보다 자기 방식으로 일을 만드는 쪽입니다. 조직에 있을 때는 평가 기준을 미리 확인해 두면 손해가 적습니다.");
  if (g.sik + g.jae >= 3) paras.push("표현·재주(식상)와 돈을 다루는 기운(재성)이 함께 두터워, 내가 만든 결과가 곧 수입으로 이어지는 구조입니다. " +
    (kind === "사업" ? "그 결과를 팀·법인으로 키워 매출을 크게 만드는 자리에서 힘이 납니다."
      : kind === "조직" ? "그 결과를 조직 안에서 이름 있는 자리로 세우는 데 강합니다."
        : "실력을 이름으로 남기는 일 — 강의·자문·기술·콘텐츠 — 에 특히 잘 맞습니다."));
  if (g.in >= 2) paras.push("배움·문서의 기운(인성)이 받쳐 주어 자격·연구·기획처럼 준비가 곧 무기가 되는 일에서 강합니다.");
  const mx = Math.max.apply(null, c.elements);
  const weak = [];
  for (let i = 0; i < 5; i++) if (c.elements[i] <= 1) weak.push(EL_KO[i]);
  const fits = [GROUP_JOB[["비겁", "식상", "재성", "관성", "인성"][[g.bi, g.sik, g.jae, g.gwan, g.in].indexOf(Math.max(g.bi, g.sik, g.jae, g.gwan, g.in))]]];
  const second = [["비겁", g.bi], ["식상", g.sik], ["재성", g.jae], ["관성", g.gwan], ["인성", g.in]].sort(function (a, b) { return b[1] - a[1]; })[1];
  if (second && second[1] > 0) fits.push(GROUP_JOB[second[0]]);
  const cautions = [];
  if (weak.length) cautions.push("‘" + weak.join("·") + "’ 기운이 얇아 그 분야는 혼자 떠안기보다 사람을 곁에 두는 편이 좋습니다.");
  cautions.push("지금은 " + (du ? du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세)" : "대운이 시작되기 전") + " — 큰 변화는 대운이 바뀌는 앞뒤 1년에 몰아서 결정하세요.");
  return { kind: kind, label: label, head: head, paras: paras, fits: fits, cautions: cautions, concrete: careerConcrete(c, du, kind), persp: persp };
}

/* ---------- 16-c-2. 구체 업종 · 직무 · 사업 형태 ---------- */
/* 일간 오행별 실제 산업 분야 — 추상적 성향 대신 화면에 바로 쓰는 업종명 */
const EL_IND = [
  ["교육·출판·콘텐츠 기획", "의료·바이오·제약", "목재·가구·인테리어", "농림·식품·유통", "환경·조경·도시계획"],
  ["IT·디지털 콘텐츠·시스템 구축", "엔지니어링·에너지·플랜트", "미디어·광고·마케팅", "전기·전자·반도체", "요식·뷰티·서비스"],
  ["건설·부동산·중개", "물류·유통·이커머스", "식품·제조·품질관리", "보험·중개·자산관리", "공공·행정·복지"],
  ["제조·기계·자동화", "금융·회계·세무", "법률·특허·계약", "안전·보안·설비관리", "정밀·부품·소재"],
  ["무역·해운·물류", "금융·투자·핀테크", "의료·헬스케어·요양", "연구·분석·데이터", "여행·숙박·레저"]
];
/* 격국별 직무·역할 */
const ROLE_IND = {
  wealth: ["사업개발·영업·수주", "투자·재무·자산관리", "유통·플랫폼 사업"],
  officer: ["품질·인증·ISO·경영 컨설팅", "공공·대기업 프로젝트 PM", "관리·감사·컴플라이언스"],
  output: ["기술 자문·강의·콘텐츠 제작", "제품·서비스 기획", "마케팅·브랜딩"],
  resource: ["연구·기획·문서화", "자격·교육·출판", "데이터 분석·리서치"],
  peer: ["동업·파트너십", "영업 조직 관리", "전문직 개업"]
};
/* 네 갈래(조직·사업·1인 전문직·병행)별 실제 사업·일 형태 — 갈래마다 다른 형태를 준다 */
const BIZ_FORM = {
  "조직": ["대기업·공기업 기술직", "공공 프로젝트 수행사", "인증·품질 담당 조직"],
  "사업": ["법인 설립(팀·지점 확장)", "수주·도매·유통 사업", "플랫폼·프랜차이즈 운영"],
  "1인전문직": ["1인 컨설팅 법인", "전문 강사·상담", "기술 자문 계약(프리랜서)"],
  "병행": ["재직 + 주말 자문", "겸업 가능한 1인 사업", "강의·집필 병행"]
};

function careerConcrete(c, du, kindArg) {
  const dEl = STEM_EL[c.day.stem];
  const g = elGroupCounts(c);
  const kind = kindArg || careerKind(c);
  const yongEl = c.yong.yong;
  const boWan = (c.yong.boWan === null || c.yong.boWan === undefined) ? yongEl : c.yong.boWan;
  const johuEl = (c.yong.johu === null || c.yong.johu === undefined) ? null : c.yong.johu;

  const inds = [];
  const add = function (arr) { arr.forEach(function (x) { if (x && inds.indexOf(x) < 0) inds.push(x); }); };
  add([EL_IND[boWan][0], EL_IND[boWan][1]]);          /* 보완(調候) 오행의 업종 — 기운을 채우는 자리 */
  add(EL_IND[dEl].slice(0, 3));                       /* 일간 오행의 본질 */
  if (boWan !== yongEl) add([EL_IND[yongEl][0]]);      /* 抑扶用神 보조 */

  const roleKey = c.gyeok.isWealth ? "wealth" : c.gyeok.isOfficer ? "officer"
    : c.gyeok.isOutput ? "output" : c.gyeok.isResource ? "resource" : "peer";
  const roles = ROLE_IND[roleKey].slice(0, 2);
  if (g.gwan >= 1 && roleKey !== "officer") roles.push(g.in >= 1 ? "ISO·품질·경영 컨설팅" : "품질·인증·ISO 문서 체계");
  if (g.sik >= 1 && roleKey !== "output") roles.push("기술 자문·강의·콘텐츠");
  if (g.jae >= 2 && roleKey !== "wealth") roles.push("사업개발·수주·영업");
  if (g.in >= 2 && roleKey !== "resource") roles.push("연구·기획·문서화");

  const forms = (BIZ_FORM[kind] || BIZ_FORM["병행"]).slice();
  const groups = [
    { h: "산업 분야", items: inds.slice(0, 6) },
    { h: "직무 · 역할", items: roles.slice(0, 4) },
    { h: "사업 형태", items: forms }
  ];
  const reason = STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") 일간에 " + mainGyeokName(c) + ", " + c.strength.label +
    (johuEl === null ? "" : "(조후 " + EL_HANJA[johuEl] + " 보완)") +
    " — 필요한 기운은 " + EL_HANJA[yongEl] + "·" + EL_HANJA[c.yong.hui] + ", 식상 " + g.sik + "·재성 " + g.jae + "·관성 " + g.gwan + "의 배분까지 함께 봤어요.";
  return {
    kind: kind, reason: reason, groups: groups,
    industries: inds, roles: roles, forms: forms,
    top: [inds[0], inds[1], roles[0]].filter(Boolean).join("·")
  };
}

/* ---------- 16-c-2b. 조직생활 · 사업 · 1인 전문직 — 세 갈래 적합도 ---------- */
/* 진로는 하나로 잘라 말하지 않는다. 같은 사주라도 조직·사업·1인 전문직에서
   힘이 실리는 자리가 다르므로, 셋을 모두 재고 각각 승진·자금·수익 구조까지 짚는다. */
function careerPersp(c, du) {
  const g = elGroupCounts(c);
  const st = c.strength.grade;
  const has = function (kw) { return ((c.sinsal && c.sinsal.list) || []).some(function (x) { return x.name.indexOf(kw) >= 0; }); };
  let next = null;
  try {
    const d = buildDaeun(c);
    const di = currentDaeun(d, c.birth.y, realYear());
    next = di >= 0 ? d.list[di + 1] : (d.list.length > 1 ? d.list[1] : null);
  } catch (e) { next = null; }
  const nextTG = next ? next.tgS + "·" + next.tgB : "";
  const nextExpr = /식신|상관/.test(nextTG), nextOff = /정관|편관/.test(nextTG);
  const gwanPos = tgPositions(c, ["정관", "편관"]).join("·");
  const jaePos = tgPositions(c, ["정재", "편재"]).join(", ");
  const whN = c.natal.filter(function (n) { return WAREHOUSE[n.b]; }).length;
  const monthUs = unseong(c.day.stem, c.month.branch);
  const dayUs = unseong(c.day.stem, c.day.branch);
  /* 월지 안정 — 직장·사업의 판(월지)이 충·형·해·파에 흔들리지 않는지 */
  const monthStable = !(c.relations || []).some(function (r) {
    return (r.a === "월지" || r.b === "월지") && r.kinds.some(function (k) { return k === "충" || k === "형" || k === "해" || k === "파"; });
  });

  /* ── 세 갈래 점수 ──
     ① 조직  = 관성(직책·절차) + 인성(관인상생) + 관격·인격 + 월지 안정
     ② 사업  = 재성(거래) + 비겁(팀·영업·추진) + 재격 + 식신생재, 재성이 없으면 큰 감점
     ③ 1인 전문직 = 식상(표현·기술) + 화개·문창·학당·도화 + 식상격·인격 + 단독 집중(비겁 적음),
                  식상도 화개도 없으면 근거가 없으므로 큰 감점
     한쪽에 몰아주던 옛 가중치(재성·식상에 ×1.0~1.6)를 걷어내고, 각 갈래에
     실제로 그 일을 버티게 하는 힘만 남겼다. */
  const rawOrg = g.gwan * 2.4 + Math.min(g.in, 3) * 0.9 + (c.gyeok.isOfficer ? 1.8 : 0) +
    (c.gyeok.isResource ? 0.6 : 0) + (st >= 3 ? 0.6 : 0) + (monthStable ? 0.8 : 0) +
    (has("천을") ? 0.5 : 0) + (nextOff ? 0.9 : 0) - (has("괴강") ? 0.6 : 0) - (has("양인") ? 0.4 : 0);
  const rawBiz = g.jae * 1.9 + g.bi * 0.8 + (c.gyeok.isWealth ? 1.6 : 0) +
    (g.jae >= 1 && g.sik >= 1 ? 1.0 : 0) + (g.bi >= 3 ? 0.6 : 0) +
    (has("도화") ? 0.4 : 0) + (has("역마") ? 0.3 : 0) + (has("백호") ? 0.2 : 0) -
    (g.gwan >= 3 ? 0.8 : 0) - (g.jae === 0 ? 2.6 : 0);
  const rawSolo = g.sik * 1.9 + (has("화개") ? 1.5 : 0) + ((has("문창") || has("학당")) ? 0.6 : 0) +
    (has("도화") ? 0.5 : 0) + (c.gyeok.isOutput ? 1.6 : 0) + (c.gyeok.isResource ? 0.7 : 0) +
    (g.bi <= 1 ? 0.8 : 0) + (nextExpr ? 1.1 : 0) -
    (g.bi >= 3 ? 0.8 : 0) - (g.sik === 0 && !has("화개") ? 2.6 : 0);
  const pctOf = function (raw) { return clampNum(Math.round(42 + raw * 4.8), 20, 93); };
  const pOrg = pctOf(rawOrg), pBiz = pctOf(rawBiz), pSolo = pctOf(rawSolo);

  /* ── 세 갈래의 순위 — 어느 갈래가 실제로 권해지는 자리인지 정한다 ──
     권함 = 65% 이상이면서 1·2위. 그 밖(65% 미만이거나 한참 뒤지는 3위)은
     문구를 좋게 꾸미지 않고, 왜 이 사주에 그 갈래가 흔들리는지를 바로 적는다. */
  const ranked = [
    { key: "org", label: "조직생활", pct: pOrg },
    { key: "biz", label: "사업", pct: pBiz },
    { key: "solo", label: "1인 전문직", pct: pSolo }
  ].sort(function (a, b) { return b.pct - a.pct; });
  const rankOf = function (k) { for (let i = 0; i < ranked.length; i++) if (ranked[i].key === k) return i; return 2; };
  const win = ranked[0];
  const winSay = win.label + "(" + win.pct + "%)";
  const recOf = function (k, p) { return p >= 65 && rankOf(k) <= 1; };
  /* 평가 딱지도 순위를 따른다 — 65%가 넘어도 세 번째로 밀리면 ‘적합’이라 하지 않는다 */
  const fitOf = function (k, p) {
    if (recOf(k, p)) return p >= 80 ? "매우 적합" : "적합";
    if (p >= 65) return "보조 적합";
    return p >= 50 ? "보통" : "신중";
  };

  /* ① 조직생활 */
  const orgPros = [];
  if (g.gwan > 0) orgPros.push("승진·안정 — 관성이 " + (gwanPos ? gwanPos + "에" : "원국에") + " 있어 보고·품질·관리처럼 책임이 문서로 남는 자리에서 인정을 받아요.");
  else orgPros.push("승진·안정 — 관성이 없어 직급보다 전문직·프로젝트 단위가 편해요. 평가 기준이 수치로 보이는 자리를 고르세요.");
  orgPros.push("직장 자리(월지 " + BRANCHES[c.month.branch] + ")가 " + SS_NAMES[monthUs] + " — " +
    (SS_TONE[monthUs] === "차오름" ? "조직 안에서 길러지고 자리를 잡기에 좋은 결이에요." : "조직에 오래 매달리기보다 실력을 쌓아 밖으로 나가는 결이에요."));
  if (has("천을")) orgPros.push("천을귀인 — 상사·멘토가 끌어 주는 힘이 있어요.");
  const orgWarn = (has("괴강") || has("양인"))
    ? "괴강·양인의 센 기세가 있어 상사와 부딫히면 손해예요. 말을 낮추고 실적은 기록으로 남기세요."
    : g.gwan === 0 ? "관성이 없어 시키는 일에 오래 묶이면 지쳐요. 보고선과 평가 기준을 입사 전에 확인하세요."
      : "부서 이동·평가가 잦은 해에는 구두 보고를 문서로 한 번 더 남기세요.";
  const orgPos = g.gwan >= 2
    ? "관성이 " + g.gwan + "개로 직책과 절차를 지키는 힘이 있어, 공기업·대기업처럼 평가 기준이 분명한 자리에서 오래 버팁니다."
    : g.gwan === 1
      ? "관성이 1개로 직장의 틀은 감당하지만, 한 단계 더 올라가려면 문서·자격으로 힘을 보태야 합니다."
      : "관성이 원국에 없어 정해진 틀에 묶이면 답답해하고, 스스로 일을 만드는 쪽이 편합니다.";
  const orgHead = recOf("org", pOrg) ? orgPos
    : "조직생활(" + pOrg + "%)은 이 사주에서 " + winSay + "보다 뒤지니, 조직은 거쳐 가는 자리로 두고 " +
      (win.key === "biz" ? "자기 사업의 판을 먼저 세우는" : "혼자 하는 전문 영역을 먼저 세우는") + " 편이 낫습니다.";

  /* ② 사업(법인·팀·확장) */
  const bizPros = [];
  bizPros.push("자금 — " + (whN
    ? "창고 자리(진·술·축·미)가 " + whN + "곳이라 큰돈은 막혔다가 한 번에 풀리는 방식이에요. 보증금·퇴직금이 움직일 때를 기회로 쓰세요."
    : "큰돈이 한 번에 풀리는 창고 자리는 없지만, 재성이 " + g.jae + "개로 수입을 나눠 담는 힘은 있어요.") +
    (du && /정재|편재/.test(du.tgS + du.tgB) ? " 지금 대운이 재성이라 이 10년에 발주처를 벌어 두는 것이 관건이에요." : ""));
  bizPros.push("동업 — " + (g.bi >= 3
    ? "비겁이 " + g.bi + "개로 사람이 많이 붙어요. 지분·역할 문서를 먼저 쓰면 팀 사업이 힘을 받아요."
    : g.bi === 0 ? "비겁이 없어 혼자 지분을 쥐는 쪽이 안전해요."
      : "비겁이 " + g.bi + "개라 한 명 파트너까지가 적당해요."));
  bizPros.push("고정비 — " + (c.elements[2] >= 3
    ? "흙 기운이 두터워 임대료·인건비 같은 고정비를 견디는 힘은 있지만, 한 번 늘리면 줄이기 어려워요."
    : "고정비를 크게 만들면 자금이 함께 묶이니, 사무실·인력은 첫 계약이 선 뒤에 늘리세요."));
  const bizWarn = has("백호") ? "백호의 급한 기세 — 보증과 충동 결제를 가장 조심하세요."
    : g.sik === 0 ? "식상이 없어 알리고 영업하는 힘이 약하니, 채널·파트너를 곁에 두고 시작하세요."
      : "수주가 몰리는 달에 지출도 같이 늘어요. 월 지출 상한을 먼저 정하세요.";
  const bizPos = g.jae >= 3
    ? "재성이 " + g.jae + "개로 돈이 도는 감각이 좋아, 법인·팀으로 판을 키우는 형태가 맞아요."
    : g.jae > 0 ? "재성이 " + g.jae + "개로 거래와 수주에 눈이 있어, 작게 시작해 키우는 사업이 맞아요."
      : "재성이 비어 있어 자금 관리 장치를 먼저 만든 뒤에 사업을 시작해야 해요.";
  const bizHead = recOf("biz", pBiz) ? bizPos
    : "법인·팀으로 판을 키우는 사업(" + pBiz + "%)은 이 사주에서 " + winSay + "보다 뒤져, 몸집을 키우는 사업은 " +
      (win.key === "org" ? "조직 안에서 맡은 몫을 넓히는 쪽" : "혼자 하는 전문 영역") + "으로 대신하는 편이 안전합니다.";

  /* ③ 1인 전문직(자문·프리랜서·1인 법인) */
  const soloPros = [];
  soloPros.push("수익 구조 — " + (g.jae >= 2
    ? "계약·수수료·자문료처럼 건건이 매듭되는 수익이 잘 맞아요."
    : "월 단위 자문·구독형으로 고정 수입을 먼저 만드는 편이 안전해요.") +
    (g.in >= 1 ? " 자격·문서(ISO·인증·감사)가 값을 올려 줘요." : ""));
  soloPros.push((has("화개") ? "한 우물 — 화개가 있어 전문성이 이름으로 남아 값이 올라가요."
    : has("도화") ? "브랜드 — 도화가 있어 강의·상담처럼 얼굴을 내미는 자리에서 사람이 붙어요."
      : "브랜드 — 이름을 걸고 오래 쌓는 쪽이 유리해요."));
  const soloWarn = g.sik === 0
    ? "식상이 없어 혼자 알리는 힘은 약해요. 강의·콘텐츠·파트너 채널을 미리 붙여 두세요."
    : "1인 체제는 고정비가 낮은 대신 몸이 자본이에요. 회복 시간을 일정에 먼저 넣으세요.";
  const soloPos = g.sik >= 2
    ? "식상이 " + g.sik + "개로 말·기술이 곧 상품이 되는 구조라, 자문·강의·1인 법인이 잘 맞아요."
    : g.sik === 1
      ? (has("화개") ? "식상 1개에 화개가 겹쳐 한 우물을 깊이 파는 결이라, 자문·기술 계약·1인 전문직이 맞아요."
        : "식상이 1개로 표현과 기술이 상품이 되는 결이라, 자문·계약 쪽 1인 전문직이 맞아요.")
      : has("화개") ? "식상은 없지만 화개가 있어 한 우물을 깊이 파는 힘이 전문성으로 값을 만들어, 인증·감사·연구·자문 같은 1인 전문직이 맞아요."
        : "인성·자격이 받쳐 주는 사주라 문서·자격으로 신뢰를 파는 1인 전문직(인증·감사·자문)이 맞아요.";
  const soloHead = recOf("solo", pSolo) ? soloPos
    : "이 사주는 혼자 뛰는 1인 전문직(" + pSolo + "%)보다 " + winSay + " 쪽이 훨씬 유리해, 단독 활동은 보조 수단으로 두는 편이 안전합니다.";

  return [
    { key: "org", icon: "🏢", label: "조직생활", pct: pOrg, fit: fitOf("org", pOrg), head: orgHead, pros: orgPros.slice(0, 3), warn: orgWarn, rank: rankOf("org") + 1, rec: recOf("org", pOrg) },
    { key: "biz", icon: "🚀", label: "사업", pct: pBiz, fit: fitOf("biz", pBiz), head: bizHead, pros: bizPros, warn: bizWarn, rank: rankOf("biz") + 1, rec: recOf("biz", pBiz) },
    { key: "solo", icon: "🧑‍💼", label: "1인 전문직", pct: pSolo, fit: fitOf("solo", pSolo), head: soloHead, pros: soloPros, warn: soloWarn, rank: rankOf("solo") + 1, rec: recOf("solo", pSolo) }
  ];
}
/* 대화·요약용 한 줄 — 세 갈래를 모두 재서 어느 쪽이 가장 맞는지 (차이가 작으면 겸하는 쪽) */
function perspLine(c) {
  const P = careerPersp(c, null);
  const g = elGroupCounts(c);
  const s = P.slice().sort(function (a, b) { return b.pct - a.pct; });
  const tail = (s[0].pct - s[1].pct < CAREER_MARGIN)
    ? s[0].label + "·" + s[1].label + "을 겸하는 쪽이 가장 안전해요."
    : s[0].label + " 쪽이 가장 맞아요.";
  return "식상 " + g.sik + "·재성 " + g.jae + "·관성 " + g.gwan + "개 기준으로 " + P.map(function (x) { return x.label + " " + x.pct + "%"; }).join("·") + " — " + tail;
}

/* ---------- 16-c-3. 대운 궤적 — 지금 10년과 다음 10년의 방향 ---------- */
/* 조직에 맞는 사주인지, 1인 자문·브랜드에 맞는 사주인지,
   그리고 다음 대운이 그 답을 어떻게 바꾸는지까지 한 줄로 잇는다. */
function daeunTrajectory(c, d, nowYear) {
  const di = currentDaeun(d, c.birth.y, nowYear);
  const cur = di >= 0 ? d.list[di] : null;
  const next = di >= 0 ? d.list[di + 1] : (d.list.length > 1 ? d.list[1] : null);
  if (!cur && !next) return null;
  const g = elGroupCounts(c);
  const johu = function (el) { return c.yong.johu !== null && c.yong.johu !== undefined && el === c.yong.johu; };
  const gainOf = function (x) {
    const t = elTag(c, STEM_EL[x.stem]), b = elTag(c, BRANCH_EL[x.branch]);
    const sEl = STEM_EL[x.stem], bEl = BRANCH_EL[x.branch];
    const out = [];
    const say = function (where, el, tag) {
      const ko = EL_KO[el];
      return where + " " + EL_HANJA[el] + "(" + ko + ")" + chPa(ko, "i") + " " + tag;
    };
    if (t.good) out.push(say("천간", sEl, t.t));
    else if (johu(sEl)) out.push(say("천간", sEl, "조후를 채우는 기운"));
    if (b.good) out.push(say("지지", bEl, b.t));
    else if (johu(bEl)) out.push(say("지지", bEl, "조후를 채우는 기운"));
    return out;
  };
  const express = function (x) { return /식신|상관/.test(x.tgS) || /식신|상관/.test(x.tgB); };
  const officer = function (x) { return /정관|편관/.test(x.tgS) || /정관|편관/.test(x.tgB); };
  const moneyed = function (x) { return /정재|편재/.test(x.tgS) || /정재|편재/.test(x.tgB); };
  const gain = next ? gainOf(next) : [];
  const indep = !!(next && express(next) && (gain.length > 0 || moneyed(next) || g.sik + g.jae >= 3));
  const org = !!(next && officer(next) && !express(next) && g.gwan >= 2);
  /* 대운이 ‘자기 일’ 쪽으로 열려도, 원국의 판정(조직·사업·1인전문직)에 맞는 말로 옮겨 쓴다.
     사업형인 사주에게 ‘1인 자문’만 내미는 것은 같은 편향의 다른 얼굴이다. */
  const kd = careerKind(c);
  const indepNoun = kd === "1인전문직" ? "1인·자문" : kd === "사업" ? "자기 이름의 사업" : "자기 일";
  const brandNoun = kd === "1인전문직" ? "1인 브랜드·법인" : kd === "사업" ? "자기 이름의 사업·법인" : "자기 이름의 일·법인";
  const head = indep ? "다음 10년은 " + indepNoun + " 쪽으로 무게가 옮겨갑니다"
    : org ? "다음 10년은 조직·제도 쪽이 다시 힘을 받습니다"
      : "다음 10년은 조직 + 자기 영역 병행이 가장 안전합니다";
  const paras = [];
  if (next) {
    const range = next.year + "~" + (next.year + 9) + "년·" + next.age + "~" + (next.age + 9) + "세";
    paras.push(next.gz + " 대운(" + range + ")은 " + next.tgS + "·" + next.tgB + " — " +
      (express(next) ? "상관·식신은 내 말·기획·문서가 밖으로 나가는 힘이라, 조직 틀 안에 있으면 성과가 회사 이름으로 남고 자기 이름으로 계약하면 남는 몫이 커집니다." : "관성·인성은 절차와 자격이 힘이 되는 결이라 제도권 안에서 안정됩니다."));
    if (gain.length) paras.push("게다가 " + gain.join("이고, ") + "이라 — 이 사주에 얇던 기운이 대운에서 직접 채워지는 10년이니, 그때부터는 실력이 곧 값이 됩니다.");
    paras.push(next.gz + " 대운의 기운은 " + ssLine(next.us));
    if (cur) {
      const curGain = gainOf(cur);
      paras.push("지금 " + cur.gz + " 대운(" + cur.year + "~" + (cur.year + 9) + "년·" + cur.age + "~" + (cur.age + 9) + "세)은 " + cur.tgS + "·" + cur.tgB +
        (moneyed(cur) ? " — 돈과 거래가 실제로 도는 구간이라, 이 10년에 현금 흐름과 발주처를 벌어 두어야 다음 10년이 편합니다." : " — 실력을 다듬는 구간입니다.") +
        (curGain.length ? " " + curGain[0] + "도 함께 받쳐 줍니다." : ""));
    }
    paras.push("그래서 지금은 재직·자문으로 현금 흐름을 깔고, " + next.year + "년 교운기 앞뒤 1년(+" +
      (next.year - 1) + "~" + (next.year + 1) + "년)에 " + (indep ? brandNoun + "으로 옮기는 2단계" : "자기 영역(자문·집필·강의)을 곁에 붙이는 2단계") + "가 가장 안전합니다.");
  }
  return {
    cur: cur, next: next, gy: gyounInfo(d, next ? next.year : nowYear),
    head: head, paras: paras, indep: indep, org: org,
    short: next ? next.gz + " 대운(" + next.year + "년)부터 " + (indep ? indepNoun + " 쪽이 유리해집니다" : org ? "조직 쪽이 다시 강해집니다" : "병행 구조가 안전합니다") : "",
    key: next ? "다음 " + next.gz + " 대운(" + next.year + "~" + (next.year + 9) + "년)이 " + next.tgS + "·" + next.tgB + chRa(next.tgB) + " " + (indep ? "조직보다 " + indepNoun + " 쪽이 유리해지는 갈림길입니다." : org ? "조직·제도 쪽으로 다시 무게가 실립니다." : "직장과 자기 영역을 함께 가져가는 쪽이 안전합니다.") : ""
  };
}

/* ---------- 16-d. 종합 데이터 ---------- */
function synth(S) {
  const c = S.chart, d = S.daeun, di = S.daeunIndex;
  const du = di >= 0 ? d.list[di] : null;
  const g = elGroupCounts(c);
  const gname = mainGyeokName(c);
  const dEl = STEM_EL[c.day.stem];
  const rol = sexRole(c);
  const m = mulsangText(c);

  /* 성향 */
  const nature = [];
  nature.push("타고난 바탕은 " + STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") — " + EL_PERSON[dEl]);
  nature.push((STEM_YANG[c.day.stem] ? "겉으로 드러내고 밀어붙이는 양(陽)의 성질" : "안으로 삭히며 곁을 살피는 음(陰)의 성질") +
    "이라 " + (STEM_YANG[c.day.stem] ? "속마음이 얼굴에 그대로 드러나 사람들이 믿고 따르기 쉽습니다." : "겉으로는 부드러워도 속에 자기 기준이 또렷합니다."));
  nature.push("사주 전체의 힘은 " + c.strength.label + "(" + c.strength.pct + "%) — " + (STRENGTH_TXT[c.strength.label] || ""));
  const gyeokTxt = c.gyeok.isWealth ? "돈과 실속을 보는 눈이 밝고 계산이 빠릅니다."
    : c.gyeok.isOfficer ? "규칙과 책임을 지키는 힘이 좋아 맡은 자리를 오래 지킵니다."
      : c.gyeok.isOutput ? "말·글·기술로 자기 것을 만들어 내는 재주가 있습니다."
        : c.gyeok.isResource ? "배움·자격·기록에서 힘을 얻는 사람입니다."
          : "남에게 기대기보다 스스로 판을 만드는 힘이 있습니다.";
  nature.push("사주의 뼈대는 " + gname + " — " + gyeokTxt);
  nature.push("사물에 비유하면 ‘" + m.img + "’. " + mulsangPersona(c));

  /* 타고난 자리의 十二運星 — 표가 아니라 ‘그래서 어떻게 되는지’로 */
  const dayUs = unseong(c.day.stem, c.day.branch), monUs = unseong(c.day.stem, c.month.branch);
  const usTxt = [];
  usTxt.push("일지 " + BRANCHES[c.day.branch] + biJosa(BRANCHES[c.day.branch], "eun") + " " + STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") 기준 " + ssPlain(dayUs));
  usTxt.push("직장·사회 자리인 월지 " + BRANCHES[c.month.branch] + biJosa(BRANCHES[c.month.branch], "eun") + " 같은 기준 " + ssPlain(monUs));
  const usOthers = c.natal.filter(function (n) { return n.pos === "년지" || n.pos === "시지"; });
  if (usOthers.length) usTxt.push(usOthers.map(function (n) {
    return n.pos + " " + BRANCHES[n.b] + biJosa(BRANCHES[n.b], "eun") + " " + SS_NAMES[unseong(c.day.stem, n.b)];
  }).join(", ") + " 자리입니다.");
  nature.push("사주를 열두 단계로 풀면 — " + usTxt.join(" "));

  const tops = [["비겁", g.bi], ["식상", g.sik], ["재성", g.jae], ["관성", g.gwan], ["인성", g.in]].sort(function (a, b) { return b[1] - a[1]; });
  const t1 = tops[0], t2 = tops[1];
  const groupDesc = t1[0] === "재성" ? "현실 감각과 계산이 앞서고, 돈이 되는 일을 빨리 알아봅니다."
    : t1[0] === "관성" ? "책임과 절차에 강하고, 조직과 사회적 자리에서 인정받습니다."
      : t1[0] === "식상" ? "표현과 손재주가 좋아 만들어 내고 알리는 일에 강합니다."
        : t1[0] === "인성" ? "배우고 정리하는 힘이 좋아 문서·기획·자격에서 앞섭니다."
          : "내 힘으로 밀고 나가는 추진력과 승부욕이 앞섭니다.";
  nature.push((t1[1] === t2[1] ? t1[0] + "과 " + t2[0] + "이 각각 " + t1[1] + "개로 함께 두텁습니다. " : "가장 두터운 기운은 " + t1[0] + " " + t1[1] + "개, 그다음이 " + t2[0] + " " + t2[1] + "개입니다. ") + groupDesc);

  const strong = [];
  const has = function (kw) { return c.sinsal.list.some(function (x) { return x.name.indexOf(kw) >= 0; }); };
  if (has("천을귀인")) strong.push("천을귀인 — 어려울 때 돕는 사람이 나타납니다");
  if (has("문창귀인")) strong.push("문창귀인 — 글·공부·표현의 재능");
  if (has("학당")) strong.push("학당귀인 — 배움의 인연");
  if (has("천덕") || has("월덕")) strong.push("천덕·월덕 — 큰 어려움을 덜어 주는 덕");
  if (has("양인")) strong.push("양인 — 칼날 같은 추진력");
  if (has("괴강")) strong.push("괴강 — 강한 자존심과 승부욕");
  if (has("백호")) strong.push("백호 — 급하고 센 기세");
  if (has("현침")) strong.push("현침 — 날카롭고 섬세한 재주");
  if (has("도화")) strong.push("도화 — 사람을 끄는 매력");
  if (has("화개")) strong.push("화개 — 혼자만의 몰입과 예술·종교의 결");
  if (has("역마")) strong.push("역마 — 이동·출장·변화");
  if (!strong.length) strong.push("두드러진 별은 없지만 흐름이 고르게 잡혀 있습니다");

  const mx = Math.max.apply(null, c.elements);
  const mxEl = c.elements.indexOf(mx);
  const none = [];
  for (let i = 0; i < 5; i++) if (c.elements[i] === 0) none.push(EL_HANJA[i] + " " + EL_KO[i]);
  const points = [
    { k: "강점", v: (t1[0] === "비겁" ? "밀고 나가는 추진력" : t1[0] === "식상" ? "표현하고 만들어 내는 재주" : t1[0] === "재성" ? "현실 감각과 돈을 보는 눈" : t1[0] === "관성" ? "책임감과 절차를 지키는 힘" : "배우고 정리하는 힘") + " · " + strong.slice(0, 3).join(", ") },
    { k: "조심할 점", v: (c.strength.grade >= 4 ? "내 방식을 밀어붙이다 주변 의견을 놓치기 쉽습니다" : c.strength.grade <= 2 ? "결정을 미루다 기운을 새게 하기 쉽습니다" : "큰 흔들림 없이 지나가니 오히려 준비가 늦어지기 쉽습니다") + (none.length ? " · " + none.join("·") + " 기운이 비어 그 자리가 약합니다" : "") },
    { k: "기운의 모양", v: "가장 강한 기운은 " + EL_HANJA[mxEl] + " " + EL_KO[mxEl] + " " + mx + "개, " + (none.length ? "비어 있는 기운은 " + none.join("·") + " — 그 기운이 필요한 때는 큰 운과 그 해 운에서 채워집니다" : "오행이 모두 갖추어져 있습니다") },
    { k: "필요한 기운", v: EL_HANJA[c.yong.yong] + " " + EL_KO[c.yong.yong] + " — " + EL_HELP[c.yong.yong] }
  ];

  /* 영역별 */
  const weights = domainWeights(c, du);
  const starKeys = Object.keys(weights).sort(function (a, b) { return weights[b] - weights[a]; }).slice(0, 2);
  const star = function (k) { return starKeys.indexOf(k) >= 0 ? true : false; };
  const domains = [];

  /* 진로·직업 */
  const jobP = [];
  jobP.push("일의 판은 월주 " + STEMS[c.month.stem] + BRANCHES[c.month.branch] + "이 잡습니다. " + relSentence(c, "월지"));
  const gwanPos = tgPositions(c, ["정관", "편관"]);
  jobP.push(g.gwan > 0 ? "직책·책임의 기운(관성)이 " + g.gwan + "개" + (gwanPos.length ? " — " + gwanPos.join(", ") + (gwanPos.length > g.gwan ? "(숨은 기운 포함)" : "") : "") + ". 맡은 자리를 지키는 힘이 있어 조직·관리 쪽에서 인정받습니다."
    : "직책·책임의 기운(관성)이 원국에 없어, 시키는 일보다 내가 만든 일에서 힘이 납니다.");
  jobP.push(g.sik > 0 ? "표현·기술의 기운(식상)이 " + g.sik + "개로, 내 손으로 만들어 알리는 일에 강합니다." : "표현·기술의 기운(식상)이 없어 알리고 권하는 일은 파트너에게 맡기는 편이 낫습니다.");
  /* 대표 신살을 직장·재물 결과 문장으로 바로 잇는다 */
  natalSinNotes(c, "job").slice(0, 2).forEach(function (t) { jobP.push(t); });
  domains.push({ key: "job", icon: "💼", label: "진로 · 직업", sub: "월주 · 관성/식상 " + g.gwan + "/" + g.sik, paras: jobP, star: star("job") });

  /* 재물 */
  const jaeP = [];
  const jaeCount = g.jae;
  const jaePos = tgPositions(c, ["정재", "편재"]);
  jaeP.push("돈을 보는 기운(재성)은 " + jaeCount + "개" + (jaePos.length ? " — " + jaePos.join(", ") + "에 자리합니다" + (jaePos.length > jaeCount ? "(숨은 기운 포함)" : "") : "") + ". " +
    (jaeCount === 0 ? "벌어도 남기기 어려운 구조라, 수입원을 나누고 고정 저축을 먼저 만드는 것이 급합니다."
      : jaeCount >= 4 ? "넘치게 많아 크게 돌지만 손에 남기기 어렵습니다. 들어오는 즉시 묶어 두는 방식이 안전합니다."
        : "고르게 있어 들어온 돈을 지키는 힘이 있습니다."));
  const wh = c.natal.filter(function (n) { return WAREHOUSE[n.b]; });
  if (wh.length) {
    jaeP.push("창고 자리(辰戌丑未)가 " + wh.map(function (n) { return n.pos + " " + BRANCHES[n.b]; }).join(", ") + "에 있어, 큰돈은 꾸준히 들어오기보다 막혔다가 한 번에 풀리는 방식으로 움직입니다.");
  }
  if (du) {
    const gv = graveAnalysis(c, du.branch, "大運");
    if (gv.some(function (x) { return x.kind === "개고"; })) jaeP.push("지금 10년은 창고가 열리는 구간 — 밀린 정산·보증금·퇴직금 같은 돈이 움직이기 좋습니다.");
  }
  if (c.yong.yong === mod(dEl + 2, 5) || c.yong.hui === mod(dEl + 2, 5)) jaeP.push("돈의 기운이 내게 필요한 기운과 맞아, 벌리는 힘보다 모으는 힘이 좋은 편입니다.");
  natalSinNotes(c, "money").slice(0, 2).forEach(function (t) { jaeP.push(t); });
  domains.push({ key: "money", icon: "💰", label: "재물", sub: "재성 " + jaeCount + "개 · 창고 " + wh.length, paras: jaeP, star: star("money") });

  /* 배우자 */
  const spP = [];
  spP.push("배우자를 보는 자리는 태어난 날의 지지, " + BRANCHES[c.day.branch] + "(" + BRANCH_KO[c.day.branch] + ")입니다. " + relSentence(c, "일지"));
  spP.push((rol.male ? "남자 사주는 재성" : "여자 사주는 관살") + "이 배우자성인데, 이 사주에는 " + c.elements[rol.spouseEl] + "개 있습니다. " +
    (c.elements[rol.spouseEl] === 0 ? "배우자성이 원국에 드러나지 않아 인연이 늦거나 대운에서 채워지는 구조입니다."
      : c.elements[rol.spouseEl] >= 4 ? "배우자성이 많아 인연이 여러 번 겹치거나, 관계에서 주도권 다툼이 생기기 쉽습니다."
        : "인연의 자리가 한 번 잡히면 오래 가는 편입니다."));
  const dayRels = c.relations.filter(function (r) { return r.a === "일지" || r.b === "일지"; });
  if (dayRels.length) {
    const kinds = [];
    dayRels.forEach(function (r) { r.kinds.forEach(function (k) { if (kinds.indexOf(k) < 0) kinds.push(k); }); });
    spP.push("관계의 결은 " + kinds.map(plainRel).join("·") + " — " +
      (kinds.indexOf("합") >= 0 || kinds.indexOf("반합") >= 0 ? "서로 묶여 생활이 맞물리는 편입니다." : kinds.indexOf("충") >= 0 ? "부딪히면 크게 흔들리니 결정을 하루 두고 다시 이야기하세요." : kinds.indexOf("형") >= 0 ? "잔소리와 말투에서 마찰이 생기기 쉽습니다." : "은근한 서운함이 쌓이지 않게 자주 말로 확인하세요."));
  } else spP.push("일지가 다른 자리와 부딪히지 않아 배우자 인연이 잔잔하고 안정적입니다.");
  const sn = natalSinNotes(c, "spouse");
  const snPick = sn.filter(function (t) { return /(원진|귀문|도화|화개|양인|괴강|백호)/.test(t); })[0] || sn[0];
  if (snPick) spP.push(snPick);
  domains.push({ key: "spouse", icon: "💍", label: "이성 · 배우자", sub: (rol.male ? "재성" : "관살") + " " + c.elements[rol.spouseEl] + "개 · 일지 " + BRANCHES[c.day.branch], paras: spP, star: star("spouse") });

  /* 건강 */
  const heP = [];
  heP.push("몸은 기운이 몰린 곳과 비어 있는 곳에서 먼저 신호가 옵니다. 이 사주는 " + EL_HANJA[mxEl] + " " + EL_KO[mxEl] + "이 " + mx + "개로 가장 두텁습니다. " + EL_CARE[mxEl] + " 쪽을 평소에 살피세요.");
  if (none.length) heP.push("반대로 " + none.join("·") + " 기운이 아예 없어, 그 자리에 해당하는 부위가 피로와 함께 먼저 흔들릴 수 있습니다. " + EL_HELP[c.elements.indexOf(0)] );
  const heRels = c.relations.filter(function (r) { return r.a === "일지" || r.b === "일지"; });
  heP.push(heRels.length
    ? "일지 " + BRANCHES[c.day.branch] + "가 " + heRels.map(function (r) {
      const otherB = r.a === "일지" ? r.sb : r.sa;
      return otherB + biJosa(otherB, "gwa") + " " + r.kinds.map(plainRel).join("·");
    }).join(", ") + " 관계라 몸의 리듬이 흔들리는 때가 있습니다."
    : "일지는 다른 자리와 부딪히지 않아 큰 탈 없이 지나가는 편입니다.");
  if (du) {
    const dtag = elTag(c, BRANCH_EL[du.branch]);
    heP.push("지금 10년은 " + BRANCHES[du.branch] + "(" + EL_KO[BRANCH_EL[du.branch]] + ") 기운이 바탕 — " + (dtag.good ? "몸에 힘이 실리는 구간입니다." : dtag.t === "기신" ? "무리하면 체력으로 갚는 구간이라 회복 시간을 일정에 먼저 넣으세요." : "큰 탈 없이 지나가는 구간입니다."));
  }
  const hn = natalSinNotes(c, "health");
  const hnPick = hn.filter(function (t) { return /(백호|양인|귀문|원진|현침|화개|도화)/.test(t); })[0] || hn[0];
  if (hnPick) heP.push(hnPick);
  domains.push({ key: "health", icon: "🩺", label: "건강", sub: EL_HANJA[mxEl] + " " + mx + "개 · 빈 기운 " + (none.length ? none[0].split(" ")[1] : "없음"), paras: heP, star: star("health") });

  /* 부모 */
  const paP = [];
  paP.push("집안 배경과 부모는 년주 " + STEMS[c.year.stem] + BRANCHES[c.year.branch] + ", 부모형제·직업 환경은 월주 " + STEMS[c.month.stem] + BRANCHES[c.month.branch] + "로 봅니다.");
  paP.push("어머니 자리(인성)는 " + g.in + "개, 아버지 자리(재성)는 " + g.jae + "개입니다. " +
    (g.in === 0 ? "인성이 원국에 없어 어머니의 도움보다 스스로 서는 쪽으로 자랐습니다." : g.in >= 3 ? "인성이 두터워 부모·윗사람의 후원을 받는 자리가 큽니다." : "부모의 도움과 내 몫이 고르게 섞여 있습니다."));
  paP.push(none.length ? "다만 " + none.join("·") + " 기운이 비어, 그 기운이 필요한 때는 큰 운(10년)과 그 해 운에서 채워집니다." : "네 기둥이 고르게 서 있어 집안의 틀이 크게 흔들리지 않습니다.");
  natalSinNotes(c, "parents").slice(0, 1).forEach(function (t) { paP.push(t); });
  domains.push({ key: "parents", icon: "🏠", label: "부모 · 집안", sub: "년주 · 월주 · 인성 " + g.in, paras: paP, star: star("parents") });

  /* 자식 */
  const chP = [];
  if (c.hour) {
    chP.push("자녀 자리는 시주 " + STEMS[c.hour.stem] + BRANCHES[c.hour.branch] + "(" + BRANCH_KO[c.hour.branch] + ")입니다. " + relSentence(c, "시지"));
  } else {
    chP.push("출생시각을 몰라 자녀 자리(시주)가 비어 있습니다. 자녀 문제는 월지(생활·가정)와 대운의 흐름으로 대신 읽습니다.");
  }
  const childPos = tgPositions(c, rol.childTG);
  chP.push("자식성(" + (rol.male ? "관살" : "식상") + ")은 " + c.elements[rol.childEl] + "개" +
    (childPos.length ? " — " + childPos.join(", ") + (childPos.length > c.elements[rol.childEl] ? "(숨은 기운 포함)" : "") : "") + ". " +
    (c.elements[rol.childEl] === 0 ? "자식성이 드러나지 않아 자녀와의 인연이 늦거나 담백한 편입니다." : c.elements[rol.childEl] >= 3 ? "자식성이 많아 자녀 일에 신경 쓸 일이 잦습니다." : "자녀와의 인연이 무난하게 이어집니다."));
  if (du && rootsIn(c, du.branch, rol.childEl)) chP.push("지금 10년 대운에 자식성의 뿌리가 있어 자녀의 자리가 단단합니다.");
  natalSinNotes(c, "child").slice(0, 1).forEach(function (t) { chP.push(t); });
  domains.push({ key: "child", icon: "🌱", label: "자식", sub: (c.hour ? "시주 " + STEMS[c.hour.stem] + BRANCHES[c.hour.branch] : "시주 미상") + " · " + (rol.male ? "관살" : "식상") + " " + c.elements[rol.childEl], paras: chP, star: star("child") });

  /* 기타 길흉 */
  const etcP = [];
  const goodNames = [];
  const badNames = [];
  c.sinsal.list.forEach(function (x) {
    const nm = x.name.replace(/\(.*\)$/, "");
    if (x.good && goodNames.indexOf(nm) < 0) goodNames.push(nm);
    if (!x.good && badNames.indexOf(nm) < 0) badNames.push(nm);
  });
  etcP.push("좋은 쪽 — " + (goodNames.length ? goodNames.slice(0, 6).join(", ") + " (막힌 일을 풀고 사람을 붙여 줍니다)" : "두드러진 길성은 없지만 흐름이 고르게 잡혀 있습니다"));
  const strongQi = [];
  ["양인살", "괴강살", "백호대살", "현침살", "비인살"].forEach(function (n) {
    if (badNames.some(function (b) { return b.indexOf(n.replace("살", "")) >= 0; })) strongQi.push(n.replace("살", ""));
  });
  etcP.push("기세 — " + (strongQi.length ? strongQi.join("·") + "처럼 센 기세가 섞여 있어 밀어붙이는 힘은 좋지만, 급할 때 말과 행동이 앞서지 않게 하세요." : "센 기세는 크지 않아 무리하지 않으면 크게 부딪힐 일은 적습니다"));
  const gmHits = c.natal.filter(function (n) { return n.kongDay || n.kongYear; });
  etcP.push("비어 있는 자리(공망) — " + (gmHits.length ? gmHits.map(function (n) { return n.pos + " " + BRANCHES[n.b]; }).join(", ") + "는 힘이 제대로 쓰이지 않는 자리입니다. 일이 잘 안 풀릴 때는 그 자리를 붙잡기보다 돌아가는 편이 낫습니다." : "원국 지지에 공망이 앉지 않아 기운이 고르게 쓰입니다."));
  const gy = gyounInfo(d, S.now) || gyounInfo(d, S.now + 1) || gyounInfo(d, S.now + 2);
  natalSinNotes(c, "luck").slice(0, 2).forEach(function (t) { etcP.push(t); });
  if (gy) etcP.push(gy.atYear + "년에 " + gy.to + " 대운이 시작됩니다 — 10년의 결이 갈아타는 때라 일·거처·인연의 틀이 한 번 정리됩니다.");
  domains.push({ key: "extra", icon: "🧿", label: "기타 길흉", sub: "신살 · 공망 · 교운", paras: etcP, star: false });

  /* 지금 가장 큰 변수 */
  const traj = daeunTrajectory(c, d, S.now);
  const keys = [];
  if (du) keys.push("지금은 " + du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세·" + du.year + "~" + (du.year + 9) + "년) — 10년 결의 " + (du.tgS === du.tgB ? du.tgS : du.tgS + "·" + du.tgB) + " 기운이 바탕을 이룹니다.");
  if (gy) keys.push("대운이 바뀌는 " + gy.atYear + "년(" + gy.to + " 시작)이 가장 큰 전환점입니다.");
  if (traj && traj.key) keys.push(traj.key);
  keys.push(none.length ? "원국에 " + none.join("·") + " 기운이 비어 있어, 그 기운이 들어오는 10년과 해에 판이 바뀝니다." : "오행이 모두 갖춰져 있어 큰 운의 방향만 보면 됩니다.");

  const gyeokOne = c.gyeok.isWealth ? "돈과 실속을 보는 눈이 밝은 사람"
    : c.gyeok.isOfficer ? "책임과 자리를 지키는 힘이 좋은 사람"
      : c.gyeok.isOutput ? "만들어 내고 알리는 재주가 있는 사람"
        : c.gyeok.isResource ? "배우고 정리하는 힘이 좋은 사람"
          : "스스로 판을 만드는 사람";
  const duRel = du ? relations(c.day.branch, du.branch) : [];
  const duPhrase = du ? (duRel.indexOf("충") >= 0 || duRel.indexOf("형") >= 0 ? "전환 구간" : duRel.indexOf("합") >= 0 || duRel.indexOf("반합") >= 0 ? "결실이 맞물리는 구간" : "무난한 구간") : "대운 시작 전";
  const oneLine = gname + " · " + c.strength.label + " — " + gyeokOne + ", 지금은 " + (du ? du.gz + " 대운의 " + duPhrase : duPhrase) + "입니다.";

  const careerOut = careerSynth(c, du);
  if (traj && traj.short) {
    careerOut.paras.push((traj.next ? "다음 " + traj.next.gz + " 대운(" + traj.next.year + "년)에 일의 형태를 바꾸는 판단이 가장 중요하니, 지금 10년에 현금 흐름과 발주처를 벌어 두는 것이 핵심입니다." : "일의 형태는 대운이 바뀔 때 한 번 정리되니, 그 앞뒤 1년에 결정을 모으세요."));
  }
  return {
    oneLine: oneLine, nature: nature, points: points, career: careerOut,
    domains: domains, keyFactors: keys, gname: gname, du: du, trajectory: traj
  };
}

/* ---------- 16-e-0. 1단계 요약 — 사주 용어 없이 현실 사건·몸·나이로만 쓴 약 1,500자 ---------- */
const SUMMARY_TARGET = { min: 1410, max: 1520 };
const SUMMARY_CACHE = {};

/* 타고난 바탕 → 실제 행동 */
const SUM_DAY_LIFE = [
  "새 일을 먼저 벌이고 사람을 키우는 쪽입니다. 계획을 먼저 그려 놓고 주변을 끌어당기지만, 느린 사람을 기다리다 답답해합니다.",
  "먼저 말하고 분위기를 띄우는 쪽입니다. 사람들 앞에서 눈에 띄지만, 흥분하면 말이 앞서고 체력이 먼저 빠집니다.",
  "맡은 자리를 조용히 지키며 뒤에서 받쳐 주는 쪽입니다. 사람들이 기대지만, 걱정이 앞서 결정을 미룹니다.",
  "기준을 세우고 맺고 끊는 쪽입니다. 일이 깔끔해 신뢰를 받지만, 융통성이 떨어져 사람과 부딪힙니다.",
  "여러 경우를 재 보고 조용히 길을 찾는 쪽입니다. 어디에 놓아도 적응하지만, 생각이 많아 결정이 늦습니다."
];
const SUM_STRESS = {
  "신강": "한번 정하면 밀어붙이고 주변 의견은 나중에 듣습니다. 일을 크게 벌였다가 체력으로 갚는 일이 생깁니다.",
  "중강": "추진력과 중심이 함께 있어 맡은 일을 끝까지 끌고 갑니다. 힘이 남는 때 한 번씩 일을 크게 벌이려 합니다.",
  "중화": "치우치지 않아 어느 조직에 들어가도 제자리를 찾습니다. 큰 파도 없이 쌓는 방식이 가장 잘 맞습니다.",
  "중약": "혼자 밀기보다 사람과 제도에 기대를 걸 때 성과가 커집니다. 든든한 뒷받침을 먼저 만들면 수월해집니다.",
  "신약": "주변과 맞추는 감각이 좋은 대신 결정을 미루면 기회가 먼저 지나갑니다. 배움과 자격, 믿을 사람을 먼저 세우세요."
};
const SUM_STRESS_SHORT = {
  "신강": "혼자 다 떠안고 말수가 줄어듭니다",
  "중강": "크게 벌였다가 체력으로 갚습니다",
  "중화": "평소 순서로 버티다 늦게 압니다",
  "중약": "확인을 반복하다 결정이 늦어집니다",
  "신약": "결정을 미루는 사이 잠이 얕아집니다"
};
/* 비어 있는 쪽 → 실제로 겪는 일 */
const SUM_MISS_LIFE = [
  "새 일을 벌이고 키우는 힘이 약해, 시킨 일은 잘해도 스스로 판을 벌이는 데 시간이 걸립니다. 첫발을 미루기 쉬우니 마감을 사람에게 공개하세요.",
  "감정을 표현하거나 나를 알리는 힘이 약해, 억울한 일을 속에 삭이다 한꺼번에 터뜨리기 쉽고 실력보다 저평가됩니다. 성과는 중간중간 말로 알리세요.",
  "중심을 잡고 버티는 힘이 약해, 일이 흔들리면 결정을 미루고 자리를 자주 옮기게 됩니다. 시간표와 저축처럼 정해진 틀을 먼저 만드세요.",
  "맺고 끊는 힘이 약해, 싫은 부탁을 거절하지 못하고 일을 떠안습니다. 역할과 마감을 문서로 남기는 습관이 필요합니다.",
  "유연하게 넘기는 힘이 부족해 완벽주의로 몰아붙이고, 생각이 많아져 밤잠이 얕아집니다. 잠들기 전 30분은 화면을 끄고 결정은 하루 두고 하세요."
];
const SUM_GROUP_LIFE = {
  "비겁": "밀어붙이는 추진력과 승부욕",
  "식상": "말·글·기술로 만들어 내고 알리는 재주",
  "재성": "돈이 되는 일을 빨리 알아보는 계산",
  "관성": "책임과 절차를 지켜 자리를 오래 지키는 힘",
  "인성": "배우고 정리해 문서·기획·자격에서 앞서는 힘"
};
/* 몸 — 부위·증상·계기 */
const SUM_BODY = [
  "눈·간·담낭과 목덜미·어깨 근육",
  "심장·혈압·혈액순환, 어지럼과 수면",
  "위·장·소화, 역류와 피부 트러블",
  "폐·기관지·비염, 대장과 치아",
  "신장·방광·허리·무릎 관절, 손발 냉증"
];
const SUM_BODY_SHORT = ["눈·어깨", "심장·혈압", "위·장", "폐·기관지", "허리·무릎"];
const SUM_BODY_HURT = [
  "눈이 뻑뻑하고 목·어깨가 굳어 두통으로 이어집니다",
  "가슴이 두근거리고 얼굴이 달아오르며 잠이 얕아집니다",
  "속이 쓰리고 배가 더부룩하며 살이 붙습니다",
  "코가 막히고 기침이 오래가며 피부가 건조해집니다",
  "허리와 무릎이 시리고 손발이 찹니다"
];
const SUM_BODY_WEAK = [
  "눈이 침침하고 손톱·머리카락이 약해지며 근육이 잘 뭉칩니다",
  "손발이 차고 맥이 약해 이유 없이 가라앉는 날이 생깁니다",
  "소화가 안 되고 배가 차며 입맛이 떨어집니다",
  "기침과 비염이 잦고 피부 알레르기가 올라옵니다",
  "허리가 시리고 소변과 잠이 고르지 못합니다"
];
const SUM_BODY_TRIG = [
  "밤늦게까지 화면을 보거나 오래 앉아 있는 날",
  "술자리와 늦은 밤이 이어지는 주",
  "식사 시간이 밀리거나 스트레스가 몰리는 때",
  "찬 바람이 부는 환절기와 야근이 겹치는 날",
  "찬 음식과 수면 부족이 겹치는 때"
];
/* 10년 흐름 → 실제로 벌어지는 일 */
const SUM_TG_DECADE = {
  "비견": "동료·경쟁과 몫을 나누는 일이 생기는 10년",
  "겁재": "지출과 경쟁이 늘어 새는 돈을 먼저 막아야 하는 10년",
  "식신": "내 기술과 말이 먹고사는 길로 이어지는 10년",
  "상관": "기획·영업·설득이 드러나되 말실수를 조심할 10년",
  "편재": "돈과 사람을 직접 다루는 일이 커지고 지출도 함께 늘어나는 10년",
  "정재": "수입과 계약이 눈에 보이게 쌓이는 10년",
  "편관": "책임과 압박이 커져 안전을 먼저 챙겨야 하는 10년",
  "정관": "직책·자격·계약이 공식으로 붙는 10년",
  "편인": "공부와 기획이 풀리지만 생활 리듬이 흐트러지기 쉬운 10년",
  "정인": "배움·자격·문서와 윗사람의 후원이 들어오는 10년"
};
const SUM_MONEY_STYLE = {
  "조직": "월급과 직책으로 버는 구조가 편합니다 — 승진과 발령이 곧 연봉입니다.",
  "사업": "사람을 쓰고 물량을 돌려 남는 차액으로 법니다 — 견적·원가·수금이 실력입니다.",
  "1인전문직": "내 이름으로 자문·강의·계약을 맺어 수수료를 받는 구조가 맞습니다 — 단골 세 곳이면 충분합니다.",
  "병행": "월급으로 바닥을 깔고 퇴근 뒤·주말에 내 이름의 일을 붙이는 쪽이 안전합니다."
};

function summaryFor(S) {
  const key = (S.key || "guest") + "|" + S.year;
  if (SUMMARY_CACHE[key]) return SUMMARY_CACHE[key];
  const syn = synth(S), c = S.chart, du = syn.du;
  const dEl = STEM_EL[c.day.stem];
  const g = elGroupCounts(c);
  const name = String(c.name || "").trim() || "이 사주";
  const ageNow = S.year - c.birth.y + 1;
  const dlist = (S.daeun && S.daeun.list) || buildDaeun(c).list;
  const diNow = currentDaeun({ list: dlist }, c.birth.y, S.year);
  const dec = (diNow >= 0 && dlist[diNow]) ? dlist[diNow] : du;
  const months = S.months || [];
  const role = sexRole(c);
  const tops = [["비겁", g.bi], ["식상", g.sik], ["재성", g.jae], ["관성", g.gwan], ["인성", g.in]].sort(function (a, b) { return b[1] - a[1]; });
  const top = tops[0][0];
  const miss = [];
  for (let i = 0; i < 5; i++) if (c.elements[i] === 0) miss.push(i);
  const mxEl = c.elements.indexOf(Math.max.apply(null, c.elements));
  const trigOf = function (i) { return (ageNow < 19 && i === 1) ? "늦은 밤과 불규칙한 식사" : SUM_BODY_TRIG[i]; };
  const kinds = function (pos) {
    const out = [];
    c.relations.filter(function (r) { return r.a === pos || r.b === pos; }).forEach(function (r) {
      r.kinds.forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
    });
    return out;
  };
  const uniqNum = function (a) { const o = []; a.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; };
  const mms = function (gr, n) {
    const a = uniqNum(months.filter(function (m) { return m.grade === gr; }).map(function (m) { return m.mm; }));
    return a.length ? a.slice(0, n || 3).join("·") + "월" : "";
  };
  const dealMonths = uniqNum(months.filter(function (m) { return m.deal && m.deal.grade === "성사"; }).map(function (m) { return m.mm; }));
  /* 그 자리를 채워 주는 10년 창(window) — 나이·연도를 그대로 쓴다 */
  const windowOf = function (targetEl) {
    for (let i = 0; i < dlist.length; i++) {
      const x = dlist[i];
      if (x.age + 9 < ageNow) continue;
      if (STEM_EL[x.stem] === targetEl || BRANCH_EL[x.branch] === targetEl) {
        return { age: x.age, ageTo: x.age + 9, year: x.year, yearTo: x.year + 9 };
      }
    }
    return null;
  };
  const winText = function (w) { return w.age + "~" + w.ageTo + "세(" + w.year + "~" + w.yearTo + "년)"; };
  const seunYears = function (targetEl) {
    const out = [];
    for (let y = S.year; y <= S.year + 9 && out.length < 2; y++) {
      const ys = mod(y - 4, 10), yb = mod(y - 4, 12);
      if (STEM_EL[ys] === targetEl || BRANCH_EL[yb] === targetEl) out.push(y + "년");
    }
    return out;
  };
  const decadeText = function (tg) { return (SUM_TG_DECADE[tg] || "일과 사람이 함께 움직이는 10년"); };

  const lead = name + " 님의 사주를 어려운 말 없이 풀었습니다. 성향·일·돈·사람·몸·집안·10년 흐름까지, 오늘 결정에 쓸 것만 담았습니다.";
  const secs = [];
  const extras = [];

  /* ① 성향 — 실제 행동 */
  const missMain = miss.length ? miss[0] : -1;
  secs.push({
    t: "① 성향 — 실제 행동",
    paras: [
      SUM_DAY_LIFE[dEl],
      missMain >= 0 ? SUM_MISS_LIFE[missMain] : SUM_STRESS[c.strength.label]
    ],
    bullets: [
      "강점 — " + SUM_GROUP_LIFE[top]
    ]
  });
  extras.unshift({ i: 0, t: "일이 몰릴 때는 " + SUM_STRESS_SHORT[c.strength.label] + ". 회복 시간을 일정에 먼저 넣어 두세요." });
  if (g.bi >= 3) extras.push({ i: 0, t: "사람들 사이에서는 먼저 나서기보다 뒤에서 판을 정리하는 쪽입니다. 지인 부탁을 거절하지 못해 남의 일까지 떠안습니다." });
  if (g.in >= 3) extras.push({ i: 0, t: "확인하고 정리하는 버릇이 있어 실수는 적지만, 시작이 늦어 남에게 기회를 먼저 내주기도 합니다." });
  if (g.sik <= 1) extras.push({ i: 0, t: "속으로는 할 말이 많은데 입 밖으로 꺼내는 데 시간이 걸립니다. 회의에서 한 번만 더 말해도 관계는 나빠지지 않습니다." });

  /* ② 진로 — 돈이 되는 자리 */
  const persp = syn.career.persp || [];
  const kind = syn.career.kind || "조직";
  const cc = syn.career.concrete || { industries: [], roles: [], forms: [] };
  secs.push({
    t: "② 진로 — 어디서 돈을 버는가",
    paras: [
      (ageNow < 19 ? "훗날 " : "") + "세 갈래로 재면 " + persp.map(function (x) { return x.label + " " + x.pct + "%"; }).join(" · ") + " — " + String(syn.career.label || "").replace(/\(.*?\)/, "") + ". 실제로는 " + (cc.industries || []).slice(0, 3).join(", ") + "에서 돈이 되고, 역할은 " + (cc.roles || []).slice(0, 2).join(", ") + "입니다." +
      (g.gwan === 0 && windowOf(mod(dEl + 3, 5)) ? " 소속과 직책이 붙는 때는 " + winText(windowOf(mod(dEl + 3, 5))) + "입니다." : "")
    ],
    bullets: [
      "일하는 형태 — " + (cc.forms || []).slice(0, 2).join(" / ")
    ]
  });
  extras.push({ i: 1, t: SUM_MONEY_STYLE[kind] || SUM_MONEY_STYLE["조직"] });

  if (syn.career.fits && syn.career.fits.length) extras.push({ i: 1, t: "잘 맞는 일은 " + syn.career.fits.slice(0, 2).join(", ") + " 쪽입니다. 현장에서 사람을 만나는 일과 문서로 매듭짓는 일을 함께 맡을 때 성과가 큽니다." });
  if (syn.trajectory && syn.trajectory.head) extras.push({ i: 1, t: syn.trajectory.head + " — 그래서 지금 10년에 발주처와 현금 흐름을 벌어 두는 것이 핵심입니다." });

  /* ③ 재물 */
  const jaeCount = c.elements[mod(dEl + 2, 5)];
  const jaeEl = mod(dEl + 2, 5);
  const moneyMain = jaeCount === 0 ? "돈이 들어와도 남기기 어려운 구조입니다. 수입이 생기면 먼저 고정 저축으로 떼어 두세요."
    : jaeCount >= 4 ? "돈이 크게 돌지만 새는 곳도 많습니다. 들어오는 즉시 묶어 두지 않으면 남는 게 없습니다."
      : jaeCount >= 3 ? "돈이 여러 길로 들어오지만 손에 남기기 어렵습니다. 통장을 생활비·세금·비상금으로 나눠 자동으로 떼어 두세요."
        : "들어온 돈을 지키는 힘은 있는 편입니다. 급하게 불릴 생각보다 한 곳에 모으는 방식이 맞습니다.";
  const leak = g.bi >= 3 ? "가장 새기 쉬운 곳은 사람입니다 — 지인 보증, 동업 지분, 밀린 외상. 문서 없이 시작한 동업은 다툼으로 돌아옵니다."
    : g.in >= 3 ? "서류에서 새기 쉽습니다 — 계약서 특약, 세금 신고, 보험 갱신을 놓치면 나중에 목돈으로 청구됩니다."
      : g.sik >= 2 ? "쓰는 속도가 버는 속도를 앞지릅니다. 카드 할부와 구독료를 먼저 정리하세요."
        : "충동 투자와 큰 보증은 하루만 미루는 습관이 돈을 지킵니다.";
  const jaeWin = jaeCount === 0 ? windowOf(jaeEl) : null;
  secs.push({
    t: "③ 재물 — 모이는 방식과 새는 곳",
    paras: [moneyMain, leak],
    bullets: [
      jaeWin ? "수입 구조가 바뀌는 때 — " + winText(jaeWin) + "에 돈의 길이 한 번 크게 열립니다"
        : dec ? "돈의 규모 — " + dec.year + "~" + (dec.year + 9) + "년(" + dec.age + "~" + (dec.age + 9) + "세)에 들어오고 나가는 돈이 함께 커집니다"
          : "수입과 지출이 함께 움직입니다"
    ]
  });
  if (ageNow < 19) {
    secs[secs.length - 1].bullets = ["돈 — 아직 부모가 대는 시기입니다. 용돈 기록을 남기면 새는 곳이 보입니다"];
    secs[secs.length - 1].paras[1] = "쓰는 곳을 적어 두는 것만으로 새는 곳이 보입니다. 받은 용돈을 먼저 반으로 나눠 한쪽은 남겨 두세요.";
  }
  if (dec) {
    const gv = graveAnalysis(c, dec.branch, "大運");
    if (gv.some(function (x) { return x.kind === "개고"; })) extras.push({ i: 2, t: "지금 10년은 묶여 있던 돈이 풀리는 구간입니다 — 퇴직금·보증금·밀린 정산이 움직이니 통장과 서류를 미리 챙기세요." });
  }
  if (jaeCount === 0 && jaeWin) {
    const jy = seunYears(jaeEl);
    if (jy.length && jaeWin.age > ageNow + 12) extras.push({ i: 2, t: "큰 문이 열리기 전에는 " + jy.join("·") + "에 작은 수입이 트입니다. 그때부터 저축 습관을 들이세요." });
  }
  extras.push({ i: 2, t: "돈이 나갈 때는 대개 사람 때문입니다. 보증·동업·외상은 금액보다 상대를 먼저 확인하고, 지분과 정산 방식은 시작 전에 종이에 남기세요." });
  extras.push({ i: 2, t: "큰 지출은 " + (dealMonths.length ? dealMonths.slice(0, 3).join("·") + "월처럼 계약이 서는 달에 몰아 두면" : "서류를 하루 묵혀 다시 보면") + " 실수를 줄일 수 있습니다." });

  /* ④ 이성·배우자 */
  const spCount = c.elements[role.spouseEl];
  let spBase = spCount === 0 ? "인연이 늦게 잡히는 편입니다. 젊은 시절에는 상대가 마음을 정하기 전에 내가 먼저 지쳐 물러서기 쉽습니다."
    : spCount >= 3 ? "인연이 한 번에 하나로 정리되지 않고 겹치는 편입니다. 마음이 두 갈래로 갈릴 때 선을 분명히 해야 오래 갑니다."
      : "한 번 인연이 잡히면 오래 가는 편입니다. 다만 표현이 적어 상대가 무관심으로 느끼기 쉬우니 하루 한 번은 안부를 말로 전하세요.";
  const dk = kinds("일지");
  const friction = (dk.indexOf("충") >= 0 || dk.indexOf("자형") >= 0) ? "부딪히면 크게 흔들리는 편이라 결정을 하루 두고 다시 이야기하면 다툼이 줄어듭니다."
    : dk.indexOf("형") >= 0 ? "잔소리와 말투에서 마찰이 생깁니다. 같은 말도 부드럽게 바꿔 말하면 달라집니다."
      : dk.indexOf("해") >= 0 ? "서운함이 쌓여 말수가 줄어드는 방식으로 틀어집니다. 사소한 것도 그날 말로 꺼내세요."
        : dk.indexOf("파") >= 0 ? "약속이 자주 밀려 다툼이 생깁니다. 시간 약속은 30분 여유를 두고 잡으세요."
          : (dk.indexOf("합") >= 0 || dk.indexOf("반합") >= 0) ? "생활이 맞물려 잘 붙는 편입니다. 함께 결정할수록 일이 풀립니다."
            : "큰 부딪힘 없이 잔잔한 편입니다. 무관심으로 보이지 않게 자주 확인하세요.";
  const spWin = windowOf(role.spouseEl);
  const spSeun = seunYears(role.spouseEl);
  const nearWin = spWin && spWin.age <= ageNow + 15 && spWin.age <= 90;
  let spTime;
  if (ageNow < 19) {
    spTime = "친구 관계가 넓어지는 시기입니다. 인연은 서두르지 않아도 됩니다.";
  } else if (spWin && ageNow >= spWin.age && ageNow <= spWin.ageTo) {
    spTime = "지금이 그 시기입니다(" + spWin.age + "~" + spWin.ageTo + "세, " + spWin.year + "~" + spWin.yearTo + "년) — " + (ageNow >= 45 ? "부부 사이에 돈·집·자녀 문제를 다시 정하는 이야기가 나옵니다." : "인연이 깊어지거나 관계를 정리할 일이 생깁니다.");
  } else if (nearWin) {
    spTime = ageNow < 40 ? winText(spWin) + " 사이에 결혼이나 깊은 이성 인연이 본격적으로 열립니다."
      : ageNow < 45 ? winText(spWin) + "에 인연의 자리가 한 번 크게 열립니다 — 재혼이나 깊은 관계로 이어질 수 있습니다."
        : winText(spWin) + "에 부부 생활 방식이 크게 바뀝니다 — 이사·은퇴·건강이 계기입니다.";
  } else {
    const farMention = spWin && spWin.age <= 90 && (ageNow < 45 ? spWin.age <= ageNow + 25 : spWin.age <= ageNow + 15);
    spTime = (farMention ? "인연의 큰 문은 " + winText(spWin) + "에 열립니다. " : "") +
      (spSeun.length ? "가까운 10년에는 " + spSeun.join("·") + "에 인연이 스칩니다." : "가까운 10년에는 인연의 큰 변화가 드러나지 않습니다.");
  }
  if (ageNow < 19) spBase = "인연은 아직 친구 관계에서 시작되는 시기입니다. 좋아하는 마음을 말로 표현하는 연습이 먼저입니다.";
  secs.push({
    t: "④ 이성 · 배우자",
    paras: [spBase, friction],
    bullets: [
      "인연의 시기 — " + spTime
    ]
  });
  extras.push({ i: 3, t: "부딪히는 이유는 대개 " + (g.bi >= 3 ? "생활비·집안일 기준" : g.in >= 3 ? "한 사람이 챙기고 한 사람이 미루는 역할" : "바쁠 때 짧아진 말") + "입니다. 그 부분만 미리 정해 두면 크게 다투지 않습니다." });
  if (ageNow >= 45) extras.push({ i: 3, t: "부부 사이에서는 돈보다 생활 리듬이 문제가 됩니다 — 잠드는 시간, 주말 계획, 양가 일정. 한 달에 한 번은 둘만의 시간을 미리 정해 두세요." });

  /* ⑤ 건강 */
  const hurtEl = mxEl;
  const weakEl = miss.length ? miss[0] : mod(mxEl + 2, 5);
  const heBase = "몸은 " + SUM_BODY[hurtEl] + " 쪽이 먼저 신호를 보냅니다 — " + SUM_BODY_HURT[hurtEl] + ".";
  const heWeak = "힘이 약한 쪽은 " + SUM_BODY[weakEl] + "입니다 — " + SUM_BODY_WEAK[weakEl] + ".";
  const hWin = miss.length ? windowOf(miss[0]) : null;
  let heDaeun = "";
  if (dec) {
    const dtag = elTag(c, BRANCH_EL[dec.branch]);
    heDaeun = dtag.good ? "지금 " + dec.age + "~" + (dec.age + 9) + "세(" + dec.year + "~" + (dec.year + 9) + "년)는 몸에 힘이 실리는 구간입니다."
      : dtag.t === "기신" ? "지금 " + dec.age + "~" + (dec.age + 9) + "세(" + dec.year + "~" + (dec.year + 9) + "년)는 무리하면 체력으로 갚는 구간이라 회복 시간을 일정에 먼저 넣으세요."
        : "지금 " + dec.age + "~" + (dec.age + 9) + "세(" + dec.year + "~" + (dec.year + 9) + "년)는 큰 탈 없이 지나가는 구간입니다.";
  }
  secs.push({
    t: "⑤ 건강 — 아픈 곳과 조심할 때",
    paras: [heBase, heWeak],
    bullets: [
      "조심할 때 — " + trigOf(weakEl)
    ]
  });
  if (heDaeun) extras.push({ i: 4, t: heDaeun });
  extras.push({ i: 4, t: "40대 이후에는 " + SUM_BODY_SHORT[weakEl] + " 위주로 1년에 한 번 검진을 받아 두세요." });

  /* ⑥ 부모·자식 */
  const inCount = g.in;
  const paBase = inCount === 0 ? "부모 도움보다 스스로 서는 쪽으로 자랐습니다. 집안일이 생기면 내가 챙기는 자리가 많습니다."
    : inCount >= 3 ? "부모와 윗사람의 후원이 큰 자리입니다. 도움을 받을 때 일이 빨리 풀립니다."
      : "부모의 도움과 내 몫이 고르게 섞여 있습니다.";
  const chCount = c.elements[role.childEl];
  const chBase = chCount === 0 ? "자녀 인연은 늦거나 담백한 편입니다. 일찍 독립하고 서로 간섭이 적습니다."
    : chCount >= 3 ? "자녀 일에 신경 쓸 일이 잦습니다. 교육비와 진로 문제로 부부가 의견을 맞출 일이 생깁니다."
      : "자녀와의 인연은 무난하게 이어집니다. 대신 결정을 대신해 주려다 잔소리로 들리기 쉬우니 물어본 뒤에 조언하세요.";
  const paReal = ageNow >= 45 ? "병원·간병 일정이 내 몫으로 오기 쉬우니 형제와 역할을 미리 나누세요." : "가까운 편이 좋습니다. 같이 사는 기간이 길어지면 생활 규칙을 먼저 정하세요.";
  const chReal = ageNow >= 45 ? "진로·결혼·독립에서 의견이 갈립니다. 결정은 자녀에게 맡기고 돈과 집만 정리하세요." : "교육비와 학원 일정이 갈등의 씨앗이 되니 기준을 먼저 맞추세요.";
  const childCore = ageNow < 25 ? "자녀 이야기는 아직 이릅니다. 지금은 부모·형제와의 거리가 생활에 더 크게 작용합니다." : chBase;
  const childBullet = ageNow < 25 ? "아직 이른 이야기라, 훗날 교육비·진로에서 의견이 갈릴 수 있다는 정도로 보세요." : chReal;
  secs.push({
    t: "⑥ 부모 · 자식",
    paras: [paBase + " " + childCore],
    bullets: [
      "부모님 — " + paReal,
      "자녀 — " + childBullet
    ]
  });
  if (!c.hour) extras.push({ i: 5, t: "출생 시각을 몰라 자녀 이야기는 생활 자리와 지금 흐름으로 대신 읽었습니다. 시각을 알면 더 정확해집니다." });

  /* ⑦ 지금 — 10년 흐름과 올해 */
  const duTheme = ageNow < 19 ? "공부와 시험, 친구 관계가 중심이 되는 10년" : dec ? decadeText(dec.tgS) : "아직 10년 흐름이 시작되기 전입니다";
  const duLine = dec ? "지금은 " + dec.age + "~" + (dec.age + 9) + "세(" + dec.year + "~" + (dec.year + 9) + "년)입니다 — " + duTheme + "." : "아직 10년 흐름이 시작되기 전이라 " + duTheme + "이 바탕입니다.";
  const next = dlist.filter(function (x) { return x.age > ageNow; })[0] || null;
  const nextLine = next ? "다음은 " + next.year + "년(" + next.age + "세)부터 — " + decadeText(next.tgS).replace(/ 10년$/, "") + " 쪽으로 무게가 옮겨갑니다." : "";
  const gradeY = GRADE_KO_Y[(seunDeep(c, S.year).flow || {}).grade] || "무난하게 흐르는 해";
  const bestM = mms("최적기", 3), gwiM = mms("귀인", 2), warnM = mms("주의", 3);
  secs.push({
    t: "⑦ 대운 · 올해의 실제 일정",
    paras: [duLine + (nextLine ? " " + nextLine : ""), S.year + "년은 " + gradeY + "입니다."],
    bullets: [
      "힘이 실리는 달 — " + (bestM || "두드러진 달 없이 고르게 갑니다"),
      (ageNow < 19 ? "시험·발표 보기 좋은 달 — " + (bestM || "두드러진 달 없이 고르게 갑니다") : "계약·서명 — " + (dealMonths.length ? dealMonths.slice(0, 3).join("·") + "월" : "서류를 갖춘 뒤 서두르지 마세요")),
      "속도를 늦출 달 — " + (warnM || "없어 무리하지 않으면 무난합니다") + (warnM ? " (이사·이직·말실수·큰 지출 조심)" : "")
    ]
  });
  extras.push({ i: 6, t: "귀인의 달은 " + (gwiM || "뚜렷하지 않아 사람을 넓히며 가는 편이 좋습니다") + "입니다. 큰 부탁은 이 달에 꺼내면 답이 빨리 옵니다." });
  extras.push({ i: 6, t: "올해 큰 결정은 한 달에 하나로 묶으세요. 계약·이사·이직이 같은 달에 겹치면 서류와 일정이 서로를 밀어내 실수가 생깁니다." });

  const close = "여기까지 일곱 갈래 요약입니다. 근거가 되는 원국과 10년 흐름, 올해 13개월 판정은 아래 「🔬 전문분석 보기」에 있습니다.";

  const plain = function () {
    const out = [lead];
    secs.forEach(function (s) {
      out.push(s.t);
      (s.paras || []).forEach(function (p) { out.push(p); });
      (s.extra || []).forEach(function (p) { out.push(p); });
      (s.bullets || []).forEach(function (b) { out.push(b); });
    });
    out.push(close);
    return out.join("\n");
  };
  secs.forEach(function (s) { s.extra = []; });

  let guard = 0;
  while (plain().length < SUMMARY_TARGET.min && extras.length && guard++ < 40) {
    const e = extras.shift();
    secs[e.i].extra.push(e.t);
  }
  guard = 0;
  while (plain().length > SUMMARY_TARGET.max && guard++ < 40) {
    let hit = false;
    for (let i = secs.length - 1; i >= 0 && !hit; i--) {
      if (secs[i].extra.length) { secs[i].extra.pop(); hit = true; }
    }
    if (!hit) break;
  }

  const body = {
    lead: lead,
    secs: secs.map(function (s) { return { t: s.t, paras: (s.paras || []).concat(s.extra || []), bullets: s.bullets || [] }; }),
    close: close
  };
  const text = function () {
    const out = [lead];
    body.secs.forEach(function (s) {
      out.push(s.t);
      s.paras.forEach(function (p) { out.push(p); });
      s.bullets.forEach(function (b) { out.push(b); });
    });
    out.push(close);
    return out.join("\n");
  };
  body.length = text().length;
  SUMMARY_CACHE[key] = body;
  return body;
}

function renderSummary(S) {
  const b = summaryFor(S);
  let h = '<section class="panel sum-main" id="secSummary" data-sec="summary">' +
    '<h2 class="sec-h">📜 종합 요약 <span class="sec-sub">어려운 용어 없이 일곱 가지만 · 약 1,500자</span></h2>' +
    '<p class="sum-lead">' + esc(b.lead) + '</p>';
  b.secs.forEach(function (s, i) {
    h += '<div class="sum-topic" id="sumTopic' + (i + 1) + '">' +
      '<h3 class="sum-h">' + esc(s.t) + '</h3>' +
      (s.paras || []).map(function (p) { return '<p class="sum-p">' + esc(p) + '</p>'; }).join("") +
      ((s.bullets || []).length
        ? '<ul class="sum-ul">' + s.bullets.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul>'
        : "") +
      '</div>';
  });
  h += '<p class="sum-close">' + esc(b.close) + '</p>';
  h += '</section>';
  return h;
}

/* 요약 아래의 큰 버튼 → 전문분석(#proPanel) 펼치기 */
function renderProCTA(S) {
  return '<div class="pro-cta no-print">' +
    '<button type="button" class="pro-toggle" id="btnProToggle" aria-expanded="false" aria-controls="proPanel">🔬 전문분석 보기</button>' +
    '<p class="pro-hint">만세력 원국 · 대운 · 세운 종합 · 세운 월별 · 기타 정밀해석이 이 아래에 접혀 있습니다.</p>' +
    '</div>';
}

function togglePro(forceOpen) {
  const panel = document.getElementById("proPanel");
  const btn = document.getElementById("btnProToggle");
  if (!panel || !btn) return;
  const open = forceOpen === undefined ? panel.hasAttribute("hidden") : !!forceOpen;
  if (open) panel.removeAttribute("hidden");
  else panel.setAttribute("hidden", "");
  btn.setAttribute("aria-expanded", open ? "true" : "false");
  btn.textContent = open ? "🔬 전문분석 접기" : "🔬 전문분석 보기";
  btn.classList.toggle("on", open);
  if (open) {
    const first = panel.querySelector(".expert-wrap, .panel");
    if (first && first.scrollIntoView) first.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    const sum = document.getElementById("secSummary");
    if (sum && sum.scrollIntoView) sum.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

/* ---------- 16-e. 본문 렌더 ---------- */
function renderActionBar(S) {
  return '<div class="actionbar no-print" id="actionBar">' +
    '<div class="ab-left"><b>' + esc(S.chart.name || "무명") + '</b> 님 리포트</div>' +
    '<div class="ab-right">' +
    '<button type="button" class="btn seal" id="btnPrint3">🖨️ 인쇄 / PDF 저장</button>' +
    '</div></div>';
}

function renderHero(S) {
  const c = S.chart, b = c.birth;
  const syn = synth(S);
  const du = syn.du;
  const birthStr = b.y + "." + pad2(b.m) + "." + pad2(b.d) + (b.timeKnown ? " " + pad2(b.hh) + ":" + pad2(b.mm) : " · 시각 모름");
  const myeong = STEMS[c.year.stem] + BRANCHES[c.year.branch] + "년 · " + STEMS[c.month.stem] + BRANCHES[c.month.branch] + "월 · " +
    STEMS[c.day.stem] + BRANCHES[c.day.branch] + "일" + (c.hour ? " · " + STEMS[c.hour.stem] + BRANCHES[c.hour.branch] + "시" : "");
  return '<section class="hero" data-sec="hero">' +
    '<div class="hero-top"><div>' +
    '<span class="hero-badge">' + esc(birthStr) + " · " + esc(c.gender) + " · 세는나이 " + (S.now - b.y + 1) + "세</span>" +
    '<h1>' + esc(c.name || "무명") + " 님의 사주 종합 리포트</h1>" +
    '<p class="sub">' + myeong + "</p>" +
    '<p class="hero-lead">' + esc(syn.oneLine) + "</p>" +
    "</div>" +
    '<div class="seal-stamp">' + STEMS[c.day.stem] + "<br>" + BRANCHES[c.day.branch] + "</div></div>" +
    '<div class="summary-strip">' +
    '<span class="sum-pill sum-plain">' + esc(syn.gname) + "</span>" +
    '<span class="sum-pill ' + (c.strength.grade >= 3 ? "sum-good" : "sum-warn") + '">' + esc(c.strength.label) + " " + c.strength.pct + "%</span>" +
    '<span class="sum-pill sum-good">필요한 기운 ' + EL_HANJA[c.yong.yong] + " " + EL_KO[c.yong.yong] + "</span>" +
    (du ? '<span class="sum-pill sum-gwiin">지금 대운 ' + du.gz + " (" + du.age + "~" + (du.age + 9) + "세)</span>" : "") +
    "</div></section>";
}

function renderSynthesis(S) {
  const syn = synth(S);
  let h = '<section class="panel panel-flow synth" id="secSynth" data-sec="synth">' +
    '<h2 class="sec-h">종합 핵심 정리 <span class="sec-sub">어려운 용어 없이, 이 사주에서 가장 중요한 것부터</span></h2>' +
    '<p class="lead">' + esc(syn.nature[0]) + '</p>';

  h += '<h3 class="sub-h">🧬 성향 · 기질 &amp; 물상 특징</h3>';
  syn.nature.slice(1).forEach(function (p) { h += '<p class="synth-p">' + esc(p) + "</p>"; });
  h += '<ul class="synth-points">' + syn.points.map(function (p) {
    return '<li><span class="sp-k">' + esc(p.k) + '</span><span class="sp-v">' + esc(p.v) + "</span></li>";
  }).join("") + "</ul>";

  h += '<h3 class="sub-h">🧭 적합한 진로 · 직업</h3>';
  h += '<div class="verdict verdict-' + syn.career.kind + '"><b>' + esc(syn.career.label || CAREER_KIND_LABEL[syn.career.kind] || CAREER_KIND_LABEL["병행"]) + "</b><br>" + esc(syn.career.head) + "</div>";
  syn.career.paras.slice(1).forEach(function (p) { h += '<p class="synth-p">' + esc(p) + "</p>"; });
  h += '<h4 class="persp-title" id="careerPersp">세 갈래로 나누어 본 적합도 — 조직 · 사업 · 1인 전문직</h4>';
  h += '<div class="persp-grid">' + (syn.career.persp || []).map(function (p) {
    return '<div class="persp persp-' + p.key + '">' +
      '<div class="persp-h"><span class="persp-ico">' + p.icon + '</span> ' + esc(p.label) +
      '<span class="persp-fit">' + esc(p.fit) + " " + p.pct + '%</span></div>' +
      '<div class="persp-bar"><span style="width:' + p.pct + '%"></span></div>' +
      '<p class="persp-p">' + esc(p.head) + "</p>" +
      '<ul class="rel-list">' + p.pros.map(function (t) { return '<li><span class="rel-dot"></span><span>' + esc(t) + "</span></li>"; }).join("") + "</ul>" +
      '<p class="persp-warn">⚠ ' + esc(p.warn) + "</p>" +
      "</div>";
  }).join("") + "</div>";
  h += '<div class="fit-grid">' +
    '<div class="fit-box"><div class="fit-h">잘 맞는 일</div><ul class="rel-list">' +
    syn.career.fits.map(function (f) { return '<li><span class="rel-dot"></span><span>' + esc(f) + "</span></li>"; }).join("") +
    "</ul></div>" +
    '<div class="fit-box fit-warn"><div class="fit-h">조심할 점</div><ul class="rel-list">' +
    syn.career.cautions.map(function (f) { return '<li><span class="rel-dot"></span><span>' + esc(f) + "</span></li>"; }).join("") +
    "</ul></div></div>";

  const cc = syn.career.concrete;
  h += '<h3 class="sub-h" id="careerConcrete">🏭 구체 업종 · 직무 · 사업 분야</h3>';
  h += '<p class="synth-p">' + esc(cc.reason) + "</p>";
  h += '<div class="ind-grid">' + cc.groups.map(function (gr) {
    return '<div class="fit-box"><div class="fit-h">' + esc(gr.h) + '</div><ul class="rel-list">' +
      gr.items.map(function (it) { return '<li><span class="rel-dot"></span><span>' + esc(it) + "</span></li>"; }).join("") +
      "</ul></div>";
  }).join("") + "</div>";

  if (syn.trajectory) {
    const tj = syn.trajectory;
    h += '<h3 class="sub-h" id="careerShift">⏭ 조직인가, 1인인가 — 대운의 방향</h3>';
    h += '<div class="verdict verdict-' + syn.career.kind + '"><b>' + esc(tj.head) + "</b><br>" + esc(tj.short || "") + "</div>";
    tj.paras.forEach(function (p) { h += '<p class="synth-p">' + esc(p) + "</p>"; });
  }

  h += '<h3 class="sub-h">🎯 핵심 영역별 종합</h3>';
  h += '<div class="dom-grid dom-grid-7">' + syn.domains.map(function (dm) {
    return '<div class="dom dom-' + dm.key + (dm.star ? " dom-key" : "") + '">' +
      '<div class="dom-h"><span class="dom-ico">' + dm.icon + "</span> " + esc(dm.label) +
      (dm.star ? '<span class="key-mark">가장 큰 비중</span>' : "") +
      '<span class="dom-sub">' + esc(dm.sub) + "</span></div>" +
      dm.paras.map(function (p) { return '<p class="dom-p">' + esc(p) + "</p>"; }).join("") +
      "</div>";
  }).join("") + "</div>";

  h += '<div class="keyfactor"><div class="kf-h">📌 지금 가장 큰 변수</div><ul class="rel-list">' +
    syn.keyFactors.map(function (k) { return '<li><span class="rel-dot"></span><span>' + esc(k) + "</span></li>"; }).join("") +
    "</ul></div>";
  h += '<p class="synth-note">이 정리는 아래 「전문분석」의 격국·용신·신살·대운 해석을 일반인 눈높이로 다시 쓴 것입니다. 근거가 되는 원문 해석은 🔬 전문분석 버튼에서 그대로 확인하실 수 있습니다.</p>';
  h += "</section>";
  return h;
}

function renderPillars(S) {
  const c = S.chart;
  const notes = c.notes.length ? '<div class="meta-line">※ ' + c.notes.map(esc).join("<br>※ ") + "</div>" : "";
  const myeong = STEMS[c.year.stem] + BRANCHES[c.year.branch] + " · " + STEMS[c.month.stem] + BRANCHES[c.month.branch] + " · " +
    STEMS[c.day.stem] + BRANCHES[c.day.branch] + (c.hour ? " · " + STEMS[c.hour.stem] + BRANCHES[c.hour.branch] : "");
  return '<section class="panel" id="secManseryeok" data-sec="manseryeok">' +
    '<h2 class="sec-h">만세력 · 사주팔자 원국 <span class="sec-sub">' + (c.hour ? "4주 8글자" : "3주 6글자 · 시주 미상") + " · 天干·地支·十星·藏干·十二運星·神煞·空亡</span></h2>" +
    '<p class="lead">태어난 여덟 글자는 <b>' + myeong + "</b>입니다. 위쪽 두 글자(天干)는 겉으로 드러난 기운, 아래쪽 두 글자(地支)는 실제 생활의 바탕을 뜻합니다.</p>" +
    renderChartTable(S) +
    '<div class="gloss"><b>표 읽는 법</b> — 天干(하늘 기운) · 地支(땅 기운) · 十星(일간과의 관계 이름) · 藏干(지지 속에 숨은 기운) · 十二運星(기운이 강해졌다 약해지는 12단계) · 神煞(특수한 별) · 空亡(기운이 비어 있는 자리)</div>' +
    '<div class="meta-line">년주 기준 입춘 ' + fmtDate(termTime(c.birth.y, 0)) + " · 월주 " + c.monthTerm.cur.n + " " + fmtDateTime(c.monthTerm.cur.ts) + " KST 절입 이후" +
    (c.birth.timeKnown ? " · 시주 2시간 단위(자시 23:00–00:59)" : "") + "</div>" +
    notes + "</section>";
}

function renderElements(S) {
  const c = S.chart, els = c.elements;
  const max = Math.max.apply(null, els) || 1;
  let rows = "";
  for (let i = 0; i < 5; i++) {
    const w = els[i] === 0 ? 0 : Math.max(6, Math.round((els[i] / max) * 100));
    rows += '<div class="el-row' + (els[i] === 0 ? " el-zero" : "") + '">' +
      '<span class="el-name" style="color:var(' + EL_VAR[i] + ')">' + EL_HANJA[i] + " " + EL_KO[i] + "</span>" +
      '<span class="el-track"><span class="el-fill" style="width:' + w + "%;background:var(" + EL_VAR[i] + ')"></span></span>' +
      '<span class="el-count">' + els[i] + "</span></div>";
  }
  const st = c.strength;
  const lack = [];
  for (let i = 0; i < 5; i++) if (els[i] === 0) lack.push(EL_HANJA[i] + " " + EL_KO[i]);
  const mxEl = els.indexOf(Math.max.apply(null, els));
  const plain = "가장 두터운 기운은 " + EL_HANJA[mxEl] + " " + EL_KO[mxEl] + "(" + els[mxEl] + "개)이고, 사주 전체의 힘은 " + st.label + "(" + st.pct + "%)입니다. " +
    (lack.length ? "반대로 " + lack.join("·") + " 기운이 아예 없어, 그 자리는 큰 운(10년)과 그 해 운으로 채워질 때까지 약합니다. " + EL_HELP[els.indexOf(0)] : "다섯 기운이 모두 갖추어져 흐름이 끊기지 않습니다.") +
    " 이 사주에 가장 필요한 기운은 " + EL_HANJA[c.yong.yong] + " " + EL_KO[c.yong.yong] + "입니다.";
  return '<section class="panel panel-flow" data-sec="elements">' +
    '<h2 class="sec-h">오행 분포 · 몸과 성질의 균형 <span class="sec-sub">木火土金水 다섯 기운의 세기</span></h2>' +
    '<div class="two-col"><div class="el-list">' + rows + "</div>" +
    '<div class="strength-box"><div class="sb-big">' + esc(st.label) + "</div>" +
    '<div class="sb-pct">' + st.pct + "% · " + r1(st.score) + " / " + MAX_S + ' <span class="dim">가중치 합산</span></div>' +
    '<div class="sb-bar"><span style="width:' + Math.min(100, st.pct) + '%"></span></div>' +
    '<div class="dim" style="font-size:11px;margin-top:6px">30% 미만 신약 · 28~42% 중약 · 42~56% 중화 · 56% 이상 신강</div>' +
    "</div></div>" +
    '<p class="synth-p" style="margin-top:11px">' + esc(plain) + "</p>" +
    '<div class="chip-row">' +
    '<span class="chip good">필요한 기운 ' + EL_HANJA[c.yong.yong] + " " + EL_KO[c.yong.yong] + "</span>" +
    '<span class="chip">도움 기운 ' + EL_HANJA[c.yong.hui] + "</span>" +
    '<span class="chip bad">피할 기운 ' + EL_HANJA[c.yong.gi] + "</span>" +
    (lack.length ? '<span class="chip bad">비어 있음 ' + lack.join(", ") + "</span>" : '<span class="chip good">오행 모두 갖춤</span>') +
    "</div>" +
    '<div class="gloss"><b>쉬운 말로</b> — ‘필요한 기운’은 모자라서 채워 주면 일이 풀리는 기운, ‘도움 기운’은 그를 거들어 주는 기운, ‘피할 기운’은 넘쳐서 일을 막는 기운입니다. 자세한 계산 근거는 🔬 전문분석에 있습니다.</div>' +
    "</section>";
}

/* ---------- 16-f. 대운 ---------- */
function renderDaeunStrip(S) {
  const d = S.daeun;
  let cells = "";
  d.list.forEach(function (x, i) {
    const cur = i === S.daeunIndex;
    cells += '<div class="daeun-cell' + (cur ? " cur" : "") + '">' +
      '<div class="dc-age">' + x.age + "세</div>" +
      '<div class="dc-gz">' + x.gz + "</div>" +
      '<div class="dc-tg">' + esc(x.tgS) + "</div>" +
      '<div class="dc-yr">' + x.year + "–" + (x.year + 9) + "</div>" +
      '<div class="dc-us">' + SS_NAMES[x.us] + "</div>" +
      "</div>";
  });
  return '<div class="daeun-strip">' + cells + "</div>";
}

function renderDaeunMain(S) {
  const c = S.chart, d = S.daeun, i = S.daeunIndex;
  const du = i >= 0 ? d.list[i] : null;
  const f = du ? evalFlow(c, du.stem, du.branch, "大運 " + du.gz) : null;
  const next = du ? d.list[i + 1] : d.list[0];
  const g = elGroupCounts(c);
  const paras = [];
  if (du) {
    if (du.tgS === du.tgB) {
      paras.push("지금은 " + du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세 · " + du.year + "~" + (du.year + 9) + "년)입니다. 천간과 지지가 모두 " + du.tgS + "로, ‘" + TG_FLOW[du.tgS] + "’이 10년의 겉과 속을 함께 이끕니다.");
    } else {
      paras.push("지금은 " + du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세 · " + du.year + "~" + (du.year + 9) + "년)입니다. 겉으로 드러나는 주제는 ‘" + TG_FLOW[du.tgS] + "’입니다.");
      paras.push("실제 생활의 바탕이 되는 지지는 " + BRANCHES[du.branch] + "(" + EL_KO[BRANCH_EL[du.branch]] + ") — 이 자리의 결은 ‘" + TG_FLOW[du.tgB] + "’입니다.");
    }
    paras.push("이 10년의 기운은 " + ssLine(du.us) + " " + ssAdvice(du.us));
    /* 대운 지지에 걸린 대표 신살도 10년의 육친 결과로 옮긴다 */
    const duSin = [flowSinNotes(c, du.stem, du.branch, "job", "이 10년")[0], flowSinNotes(c, du.stem, du.branch, "health", "이 10년")[0]].filter(Boolean);
    if (duSin.length) paras.push("10년에 걸린 신살 — " + duSin.join(" "));
    paras.push(f.score >= 1 ? "내게 필요한 기운이 힘을 받아 새 일을 시작하기에 유리한 구간입니다." : f.score <= -1 ? "피해야 할 기운이 무거워 지키고 다지는 쪽이 안전한 구간입니다." : "좋은 일과 부담이 함께 오는 구간이라 한 번에 크게 벌이지 않는 편이 좋습니다.");
    if (next) paras.push("다음 10년은 " + next.gz + "(" + next.age + "세 · " + next.year + "년 시작) — 대운이 바뀌는 앞뒤 1년은 일·거처·인연의 틀이 한 번 정리됩니다.");
  } else {
    paras.push("아직 첫 대운이 시작되기 전입니다. 첫 대운 " + d.list[0].gz + "은 " + d.list[0].age + "세(" + d.list[0].year + "년)에 시작됩니다.");
  }
  const strip3 = du ? [
    { k: "일 · 돈", v: "이 구간의 키워드는 ‘" + (TG_KEY[du.tgS] || "완만") + "’. " + (f.score >= 1 ? "새 일을 벌이고 알리기 좋은 흐름입니다." : f.score <= -1 ? "벌이기보다 지키고 다지는 쪽이 안전합니다." : "한 번에 크게 벌이지 않으면 무난합니다.") },
    { k: "몸", v: "몸은 " + EL_CARE[BRANCH_EL[du.branch]] + " 쪽이 예민해지기 쉬우니 10년 내내 챙기세요." },
    { k: "사람", v: (function () {
      const rr = relations(c.day.branch, du.branch);
      if (!rr.length) return "배우자·생활 자리는 대운과 부딪히지 않아 잔잔하게 이어집니다.";
      return "배우자·생활 자리가 대운과 " + rr.map(function (k) { return plainRel(k); }).join("·") + " 관계 — " +
        (rr.indexOf("충") >= 0 ? "거처와 역할이 바뀌는 10년입니다." : rr.indexOf("형") >= 0 ? "말버릇과 습관이 문제로 떠오릅니다." : "생활 기반이 맞물려 안정됩니다.");
    })() }
  ] : [];

  return '<section class="panel panel-flow" id="secDaeun" data-sec="daeun">' +
    '<h2 class="sec-h">대운 흐름 <span class="sec-sub">10년 단위 큰 운 · ' + (d.forward ? "순행" : "역행") + " · 대운수 " + d.num + "</span></h2>" +
    '<p class="lead">10년마다 계절이 바뀌듯 삶의 판이 바뀝니다. 지금 어느 자리에 서 있는지 먼저 보세요.</p>' +
    renderDaeunStrip(S) +
    '<div class="du-head" style="margin-top:10px">' + (du ? '<div class="du-gz">' + du.gz + '</div><div class="du-meta"><b>' + du.age + "–" + (du.age + 9) + "세</b> · " + du.year + "–" + (du.year + 9) + "년<br>" +
      '<span class="dim">천간 ' + esc(du.tgS) + " · 지지 " + esc(du.tgB) + " · " + SS_NAMES[du.us] + "</span></div>" : "") + "</div>" +
    paras.map(function (p) { return '<p class="synth-p">' + esc(p) + "</p>"; }).join("") +
    (strip3.length ? '<div class="three-col">' + strip3.map(function (x) {
      return '<div class="mini-box"><div class="mini-h">' + x.k + '</div><div class="mini-p">' + esc(x.v) + "</div></div>";
    }).join("") + "</div>" : "") +
    '<div class="gloss"><b>읽는 법</b> — 大運(10년 단위로 바뀌는 큰 운) · 교운기(대운이 바뀌는 큰 전환점, 앞뒤 1년은 일·거처·인연의 판이 새로 짜임) · 十二運星(그 10년 기운의 세기: 장생·건록·제왕은 차오름, 병·사·묘·절은 갈무리). 10개 대운의 간지·십성·생극제화 원문 해설은 🔬 전문분석에 있습니다.</div>' +
    "</section>";
}

/* ---------- 16-g. 세운 (일반인용) ---------- */
function plainSeun(S) {
  const c = S.chart, sd = seunDeep(c, S.year, S.daeun), f = sd.flow, gy = sd.gyoun;
  const g1 = groupOfTG(f.sTG), g2 = groupOfTG(f.bTG);
  const job = [];
  job.push("일과 돈은 " + GROUP_PLAIN[g1].job + ". 바탕으로는 " + GROUP_PLAIN[g2].money + ".");
  const mRel = sd.links.natalRels.filter(function (x) { return x.pos === "월지"; })[0];
  if (mRel) {
    const k = domKind(mRel.kinds);
    job.push("직업 자리(월주)와 " + relPhrase(mRel.b, sd.yb, mRel.kinds) + " 관계라 " +
      (k === "충" ? "일의 판이 흔들려 자리나 거래처가 바뀔 일이 생깁니다." : k === "형" ? "일이 얽히니 서류와 순서를 갖춰 진행하세요." : k === "해" ? "은근히 걸리는 일이 생기니 확인 절차를 한 번 더 거치세요." : k === "파" ? "작은 균열이 생기니 계약 조건을 다시 보세요." : "사람을 통해 기회가 이어집니다."));
  } else job.push("직업 자리와 직접 부딪히는 관계가 없어 일의 틀이 크게 흔들리지는 않습니다.");
  if (sd.links.grave.some(function (x) { return x.kind === "개고"; })) job.push("묶여 있던 돈·서류·기회가 풀리는 해 — 밀린 정산과 보증금을 챙기기 좋습니다.");

  const jaeCount = c.elements[mod(STEM_EL[c.day.stem] + 2, 5)];
  job.push(jaeCount === 0 ? "다만 원국에 돈을 담는 그릇(재성)이 없어, 들어온 돈은 통장을 나눠 지키는 장치가 필요합니다."
    : jaeCount >= 4 ? "돈이 크게 돌지만 손에 남기기 어려우니 들어오는 즉시 묶어 두세요."
      : "들어온 돈을 지키는 힘은 있는 편입니다.");
  /* 그 해에 걸린 대표 신살을 직장·재물 결과로 바로 잇는다 */
  flowSinNotes(c, sd.ys, sd.yb, "job", "이 해").slice(0, 1).forEach(function (t) { job.push(t); });
  flowSinNotes(c, sd.ys, sd.yb, "money", "이 해").slice(0, 1).forEach(function (t) { job.push(t); });

  const health = [];
  health.push("몸은 " + EL_CARE[BRANCH_EL[sd.yb]] + " 쪽이 예민해질 수 있습니다.");
  const hHit = sd.links.natalRels.filter(function (x) { return x.pos === "일지"; })[0];
  if (hHit) {
    const k = domKind(hHit.kinds);
    health.push("일지와 " + relPhrase(hHit.b, sd.yb, hHit.kinds) + " 관계라 " +
      (k === "충" ? "몸의 이상이 드러나거나 생활 리듬이 크게 바뀝니다. 검진을 미리 받아 두면 액땜이 됩니다." :
        k === "형" ? "큰 병보다 잔병·염증·근육 뭉침이 오래 끕니다. 스트레칭과 수면을 먼저 지키세요." :
          k === "해" ? "겉은 괜찮아 보여도 피로가 쌓입니다. 일정을 몰아 잡지 마세요." :
            k === "파" ? "관절이 결리거나 일정이 틀어지기 쉽습니다. 여유를 두세요." :
              "몸과 생활이 안정되는 해라 컨디션이 회복됩니다."));
  } else health.push("일지와 부딪히는 기운이 없어 큰 변화 없이 지나갑니다.");
  if (sd.links.samhyeong.length) health.push("세 기둥이 얽히는 형(三刑)이 완성되어 소화기·혈압·신경성 증상이 겹치기 쉬우니 무리한 일정을 피하세요.");
  health.push([6, 7, 8, 9].indexOf(f.us) >= 0 ? "기운이 갈무리되는 자리라 의욕보다 피로가 먼저 옵니다. 회복 시간을 일정에 먼저 넣으세요." : [0, 3, 4].indexOf(f.us) >= 0 ? "기운이 차오르는 자리라 몸이 가볍습니다." : "무난한 자리라 큰 무리만 피하면 됩니다.");
  flowSinNotes(c, sd.ys, sd.yb, "health", "이 해").slice(0, 1).forEach(function (t) { health.push(t); });

  const spouse = [];
  spouse.push("배우자 자리(일지 " + BRANCHES[c.day.branch] + ")는 " + (hHit ? relPhrase(hHit.b, sd.yb, hHit.kinds) + " 관계 — " +
    (domKind(hHit.kinds) === "충" ? "진로·거처를 두고 조율할 일이 커집니다. 결정은 하루 두고 다시 이야기하세요." :
      domKind(hHit.kinds) === "해" ? "사소한 말에 서운함이 쌓이기 쉽습니다. 고맙다는 말을 먼저 꺼내세요." :
        domKind(hHit.kinds) === "형" ? "생활 습관에서 부딪히니 지적보다 부탁으로 말하세요." :
          domKind(hHit.kinds) === "합" ? "부부가 한 팀처럼 안정됩니다. 함께 결정하면 일이 두 배로 풀립니다." : "잔잔하게 이어집니다.") : "다른 자리와 부딪히지 않아 잔잔합니다."));
  const yHas = tgInStem(c, sd.ys, sd.role.spouseTG), bHas = tgInBranch(c, sd.yb, sd.role.spouseTG);
  spouse.push((yHas || bHas) ? "올해는 배우자 이야기가 실제로 표면에 나옵니다 — " + (yHas && bHas ? "크게, 그리고 분명하게" : "조용하지만 꾸준히") + " 다뤄지니 미리 생각을 정리해 두세요." : "배우자 문제가 새로 크게 불거지지는 않습니다.");
  flowSinNotes(c, sd.ys, sd.yb, "spouse", "이 해").slice(0, 1).forEach(function (t) { spouse.push(t); });

  const child = [];
  if (c.hour) {
    const hr = sd.links.natalRels.filter(function (x) { return x.pos === "시지"; })[0];
    child.push("자녀 자리(시주)는 " + (hr ? relPhrase(hr.b, sd.yb, hr.kinds) + " 관계 — " +
      (domKind(hr.kinds) === "충" ? "자녀가 이사·유학·독립처럼 자리를 옮기는 일이 생깁니다." :
        domKind(hr.kinds) === "형" ? "자녀의 진로·직장 문제로 조율할 일이 생깁니다." :
          domKind(hr.kinds) === "해" ? "자녀 일에 신경 쓸 일이 조용히 늘어납니다." :
            domKind(hr.kinds) === "합" ? "자녀와 가까워지고 좋은 소식이 붙습니다." : "잔잔하게 흐릅니다.") : "직접 부딪히지 않아 자녀 문제는 잔잔합니다."));
  } else child.push("출생시각을 몰라 자녀 자리(시주)가 비어 있습니다. 자녀 문제는 생활·가정 자리(월지)와 대운으로 대신 봅니다.");
  child.push(tgInStem(c, sd.ys, sd.role.childTG) || tgInBranch(c, sd.yb, sd.role.childTG) ? "자녀의 일이 실제로 움직이는 해라 " + (sd.role.male ? "진로·직장·책임" : "진로·출산·양육") + " 이야기가 나옵니다." : "자녀 문제로 새로 크게 부딪힐 일은 적습니다.");
  flowSinNotes(c, sd.ys, sd.yb, "child", "이 해").slice(0, 1).forEach(function (t) { child.push(t); });

  const stage = S.year + "년 " + BRANCHES[sd.yb] + bJ(sd.yb, "eun") + " " + STEMS[c.day.stem] + " 기준 " + ssLine(f.us) + " " +
    ssAdvice(f.us).replace(/습니다\.$/, "는 해입니다.");

  return {
    sd: sd, head: (GRADE_KO_Y[f.grade] || "무난하게 흐르는 해"), stage: stage,
    lead: S.year + "년은 " + (f.score >= 2.4 ? "일과 돈이 함께 열리는 해입니다. 잡히는 기회는 미루지 말고 서류로 확정하세요." : f.score <= -1.4 ? "일이 더디고 지출이 많은 해입니다. 새로 벌이기보다 지키는 쪽에 무게를 두세요." : "무난하게 흐르는 해입니다. 큰 승부보다 한두 개 확실한 과제에 집중하면 남는 것이 있습니다.") +
      (gy ? " 또 " + gy.to + " 대운이 시작되는 앞뒤 1년이라 일·거처·인연의 틀이 한 번 정리되는 전환점입니다." : ""),
    gyoun: gy, blocks: { job: job, health: health, spouse: spouse, child: child }
  };
}

/* ---------------------------------------------------------------
   13-b. 일진(오늘의 운) — 오늘의 간지 vs 내 원국(일간·일지)
   --------------------------------------------------------------- */
const WD_KO = ["일", "월", "화", "수", "목", "금", "토"];
const YEAR_LUCK_COST = 100;          /* 내년 이후 세운 열람 단가(코인) */
function dayPillarAt(date) {
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
  const jdn = 2440588 + Math.round(Date.UTC(y, m - 1, d) / DAY);
  const gi = mod(jdn + 49, 60);
  return { gi: gi, stem: gi % 10, branch: gi % 12 };
}
/* 오늘 할 일 — 십성별로 '그래서 뭘 하면 되는지' */
const DAILY_TG_ADVICE = {
  "비견": "동료·거래처와 몫과 역할을 먼저 정해 두면 깔끔하게 끝나는 날입니다.",
  "겁재": "큰 결제·보증·충동구매는 하루만 미루세요. 새는 돈을 막는 것이 이득입니다.",
  "식신": "말·글·요리·강의처럼 내 재주를 꺼내 보이기 좋습니다.",
  "상관": "기획·영업·설득에 힘이 붙습니다. 다만 말이 앞서면 구설이 붙으니 한 번 더 다듬어 말하세요.",
  "편재": "뜻밖의 수입·거래 제안이 보이면 검증된 것만 붙잡으세요.",
  "정재": "계약·수금·정산·영수증처럼 꼼꼼한 돈 일을 끝내기 좋습니다.",
  "편관": "책임과 압박이 실린 날입니다. 무리한 승부보다 안전 여유를 먼저 확보하세요.",
  "정관": "직장·관공서·자격·계약처럼 공식 절차를 밀기 좋은 날입니다.",
  "편인": "공부·기획·정보 수집이 잘 풀립니다. 생각이 많아져 잠이 흐트러지지 않게 하세요.",
  "정인": "배움·문서·후원이 들어오는 날입니다. 윗사람·스승에게 물어볼 일이 있으면 오늘 하세요."
};
const DAILY_TG_CAUTION = {
  "비견": "몫을 두고 다툼이 생기기 쉬우니 계산과 약속을 글로 남기세요.",
  "겁재": "경쟁·지출·손실에 대비해 지갑을 단단히 하세요.",
  "상관": "말실수·구설·윗사람과의 마찰을 조심하세요.",
  "편관": "무리한 일정과 감정적인 대응을 피하세요.",
  "편인": "생각이 꼬리를 물어 잠과 식사를 놓치기 쉽습니다."
};
function dailyFortune(S, date) {
  const c = S && S.chart ? S.chart : null;
  if (!c) return null;
  const dt = (date instanceof Date) ? date : new Date();
  const p = dayPillarAt(dt);
  const d = buildDaeun(c);
  const di = currentDaeun(d, c.birth.y, dt.getFullYear());
  const du = di >= 0 ? d.list[di] : null;
  const f = evalFlow(c, p.stem, p.branch, "오늘 일진", du);
  const ds = c.day.stem, db = c.day.branch;
  const sTG = f.sTG, bTG = f.bTG;
  const tS = elTag(c, STEM_EL[p.stem]), tB = elTag(c, BRANCH_EL[p.branch]);
  const gz = STEMS[p.stem] + BRANCHES[p.branch];
  const gzKo = STEM_KO[p.stem] + BRANCH_KO[p.branch];
  const dateText = dt.getFullYear() + "-" + pad2(dt.getMonth() + 1) + "-" + pad2(dt.getDate());
  const dateKo = dateText + " (" + WD_KO[dt.getDay()] + ")";

  /* ── ① 오늘의 간지 vs 내 일간 ── */
  const s1 = [];
  s1.push(dateKo + " 오늘의 일진은 " + gz + "(" + gzKo + ")일입니다. 내 일간 " + STEMS[ds] + "(" + STEM_KO[ds] + "·" + EL_KO[STEM_EL[ds]] + ")을 기준으로, 오늘 천간 " + STEMS[p.stem] + "은 " + sTG + ", 지지 " + BRANCHES[p.branch] + "의 본기 " + STEMS[BRANCH_MAIN[p.branch]] + "는 " + bTG + "으로 들어옵니다.");
  s1.push("천간으로는 " + TG_PLAIN[sTG]);
  if (bTG !== sTG) s1.push("지지로는 " + TG_PLAIN[bTG]);

  /* ── ② 내 원국(일지·월지 등)과 맞물리는 자리 ── */
  const s2 = [];
  const dayRel = (f.rels || []).filter(function (r) { return r.pos === "일지"; })[0];
  if (dayRel && dayRel.kinds && dayRel.kinds.length) {
    s2.push("내 일지 " + BRANCHES[db] + "와 오늘 " + BRANCHES[p.branch] + bJ(p.branch, "eun") + " " + dayRel.kinds.map(function (k) { return REL_PLAIN[k] || k; }).join("·") + " — " + PALACE_LIFE["일지"] + " 자리가 그대로 반응합니다.");
  } else {
    s2.push("내 일지 " + BRANCHES[db] + "와 오늘 " + BRANCHES[p.branch] + "는 직접 부딪히지 않아, 몸과 생활 리듬은 크게 흔들리지 않는 날입니다.");
  }
  const relTags = (f.tags || []).filter(function (t) { return t.e; });
  relTags.slice(0, 5).forEach(function (t) { s2.push(t.t + " — " + t.e); });
  if (!relTags.length) s2.push("원국의 다른 자리(년·월·시)와도 특별한 합·충이 걸리지 않아 담담하게 흐릅니다.");

  /* ── ③ 오늘의 기운 — 용신·희신·기신 ── */
  const s3 = [];
  const elName = function (el) { return EL_HANJA[el] + EL_KO[el]; };
  const tagPlain = { "용신": "가장 필요한 기운", "희신": "나를 돕는 기운", "기신": "일을 막는 기운", "구신": "기신을 거드는 기운", "한신": "무난한 기운" };
  s3.push("오늘 천간 " + STEMS[p.stem] + "은 " + elName(STEM_EL[p.stem]) + " 기운으로 내게 " + tS.t + "(" + (tagPlain[tS.t] || "무난한 기운") + ")입니다. 지지 " + BRANCHES[p.branch] + "은 " + elName(BRANCH_EL[p.branch]) + " 기운으로 " + tB.t + "(" + (tagPlain[tB.t] || "무난한 기운") + ")입니다.");
  s3.push("내 용신은 " + elName(c.yong.yong) + (c.yong.hui !== c.yong.yong ? ", 희신은 " + elName(c.yong.hui) : "") + ", 기신은 " + elName(c.yong.gi) + "입니다. " +
    (tS.good || tB.good ? "오늘은 내게 필요한 기운이 들어오는 날이라, 미뤄 둔 일을 꺼내기에 좋습니다." : (tS.v < 0 || tB.v < 0 ? "오늘은 기운이 내 편이 아니니 새로 벌이기보다 확인·정리에 힘을 쓰세요." : "오늘 기운은 내 편도 적도 아니어서 평소 흐름대로 움직이면 됩니다.")));

  /* ── ④ 12운성 — 오늘의 자리 ── */
  const s4 = ["일간 " + STEMS[ds] + "이 오늘 지지 " + BRANCHES[p.branch] + "에서 " + SS_NAMES[f.us] + "(" + SS_HANJA[f.us] + ") 자리에 놓입니다. " + ssWhy(f.us) + " " + ssAdvice(f.us)];

  /* ──⑤ 조언 · 주의 ── */
  const advice = [], caution = [];
  const pushU = function (arr, v) { if (v && arr.indexOf(v) < 0) arr.push(v); };
  pushU(advice, DAILY_TG_ADVICE[sTG]);
  if (bTG !== sTG) pushU(advice, DAILY_TG_ADVICE[bTG]);
  (f.tags || []).filter(function (t) { return t.good === true && t.e; }).slice(0, 2).forEach(function (t) { pushU(advice, t.t + " — " + t.e); });
  if (tS.good) pushU(advice, "오늘 천간이 " + tS.t + "이라, 중요한 결정을 미루지 말고 오늘 안에 매듭지으세요.");
  if (CHEONEUL[ds].indexOf(p.branch) >= 0) pushU(advice, "천을귀인이 오는 날입니다. 도움을 청할 사람에게 먼저 연락해 보세요.");

  pushU(caution, DAILY_TG_CAUTION[sTG]);
  if (bTG !== sTG) pushU(caution, DAILY_TG_CAUTION[bTG]);
  (f.tags || []).filter(function (t) { return t.good === false && t.e; }).slice(0, 2).forEach(function (t) { pushU(caution, t.t + " — " + t.e); });
  pushU(caution, "몸은 " + EL_CARE[BRANCH_EL[p.branch]] + " 쪽을 살피세요.");
  if (f.grade === "주의") pushU(caution, "오늘은 서두르면 일이 꼬이는 날입니다. 계약·이동·큰 지출은 하루만 늦춰도 좋습니다.");

  const summary = f.grade === "최적기" ? "오늘은 밀어붙여도 되는 날 — 잡히는 기회는 오늘 안에 서류와 말로 남기세요."
    : f.grade === "귀인" ? "오늘은 귀인의 도움을 받는 날 — 사람에게 먼저 연락하고 도움을 청해 보세요."
      : f.grade === "주의" ? "오늘은 속도를 늦출 날 — 새로 벌이기보다 확인·정리에 힘을 쓰세요."
        : "오늘은 무난하게 흐르는 날 — 큰 승부보다 한두 가지 확실한 일에 집중하세요.";

  const DAY_GRADE = { "최적기": "좋은 날", "무난": "무난한 날", "주의": "주의할 날", "귀인": "귀인의 날" };
  return {
    date: dateText, dateKo: dateKo, gz: gz, gzKo: gzKo, gzText: gz + "(" + gzKo + ")",
    sTG: sTG, bTG: bTG, us: f.us, usName: SS_NAMES[f.us], usHanja: SS_HANJA[f.us],
    grade: f.grade, tone: f.tone, score: f.score, daeun: du ? du.gz : "",
    headline: dateKo + " · " + gzKo + "일 · " + (DAY_GRADE[f.grade] || "무난한 날"),
    sections: [{ h: "① 오늘의 간지와 나", ps: s1 }, { h: "② 내 원국과 맞물리는 자리", ps: s2 }, { h: "③ 오늘의 기운 — 용신·기신", ps: s3 }, { h: "④ 12운성 — 오늘의 자리", ps: s4 }],
    advice: advice, caution: caution, summary: summary
  };
}

/* 세운 연도 탭 — 이 탭만 세운을 다시 계산한다 */
/* 연도 열람 — 올해는 무료, 내년 이후는 1년 100코인(공원에서 결제) */
function yearOpen(y) {
  const cur = (STATE.S && STATE.S.now) ? STATE.S.now : realYear();
  const yy = parseInt(y, 10);
  if (!(yy > cur)) return true;
  if (typeof SAJU_API !== "undefined" && SAJU_API && typeof SAJU_API.yearUnlocked === "function") {
    try { return !!SAJU_API.yearUnlocked(yy); } catch (e) { return false; }
  }
  return true;
}
function yearTabs(S) {
  return '<div class="year-tabs" role="group" aria-label="세운 연도 선택">' +
    SEUN_YEARS.map(function (y) {
      const open = yearOpen(y);
      return '<button type="button" class="year-tab' + (y === S.year ? " active" : "") + (open ? "" : " locked") +
        '" data-year="' + y + '" data-locked="' + (open ? "0" : "1") + '"' +
        (open ? "" : ' title="' + y + '년 내년 운세 보기 (🪙 ' + YEAR_LUCK_COST + '코인)"') +
        ' aria-pressed="' +
        (y === S.year ? "true" : "false") + '">' + y + (y === S.now ? '<span class="yt-now">올해</span>' : "") +
        (open ? "" : '<span class="yt-lock">🪙 ' + YEAR_LUCK_COST + '</span>') + "</button>";
    }).join("") + "</div>";
}

function renderSeun(S) {
  const p = plainSeun(S);
  const sd = p.sd, f = sd.flow;  const dom = function (cls, icon, title, sub, arr) {
    return '<div class="dom ' + cls + '"><div class="dom-h"><span class="dom-ico">' + icon + "</span> " + esc(title) +
      '<span class="dom-sub">' + esc(sub) + "</span></div>" +
      arr.map(function (x) { return '<p class="dom-p">' + esc(x) + "</p>"; }).join("") + "</div>";
  };
  const five = seunFiveYear(S.chart, S.year, S.daeun);
  const trows = five.map(function (r) {
    /* 올해가 아니고 아직 열지 않은 해는 키워드·흐름을 가린다 (내년 이후 100코인) */
    const lock = r.year !== S.year && !yearOpen(r.year);
    const cell = function (v) { return '<td>' + (lock ? '🔒' : esc(v)) + "</td>"; };
    return "<tr" + (r.year === S.year ? ' class="cur"' : "") + "><th>" + r.year + (r.gyoun ? ' <span class="gy">교운</span>' : "") + "</th>" +
      '<td class="c">' + r.gz + ' <span class="dim">' + r.age + "세</span></td>" +
      "<td>" + esc(r.daeun) + "</td>" +
      cell(r.keys.job) + cell(r.keys.health) + cell(r.keys.spouse) + cell(r.keys.child) +
      (lock ? '<td class="c">🔒</td>' : '<td class="c">' + esc(r.grade) + "</td>") + "</tr>";
  }).join("");

  return '<section class="panel panel-flow" id="secSeun" data-sec="seun">' +
    '<h2 class="sec-h">' + S.year + "년 세운 종합 <span class=\"sec-sub\">" + sd.gz + "년 · 세는나이 " + sd.age + "세" + (sd.daeun ? " · 대운 " + sd.daeun.gz : "") + " · " + esc(p.head) + "</span>" + yearTabs(S) + "</h2>" +
    '<p class="year-note no-print">연도를 바꾸면 이 아래 <b>세운 종합·세운 월별</b>만 다시 계산됩니다. 위 원국·진로·만세력·대운 해석은 연도와 무관합니다.</p>' +
    (SEUN_YEARS.some(function (y) { return y > (S.now || realYear()) && !yearOpen(y); })
      ? '<p class="year-lock-note no-print">🔒 올해 세운은 그대로 보이고, <b>내년 이후 운세는 연도마다 🪙 ' + YEAR_LUCK_COST + '코인</b>으로 열립니다.</p>' : "") +
    (p.gyoun ? '<div class="gyoun-banner"><b>⏳ 교운기 — 10년 대운이 바뀌는 큰 전환점</b><br>' + esc(p.gyoun.label) + "</div>" : "") +
    '<p class="lead">' + esc(p.lead) + "</p>" +
    '<p class="synth-p seun-stage">' + esc(p.stage) + "</p>" +
    '<div class="dom-grid">' +
    dom("dom-job", "💼", "직업 · 재물", "이 해의 일과 돈", p.blocks.job) +
    dom("dom-health", "🩺", "신상 · 건강", "몸과 생활 리듬", p.blocks.health) +
    dom("dom-spouse", "💍", "배우자", "배우자 자리 · 인연", p.blocks.spouse) +
    dom("dom-child", "🌱", "자식", c_hourLabel(S), p.blocks.child) +
    "</div>" +
    '<h3 class="sub-h">📅 향후 5년(' + S.year + "~" + (S.year + 4) + ") 핵심 흐름</h3>" +
    '<div class="seun5-wrap"><table class="seun5"><thead><tr><th>연도</th><th>세운</th><th>대운</th><th>일·돈</th><th>몸</th><th>배우자</th><th>자녀</th><th>흐름</th></tr></thead><tbody>' +
    trows + "</tbody></table></div>" +
    '<div class="gloss"><b>표 읽는 법</b> — ' + (sd.role.male ? "재성=배우자·재물, 관살=직업·자식" : "관살=배우자·직업, 식상=자식") +
    " 기준으로 본 연도별 핵심 단어입니다. <b>교운</b>은 10년 대운이 바뀌는 해입니다. 이 해의 명리 원문·합충·개고 정밀 해설은 🔬 전문분석에 있습니다.</div>" +
    "</section>";
}
function c_hourLabel(S) {
  const c = S.chart;
  return c.hour ? "시주 " + STEMS[c.hour.stem] + BRANCHES[c.hour.branch] : "시주 미상 · 월지 대체";
}

/* ---------- 16-h. 13개월 ---------- */
function monthPlain(S, m) {
  const c = S.chart;
  const wRel = (m.rels || []).filter(function (r) { return r.pos === "월지" && r.kinds.length; })[0];
  const work = TG_PLAIN[m.sTG] + " 이 달의 바탕 기운은 " + BRANCHES[m.branch] + "(" + EL_KO[BRANCH_EL[m.branch]] + ")으로 " + TG_BASE[m.bTG].replace("의 바탕", "") + " 쪽입니다." +
    (wRel ? " 직장·사업 자리(월지)는 " + BRANCHES[chRelBi(wRel)] + chBrPa(chRelBi(wRel), "gwa") + " " + wRel.kinds.map(plainRel).join("·") + " — " + palaceEffect("월지", domKind(wRel.kinds)) + "." : "");
  const dayRel = m.rels.filter(function (r) { return r.pos === "일지" && r.kinds.length; })[0];
  const care = "몸은 " + EL_CARE[BRANCH_EL[m.branch]] + " 쪽을 살피세요." +
    (dayRel ? " 일지(몸·배우자 자리)와 " + dayRel.kinds.map(plainRel).join("·") + " — " + palaceEffect("일지", domKind(dayRel.kinds)) + "." : "");
  /* 태그 목록 대신 ‘어느 자리가 어떻게 얽혀 무엇이 생기는지’를 쓴다 */
  const relBad = (m.rels || []).filter(function (r) {
    return r.kinds.some(function (k) { return k === "충" || k === "형" || k === "해" || k === "파" || k === "자형"; });
  }).sort(function (a, b) { const o = { "월지": 0, "일지": 1, "시지": 2, "년지": 3 }; return (o[a.pos] === undefined ? 9 : o[a.pos]) - (o[b.pos] === undefined ? 9 : o[b.pos]); });
  const parts = relBad.slice(0, 2).map(function (r) {
    return (PALACE_LIFE[r.pos] || r.pos) + " 자리 " + BRANCHES[chRelBi(r)] + chBrPa(chRelBi(r), "gwa") + " " + r.kinds.map(plainRel).join("·") + " — " + palaceEffect(r.pos, domKind(r.kinds));
  });
  if (!parts.length) {
    m.tags.filter(function (t) { return t.good === false && plainTagText(t.t); }).slice(0, 3).forEach(function (t) { parts.push(plainTagText(t.t)); });
  }
  const warn = parts.length
    ? parts.join(", ") + " — 서류·약속을 두 번 확인하고 큰 결제는 미루세요."
    : "크게 부딪히는 기운이 없어 무리만 피하면 무난합니다.";
  const deal = m.deal || dealScore(c, m.flow);
  const contract = deal.grade === "성사"
    ? "성사 쪽 — " + (deal.why.length ? deal.why.slice(0, 2).join("·") + "이 받쳐 줍니다." : "합과 관성이 받쳐 줍니다.")
    : deal.grade === "무난" ? "무난 — 서명은 되지만 특약·해지 조항을 확인하세요."
      : "피하는 편 — 합·재관의 성사력이 약해 서류가 남지 않으니 다음 성사 달로 미루세요.";
  /* 十二運星 — 이 달 기운의 단계와 그 쓰임 */
  const stage = "이 달의 단계는 " + SS_NAMES[m.us] + " — " + ssWhy(m.us) + " " +
    (SS_TONE[m.us] === "갈무리" ? "벌이기보다 정리하는 달이에요." : (m.us === 0 || m.us === 2 || m.us === 3 || m.us === 4) ? "새 일을 열기 좋은 달이에요." : "시작하되 무리하지 않는 게 좋은 달이에요.");
  /* 그 달에 걸린 대표 신살을 일·돈 / 몸 / 주의에 바로 잇는다 */
  const sinJob = flowSinNotes(c, m.stem, m.branch, "job", "이 달")[0] || flowSinNotes(c, m.stem, m.branch, "money", "이 달")[0] || "";
  const sinHealth = flowSinNotes(c, m.stem, m.branch, "health", "이 달")[0] || "";
  /* 배우자·자녀 자리에 걸린 신살은 따로 한 줄로 — 육친별 결과로 읽히게 */
  const sinKin = [flowSinNotes(c, m.stem, m.branch, "spouse", "이 달")[0], flowSinNotes(c, m.stem, m.branch, "child", "이 달")[0]]
    .filter(Boolean).join(" ");
  return {
    work: work + (sinJob ? " " + sinJob : ""),
    care: care + (sinHealth ? " " + sinHealth : ""),
    warn: warn,
    kin: sinKin, stage: stage, contract: contract
  };
}
function plainTagText(t) {
  const map = [
    [/개고|開庫/, "창고가 열림(밀린 돈·서류가 풀림)"],
    [/입묘|入墓/, "기운이 안으로 갈무리됨"],
    [/입고|入庫/, "기운이 갇힘"],
    [/土氣/, "흙 기운이 답답하게 막힘"],
    [/伏吟/, "같은 기운이 겹침"],
    [/해공|解空/, "비었던 자리가 풀림"],
    [/공망/, "공망 — 그 자리가 비어 힘이 붙지 않음"],
    [/천을귀인|귀인/, "귀인의 도움"],
    [/문창|학당/, "공부·표현의 재능"],
    [/역마/, "이동·변화"],
    [/도화/, "인기·인연"],
    [/화개/, "혼자만의 자리"],
    [/양인|괴강|백호/, "센 기세"],
    [/현침/, "날카로운 섬세함"],
    [/원진|귀문/, "서먹함·예민함"],
    [/기신/, "막는 기운"],
    [/구신/, "방해를 키우는 기운"],
    [/용신|희신/, "도움이 되는 기운"],
    [/충/, "부딪힘"],
    [/형/, "얽힘"],
    [/해/, "은근한 방해"],
    [/파/, "깨짐"],
    [/합/, "묶임"],
    [/장생|제왕|건록/, "기운이 차오름"],
    [/묘|절|사|병|쇠/, "기운이 갈무리됨"]
  ];
  for (let i = 0; i < map.length; i++) if (map[i][0].test(t)) return map[i][1];
  return "";
}
function getMemo(S, id) { return S.store.getItem(S.key + ":memo:" + id) || ""; }
function getStatus(S, id) { return S.store.getItem(S.key + ":status:" + id) || ""; }
function setMemo(S, id, v) { if (v && v.trim() !== "") S.store.setItem(S.key + ":memo:" + id, v); else S.store.removeItem(S.key + ":memo:" + id); }
function setStatus(S, id, v) { if (v) S.store.setItem(S.key + ":status:" + id, v); else S.store.removeItem(S.key + ":status:" + id); }

function monthCard(S, m) {
  const badge = m.tone === "good" ? "b-good" : m.tone === "warn" ? "b-warn" : m.tone === "gwiin" ? "b-gwiin" : "b-neutral";
  const curStatus = getStatus(S, m.id), curMemo = getMemo(S, m.id);
  const pp = monthPlain(S, m);
  const stText = curStatus ? '<div class="print-only" style="font-size:8pt;color:#444">상태: ' + esc(curStatus) + "</div>" : "";
  const memoText = curMemo ? '<div class="print-only memo-print"><b>메모</b> ' + esc(curMemo) + "</div>" : "";

  return '<article class="mcard tone-' + m.tone + '" data-month="' + m.id + '">' +
    '<div class="mhead"><div>' +
    '<div class="mtitle-row"><span class="mmonth">' + m.ym + '</span><span class="mganji">' + m.gz + "월</span></div>" +
    '<div class="mterm" title="' + esc(m.termTitle) + '">' + esc(m.termText) + "</div>" +
    '</div><span class="mbadge ' + badge + '" title="' + esc(m.grade) + '">' + esc(GRADE_KO[m.grade] || m.grade) + "</span></div>" +
    '<div class="mbody">' +
    '<div class="mrow"><span class="mlabel">기운</span><span>' + esc(pp.stage) + "</span></div>" +
    '<div class="mrow"><span class="mlabel">일·돈</span><span>' + esc(pp.work) + "</span></div>" +
    '<div class="mrow"><span class="mlabel">몸·건강</span><span>' + esc(pp.care) + "</span></div>" +
    '<div class="mrow"><span class="mlabel">주의</span><span>' + esc(pp.warn) + "</span></div>" +
    (pp.kin ? '<div class="mrow"><span class="mlabel">인연·자녀</span><span>' + esc(pp.kin) + "</span></div>" : "") +
    '<div class="mrow"><span class="mlabel">계약·서류</span><span>' + esc(pp.contract || "") + "</span></div>" +
    "</div>" +
    '<div class="mfoot">' +
    '<div class="status-row no-print">' +
    ["관심", "일정있음", "완료"].map(function (o) {
      return '<button type="button" class="st-btn' + (curStatus === o ? " on" : "") + '" data-id="' + m.id + '" data-opt="' + o + '">' + o + "</button>";
    }).join("") +
    "</div>" + stText + memoText +
    '<textarea class="memo-input" rows="1" data-id="' + m.id + '" placeholder="이달의 계획·미팅·건강 메모 (이 브라우저에만 저장)">' + esc(curMemo) + "</textarea>" +
    '<div class="memo-saved no-print" id="saved_' + m.id + '"></div>' +
    "</div></article>";
}

function renderMonths(S) {
  const list = S.months.filter(function (m) {
    if (STATE.filter === "all") return true;
    if (STATE.filter === "memo") return (getMemo(S, m.id) || "").trim().length > 0 || getStatus(S, m.id) !== "";
    return m.tone === STATE.filter;
  });
  return list.length
    ? list.map(function (m) { return monthCard(S, m); }).join("")
    : '<div class="empty-card">조건에 맞는 달이 없습니다. 다른 필터를 골라 보세요.</div>';
}

function renderToolbar(S) {
  const defs = [["all", "전체"], ["good", "좋은 달"], ["gwiin", "귀인의 달"], ["warn", "주의할 달"], ["memo", "메모 있음"]];
  return '<div class="toolbar no-print"><nav class="filters" id="filters">' +
    defs.map(function (d) {
      return '<button type="button" class="filter-btn' + (STATE.filter === d[0] ? " active" : "") + '" data-f="' + d[0] + '">' + d[1] + "</button>";
    }).join("") +
    '</nav><button type="button" class="btn seal" id="btnPrint2">🖨️ 인쇄 / PDF</button></div>';
}

function renderMonthsSection(S) {
  return '<section class="panel panel-flow" id="secMonths" data-sec="months" style="padding-bottom:6px">' +
    '<h2 class="sec-h">세운 월별 (13개월) <span class="sec-sub">' + S.year + ".01 ~ " + (S.year + 1) + ".01 · 달마다 일·돈, 몸·건강, 주의점을 쉬운 말로</span></h2>" +
    '<p class="lead">달마다 바뀌는 기운을 보고 미리 일정을 잡아 두세요. 상태 버튼과 메모는 이 브라우저에만 저장됩니다.</p>' +
    renderToolbar(S) +
    '<div class="grid" id="months">' + renderMonths(S) + "</div>" +
    "</section>";
}

function renderNote(S) {
  return '<div class="note">' +
    "<b>계산 기준</b> · 年柱는 입춘(태양 황경 315°) 절입, 月柱는 12절기 절입(30° 간격)과 五虎遁, 日柱는 율리우스일 기준 60갑자, 時柱는 2시간 단위와 五鼠遁으로 계산합니다. " +
    "大運은 年干 陰陽 × 性別로 順逆을 정하고, 節入까지의 일수를 3으로 나누어(3일=1년) 대운수를 구합니다. " +
    "格局은 月令 藏干의 透干을 本氣→中氣→餘氣 순으로 살펴 세우고, 用神은 抑扶·調候·通關을 점수화해 종합합니다. " +
    "十二運星·空亡·神煞·開庫·入墓는 각 運마다 다시 계산합니다. " +
    "세운·월운의 판정은 합충형해를 궁성(년=집안·오랜 인연, 월=직장·사회, 일=몸·배우자, 시=자녀·말년)별 결과로 번역하고, " +
    "三合·三刑이 세 글자로 완성되는지와 대운과의 합충, 財生官·官印相生 같은 생극 사슬을 함께 반영해 계산합니다. " +
    "계약·서류는 흐름 점수와 따로 ‘성사력’을 계산해 월별 카드와 상담에 나눠 보여 줍니다. " +
    "<b>세운 종합</b> · 선택한 해의 천간·지지 십성과 월주·일지·시지·대운의 합충형해·개고입묘를 계산해 직업·재물 / 신상·건강 / 배우자 / 자식 네 영역으로 나누고, 대운이 바뀌는 해는 교운기로 표시하며 향후 5년 요약을 함께 보여 줍니다. 연도는 세운 종합 머리의 탭(2026~2030)에서 고르며, 바꿔도 원국·진로·만세력·대운 해석은 그대로입니다. " +
    "절입 시각은 천문 근사식(태양 겉보기 황경)이라 수 분의 오차가 있을 수 있습니다. " +
    "<b>화면</b> · 위쪽 <b>🔬 전문분석</b> 버튼을 누르면 격국·용신·신살·개고·대운 정밀 해설이 모두 펼쳐지고, <b>📖 용어 사전</b> 버튼은 팝업으로 열립니다. " +
    "<b>인쇄</b> · 🖨️ 인쇄/PDF를 누르면 입력 폼·버튼·메모 입력칸은 숨고 A4로 인쇄됩니다. 전문분석을 펼친 상태면 그 내용까지 함께 인쇄됩니다. " +
    "메모와 상태는 이 브라우저(localStorage)에만 저장됩니다. 참고용 命理 해석입니다." +
    "</div>";
}

/* ---------- 16-i. 전문분석 (기본 접힘) ---------- */
function renderGyeok(S) {
  const c = S.chart, g = c.gyeok;
  return '<section class="panel">' +
    '<h2 class="sec-h">① 格局 (子平眞詮) <span class="sec-sub">月令 藏干 透干 審査 · 相神·救神·成敗</span></h2>' +
    '<div class="gyeok-name">' + esc(g.name) + '<span class="dim"> · 月令 ' + BRANCHES[c.month.branch] + " · " + esc(g.tg) + " 司令</span></div>" +
    g.lines.map(function (l) { return '<div class="para">' + esc(l) + "</div>"; }).join("") +
    '<table class="tbl" style="margin-top:8px"><tbody>' +
    "<tr><th>相神</th><td>" + esc(g.sang) + "</td></tr>" +
    "<tr><th>救神</th><td>" + esc(g.gu) + "</td></tr>" +
    "<tr><th>忌神</th><td>" + esc(g.gi) + "</td></tr>" +
    "<tr><th>成敗</th><td><b>" + esc(g.verdict) + "</b></td></tr>" +
    "</tbody></table>" +
    '<div class="gloss"><b>격 보는 법</b> — 格局(사주의 골격) · 相神(격을 살리는 협력 기운) · 救神(막힌 것을 풀어주는 기운) · 忌神(격을 깨는 기운) · 成格(제대로 섬)·敗格(어긋나 힘을 못 씀)</div>' +
    "</section>";
}

function renderYong(S) {
  const c = S.chart, y = c.yong;
  const row = function (k, el, t) {
    if (el === null || el === undefined) return '<tr><th>' + k + '</th><td class="dim">해당 없음 — ' + esc(t) + "</td></tr>";
    return "<tr><th>" + k + '</th><td><b class="el-h" style="color:var(' + EL_VAR[el] + ')">' + EL_HANJA[el] + " " + EL_KO[el] + "</b> · " + esc(t) + "</td></tr>";
  };
  const scoreRows = [0, 1, 2, 3, 4].map(function (i) {
    return '<span class="chip ' + (i === y.yong ? "good" : i === y.gi ? "bad" : "") + '">' + EL_HANJA[i] + " " + y.score[i].toFixed(1) + "</span>";
  }).join("");
  return '<section class="panel">' +
    '<h2 class="sec-h">② 用神 · 喜神 · 忌神 · 仇神 · 閑神 (適天髓·窮通寶鑑) <span class="sec-sub">抑扶 + 調候 + 通關</span></h2>' +
    '<table class="tbl"><tbody>' +
    row("抑扶用神", y.ukgbu, y.ukBuWhy) +
    row("調候用神", y.johu, y.johuWhy) +
    row("通關用神", y.tongGwan, y.tongWhy || "剋泄이 한쪽으로 치우치지 않아 通關이 급하지 않음") +
    row("用神", y.yong, y.why[y.yong] || "종합 균형점") +
    row("喜神", y.hui, "用神을 도와 氣를 이어주는 오행") +
    row("忌神", y.gi, y.why[y.gi] || "原局에서 이미 과하거나 用神을 剋하는 오행") +
    row("仇神", y.gu, "忌神을 生助하여 用神을 妨害") +
    row("閑神", y.han, "吉凶이 반반 — 運에서 만나면 得失이 함께 옴") +
    row("實践 補完", y.boWan, y.boWanWhy) +
    "</tbody></table>" +
    '<div class="gloss"><b>이름 쉬운 말로</b> — 用神(내게 꼭 필요한 핵심 기운) · 喜神(그를 돕는 기운) · 忌神(일을 막는 기운) · 仇神(기신을 도와 방해를 키움) · 閑神(좋지도 나쁘지도 않은 기운) · 抑扶(모자란 기운 보충·넘치는 기운 억제) · 調候(계절의 춥고 더움 보정) · 通關(부딪히는 두 기운을 이어줌)</div>' +
    '<div class="dim" style="font-size:11px;margin-top:8px">抑扶 기준 오행별 필요도 — ' + scoreRows + "</div>" +
    (y.johu !== null && y.johu !== y.yong
      ? '<div class="para" style="margin-top:8px">※ 抑扶用神 <b>' + EL_HANJA[y.yong] + EL_KO[y.yong] + "</b>와 調候用神 <b>" + EL_HANJA[y.johu] + EL_KO[y.johu] + "</b>가 다릅니다. " +
      (y.johuUrgent ? "이 사주는 月令이 " + (COLD.indexOf(c.month.branch) >= 0 ? "寒燥" : "燥熱") + "하여 調候가 急하므로, " + EL_HANJA[y.johu] + " 기운을 少許 채우되 " + EL_HANJA[y.yong] + "·" + EL_HANJA[y.hui] + "의 生扶를 함께 가져가는 것이 정법입니다." : "") +
      "</div>"
      : "") +
    "</section>";
}

function renderMulsang(S) {
  const c = S.chart, m = mulsangText(c);
  return '<section class="panel">' +
    '<h2 class="sec-h">③ 物象論 <span class="sec-sub">日柱 60甲子 · 月令 · 五行 偏重</span></h2>' +
    '<div class="mulsang-img">' + esc(m.img) + "</div>" +
    m.lines.map(function (l) { return '<div class="para">' + esc(l) + "</div>"; }).join("") +
    "</section>";
}

function renderRelations(S) {
  const c = S.chart;
  const rels = c.relations;
  let relHtml;
  if (rels.length) {
    relHtml = '<ul class="rel-list">' + rels.map(function (r) {
      const kinds = r.kinds.map(function (k) {
        return '<span class="chip ' + (k === "합" || k === "반합" || k.indexOf("삼합") === 0 ? "good" : k === "천간합" ? "" : "bad") + '">' + esc(KIND_KO[k] || k) + "</span>";
      }).join(" ");
      const where = r.b ? r.a + " " + r.sa + " ↔ " + r.b + " " + r.sb : r.a + " " + r.sa;
      return '<li><span class="rel-dot"></span><span>' + where + " — " + kinds + "</span></li>";
    }).join("") + "</ul>";
  } else {
    relHtml = '<div class="meta-line">原局 안에 沖·刑·合·害가 두드러지지 않습니다. 흐름이 비교적 평탄합니다.</div>';
  }

  const gm = c.gongmang;
  const gmHits = c.natal.filter(function (n) { return n.kongDay || n.kongYear; });
  const gmText = gmHits.length
    ? gmHits.map(function (n) {
      const rl = [];
      c.natal.forEach(function (o) {
        if (o.pos === n.pos) return;
        const r = relations(o.b, n.b);
        if (r.indexOf("충") >= 0) rl.push(o.pos + " " + BRANCHES[o.b] + " 沖");
        if (r.indexOf("합") >= 0) rl.push(o.pos + " " + BRANCHES[o.b] + " 合");
      });
      return n.pos + " " + BRANCHES[n.b] + (n.kongDay ? "(日空)" : "") + (n.kongYear ? "(年空)" : "") + (rl.length ? " — " + rl.join("·") + "으로 解空" : " — 空亡 그대로");
    }).join(" · ")
    : "原局 地支에 空亡이 앉지 않았습니다.";

  return '<section class="panel">' +
    '<h2 class="sec-h">④ 空亡 · 解空 · 原局 合·沖·刑·破·害 <span class="sec-sub">비어 있는 자리와 원국의 관계</span></h2>' +
    '<table class="tbl"><tbody>' +
    "<tr><th>日柱 旬空</th><td><b>" + gm.dayXun + "旬</b> → " + gm.day.map(function (b) { return BRANCHES[b]; }).join("") + " 空</td></tr>" +
    "<tr><th>年柱 旬空</th><td><b>" + gm.yearXun + "旬</b> → " + gm.year.map(function (b) { return BRANCHES[b]; }).join("") + " 空</td></tr>" +
    "<tr><th>空亡 所在</th><td>" + esc(gmText) + "</td></tr>" +
    "</tbody></table>" +
    '<div style="margin-top:10px">' + relHtml + "</div>" +
    '<div class="gloss"><b>관계 쉬운 말로</b> — 沖(정면 충돌·변화) · 合(서로 묶임) · 刑(얽혀 마찰) · 害(은근한 방해) · 破(깨짐) · 空亡(기운이 비어 있는 자리) · 解空(충·합으로 그 자리가 풀림)</div>' +
    "</section>";
}

function renderSinsal(S) {
  const c = S.chart;
  const uniqNames = [];
  c.sinsal.list.forEach(function (x) { if (uniqNames.indexOf(x.name) < 0) uniqNames.push(x.name); });
  const isGoodName = function (n) { return c.sinsal.list.some(function (x) { return x.name === n && x.good; }); };
  const nGood = uniqNames.filter(isGoodName).length;
  const detail = c.sinsal.list.map(function (x) {
    return '<li><span class="rel-dot"></span><span><b>' + esc(x.name) + "</b> — " + esc(x.pos) + (x.bi !== null && x.bi !== undefined ? " " + BRANCHES[x.bi] : "") + "</span></li>";
  }).join("");
  return '<section class="panel">' +
    '<h2 class="sec-h">⑤ 神煞 14종 <span class="sec-sub">' + uniqNames.length + "종 · 吉 " + nGood + " · 凶 " + (uniqNames.length - nGood) + " · 천을·문창·학당·천덕·월덕·백호·괴강·양인·비인·현침·12신살·원진·귀문</span></h2>" +
    '<div class="para" style="margin-top:0">日干 ' + STEMS[c.day.stem] + "(" + EL_HANJA[STEM_EL[c.day.stem]] + ")의 天乙貴人은 " + CHEONEUL[c.day.stem].map(function (b) { return BRANCHES[b]; }).join("·") +
    " — 原局 " + (c.natal.filter(function (n) { return CHEONEUL[c.day.stem].indexOf(n.b) >= 0; }).map(function (n) { return n.pos + " " + BRANCHES[n.b]; }).join(", ") || "에 자리하지 않음") +
    ". 文昌貴人은 " + BRANCHES[WENCHANG[c.day.stem]] + ", 學堂貴人은 " + BRANCHES[XUETANG[STEM_EL[c.day.stem]]] + "입니다.</div>" +
    '<div class="chip-row" style="margin-top:0">' +
    uniqNames.map(function (n) { return '<span class="chip ' + (isGoodName(n) ? "gwiin" : "bad") + '" title="' + esc(glossOf(n)) + '">' + esc(n) + "</span>"; }).join("") +
    (c.sinsal.list.length ? "" : '<span class="chip">두드러진 神煞 없음</span>') +
    "</div>" +
    (detail ? '<ul class="rel-list" style="margin-top:10px">' + detail + "</ul>" : "") +
    '<div class="gloss"><b>대표 신살</b> — 천을귀인(어려울 때 돕는 귀인) · 문창귀인(글·공부의 재능) · 역마(이동·변화) · 도화(인기·인연) · 화개(혼자만의 자리) · 양인(강한 추진력) · 원진(서먹함) · 백호·괴강(급한 기세와 승부욕) · 현침(날카로운 섬세함)</div>' +
    "</section>";
}

function renderGrave(S) {
  const c = S.chart;
  const stored = c.natal.filter(function (n) { return WAREHOUSE[n.b]; });
  let h = '<section class="panel">' +
    '<h2 class="sec-h">⑥ 開庫 · 入墓 · 入庫 <span class="sec-sub">辰戌丑未 四庫 정밀 분석</span></h2>' +
    '<div class="para">四庫는 辰=水庫 · 戌=火庫 · 丑=金庫 · 未=木庫입니다. 庫는 沖·刑으로 열리고(開庫), 運이 墓支로 들어오면 入墓·入庫로 氣가 갈무리됩니다.</div>' +
    '<div class="gloss"><b>쉬운 말로</b> — 개고(충으로 닫힌 창고가 열려 발용함) · 입묘(기운이 창고에 갇혀 답답해짐) · 입고(오행 기운이 창고로 들어가 작용이 둔해짐) · 四庫(辰戌丑未 네 창고)</div>';
  h += '<table class="tbl"><tbody>';
  if (stored.length) {
    stored.forEach(function (n) {
      h += "<tr><th>" + n.pos + " " + BRANCHES[n.b] + "</th><td>" + WAREHOUSE[n.b].n + " — 藏干 " + holdsOf(n.b) + " · " +
        (n.kongDay || n.kongYear ? "空亡이 겹쳐 庫의 作用이 약해짐" : "庫가 原局에 자리함") + "</td></tr>";
    });
  } else {
    h += '<tr><th>四庫</th><td class="dim">原局에 四庫支가 없습니다.</td></tr>';
  }
  const myo = MYO_OF_EL[STEM_EL[c.day.stem]];
  h += "<tr><th>日干 墓地</th><td>" + STEMS[c.day.stem] + "(" + EL_KO[STEM_EL[c.day.stem]] + ")의 墓는 " + BRANCHES[myo] + " — 運에서 " + BRANCHES[myo] + chBrPa(myo, "i") + " 오면 入墓</td></tr>";
  h += "</tbody></table>";
  h += '<div class="dim" style="margin-top:8px">현재 大運·歲運의 開庫/入墓 작용은 아래 大運·歲運 해석과 13개월 카드에서 運마다 계산됩니다.</div>';
  h += "</section>";
  return h;
}

function renderDaeunDetail(S) {
  const c = S.chart, d = S.daeun;
  const i = S.daeunIndex;
  if (i < 0) return "";
  const x = d.list[i];
  const f = evalFlow(c, x.stem, x.branch, "大運 " + x.gz);
  const next = d.list[i + 1];
  const tags = f.tags.map(function (t) { return '<span class="chip ' + (t.good ? "good" : "bad") + '">' + esc(t.t) + "</span>"; }).join("");
  const graves = f.grave.length
    ? f.grave.map(function (g) { return '<li><span class="rel-dot"></span><span><b>[' + g.kind + "]</b> " + esc(g.text) + "</span></li>"; }).join("")
    : '<li><span class="rel-dot"></span><span>이 大運에서 開庫·入墓 작용이 두드러지지 않습니다.</span></li>';

  return '<section class="panel">' +
    '<h2 class="sec-h">⑦ 大運 10運 · 생극제화 정밀 <span class="sec-sub">' + x.gz + " · " + x.age + "–" + (x.age + 9) + "세 · " + x.year + "–" + (x.year + 9) + "</span></h2>" +
    renderDaeunStrip(S) +
    '<div class="para" style="margin-top:8px">年干 ' + STEMS[c.year.stem] + "(" + (d.yang ? "陽" : "陰") + ") · " + c.gender + " → <b>" + (d.forward ? "順行(순행)" : "逆行(역행)") + "</b>. " +
    d.refDir + " " + d.refTerm.n + " " + fmtDateTime(d.refTerm.ts) + " KST 까지 " + d.totalText + " → " + r2(d.days) + "일 ÷ 3 = <b>" + r2(d.days / 3) + "</b> → 대운수 <b>" + d.num + "</b>.</div>" +
    '<div class="du-head" style="margin-top:10px"><div class="du-gz">' + x.gz + '</div><div class="du-meta">' +
    "천간 <b>" + esc(x.tgS) + "</b> · 지지 <b>" + esc(x.tgB) + "</b> · 十二運星 <b>" + SS_NAMES[x.us] + "</b><br>" +
    '<span class="dim">' + S.now + "년 기준 세는나이 " + (S.now - c.birth.y + 1) + "세 · 만 " + (S.now - c.birth.y - 1) + "~" + (S.now - c.birth.y) + "세" +
    (next ? " · 다음 大運 " + next.gz + "(" + next.age + "세, " + next.year + "년)" : "") + "</span>" +
    "</div></div>" +
    '<div class="chip-row">' + tags + "</div>" +
    '<div class="para">' + esc(saengGeukText(c, x.stem, x.branch)) + "</div>" +
    '<div class="para" style="margin-top:8px">十年의 결은 ' + esc(TG_FLOW[x.tgS]) + "입니다. 지지 " + bnm(x.branch) + " " + esc(x.tgB) + " 기운이 바탕을 이루고, 十二運星은 " + SS_NAMES[x.us] + "입니다. " +
    (f.score >= 1 ? "用神·喜神이 힘을 받아 進取에 유리한 구간입니다." : f.score <= -1 ? "忌神·仇神이 무거워 守勢와 안전 확보가 필요한 구간입니다." : "吉凶이 반반이어서 得失이 함께 오는 구간입니다.") + "</div>" +
    '<ul class="rel-list" style="margin-top:8px">' + graves + "</ul>" +
    "</section>";
}

function renderSeunExpert(S) {
  const c = S.chart;
  const sd = seunDeep(c, S.year, S.daeun);
  const f = sd.flow;
  const tags = f.tags.map(function (t) {
    return '<span class="chip ' + (t.good === true ? "good" : t.good === false ? "bad" : "") + '">' + esc(t.t) + "</span>";
  }).join("");
  const dom = function (cls, title, arr) {
    return '<div class="dom ' + cls + '"><div class="dom-h">' + esc(title) + "</div>" +
      arr.map(function (p) { return '<p class="dom-p">' + esc(p) + "</p>"; }).join("") + "</div>";
  };
  return '<section class="panel panel-flow">' +
    '<h2 class="sec-h">⑧ ' + S.year + " 歲運 정밀 명리 해설 <span class=\"sec-sub\">" + sd.gz + "년 · " + f.sTG + "·" + f.bTG + " · " + f.usName + " · 세는나이 " + sd.age + "세" + (sd.daeun ? " · 大運 " + sd.daeun.gz : "") + "</span></h2>" +
    '<div class="chip-row" style="margin-top:0">' + tags + "</div>" +
    '<div class="gloss" style="margin-top:8px">' + esc(saengGeukText(c, sd.ys, sd.yb)) + "</div>" +
    '<div class="sub-h">세운 원문 풀이</div>' +
    yearSummary(c, S.year).lines.map(function (l) { return '<p class="para">' + esc(l) + "</p>"; }).join("") +
    '<div class="dom-grid">' +
    dom("dom-job", "직업 · 재물 정밀", sd.blocks.job) +
    dom("dom-health", "신상 · 건강 정밀", sd.blocks.health) +
    dom("dom-spouse", "배우자 정밀", sd.blocks.spouse) +
    dom("dom-child", "자식 정밀", sd.blocks.child) +
    "</div></section>";
}

function renderMonthsExpert(S) {
  const rows = S.months.map(function (m) {
    const rel = m.rels.filter(function (r) { return r.kinds.length; })
      .map(function (r) { return r.pos + " " + BRANCHES[r.bi] + " " + r.kinds.map(function (k) { return KIND_KO[k] || k; }).join("·"); }).join(" / ");
    const grav = m.grave.map(function (g) { return "[" + g.kind + "] " + g.text; }).join(" ");
    const tags = m.tags.map(function (t) { return t.t; }).join(", ");
    return "<tr><th>" + m.ym + "</th><td>" + m.gz + "<br><span class=\"dim\">" + esc(m.sTG) + "·" + esc(m.bTG) + " · " + m.usName + "</span></td>" +
      "<td>" + esc(m.grade) + '<br><span class="dim">' + esc(GRADE_KO[m.grade] || "") + "</span></td>" +
      "<td>" + esc(tags) + "</td><td>" + esc(rel || "—") + "</td><td>" + esc(grav || "—") + "</td></tr>";
  }).join("");
  return '<section class="panel panel-flow">' +
    '<h2 class="sec-h">⑨ 月運 13개월 정밀 <span class="sec-sub">십성 · 十二運星 · 神煞 · 合沖刑害 · 開庫入墓</span></h2>' +
    '<div class="seun5-wrap"><table class="seun5"><thead><tr><th>월</th><th>간지·십성</th><th>판정</th><th>神煞·태그</th><th>合沖刑害</th><th>開庫·入墓</th></tr></thead><tbody>' +
    rows + "</tbody></table></div></section>";
}

function renderExpert(S) {
  return '<div class="expert-wrap" id="expertPanel">' +
    '<div class="expert-title">' +
    '<h2>🔍 기타 정밀해석 <span class="sec-sub">자평진전 格局 · 적천수 用神 · 궁통보감 調候 · 神煞 · 開庫入墓 — 원문 용어를 그대로 둡니다</span></h2>' +
    '<p class="lead">위 요약과 종합정리의 근거가 되는 정통 명리 원문 해석입니다. 아래로 이어지는 만세력 → 대운 → 세운 → 월별 판정과 함께 보시면 흐름이 잡힙니다.</p>' +
    "</div>" +
    renderExpertHead(S) +
    renderGyeok(S) + renderYong(S) + renderMulsang(S) + renderRelations(S) +
    renderSinsal(S) + renderGrave(S) + renderDaeunDetail(S) + renderSeunExpertZone(S) +
    renderNote(S) + "</div>";
}

/* 세운 구역 — 연도를 바꾸면 이 두 묶음만 다시 그린다 */
function renderSeunZone(S) {
  return '<div id="seunZone">' + renderSeun(S) + renderMonthsSection(S) + "</div>";
}
function renderSeunExpertZone(S) {
  return '<div id="seunExpertZone">' + renderSeunExpertHead(S) + renderSeunExpert(S) + renderMonthsExpert(S) + "</div>";
}

function renderExpertHead(S) {
  const c = S.chart;
  return '<section class="panel">' +
    '<div class="summary-strip" style="border-top:0;padding-top:0">' +
    '<span class="sum-pill sum-plain">格局 ' + esc(c.gyeok.name) + "</span>" +
    '<span class="sum-pill ' + (c.strength.grade >= 3 ? "sum-good" : "sum-warn") + '">身 ' + esc(c.strength.label) + " " + c.strength.pct + "%</span>" +
    '<span class="sum-pill sum-good">用神 ' + EL_HANJA[c.yong.yong] + EL_KO[c.yong.yong] + "</span>" +
    '<span class="sum-pill sum-gwiin">調候 ' + (c.yong.johu === null ? "불요" : EL_HANJA[c.yong.johu] + EL_KO[c.yong.johu]) + "</span>" +
    '<span class="sum-pill sum-warn">忌神 ' + EL_HANJA[c.yong.gi] + "</span>" +
    "</div>" +
    '<div class="gloss" style="margin-top:9px">' + esc(saengGeukText(c, c.month.stem, c.month.branch)) + "</div>" +
    "</section>";
}

/* 선택한 세운 연도에만 따라 바뀌는 머리 — 전문분석 안의 세운 구역 맨 앞에 놓인다 */
function renderSeunExpertHead(S) {
  const c = S.chart;
  const gwiin = S.months.filter(function (m) { return m.tags.some(function (t) { return t.t.indexOf("천을귀인") >= 0; }); });
  const best = S.months.filter(function (m) { return m.grade === "최적기"; });
  const warn = S.months.filter(function (m) { return m.grade === "주의"; });
  const list = function (arr) { return arr.length ? arr.map(function (m) { return m.ym.slice(2); }).join("·") : "없음"; };
  return '<section class="panel">' +
    '<div class="summary-strip" style="border-top:0;padding-top:0">' +
    '<span class="sum-pill sum-gwiin">★ 천을귀인 ' + list(gwiin) + "</span>" +
    '<span class="sum-pill sum-good">✓ 최적기 ' + list(best) + "</span>" +
    '<span class="sum-pill sum-warn">! 주의 ' + list(warn) + "</span>" +
    '<span class="sum-pill sum-plain">' + S.year + " " + S.summary.gz + "년 · 13개월</span>" +
    "</div>" +
    '<div class="gloss" style="margin-top:9px">' + esc(saengGeukText(c, S.summary.ys, S.summary.yb)) + "</div>" +
    "</section>";
}

/* ---------- 16-j. 용어사전 팝업 ---------- */
function glossaryAliases(key) {
  const raw = [];
  const m = /^([^(]+)\(([^)]+)\)/.exec(key);
  if (m) { raw.push(m[1].trim()); raw.push(m[2].trim()); } else raw.push(key);
  const out = [];
  raw.forEach(function (x) {
    String(x).split(/[·\/]/).forEach(function (y) { const t = y.trim(); if (t) out.push(t); });
  });
  return out;
}
function stripTags(html) { return String(html).replace(/<[^>]*>/g, " "); }
function glossaryHits(text) {
  const hits = {};
  GLOSSARY.forEach(function (grp) {
    grp.items.forEach(function (it) {
      const al = glossaryAliases(it[0]);
      const use = al.filter(function (a) {
        return /[\u4e00-\u9fff]/.test(a) || (a.length >= 2 && /[가-힣]/.test(a));
      });
      const pool = use.length ? use : al;
      if (pool.some(function (a) { return a.length > 0 && text.indexOf(a) >= 0; })) hits[it[0]] = 1;
    });
  });
  return hits;
}
function glossaryCount() {
  return GLOSSARY.reduce(function (n, g) { return n + g.items.length; }, 0);
}
function renderGlossary(S, text) {
  const hits = glossaryHits(text || "");
  const hitNames = [];
  GLOSSARY.forEach(function (grp) {
    grp.items.forEach(function (it) { if (hits[it[0]] && hitNames.indexOf(it[0]) < 0) hitNames.push(it[0]); });
  });
  let h = '<div class="gloss-pop">' +
    '<p class="gp-lead">이 리포트에 나오는 용어 <b>' + hitNames.length + "</b>개를 노란 바탕으로 표시했습니다. 한자 용어는 그대로 두고 생활어를 붙였습니다.</p>";
  if (hitNames.length) {
    h += '<div class="chip-row" style="margin-top:0">' +
      hitNames.slice(0, 18).map(function (n) { return '<span class="chip gwiin">' + esc(n) + "</span>"; }).join("") +
      (hitNames.length > 18 ? '<span class="chip">외 ' + (hitNames.length - 18) + "개</span>" : "") + "</div>";
  }
  GLOSSARY.forEach(function (grp) {
    h += '<div class="gloss-h">' + esc(grp.g) + "</div><div class=\"gloss-grid\">";
    grp.items.forEach(function (it) {
      h += '<div class="gi' + (hits[it[0]] ? " hl" : "") + '"><b>' + esc(it[0]) + "</b> — " + esc(it[1]) + "</div>";
    });
    h += "</div>";
  });
  return h + "</div>";
}
function renderGlossModal(S, text) {
  return '<div class="modal-backdrop no-print" id="glossModal" hidden>' +
    '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="glossTitle">' +
    '<div class="modal-head"><h2 id="glossTitle">📖 용어 사전 <span class="sec-sub">부록 · ' + glossaryCount() + '개 용어</span></h2>' +
    '<button type="button" class="modal-close" id="btnGlossClose" aria-label="닫기">✕ 닫기</button></div>' +
    '<div class="modal-body">' + renderGlossary(S, text) + "</div>" +
    "</div></div>";
}

/* ---------- 16-k. 리포트 ---------- */
/* 1단계 — 요약과 ‘전문분석 보기’ 버튼 / 2단계 — #proPanel 안의 전체 상세
   (만세력 → 대운 → 세운 종합 → 세운 월별 → 기타 정밀해석) */
function renderProPanel(S) {
  const note = '<div class="note">참고용 命理 해석입니다. 상태·메모는 이 브라우저에만 저장됩니다. 절입·대운수·용신 산출 같은 계산 기준은 이 아래 맨 끝에 정리해 두었습니다.</div>';
  return '<div id="proPanel" hidden>' +
    '<div class="pro-head"><h2>🔬 전문분석</h2><span class="sec-sub">만세력 → 대운 → 세운 종합 → 세운 월별 → 기타 정밀해석</span></div>' +
    renderPillars(S) + renderElements(S) + renderDaeunMain(S) +
    renderSeunZone(S) +
    renderSynthesis(S) +
    renderExpert(S) +
    '<div class="pro-foot"><button type="button" class="btn" id="btnGloss">📖 용어 사전 (부록)</button></div>' +
    note +
    '</div>';
}

function renderReport(S) {
  const head = renderActionBar(S) + renderHero(S) + renderSummary(S) + renderProCTA(S);
  const panel = renderProPanel(S);
  const text = stripTags(head + panel);
  return head + panel + renderGlossModal(S, text);
}

/* ---------------------------------------------------------------
   17. 직접 입력 파싱 · 저장된 상담자 목록 (saved_profiles)
   --------------------------------------------------------------- */
const PROFILES_KEY = "saved_profiles";

/* 1969-10-16 · 1969.10.16 · 1969/10/16 · 19691016 모두 허용 */
function parseBirthDate(v) {
  const dg = String(v === null || v === undefined ? "" : v).replace(/[^0-9]/g, "");
  if (dg.length !== 8) return null;
  const y = +dg.slice(0, 4), m = +dg.slice(4, 6), d = +dg.slice(6, 8);
  if (y < 1900 || y > 2050 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return { y: y, m: m, d: d };
}

/* 02:00 · 0200 · 2 · 2:00 모두 허용 */
function parseBirthTime(v) {
  const dg = String(v === null || v === undefined ? "" : v).replace(/[^0-9]/g, "");
  if (!dg.length || dg.length > 4) return null;
  let hh, mm;
  if (dg.length <= 2) { hh = +dg; mm = 0; }
  else { hh = +dg.slice(0, dg.length - 2); mm = +dg.slice(-2); }
  if (hh > 23 || mm > 59) return null;
  return { hh: hh, mm: mm };
}

function fmtBirth(p) {
  return p.y + "." + pad2(p.m) + "." + pad2(p.d) + (p.timeKnown ? " " + pad2(p.hh) + ":" + pad2(p.mm) : " 시각 모름");
}
function profileKeyOf(p) {
  return [String(p.name || "").trim(), p.y, p.m, p.d,
    p.timeKnown ? pad2(p.hh) + ":" + pad2(p.mm) : "x", p.gender === "여" ? "여" : "남"].join("|");
}
function listProfiles() {
  let raw = null;
  try { raw = store.getItem(PROFILES_KEY); } catch (e) { raw = null; }
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter(function (p) { return p && p.y && p.m && p.d; }) : [];
  } catch (e) { return []; }
}
function writeProfiles(arr) {
  try { store.setItem(PROFILES_KEY, JSON.stringify(arr.slice(0, 40))); } catch (e) { /* 저장 실패는 무시 */ }
}
/* 같은 이름+생년월일+시각+성별은 한 칸으로 합칩니다 */
function upsertProfile(inp) {
  const p = {
    name: String(inp.name || "").trim(), gender: inp.gender === "여" ? "여" : "남",
    y: inp.y, m: inp.m, d: inp.d, hh: inp.hh, mm: inp.mm, timeKnown: !!inp.timeKnown,
    at: Date.now()
  };
  const key = profileKeyOf(p);
  const arr = listProfiles().filter(function (x) { return profileKeyOf(x) !== key; });
  arr.unshift(p);
  writeProfiles(arr);
  return listProfiles();
}
function deleteProfile(key) {
  writeProfiles(listProfiles().filter(function (x) { return profileKeyOf(x) !== key; }));
  return listProfiles();
}
function findProfile(key) {
  const arr = listProfiles();
  for (let i = 0; i < arr.length; i++) if (profileKeyOf(arr[i]) === key) return arr[i];
  return null;
}

/* ---------------------------------------------------------------
   18. 1:1 상담 — {상담자 이름}의 수호천사 (오프라인 엔진 · v2)
   질문에서 '때'(연·월·나이·기간)와 '주제'를 뽑아 그 시점의 대운·세운·월운을
   그 자리에서 계산하고, 오직 그 계산에서 나온 근거로 200자 안팎의 답을 조립한다.
   --------------------------------------------------------------- */
function guardianName(name) {
  const n = String(name === null || name === undefined ? "" : name).trim();
  return (n ? n : "방문자") + "의 수호천사";
}

const CHAT_SIL = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
const CHAT_JI = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
const CHAT_WORD_NUM = { "한": 1, "두": 2, "두세": 3, "세": 3, "서너": 4, "네": 4, "다섯": 5, "여섯": 6, "일곱": 7, "여덟": 8, "아홉": 9, "열": 10 };
const CHAT_REL = { "충": "沖(정면 충돌)", "합": "合(묶임)", "형": "刑(얽힘)", "해": "害(은근한 방해)", "파": "破(깨짐)", "반합": "半合(부분 결합)", "자형": "自刑(자기 마찰)" };
const CHAT_POS = { "년지": "집안 자리", "월지": "직장 자리", "일지": "내 몸·배우자 자리", "시지": "자녀·말년 자리" };
const CHAT_EL_WORD = { "불": 1, "물": 4, "나무": 0, "흙": 2, "쇠": 3, "금": 3, "목": 0, "화": 1, "토": 2, "수": 4 };
const EL_TIP = [
  "눈을 자주 쉬게 해 주세요.", "늦은 술과 야식을 줄이세요.", "식사 시간을 일정하게 지키세요.",
  "건조한 곳을 피하고 물을 자주 드세요.", "허리와 발을 따뜻하게 하세요."
];
const EL_TRAIT = ["시작하고 키우는 힘", "열정과 표현", "믿음직한 중심", "맺고 끊는 원칙", "지혜와 적응력"];

/* ---------- A. 질문에서 '때' 읽기 ---------- */
function chatNowYear(S) {
  const y = realYear();
  if (y >= 1900 && y <= 2100) return y;
  return (S && S.year) ? S.year : defaultSeunYear();
}
function chatNum(t) {
  const s = String(t === null || t === undefined ? "" : t).trim();
  if (!s) return 0;
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  if (CHAT_WORD_NUM[s]) return CHAT_WORD_NUM[s];
  return 0;
}
function chatTime(S, q) {
  const c = S.chart;
  const s = String(q === null || q === undefined ? "" : q);
  const nowY = chatNowYear(S);
  const baseY = nowY;
  const T = {
    kind: "none", year: baseY, month: null, gm: null, from: baseY, to: baseY,
    ageFrom: null, ageTo: null, label: baseY + "년", explicit: false, wantsMonth: false
  };

  /* ① 기간 — 향후 N년 · 앞으로 */
  let m = s.match(/향후\s*(\d{1,2})\s*년|앞으로\s*(\d{1,2})\s*년|다음\s*(\d{1,2})\s*년|(\d{1,2})\s*년\s*(?:간|동안|후)/);
  if (!m) m = s.match(/(?:향후|앞으로|몇)\s*(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*(?:년|해)/);
  if (m) {
    let n = chatNum(m[1] || m[2] || m[3] || m[4]);
    if (!n) n = 5;
    if (n < 2) n = 2;
    if (n > 10) n = 10;
    T.kind = "multi"; T.from = baseY; T.to = baseY + n - 1; T.year = baseY;
    T.label = "앞으로 " + n + "년(" + T.from + "~" + T.to + "년)";
    T.explicit = true;
    return T;
  }

  /* ② 나이 · 나이대 */
  let a = s.match(/(\d{1,2})\s*(?:~|-|–|부터)\s*(\d{1,2})\s*(?:세|살)/);
  if (a) {
    let f = parseInt(a[1], 10), t2 = parseInt(a[2], 10);
    if (f > t2) { const tmp = f; f = t2; t2 = tmp; }
    if (f >= 1 && t2 <= 110) {
      T.kind = "age"; T.ageFrom = f; T.ageTo = t2;
      T.from = c.birth.y + f - 1; T.to = c.birth.y + t2 - 1; T.year = T.from;
      T.label = f + "~" + t2 + "세(" + T.from + "~" + T.to + "년)";
      T.explicit = true;
      return T;
    }
  }
  a = s.match(/(\d{1,2})\s*대(?:\s*(초반|중반|후반))?/);
  if (a) {
    const d0 = parseInt(a[1], 10);
    if (d0 >= 10 && d0 <= 90) {
      let f = d0, t2 = d0 + 9;
      if (a[2] === "초반") t2 = d0 + 3;
      else if (a[2] === "중반") { f = d0 + 3; t2 = d0 + 6; }
      else if (a[2] === "후반") f = d0 + 6;
      T.kind = "age"; T.ageFrom = f; T.ageTo = t2;
      T.from = c.birth.y + f - 1; T.to = c.birth.y + t2 - 1; T.year = T.from;
      T.label = f + "~" + t2 + "세(" + T.from + "~" + T.to + "년)";
      T.explicit = true;
      return T;
    }
  }
  a = s.match(/(\d{1,2})\s*(?:세|살)\s*(?:때|무렵|즈음|쯤|당시|시절)?/);
  if (a) {
    const f = parseInt(a[1], 10);
    if (f >= 1 && f <= 110) {
      T.kind = "age"; T.ageFrom = f; T.ageTo = f;
      T.from = c.birth.y + f - 1; T.to = T.from; T.year = T.from;
      T.label = f + "세(" + T.from + "년)";
      T.explicit = true;
      return T;
    }
  }
  if (/어릴\s*때|어린\s*시절|어릴\s*적|유년|초등\s*때|학창\s*시절/.test(s)) {
    T.kind = "age"; T.ageFrom = 6; T.ageTo = 16;
    T.from = c.birth.y + 5; T.to = c.birth.y + 15; T.year = T.from;
    T.label = "어릴 때(6~16세 · " + T.from + "~" + T.to + "년)";
    T.explicit = true;
    return T;
  }
  if (/노후|노년|말년|은퇴\s*후|황혼|70대\s*이후|80대/.test(s)) {
    const cur = nowY - c.birth.y + 1;
    const f = Math.max(cur, 65);
    T.kind = "age"; T.ageFrom = f; T.ageTo = 85;
    T.from = c.birth.y + f - 1; T.to = c.birth.y + 84; T.year = T.from;
    T.label = "노후(" + f + "~85세 · " + T.from + "~" + T.to + "년)";
    T.explicit = true;
    return T;
  }

  /* ③ 간지로 적은 달 — 신축월 · 정미월 */
  let g = s.match(/([갑을병정무기경신임계])\s*([자축인묘진사오미신유술해])\s*월/);
  if (g) {
    T.gm = { stem: CHAT_SIL.indexOf(g[1]), branch: CHAT_JI.indexOf(g[2]) };
    T.kind = "month"; T.explicit = true;
  } else if (!/\d\s*월/.test(s)) {
    g = s.match(/([자축인묘진사오미신유술해])\s*월/);
    if (g && !/^\s*[자축인묘진사오미신유술해]\s*월?\s*$/.test(s)) {
      T.gm = { stem: -1, branch: CHAT_JI.indexOf(g[1]) };
      T.kind = "month"; T.explicit = true;
    }
  }

  /* ④ 연도 — 상대 표현은 ‘문장 앞쪽에 먼저 나온 것’을 따른다
     (“올해 말 퇴직하고 내년에 법인”처럼 두 해가 겹치면 앞 절의 해가 지금 질문의 때다) */
  let y = null;
  const relatives = [[/재작년/, nowY - 2], [/작년|지난해|지난\s*해/, nowY - 1], [/내후년/, nowY + 2], [/내년|명년|다음\s*해/, nowY + 1], [/올해|금년|올\s*한해/, nowY]];
  let bestAt = -1;
  relatives.forEach(function (x) {
    const mm2 = s.match(x[0]);
    if (mm2 && (bestAt < 0 || mm2.index < bestAt)) { bestAt = mm2.index; y = x[1]; }
  });
  if (y === null) {
    const ny = s.match(/(\d{1,2})\s*년\s*(?:뒤|후|이내|안에)/);
    if (ny) { const n = parseInt(ny[1], 10); if (n >= 1 && n <= 30) y = nowY + n; }
  }
  const ym = s.match(/((?:19|20)\d{2})\s*년?/);
  if (ym) {
    const yy = parseInt(ym[1], 10);
    if (yy >= 1900 && yy <= 2100) y = yy;
  }
  if (y !== null) T.explicit = true;
  if (y === null) y = baseY;
  T.year = y;

  /* ⑤ 숫자로 적은 달 */
  let mo = null;
  const mm = T.gm ? null : s.match(/(\d{1,2})\s*월/);
  if (mm) {
    const v = parseInt(mm[1], 10);
    if (v >= 1 && v <= 12) { mo = v; T.explicit = true; }
  }
  if (!mo && !T.gm && /연말|올\s*해\s*말|올\s*말|연내|한\s*해\s*말/.test(s)) { mo = 12; T.explicit = true; }
  if (!mo && !T.gm && /연초|연시|한\s*해\s*초/.test(s)) { mo = 1; T.explicit = true; }
  if (!mo && !T.gm && /이번\s*(달|월)|이달|당월/.test(s)) { mo = chNowMonth(); T.explicit = true; }
  const mmAny = s.match(/(\d{1,2})\s*월/);
  if (mmAny) { const v0 = parseInt(mmAny[1], 10); if (v0 >= 1 && v0 <= 12) T.askedMonth = v0; }
  if (mo) { T.month = mo; T.kind = "month"; }
  if (T.gm) T.kind = "month";

  /* 연도를 말하지 않았는데 달·월을 물으면 그 해 달력만 참고한다 */
  if (!T.explicit && !mo && !T.gm && /달|월|월말|연말|연초/.test(s)) T.wantsMonth = true;
  T.label = T.month ? T.year + "년 " + T.month + "월" : T.year + "년";
  return T;
}

/* ---------- B. 질문에서 '주제' 읽기 (여러 신호를 겹쳐서) ---------- */
const CHAT_TOPIC_RULES = [
  ["retire", /퇴직|퇴사|은퇴|명예퇴직|사직|그만\s*두|회사\s*를?\s*나|나올까|정년|퇴직금/],
  ["switch", /전혀\s*다른|다른\s*분야|아예\s*다른|새\s*분야|분야를?\s*바꾸|업종\s*전환|직종\s*전환|판을?\s*바꾸/],
  ["biz", /1인\s*법인|법인|창업|개업|사업|프리랜서|자영|독립|새\s*일|새\s*출발|일\s*시작|새로\s*시작/],
  ["legal", /소송|고소|재판|분쟁|법정|변호사|합의금|진정서|내용증명|가압류/],
  ["coop", /동업|파트너|지분|공동\s*사업|협업|공동대표/],
  ["move", /이동수|이사|이민|이주|출장|파견|전근|전출|발령|유학|해외|외국|비자|워홀|여행|해외\s*취업|나라\s*밖|집을\s*옮/],
  ["estate", /부동산|아파트|전세|월세|매수|매입|매도|매매|청약|분양|상가|사무실|이사|이민|집을\s*사|집을\s*팔/],
  ["exam", /시험|합격|자격증|자격\s*시험|승진|진급|보직|발령|논문|공무원|기술사|자격을|학업|공부|학습/],
  ["major", /전공|학과|학부|진학|적성|문과|이과|대학(?!병원)|계열\s*(?:선택|적성|진학)|진로\s*선택|유망\s*학과|무슨\s*과|어떤\s*과/],
  ["industry", /업종|직종|직무|무슨\s*일|어떤\s*일|어울리는\s*일|맞는\s*일|분야/],
  ["job", /재취업|취업|이직|전직|진로|직업|직장|커리어|일자리|자리\s*옮|회사\s*옮|면접|채용|옮기|옮길/],
  ["money", /재물|돈|수입|투자|재테크|주식|부동산|빚|대출|보증|계약|수금|정산|연봉|월급|퇴직금|자금|목돈/],
  ["health", /건강|병원|수술|시술|용종|대장|사고|조심|아프|몸|검진|컨디션|피로|잠|혈압|소화|회복|치료|재활|완치|호전/],
  ["spouse", /배우자|아내|남편|부인|결혼|이혼|연애|인연|부부|이성|상견례/],
  ["child", /자식|자녀|아들|딸|아이|애들|임신|출산|태몽/],
  ["parents", /부모|어머니|아버지|모친|부친|집안|형제|자매|가족/],
  ["people", /인복|귀인|대인\s*관계|인간\s*관계|인맥|구설|상사|윗사람|동료|선배|후배|친구|인덕/],
  ["classic", /용신|조후|격국|격이|대운|세운|신살|천을귀인|공망|개고|입묘|입고|오행|물상|십신|정인|편인|편재|정재|상관|식신|편관|정관|비견|겁재|불이\s*없|물이\s*없|나무가\s*없|흙이\s*없|쇠가\s*없|기운이\s*없|없는\s*게/],
  ["nature", /성격|성향|기질|장점|단점|어떤\s*사람|나라는|물상/],
  ["luck", /운세|흐름|어때|어떄|어땠|괜찮|좋아|나쁘|길흉|한\s*해|올해|내년|신년|될까|해도\s*돼|해도\s*될|돼\?/]
];
const CHAT_TOPIC_ORDER = ["retire", "compare", "switch", "biz", "move", "people", "estate", "legal", "coop", "exam", "major", "industry", "job", "money", "health", "spouse", "child", "parents", "classic", "nature", "multi", "month", "luck"];

function chatParse(q, S) {
  const s = String(q === null || q === undefined ? "" : q);
  const P = { topics: [], primary: "open", why: false, follow: false, sub: {}, missingEl: null, els: [] };
  CHAT_TOPIC_RULES.forEach(function (r) {
    if (r[1].test(s)) { if (P.topics.indexOf(r[0]) < 0) P.topics.push(r[0]); }
  });
  P.why = /왜|어째서|이유|근거|어떻게\s*그런|왜냐/.test(s);
  P.follow = /^(그럼|그러면|그건|그게|그리고|더|자세히|구체적)|구체적으로|자세히|더\s*알려|이어서/.test(s);
  P.sub.invest = /투자|주식|부동산|코인|펀드|재테크/.test(s);
  P.sub.contract = /계약|보증|서류|사인|도장|수주|발주|정산|수금/.test(s);
  P.sub.surgery = /수술|시술|검사|조직검사|용종|내시경/.test(s);
  P.sub.accident = /사고|다치|부상|교통|낙상/.test(s);
  P.sub.marriage = /결혼|이혼|상견례|혼인/.test(s);
  P.sub.move = /이사|이민|거처|집을|사무실/.test(s);
  P.sub.exam = /시험|자격증|면접|발표|논문/.test(s);
  P.sub.employment = /취업|재취업|채용|면접|입사|이직|전직|자리\s*옮/.test(s);
  P.sub.business = /창업|법인|사업자|개업|프리랜서/.test(s);
  P.sub.retire = /퇴직|퇴사|은퇴|사직/.test(s);
  P.sub.recovery = /회복|치료|재활|완치|호전|좋아질|나아질|나아요/.test(s);
  P.sub.exam = /시험|합격|자격증|자격\s*시험|승진|진급|보직|논문|기술사/.test(s);
  P.sub.promotion = /승진|진급|보직|발령|인사/.test(s);
  P.sub.estate = /부동산|아파트|전세|월세|매수|매입|매도|매매|청약|분양|상가|사무실/.test(s);
  P.sub.coop = /동업|파트너|지분|공동\s*사업|협업/.test(s);
  P.sub.legal = /소송|고소|재판|분쟁|법정|변호사|합의금|진정|내용증명/.test(s);
  P.sub.switch = /전혀\s*다른|다른\s*분야|아예\s*다른|새\s*분야|분야를?\s*바꾸|업종\s*전환|직종\s*전환/.test(s);
  /* '언제' 시기 질문 · 연애/관계 질문 구분 */
  P.when = /언제|언제쯤|몇\s*살|몇\s*년|몇\s*월|어느\s*해|어느\s*때|어느\s*달|시기|때쯤|타이밍|무렵|즈음|(?:만날|만나는|결혼할|취업할|이직할|창업할)\s*때/.test(s);
  P.romance = /연애|인연|이성|애인|만남|배우자\s*(?:만날|만나|구할|찾|얻)/.test(s) || /결혼|혼인/.test(s);
  P.relate = /배우자|부부|남편|아내|부인|이혼|관계|사이|궁합/.test(s);
  const elm = s.match(/불|물|나무|흙|쇠|목|화|토|금|수/g);
  if (elm && /없/.test(s)) {
    elm.forEach(function (w) {
      if (P.missingEl === null && CHAT_EL_WORD[w] !== undefined && P.els.indexOf(CHAT_EL_WORD[w]) < 0) P.els.push(CHAT_EL_WORD[w]);
    });
    const miss = s.match(/(불|물|나무|흙|쇠|목|화|토|금|수)\s*(?:이|가|은|는)?\s*(?:하나도\s*)?없/);
    if (miss) P.missingEl = CHAT_EL_WORD[miss[1]] !== undefined ? CHAT_EL_WORD[miss[1]] : null;
  }

  /* 비교 질문 — 'A가 나을까 B가 나을까' */
  P.compare = /나을까|나은가|나을지|vs|비교|어느\s*쪽|차라리|둘\s*중|중에\s*뭐/.test(s) &&
    (P.topics.indexOf("biz") >= 0 || P.topics.indexOf("job") >= 0 || P.sub.employment || P.sub.business);

  /* 주제 확정 — 신호가 여럿이면 우선순위로 하나를 고르고, 나머지는 보조로 남긴다 */
  if (P.compare) P.primary = "compare";
  else {
    for (let i = 0; i < CHAT_TOPIC_ORDER.length; i++) {
      if (P.topics.indexOf(CHAT_TOPIC_ORDER[i]) >= 0) { P.primary = CHAT_TOPIC_ORDER[i]; break; }
    }
  }
  /* 이동수는 살되, 재물·부동산·시험처럼 다른 계산기가 필요한 말이 함께 오면 그쪽으로 보낸다 */
  if (P.primary === "move") {
    if (/시험|합격|자격|승진|진급|보직|논문/.test(s) && !/해외|출장|이주|이민|비자|유학/.test(s)) P.primary = "exam";
    else if (/매매|매수|매도|청약|분양|아파트|전세|월세|상가|부동산|집을/.test(s)) P.primary = "estate";
    else if (/투자|주식|대출|재테크|연봉|월급|빚|수입/.test(s)) P.primary = "money";
    else if (/건강|병원|수술|아픈|몸살/.test(s)) P.primary = "health";
  }
  /* "천을귀인이 뭐야" 같은 용어 질문은 사람론이 아니라 신살 설명으로 */
  if (P.primary === "people" && /천을귀인|신살|공망|용빈|조후|격국|십신|대운/.test(s)) P.primary = "classic";
  if (P.primary === "open" && /향후|앞으로|몇\s*년|\d{1,2}\s*년\s*(?:간|동안)/.test(s)) P.primary = "multi";
  if (P.primary === "open" && /^(안녕|반가|하이|헬로|hello|누구세요|뭐야|뭐예요|도와\s*줘|도와주세요|상담\s*해)/.test(s.trim())) P.primary = "greet";
  return P;
}

/* 질문이 충분히 구체적인지 — 모호하면 코인을 받지 않고 되묻는다.
   clear:true 일 때만 50코인을 받고 상세 해답을 준다. */
function questionVerdict(q) {
  const raw = String(q === null || q === undefined ? "" : q);
  const s = raw.trim();
  const bare = s.replace(/[\s?!.,~…·\-_=+/'"()\[\]{}ㅋㅎ]+/g, "");
  if (!bare) return { clear: false, reason: "empty" };
  const P = chatParse(s, null);
  const strong = (P.topics || []).filter(function (t) { return t !== "luck" && t !== "multi" && t !== "month"; });
  const timeWord = /(올해|금년|내년|작년|재작년|이번\s*(달|해|주)|\d{4}\s*년|\d{1,2}\s*월|몇\s*(월|년|살)|앞으로|다음\s*해|봄|여름|가을|겨울)/.test(s);
  if (P.missingEl !== null && P.missingEl !== undefined) return { clear: true, topic: "classic" };
  if (strong.length) return { clear: true, topic: strong[0] };
  if ((P.topics || []).indexOf("luck") >= 0) {
    if (timeWord || bare.length >= 7) return { clear: true, topic: "luck" };
    return { clear: false, reason: "too-broad" };
  }
  if (bare.length >= 8) return { clear: true, topic: "open" };
  return { clear: false, reason: "too-short" };
}

/* 이전 구현과의 호환용 의도 분류 (외부 호출·검사용) */const CHAT_INTENTS = [
  { id: "timing", re: /이직|전직|창업|개업|퇴사|이사|옮기|옮길|타이밍|시기|몇월|몇 월|언제|개시/ },
  { id: "work", re: /진로|직업|업종|사업|일자리|커리어|재취업|취업|회사|하는 일|분야/ },
  { id: "money", re: /재물|돈|투자|수입|금전|재테크|월급|연봉|빚|대출|주식|부동산|수익/ },
  { id: "health", re: /건강|병원|아프|몸|조심|수술|피로|컨디션|잠|운동|검진/ },
  { id: "spouse", re: /배우자|연애|결혼|애인|이성|부부|남편|아내|인연|만남/ },
  { id: "child", re: /자식|자녀|아이|가족|부모|아들|딸|형제/ },
  { id: "nature", re: /성격|기질|물상|성향|장점|단점|어떤 사람|나라는/ },
  { id: "year", re: /올해|내년|대운|5년|오 년|오년|흐름|운세|세운|앞으로|몇 년|신년/ }
];
function chatIntent(q) {
  const s = String(q === null || q === undefined ? "" : q);
  for (let i = 0; i < CHAT_INTENTS.length; i++) if (CHAT_INTENTS[i].re.test(s)) return CHAT_INTENTS[i].id;
  if (/안녕|반가|하이|헬로|hello|누구|뭐야|뭐예요|도와|시작|상담/.test(s)) return "greet";
  return "open";
}

/* 예상질문 칩은 두지 않는다 — 대화창은 자유 질문만 받는다 */

/* ---------- C. 문맥 · 근거 ---------- */
const CHAT_MCACHE = {};
function chatMonths(c, year) {
  const k = String(c.ts) + "|" + year;
  if (!CHAT_MCACHE[k]) {
    try { CHAT_MCACHE[k] = buildMonths(c, year); } catch (e) { CHAT_MCACHE[k] = []; }
  }
  return CHAT_MCACHE[k];
}
function chMLab(m) { return m.mm + "월 " + m.gz; }
/* 달 목록 뒤의 서술어 — 마지막 달의 지지 읽기로 ‘이에요/예요’를 고른다 */
function chBeMonth(arr) {
  const last = arr && arr.length ? arr[arr.length - 1] : null;
  const bi = last ? BRANCHES.indexOf(String(last.gz || "").slice(-1)) : -1;
  const has = bi >= 0 ? BR_BATCHIM[bi] : false;
  return has ? "이에요" : "예요";
}
function chYearMonths(months, year) {
  return (months || []).filter(function (m) { return m.yy === year; });
}
function chBestMonths(months, year, n) {
  const list = chYearMonths(months, year).filter(function (m) { return m.grade === "최적기" || m.grade === "귀인"; })
    .sort(function (a, b) {
      const ga = a.grade === "최적기" ? 1 : 0, gb = b.grade === "최적기" ? 1 : 0;
      return (gb - ga) || (b.score - a.score);
    });
  return list.slice(0, n || 2);
}
function chWarnMonths(months, year, n) {
  return chYearMonths(months, year).filter(function (m) { return m.grade === "주의"; })
    .sort(function (a, b) { return a.score - b.score; }).slice(0, n || 2);
}
/* 그 해에서 가장 먼저 오는 좋은 달 (상반기 기준) */
function chFirstGood(months, year, after) {
  const list = chYearMonths(months, year).filter(function (m) {
    return (m.grade === "최적기" || m.grade === "귀인") && (after ? m.mm > after : m.mm <= 6);
  }).sort(function (a, b) { return a.mm - b.mm; });
  return list[0] || null;
}
function chMonthOf(c, year, month) {
  const pool = chatMonths(c, year);
  for (let i = 0; i < pool.length; i++) if (pool[i].yy === year && pool[i].mm === month) return pool[i];
  for (let i = 0; i < pool.length; i++) if (pool[i].mm === month) return pool[i];
  const prev = chatMonths(c, year - 1);
  for (let i = 0; i < prev.length; i++) if (prev[i].yy === year && prev[i].mm === month) return prev[i];
  const next = chatMonths(c, year + 1);
  for (let i = 0; i < next.length; i++) if (next[i].yy === year && next[i].mm === month) return next[i];
  return null;
}
function chMonthOfGanji(c, year, gm) {
  const years = [year, year + 1, year - 1];
  for (let i = 0; i < years.length; i++) {
    const pool = chatMonths(c, years[i]);
    for (let j = 0; j < pool.length; j++) {
      const m = pool[j];
      if (gm.branch >= 0 && m.branch !== gm.branch) continue;
      if (gm.stem >= 0 && m.stem !== gm.stem) continue;
      if (m.yy !== year && m.yy !== year + 1) continue;
      return m;
    }
  }
  return null;
}
function chTgPair(du) { return du.tgS === du.tgB ? du.tgS : du.tgS + "·" + du.tgB; }
function chGradeY(td) { return GRADE_KO_Y[td.flow.grade] || "흐름을 보는 해"; }
function chDuPos(td) {
  const du = td.daeun;
  if (!du) return "";
  const p = td.year - du.year;
  return p <= 1 ? "첫 구간" : p >= 8 ? "마지막 구간" : "가운데 구간";
}
function chRelKo(k) { return CHAT_REL[k] || k; }
/* 받침에 맞춰 조사를 고른다 (한글 음절이 아니면 받침 없음으로 본다) */
function chJong(word) {
  let s = String(word === null || word === undefined ? "" : word).replace(/[\s.!?,]+$/, "");
  /* 끝이 괄호·따옴표면 그 안의 마지막 글자로 판단한다 */
  for (let g = 0; g < 4; g++) {
    if (/[)\]}’”"']$/.test(s) && s.length > 1) s = s.slice(0, -1);
    else break;
  }
  if (!s) return false;
  const ch = s.charCodeAt(s.length - 1);
  if (ch < 0xAC00 || ch > 0xD7A3) return false;
  return ((ch - 0xAC00) % 28) !== 0;
}
/* ‘이라/라’ — 앞말 받침에 따라. 십성 이름을 잇는 자리에서 쓴다 */
function chRa(word) { return chJong(word) ? "이라" : "라"; }
function chPa(word, kind) {
  const has = chJong(word);
  if (kind === "i") return has ? "이" : "가";
  if (kind === "eun") return has ? "은" : "는";
  if (kind === "eul") return has ? "을" : "를";
  if (kind === "ro") return has ? "으로" : "로";
  return has ? "과" : "와";
}
/* 간지(干支)는 마지막 글자의 한국식 읽기로 받침을 판단 */
function chGzPa(gz, kind) {
  const t = String(gz === null || gz === undefined ? "" : gz);
  const b = BRANCHES.indexOf(t.slice(-1));
  if (b >= 0) {
    const has = BR_BATCHIM[b];
    if (kind === "ro") return has ? "으로" : "로";
    if (kind === "i") return has ? "이" : "가";
    if (kind === "eun") return has ? "은" : "는";
    if (kind === "eul") return has ? "을" : "를";
    return has ? "과" : "와";
  }
  return chPa(t, kind);
}
/* 지지 번호로 조사 */
function chBrPa(b, kind) {
  const has = BR_BATCHIM[b];
  if (kind === "ro") return has ? "으로" : "로";
  if (kind === "i") return has ? "이" : "가";
  if (kind === "eun") return has ? "은" : "는";
  if (kind === "eul") return has ? "을" : "를";
  return has ? "과" : "와";
}
/* 월운의 관계 항목은 지지 번호를 bi로 들고 있다 */
function chRelBi(r) { return (r && r.b !== undefined && r.b !== null) ? r.b : (r ? r.bi : 0); }
/* 태그를 나열하지 않고 ‘어느 자리가 무엇과 부딪혀 무엇이 생기는지’까지 쓴다 */
function chRelEffect(r) {
  const k = (r.kinds || []).filter(function (x) { return PALACE_EFFECT[palaceCat(r.pos)][x]; })[0];
  return k ? palaceEffect(r.pos, k) : "";
}
function chRelText(r) {
  const bi = chRelBi(r);
  const eff = chRelEffect(r);
  return CHAT_POS[r.pos] + " " + BRANCHES[bi] + bJ(bi, "gwa") + " " + r.kinds.map(chRelKo).join("·") + (eff ? " — " + eff : "");
}
function chRelEv(td, max) {
  const L = td.links;
  const order = { "월지": 0, "일지": 1, "시지": 2, "년지": 3 };
  const ord = function (p) { return order[p] === undefined ? 9 : order[p]; };
  const list = (L.natalRels || []).slice().sort(function (a, b) { return ord(a.pos) - ord(b.pos); }).slice(0, max || 2);
  if (!list.length) return null;
  const parts = list.map(function (r) {
    const eff = chRelEffect(r);
    return CHAT_POS[r.pos] + " " + BRANCHES[r.b] + bJ(r.b, "i") + " " + BRANCHES[td.yb] + bJ(td.yb, "gwa") + " " + r.kinds.map(chRelKo).join("·") + " 관계" + (eff ? " — " + eff : "");
  });
  return { sig: "rel:" + td.year, text: parts.join(", ") + " — 이렇게 얽혀요." };
}
function chRelShort(td) {
  const L = td.links;
  const hit = (L.natalRels || []).filter(function (r) { return r.pos === "일지"; })[0];
  const eff = function (r) { const e = chRelEffect(r); return e ? " — " + e : ""; };
  if (hit) return "일지 " + BRANCHES[hit.b] + bJ(hit.b, "gwa") + " " + hit.kinds.map(chRelKo).join("·") + " 관계" + eff(hit);
  const w = (L.natalRels || []).filter(function (r) { return r.pos === "월지"; })[0];
  if (w) return "직장 자리 " + BRANCHES[w.b] + bJ(w.b, "gwa") + " " + w.kinds.map(chRelKo).join("·") + " 관계" + eff(w);
  return "";
}
function chGraveEv(td) {
  const kinds = (td.links.grave || []).map(function (g) { return g.kind; });
  if (kinds.indexOf("개고") < 0) return null;
  return { sig: "grave:" + td.year, text: "辰戌丑未 창고가 沖으로 열리는 해라 밀린 정산·보증금·퇴직금 같은 돈이 움직이기 좋아요." };
}
function chGyounEv(td) {
  const gy = td.gyoun;
  if (!gy) return null;
  const when = gy.delta === 0 ? "시작되는 해" : gy.delta < 0 ? "시작되기 한 해 전" : "시작된 다음 해";
  return { sig: "gy:" + gy.atYear, text: gy.atYear + "년은 " + gy.to + " 대운(" + gy.atAge + "세)이 " + when + "라 10년 틀이 갈아타는 교운기예요." };
}
function chMissEls(c) {
  const out = [];
  for (let i = 0; i < 5; i++) if (c.elements[i] === 0) out.push(i);
  return out;
}
function chElRole(c, el) {
  const dEl = STEM_EL[c.day.stem];
  const roles = [];
  if (el === c.yong.yong) roles.push("부족한 힘을 채우는 용신");
  if (c.yong.johu === el) roles.push("몸의 온도를 맞추는 조후용신");
  if (el === dEl) roles.push("나와 같은 비겁(추진력)");
  if (el === mod(dEl + 1, 5)) roles.push("표현·기술을 뜻하는 식상");
  if (el === mod(dEl + 2, 5)) roles.push("돈을 다루는 재성");
  if (el === mod(dEl + 3, 5)) roles.push("직책·책임을 뜻하는 관성");
  if (el === mod(dEl + 4, 5)) roles.push("배움·문서를 뜻하는 인성");
  if (el === c.yong.gi) roles.push("과하면 막히는 기신");
  return roles.length ? roles.join("이자 ") : "이 사주의 결을 이루는 기운";
}
function chatCtx(S, tp, q, P) {
  const c = S.chart;
  const d = S.daeun || buildDaeun(c);
  const X = { S: S, c: c, d: d, tp: tp, q: q, P: P, g: elGroupCounts(c), name: String(c.name || "").trim(), deep: false };
  X.nm = X.name ? X.name + " 님, " : "";
  let year = tp.year;
  if (tp.gm && !tp.month) {
    const gm = chMonthOfGanji(c, year, tp.gm);
    if (gm) { X.mc = gm; tp.month = gm.mm; tp.year = gm.yy; year = gm.yy; tp.label = gm.yy + "년 " + gm.mm + "월 " + gm.gz + "월"; }
  }
  X.year = year;
  try { X.td = seunDeep(c, year, d); } catch (e) { X.td = null; }
  X.months = chatMonths(c, year);
  if (!X.mc) X.mc = tp.month ? chMonthOf(c, year, tp.month) : null;
  if (!X.td) X.td = { year: year, gz: "", flow: { grade: "무난", score: 0, sTG: "무난", bTG: "무난" }, keys: { job: "무난", health: "무난" }, daeun: null, links: { natalRels: [], grave: [] }, gyoun: null };
  /* 세운 객체의 십신·판정을 바로 쓰도록 편의 필드를 붙여 둔다 */
  const tdf = X.td.flow || {};
  X.td.sTG = tdf.sTG; X.td.bTG = tdf.bTG; X.td.grade = tdf.grade; X.td.score = tdf.score; X.td.us = tdf.us;
  /* '때'를 말하지 않은 질문 — 세운 한 해에 붙이지 않고 원국·대운·여러 해로 답한다 */
  X.none = !tp.explicit && tp.kind === "none" && !tp.month && !tp.gm;
  return X;
}

/* ---------- D. 주제별 문장 ---------- */
function chLead(X, arr) { return arr[(X.alt || 0) % arr.length]; }
/* '왜?'에 답할 때 쓰는 한 겹 깊은 근거 */
function chWhyPool(X, topic) {
  const c = X.c, td = X.td, g = X.g, out = [];
  if (topic === "retire") {
    out.push({ sig: "wy:r1", text: "상관은 내 말과 재주가 밖으로 나가는 기운이라, 매듭 없이 나오면 뒤가 비어요." });
    out.push({ sig: "wy:r2", text: g.gwan <= 1 ? "관성 " + g.gwan + "개는 직책의 무게가 얇다는 뜻이라, 조직에 오래 매달릴수록 손해가 커지는 구조예요." : "관성이 " + g.gwan + "개라 직책의 무게는 있어요. 다만 나온 뒤에도 직책 없이 버틸 자리를 먼저 확정해야 해요." });
  }
  if (topic === "money") {
    out.push({ sig: "wy:m1", text: "재성 " + g.jae + "개는 벌리는 힘보다 지키는 힘이 앞선다는 뜻이에요." });
    out.push({ sig: "wy:m2", text: "식상이 " + g.sik + "개라 돈이 되는 일을 내 손으로 만드는 통로는 " + (g.sik >= 2 ? "넓은 편이에요." : "좁은 편이에요.") });
  }
  if (topic === "health") {
    const mx = Math.max.apply(null, c.elements), mxEl = c.elements.indexOf(mx);
    out.push({ sig: "wy:h1", text: EL_HANJA[mxEl] + "(" + EL_KO[mxEl] + ") " + mx + "개에 " + EL_HANJA[c.yong.gi] + "(" + EL_KO[c.yong.gi] + ")까지 겹치면 " + EL_CARE[mxEl] + " 쪽이 먼저 신호를 보내요." });
    out.push({ sig: "wy:h2", text: "일지 " + BRANCHES[c.day.branch] + "가 해마다 沖·害를 맞는 구조라 몸의 리듬이 계절을 타요." });
  }
  if (topic === "spouse") {
    out.push({ sig: "wy:s1", text: "일지는 배우자궁이자 내 몸의 자리라, 여기가 흔들리면 관계와 컨디션이 함께 흔들려요." });
  }
  if (topic === "child") {
    out.push({ sig: "wy:c1", text: "시주가 자녀궁이라 자녀 문제는 늘 말년의 자리와 함께 움직여요." });
  }
  if (topic === "month" || topic === "year") {
    out.push({ sig: "wy:y1", text: "월운은 세운의 글자를 한 달씩 나눠 쓰는 것이라, 세운이 눌리면 그 달도 눌려요." });
    out.push({ sig: "wy:y2", text: "세운 지지가 원국과 沖·刑을 이루는 달에 일이 몰려요." });
  }
  if (topic === "compare") {
    out.push({ sig: "wy:p1", text: "관성은 조직의 틀, 재성은 내가 직접 다루는 돈이라 재성이 두터우면 내 사업 쪽으로 기울어요." });
  }
  if (topic === "classic") {
    out.push({ sig: "wy:cl1", text: "용신·조후는 병명이 아니라 처방이라, 해마다 그 기운이 들어오는지를 봐요." });
  }
  return out;
}
function chSeunName(td) { return td.year + "년 " + td.gz; }
function chSeunSub(td) { return chSeunName(td) + chGzPa(td.gz, "i"); }

function chGreetBody(X) {
  const c = X.c, du = X.td.daeun;
  const dEl = STEM_EL[c.day.stem];
  return STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") 일간에 " + mainGyeokName(c) + ", " + c.strength.label + "이고 " +
    (du ? "지금은 " + du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세)의 " + chDuPos(X.td) + "이에요. " : "아직 대운이 시작되기 전이에요. ") +
    (c.yong.johu === null ? "" : "조후로는 " + EL_HANJA[c.yong.johu] + "(" + EL_KO[c.yong.johu] + ")가 필요한 사주예요. ");
}
function chGreet(X) {
  const c = X.c;
  const head = X.nm + "안녕하세요. 저는 " + guardianName(c.name) + "예요. ";
  const tail = "때(예: ‘내년 3월’)와 분야(진로·인연·건강)를 같이 말해 주시면 그 시점을 그 자리에서 계산해 드릴게요.";
  return { lead: [head + chGreetBody(X) + tail], ev: [], tip: [] };
}

function chOpen(X) {
  const c = X.c, g = X.g, td = X.td;
  const lead = X.nm + "그건 조금만 좁혀 주시면 훨씬 정확해져요. 사주는 " + mainGyeokName(c) + "에 " + c.strength.label + "(" + Math.round(c.strength.pct) + "%)라 " +
    (c.gyeok.isWealth ? "돈과 실속을 보는 눈" : c.gyeok.isOfficer ? "책임과 절차" : c.gyeok.isOutput ? "표현과 재주" : c.gyeok.isResource ? "배움과 기록" : "스스로 판을 만드는 힘") + "이 중심이에요.";
  const ev = [];
  if (X.none) {
    ev.push({ sig: "open:nat", text: STEMS[c.day.stem] + "(" + EL_KO[STEM_EL[c.day.stem]] + ") 일간에 " + mainGyeokName(c) + ", 물상은 ‘" + mulsangText(c).img + "’예요." });
    if (td.daeun) ev.push({ sig: "open:du", text: "지금은 " + td.daeun.gz + " 대운(" + td.daeun.age + "~" + (td.daeun.age + 9) + "세)의 " + chDuPos(td) + "이라 10년 결이 " + chTgPair(td.daeun) + chPa(chTgPair(td.daeun), "ro") + " 깔려 있어요." });
    ev.push({ sig: "open:yong", text: "필요한 기운은 " + EL_HANJA[c.yong.yong] + "(" + EL_KO[c.yong.yong] + ")이고, 원국은 관성 " + g.gwan + "·재성 " + g.jae + "·식상 " + g.sik + "개로 짜여 있어요." });
  } else {
    ev.push({ sig: "open:" + td.year, text: td.year + "년 " + td.gz + chGzPa(td.gz, "eun") + " " + td.sTG + "·" + td.bTG + chPa(td.bTG, "i") + " 얹혀 " + chGradeY(td) + "이고, 관성 " + g.gwan + "·재성 " + g.jae + "·식상 " + g.sik + "개로 짜여 있어요." });
  }
  const tip = ["진로·인연·재물·건강 중 어디부터 볼까요? ‘언제’를 붙여 물으시면 그 해까지 짚어 드려요."];
  return { lead: [lead], ev: ev, tip: tip };
}

function chYear(X) {
  const td = X.td, best = chBestMonths(X.months, td.year, 2), warn = chWarnMonths(X.months, td.year, 2);
  const lead = chLead(X, [
    X.nm + chSeunName(td) + chGzPa(td.gz, "eun") + " " + td.sTG + "·" + td.bTG + chPa(td.bTG, "i") + " 얹혀 " + chGradeY(td) + "예요.",
    chSeunName(td) + "의 결은 " + td.sTG + "·" + td.bTG + " — " + chGradeY(td) + "로 봐요."
  ]);
  const ev = [];
  if (td.daeun) ev.push({ sig: "du:" + td.daeun.gz, text: td.daeun.gz + " 대운(" + td.daeun.age + "~" + (td.daeun.age + 9) + "세)의 " + chDuPos(td) + "이라 10년 결이 " + chTgPair(td.daeun) + chPa(chTgPair(td.daeun), "ro") + " 깔려 있어요." });
  const sh = (td.flow.samhyeong || [])[0], shp = (td.flow.samhap || [])[0];
  if (sh) {
    const inMonth = sh.indexOf(X.c.month.branch) >= 0;
    ev.push({
      sig: "shy:" + td.year,
      text: sh.map(function (v) { return BRANCHES[v]; }).join("") + " 三刑이 완성돼 " + (inMonth
        ? "직장·서류·재물 기반이 함께 부딪히니 고정비·보증을 피하고 자문처럼 가벼운 체제로 가세요."
        : "돈·서류·거처가 한꺼번에 얽히니 순서를 정해 하나씩 처리하세요.")
    });
  } else if (shp) {
    ev.push({ sig: "shp:" + td.year, text: shp.set.map(function (v) { return BRANCHES[v]; }).join("") + " 三合 " + EL_HANJA[shp.el] + "局이 서서 " + EL_KO[shp.el] + " 기운이 한 덩어리로 뭉치는 해예요." });
  }
  const gy = chGyounEv(td); if (gy) ev.push(gy);

  ev.push({ sig: "key:" + td.year, text: "일·돈은 " + plainKey(td.keys.job) + ", 몸은 " + plainKey(td.keys.health) + " 흐름이에요." });
  if (best.length) ev.push({ sig: "best:" + td.year, text: "힘 실리는 달은 " + best.map(chMLab).join("·") + chBeMonth(best) + "." });
  if (warn.length) ev.push({ sig: "warn:" + td.year, text: "속도를 늦출 달은 " + warn.map(chMLab).join("·") + chBeMonth(warn) + "." });
  const rel = chRelEv(td, 1); if (rel) ev.push(rel);
  const tip = [
    "한 해 계획은 세 달 단위로 나누고, 큰 결정은 " + (best.length ? best[0].mm + "월" : "무난한 달") + "에 몰아 두세요.",
    (warn.length ? warn[0].mm + "월에는 새 일을 벌이지 말고 " : "") + "서류와 약속은 한 번 더 확인하면 남는 게 있어요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

function chRetire(X) {
  const td = X.td, mc = X.mc, P = X.P || {};
  const ev = [];
  let lead;
  const target = mc ? td.year + "년 " + mc.mm + "월(" + mc.gz + "월)" : td.year + "년 " + td.gz;
  if (mc) {
    const verdict = mc.grade === "주의" ? "조금 미루는 편이 좋아요" : (mc.grade === "최적기" || mc.grade === "귀인") ? "매듭짓기 좋은 때예요" : "무난하게 넘어갈 수 있어요";
    lead = chLead(X, [
      X.nm + target + "에 회사를 나오는 건 " + verdict + ".",
      target + "에 퇴직을 매듭짓는 건 " + verdict + "."
    ]);
    ev.push({ sig: "mc:" + mc.ym, text: "이 달은 " + mc.sTG + chPa(mc.sTG, "i") + " 얹혀 " + (mc.grade === "주의" ? "서류와 일정이 자꾸 틀어지는 달" : mc.grade === "귀인" ? "사람을 통해 일이 풀리는 달" : mc.grade === "최적기" ? "일이 뜻대로 풀리는 달" : "계약·정산 같은 매듭에 힘이 실리는 달") + "이에요." });
  } else {
    lead = chLead(X, [
      X.nm + td.year + "년 " + td.gz + "에 회사를 나오는 건 " + (td.flow.grade === "주의" ? "서두르기보다 준비를 갖춰야 하는 쪽이에요" : td.flow.grade === "최적기" ? "힘이 실리는 선택이에요" : "무난하게 진행할 수 있어요") + ".",
      td.year + "년은 " + td.sTG + "·" + td.bTG + chPa(td.bTG, "i") + " 얹힌 " + chGradeY(td) + "라, 퇴직은 " + (td.flow.grade === "주의" ? "마무리와 정산에 무게를 두는 쪽" : "새 일을 하나 정해 두는 쪽") + "이 좋아요."
    ]);
  }
  const rs = chRelShort(td);
  if (td.flow.grade === "주의" && rs) ev.push({ sig: "se:" + td.year, text: "다만 " + chSeunName(td) + " 전체로는 " + rs + chRa(rs) + " 몸과 자리가 함께 흔들리는 해예요." });
  if (td.daeun) ev.push({ sig: "du:" + td.daeun.gz, text: td.daeun.gz + " 대운의 " + chDuPos(td) + "이라 10년 결이 " + chTgPair(td.daeun) + chPa(chTgPair(td.daeun), "ro") + " 깔려 있어요." });
  else ev.push({ sig: "du:none", text: "아직 대운이 시작되기 전이라 한 해 흐름만으로 보면 돼요." });
  const nextGood = chFirstGood(chatMonths(X.c, td.year + 1), td.year + 1, 0) || chBestMonths(chatMonths(X.c, td.year + 1), td.year + 1, 1)[0];
  const tip = [
    (td.daeun ? td.daeun.gz + " 대운(" + td.daeun.age + "~" + (td.daeun.age + 9) + "세) 안이니 " : "") + "퇴직금·보험·연금 서류는 그 달 안에 끝내 두고, 새 출발은 " + (nextGood ? (td.year + 1) + "년 " + chMLab(nextGood) + "에 맞추세요." : "서두르지 말고 세 달 뒤로 잡으세요."),
    (td.daeun ? td.daeun.gz + " 대운의 매듭이니, " : "") + "마무리는 서류로 남기고 새 일은 하나만 골라 두면 다음 해가 편해요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

function chCompare(X) {
  const c = X.c, g = X.g, S = X.S;
  const syn = synth(S);
  const cc = syn.career.concrete;
  const kind = syn.career.kind;
  const P = syn.career.persp || [];
  const pctOf = function (k) { const x = P.filter(function (y) { return y.key === k; })[0]; return x ? x.pct : 0; };
  const oneMan = kind === "사업" || kind === "1인전문직";
  const scoop = kind === "사업" ? "법인·팀으로 키우는 사업"
    : kind === "1인전문직" ? "혼자 하는 1인 전문직"
      : kind === "조직" ? "재취업(조직)" : "재직하며 곁에 자기 일을 두는 병행";
  const lead = chLead(X, [
    X.nm + "사주는 " + scoop + " 쪽으로 기울어 있어요 — 세 갈래 적합도가 사업 " + pctOf("biz") + "%, 1인 전문직 " + pctOf("solo") + "%, 조직 " + pctOf("org") + "%라 " +
      (kind === "사업" ? "사람과 자금을 모아 키우는 힘이 앞서요." : kind === "1인전문직" ? "내 이름으로 값을 매기는 힘이 앞서요." : kind === "조직" ? "절차와 평가가 분명한 자리에서 강해요." : "한쪽으로 잘라 말하기 어려우니 익힌 뒤 넓히는 순서가 안전해요."),
    "둘 중 하나라면 " + (kind === "사업" ? "1인 법인" : kind === "1인전문직" ? "1인 자문·계약" : kind === "조직" ? "재취업" : "재직 유지 + 겸업") + " 쪽에 무게가 실려요. " + mainGyeokName(c) + "에 재성 " + g.jae + "·관성 " + g.gwan + "·식상 " + g.sik + "의 배분이 그렇게 말해요."
  ]);
  const ev = [];
  ev.push({ sig: "cmp0", text: perspLine(c) });
  ev.push({ sig: "cmp1", text: kind === "조직"
    ? "재취업 쪽이면 " + (g.gwan >= 2 ? "직책·평가 기준이 문서로 남는 자리를 고르세요." : "직급보다 자격·전문성이 평가되는 자리를 고르세요.") +
      (g.sik >= 1 ? " 알리는 힘은 " + g.sik + "개만큼 있으니 면접에서 실적을 숫자로 말하세요." : " 알리는 힘이 약하니 추천·소개 경로를 먼저 만드세요.")
    : g.sik === 0
      ? "식상이 0개라 알리고 영업하는 힘이 약하니, 법인을 하면 강의·자문 채널과 파트너를 곁에 두어야 해요."
      : "식상이 " + g.sik + "개로 알리는 힘은 있으니, 법인을 하면 " + (g.jae >= 2 ? "수주·정산을 문서로 남기는 장치" : "고정비를 작게 잡는 순서") + "가 관건이에요." });
  if (cc.industries && cc.industries.length) ev.push({ sig: "cmp2", text: "맞는 분야는 " + cc.industries[0] + ", " + cc.industries[1] + "이고 직무는 " + cc.roles[0] + " 쪽이에요." });
  if (cc.forms && cc.forms.length) ev.push({ sig: "cmp3", text: "사업 형태는 " + cc.forms[0] + chPa(cc.forms[0], "ro") + " 잡고, " + cc.forms[2] + chPa(cc.forms[2], "eul") + " 겸하면 초기 부담이 줄어요." });
  const rows = [];
  for (let y = X.year; y <= X.year + 4; y++) { try { rows.push(seunDeep(c, y, X.d)); } catch (e) { /* 건너뜀 */ } }
  const openY = rows.slice().sort(function (a, b) { return b.flow.score - a.flow.score; })[0];
  const slowY = rows.slice().sort(function (a, b) { return a.flow.score - b.flow.score; })[0];
  if (openY) ev.push({ sig: "cmp4", text: "시기는 " + openY.year + "년 " + openY.gz + "(" + GRADE_KO_Y[openY.flow.grade] + ")에 문을 열고, " + (slowY && slowY !== openY ? slowY.year + "년은 확장을 미루세요." : "그 뒤 3년 안에 자리를 굳히세요.") });
  const gy = chGyounEv(X.td); if (gy) ev.push(gy);
  const tip = [
    (kind === "조직" ? "재취업은 " : "법인 설립은 ") + (X.td.daeun && X.td.daeun.year ? "대운이 바뀌는 앞뒤 1년" : "교운기") + "에 몰아 결정하고, 그 전에 계약·자격 서류를 끝내 두세요.",
    (kind === "조직" || kind === "병행" ? "재직을 유지하면서도 3년 뒤 자기 이름으로 남는 일을 하나씩 쌓아 두면 손해가 없어요." : "1인으로 가더라도 자격·문서처럼 나중에 조직으로 돌아갈 수 있는 카드를 함께 남겨 두세요.")
  ];
  return { lead: lead, ev: ev, tip: tip };
}

function chIndustry(X) {
  const c = X.c, S = X.S;
  const syn = synth(S);
  const cc = syn.career.concrete;
  const dEl = STEM_EL[c.day.stem];
  const lead = chLead(X, [
    X.nm + "업종은 " + cc.industries[0] + ", " + cc.industries[1] + " 쪽이 먼저예요.",
    "맞는 분야는 " + cc.industries[0] + chPa(cc.industries[0], "gwa") + " " + cc.industries[1] + " — " + STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") 일간에 " + mainGyeokName(c) + "이라 그 결이 살아요."
  ]);
  const ev = [];
  ev.push({ sig: "ind0", text: perspLine(c) });
  ev.push({ sig: "ind1", text: "직무는 " + cc.roles.slice(0, 2).join(", ") + " 쪽이 잘 맞고, 사업 형태는 " + cc.forms[0] + "이에요." });
  ev.push({ sig: "ind2", text: c.yong.johu === null ? "조후가 크게 치우치지 않아 어떤 분야든 기반만 갖추면 됩니다." : "조후로 " + EL_HANJA[c.yong.johu] + "(" + EL_KO[c.yong.johu] + ")가 필요한 사주라, 사람을 만나 말하고 드러내는 자리에서 기운이 살아나요." });
  ev.push({ sig: "ind3", text: "식상 " + X.g.sik + "·재성 " + X.g.jae + "·관성 " + X.g.gwan + "의 배분이 이 조합을 받쳐요." });
  const tip = [
    "실력을 이름으로 남기는 일 — 강의·자문·문서 — 을 곁에 두면 " + (cc.kind === "1인전문직" ? "1인 법인이 오래가요." : cc.kind === "사업" ? "법인이 팀을 키우는 밑돌이 돼요." : "조직 안에서도 자리가 생겨요."),
    "지금 하는 일을 그대로 두고, 위 분야로 옮겨 가는 순서를 세 달 단위로 나눠 보세요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

/* =====================================================================
   전공 · 학과 · 계열 — 원국의 오행·격국·용신으로 학문 분야를 고른다
   ===================================================================== */
/* 오행별 학문 갈래 — 보완 오행(조후·용신)이 1순위, 일간 오행이 2순위 */
const MAJOR_FIELD = [
  { big: "인문·사회·교육", list: ["국문·영문·철학", "교육학·사회복지", "법학·행정학"], key: "사람과 글을 다루는" },
  { big: "경영·미디어·디자인", list: ["경영·마케팅", "미디어·광고", "시각·영상디자인"], key: "드러내고 알리는" },
  { big: "건축·환경·생명", list: ["건축·토목공학", "환경·에너지공학", "식품·생명과학"], key: "짓고 다스리는" },
  { big: "기계·재료·회계", list: ["기계·자동화공학", "신소재·재료공학", "회계·세무·경제"], key: "정확하게 맞추는" },
  { big: "컴퓨터·통계·물류", list: ["컴퓨터·정보통신", "통계·데이터", "산업공학·물류"], key: "흐름을 읽고 엮는" }
];
function chMajor(X) {
  const c = X.c, g = X.g;
  const dEl = STEM_EL[c.day.stem];
  const yongEl = c.yong.yong;
  const boWan = (c.yong.boWan === null || c.yong.boWan === undefined) ? yongEl : c.yong.boWan;
  const F = MAJOR_FIELD[boWan];
  const F2 = MAJOR_FIELD[yongEl === boWan ? dEl : yongEl];
  const q = String(X.q || "");
  const names = ((c.sinsal && c.sinsal.list) || []).map(function (x) { return x.name; });
  const has = function (kw) { return names.some(function (n) { return n.indexOf(kw) >= 0; }); };
  const age = chatNowYear(X.S) - c.birth.y + 1;
  const isSci = boWan === 2 || boWan === 3 || boWan === 4;
  const asksSide = /문과|이과/.test(q);
  const lead = asksSide
    ? X.nm + "문과·이과로 가르면 " + (isSci ? "이과" : "문과") + " 쪽 — " + F.list[0] + chPa(F.list[0], "i") + " 이 사주에 맞아요."
    : chLead(X, [
      X.nm + "전공은 " + F.big + " 쪽 — " + F.list[0] + "·" + F.list[1] + chPa(F.list[1], "i") + " 먼저 맞아요.",
      X.nm + "학과로 보면 " + F.list[0] + chPa(F.list[0], "i") + "나 " + F2.list[0] + " 쪽이에요."
    ]);
  const ev = [];
  ev.push({ sig: "mj0", text: STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") 일간에 " + mainGyeokName(c) + chRa(mainGyeokName(c)) + " " + F.key + " 재주가 살아 있어요." });
  ev.push({ sig: "mj1", text: "필요한 기운 " + EL_HANJA[yongEl] + "(" + EL_KO[yongEl] + ")" + (c.yong.johu === null ? "" : "·조후 " + EL_HANJA[c.yong.johu]) + "가 차는 " + F.big + " 계열에서 공부가 오래 가요." });
  ev.push({ sig: "mj2", text: "인성 " + g.in + "·식상 " + g.sik + "개라 " + (g.in >= 2 ? "이론·문서형 공부가 맞고, " : "책상보다 실습이 앞서고, ") + (g.sik >= 1 ? "발표·실습이 섞여야 성적이 나요." : "조용히 파고드는 과목에서 성적이 나요.") });
  if (has("문창") || has("학당")) ev.push({ sig: "mj3", text: "문창·학당이 원국에 앉아 있어 시험·논문 쪽으로 힘이 실려요." });
  const tip = [
    age >= 35
      ? "직장인이라면 전공보다 " + F.list[0] + " 계열 자격·단기 과정으로 붙이는 쪽이 빨라요."
      : "이론보다 실습·프로젝트가 많은 학과를 고르고, 복수전공은 " + F2.list[0] + chPa(F2.list[0], "ro") + " 붙이세요.",
    "지원 전에 그 학과 졸업생이 실제로 어디로 가는지 먼저 확인하세요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}
/* 직업 적성 — 학과를 말하지 않은 '적성·진로' 질문 */
function chCareer(X) {
  const c = X.c, S = X.S, g = X.g;
  const syn = synth(S);
  const cc = syn.career.concrete;
  const dEl = STEM_EL[c.day.stem];
  const lead = chLead(X, [
    X.nm + "적성은 " + cc.industries[0] + "·" + cc.industries[1] + " 쪽이에요.",
    X.nm + mainGyeokName(c) + "에 " + EL_KO[dEl] + " 일간이라 " + cc.industries[0] + " 쪽에서 힘이 나요."
  ]);
  const ev = [
    { sig: "cr0", text: "직무는 " + cc.roles.slice(0, 2).join("·") + "이고, 형태는 " + cc.forms[0] + "이 맞아요." },
    { sig: "cr1", text: "필요한 기운 " + EL_HANJA[c.yong.yong] + "(" + EL_KO[c.yong.yong] + ")" + chPa(EL_KO[c.yong.yong], "i") + " 채워지는 자리를 고르세요." },
    { sig: "cr2", text: "인성 " + g.in + "·식상 " + g.sik + "·관성 " + g.gwan + "개라 " + (g.sik >= 2 ? "만들어 내는 일" : g.gwan >= 2 ? "기준과 절차를 지키는 일" : g.in >= 2 ? "배운 것을 정리해 전하는 일" : "사람을 상대하는 일") + "이 오래 가요." }
  ];
  const tip = [
    "적성은 재주보다 오래 버티는 쪽에 있어요 — 3년 뒤 남는 일을 먼저 고르세요.",
    "지금 하는 일에서 " + cc.roles[0] + " 쪽 업무를 하나 맡아 보세요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

/* 앞으로 몇 해 중 그 궁성이 흔들리는 해만 추린다 — '언제'를 묻지 않은 질문의 궤적용 */
function chYearsTrouble(X, pos, kinds, span) {
  const out = [];
  const y0 = chatNowYear(X.S);
  for (let y = y0; y <= y0 + (span === undefined ? 4 : span); y++) {
    let sd = null;
    try { sd = seunDeep(X.c, y, X.d); } catch (e) { sd = null; }
    if (!sd) continue;
    const h = (sd.links.natalRels || []).filter(function (r) { return r.pos === pos; })[0];
    if (h && h.kinds.some(function (k) { return kinds.indexOf(k) >= 0; })) out.push(y);
  }
  return out;
}

/* 財星 여부 — '겁재'가 '재'로 잘못 걸리지 않게 정확히 본다 */
function chIsJae(tg) { return tg === "정재" || tg === "편재"; }

function chMoney(X) {
  const td = X.td, g = X.g, c = X.c, mc = X.mc, P = X.P || {};
  const jaeEl = mod(STEM_EL[c.day.stem] + 2, 5);
  const jn = c.elements[jaeEl];
  const ev = [];
  let lead;
  if (mc) {
    const okG = mc.grade === "최적기" || mc.grade === "귀인";
    lead = chLead(X, [
      X.nm + td.year + "년 " + mc.mm + "월 " + mc.gz + "월은 " + GRADE_KO[mc.grade] + " — " + mc.sTG + chPa(mc.sTG, "i") + " 얹혀 " + (P.sub.contract ? (okG ? "계약하기 좋은 달이에요." : mc.grade === "주의" ? "계약은 피하는 게 좋아요." : "계약해도 무난한 달이에요.") : (okG ? "돈이 붙는 달이에요." : mc.grade === "주의" ? "큰 결제와 계약은 미루는 게 좋아요." : "무리 없이 정리하는 달이에요.")) +
        (P.sub.contract && mc.deal && mc.deal.grade === "성사" && mc.deal.why.length ? " " + mc.deal.why.slice(0, 3).join("·") + chPa(mc.deal.why.slice(0, 3).join("·"), "i") + " 겹쳐 서명이 실제로 매듭지어지는 달이에요." : ""),
      td.year + "년 " + mc.mm + "월 " + mc.gz + "월은 " + mc.sTG + "·" + mc.bTG + " 자리라 " + (P.sub.contract ? "계약" : "돈") + " 쪽은 " + (mc.deal && mc.deal.grade === "성사" ? "성사 흐름이에요." : mc.deal && mc.deal.grade === "회피" ? "매끄럽지 않아요." : okG ? "풀리는 편이에요." : "무난해요.")
    ]);
    const mrel = mc.rels.filter(function (r) { return r.kinds.length; });
    if (mrel.length) {
      ev.push({ sig: "mm:" + mc.ym, text: chMonthCause(X.c, mc, 2) });
      if (mc.deal && mc.deal.grade === "성사" && mrel.some(function (r) { return r.pos === "월지" && (r.kinds.indexOf("해") >= 0 || r.kinds.indexOf("형") >= 0); }))
        ev.push({ sig: "mm2:" + mc.ym, text: "합과 관성으로 서명은 되지만 직장 자리가 흔들리는 달이라 특약·해지 조항을 직접 읽어 보세요." });
    } else ev.push({ sig: "mm:" + mc.ym, text: "원국과 직접 부딪히는 자리는 없어 무리만 피하면 무난해요." });
  } else if (X.none) {
    lead = chLead(X, [
      X.nm + "재물 그릇은 재성(" + EL_HANJA[jaeEl] + "·" + EL_KO[jaeEl] + ") " + jn + "개로 정해져 있어요 — " + (jn >= 4 ? "크게 돌지만 손에 남기기 어려우니 들어오는 즉시 나눠 묶으세요." : jn === 0 ? "비어 있어 번 만큼 새기 쉬우니 고정 저축부터 만드세요." : "고르게 있어 들어온 돈을 지키는 힘이 있어요."),
      X.nm + mainGyeokName(c) + "에 재성 " + jn + "개 — " + (jn >= 4 ? "돈이 크게 도는 대신 손에 남기기 어려운 구조예요." : jn === 0 ? "벌리는 힘보다 지키는 장치가 먼저 필요한 구조예요." : "들어온 돈을 지키는 힘은 있는 편이에요.")
    ]);
  } else {
    lead = chLead(X, [
      X.nm + chSeunName(td) + chGzPa(td.gz, "eun") + " " + td.sTG + "·" + td.bTG + " 자리라 재물은 " + (chIsJae(td.sTG) || chIsJae(td.bTG) ? "눈에 보이게 움직이는 해" : "크게 드러나지 않고 흐르는 해") + "예요 — 판정은 " + GRADE_KO_Y[td.flow.grade] + "예요.",
      td.year + "년 " + td.gz + chGzPa(td.gz, "eun") + " " + td.sTG + chPa(td.sTG, "i") + " 천간에, " + td.bTG + chPa(td.bTG, "i") + " 지지에 앉아 " + (td.flow.grade === "주의" ? "들어와도 새기 쉬운" : "들어온 만큼 지킬 수 있는") + " 구조예요."
    ]);
  }
  if (X.none) {
    const whN = c.natal.filter(function (n) { return WAREHOUSE[n.b]; }).length;
    ev.push({ sig: "jae:nat", text: "돈이 되는 일을 내 손으로 만드는 식상은 " + g.sik + "개" + (whN ? "이고 창고 자리(辰戌丑未)가 " + whN + "곳이라 큰돈은 막혔다가 한 번에 풀리는 방식이에요." : "이라 통로가 좁으니 자격·계약으로 버는 쪽이 남아요.") });
    if (td.daeun) ev.push({ sig: "jdu:" + td.daeun.gz, text: "지금 " + td.daeun.gz + " 대운(" + td.daeun.age + "~" + (td.daeun.age + 9) + "세)은 " + chTgPair(td.daeun) + " 기운이라 " + (chIsJae(td.daeun.tgS) || chIsJae(td.daeun.tgB) ? "돈이 실제로 도는 10년이에요." : "돈은 크게 드러나지 않고 쌓이는 10년이에요.") });
    let top = [];
    try {
      top = chScanTop(chScanYears(X, function (t) { return chWorkScore(c, t, sexRole(c), "money"); }, 5), 2);
    } catch (e) { top = []; }
    ev.push({ sig: "m5", text: top.length ? "앞으로 몇 해 중에서는 " + top.map(function (r) { return r.y + "년"; }).join("·") + "에 돈이 크게 도는 흐름이에요." : "앞으로 몇 해는 큰 목돈보다 현금 흐름을 고르게 다지는 쪽이 나아요." });
  } else {
    ev.push({ sig: "jae:" + td.year, text: "원국 재성(" + EL_HANJA[jaeEl] + "·" + EL_KO[jaeEl] + ")은 " + jn + "개로 " + (jn >= 4 ? "넘쳐 크게 돌지만 손에 남기기 어려워요." : jn === 0 ? "비어 벌어도 새기 쉬워요." : "고르게 있어 지키는 힘이 있어요.") });
    if (chIsJae(td.sTG) || chIsJae(td.bTG)) ev.push({ sig: "jae2:" + td.year, text: "세운에 재성이 직접 들어와 계약·수금·정산이 말이 아니라 실제 일로 이어져요." });
    else if (td.sTG.indexOf("관") >= 0 || td.bTG.indexOf("관") >= 0) ev.push({ sig: "jae3:" + td.year, text: "재물의 통로가 직책·계약·자격 쪽으로 열리는 해예요." });
    const gv = chGraveEv(td); if (gv) ev.push(gv);
    const rel = chRelEv(td, 1); if (rel) ev.push(rel);
  const sh = (td.flow.samhyeong || [])[0], shp = (td.flow.samhap || [])[0];
  if (sh) {
    const inMonth = sh.indexOf(X.c.month.branch) >= 0;
    ev.push({
      sig: "shy:" + td.year,
      text: sh.map(function (v) { return BRANCHES[v]; }).join("") + " 三刑이 완성돼 " + (inMonth
        ? "직장·서류·재물 기반이 함께 부딪히니 고정비·보증을 피하고 자문처럼 가벼운 체제로 가세요."
        : "돈·서류·거처가 한꺼번에 얽히니 순서를 정해 하나씩 처리하세요.")
    });
  } else if (shp) {
    ev.push({ sig: "shp:" + td.year, text: shp.set.map(function (v) { return BRANCHES[v]; }).join("") + " 三合 " + EL_HANJA[shp.el] + "局이 서서 " + EL_KO[shp.el] + " 기운이 한 덩어리로 뭉치는 해예요." });
  }
  }
  const goodM = (mc ? chFirstGood(X.months, td.year, mc.mm) : null) || chFirstGood(chatMonths(X.c, td.year + 1), td.year + 1, 0) || chBestMonths(X.months, td.year, 1)[0];
  const tip = [
    P.sub.contract
      ? (mc && mc.grade === "주의"
        ? "계약은 이 달을 피하고 " + (goodM ? (goodM.yy !== td.year ? goodM.yy + "년 " : "") + goodM.mm + "월 " + goodM.gz + chGzPa(goodM.gz, "ro") : "다음 무난한 달로") + " 미루세요."
        : "계약서는 특약·해지·보증 조항을 두 번 확인하고 그 달에 서명하세요.")
      : P.sub.invest
        ? "투자는 한 번에 넣지 말고 3분의 1씩 나눠 들어가세요."
        : "들어오는 즉시 3분의 1은 손대지 않는 통장으로 옮겨 두세요.",
    X.none
      ? "수입원을 두 갈래로 나누고, 큰 결제는 힘 실리는 달로 미루면 안전해요."
      : "수입원을 두 갈래로 나누고, 큰 결제는 " + (chBestMonths(X.months, td.year, 1).map(function (m) { return m.mm + "월"; })[0] || "무난한 달") + "로 미루면 안전해요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

function chHealth(X) {
  const c = X.c, td = X.td, mc = X.mc, P = X.P || {};
  const els = c.elements, mx = Math.max.apply(null, els), mxEl = els.indexOf(mx);
  const miss = chMissEls(c);
  const warn = chWarnMonths(X.months, td.year, 2);
  const ev = [];
  let lead;
  if (mc) {
    lead = chLead(X, [
      X.nm + td.year + "년 " + mc.mm + "월 " + mc.gz + "월은 " + GRADE_KO[mc.grade] + " — 몸은 " + EL_CARE_SHORT[BRANCH_EL[mc.branch]] + " 쪽을 살피세요.",
      mc.gz + "월은 " + BRANCHES[mc.branch] + "(" + EL_KO[BRANCH_EL[mc.branch]] + ") 기운이 들어와 " + EL_CARE_SHORT[BRANCH_EL[mc.branch]] + "이 예민해지는 달이에요."
    ]);
  } else if (X.none) {
    lead = chLead(X, [
      X.nm + "몸은 기운이 몰린 곳에서 먼저 신호가 와요 — 이 사주는 " + EL_HANJA[mxEl] + "(" + EL_KO[mxEl] + ") " + mx + "개" + (miss.length ? "에 " + miss.map(function (i) { return EL_HANJA[i]; }).join("·") + "가 비어 있어요." : "로 오행이 한쪽에 모여 있어요."),
      X.nm + "건강은 오행 배분에서 먼저 보여요 — " + EL_HANJA[mxEl] + "(" + EL_KO[mxEl] + ") " + mx + "개" + (miss.length ? ", " + miss.map(function (i) { return EL_KO[i]; }).join("·") + "는 아예 없어요." : ", 다섯 기운이 고루 갖춰져 있어요.")
    ]);
    if (X.tp && X.tp.wantsMonth && warn.length) ev.push({ sig: "hwm", text: "올해(" + td.year + "년) 조심할 달은 " + warn.map(chMLab).join("·") + chBeMonth(warn) + "." });
  } else if (warn.length) {
    lead = chLead(X, [
      X.nm + td.year + "년에 몸을 조심할 달은 " + warn.map(chMLab).join("·") + chBeMonth(warn) + ".",
      "조심할 달부터 말하면 " + warn.map(chMLab).join("·") + chBeMonth(warn) + " — " + td.year + "년에서 기운이 가장 눌리는 달이에요."
    ]);
  } else {
    lead = X.nm + td.year + "년은 큰 탈 없이 지나가는 편이에요. 몸은 " + EL_CARE_SHORT[mxEl] + " 쪽을 평소에 살피면 좋아요.";
  }
  ev.push({ sig: "mx:" + mxEl, text: EL_HANJA[mxEl] + "(" + EL_KO[mxEl] + ") 기운이 " + mx + "개로 가장 두터워 " + EL_CARE[mxEl] + " 쪽이 먼저 지쳐요." });
  if (miss.length) ev.push({ sig: "miss:" + miss.join(""), text: "반대로 " + miss.map(function (i) { return EL_HANJA[i] + "(" + EL_KO[i] + ")"; }).join("·") + " 기운이 아예 없어 그 자리가 약해요." });
  if (X.none) {
    if (td.daeun) ev.push({ sig: "hdu:" + td.daeun.gz, text: "지금 " + td.daeun.gz + " 대운은 " + BRANCHES[td.daeun.branch] + "(" + EL_KO[BRANCH_EL[td.daeun.branch]] + ") 기운이라 " + EL_CARE_SHORT[BRANCH_EL[td.daeun.branch]] + " 쪽을 10년 내내 챙기세요." });
    const risky = chYearsTrouble(X, "일지", ["충", "형", "해"], 4);
    ev.push({ sig: "h5", text: risky.length ? "앞으로 몇 해 중 " + risky.slice(0, 3).join("·") + "년은 몸의 리듬이 흔들리니 검진을 미리 잡아 두세요." : "앞으로 몇 해는 몸이 크게 흔들리는 해가 없어 지금 습관을 지키면 됩니다." });
  } else {
    const rs = chRelShort(td);
    if (rs) ev.push({ sig: "hrel:" + td.year, text: chSeunName(td) + "가 " + rs + chRa(rs) + " 잔병이 오래 끄는 달이 생겨요." });
    if (mc && mc.grade === "주의") ev.push({ sig: "hw:" + mc.ym, text: "이 달은 " + BRANCHES[mc.branch] + "이 원국과 " + (mc.rels.filter(function (r) { return r.kinds.length; }).map(function (r) { return r.kinds.map(chRelKo).join("·"); }).join(", ") || "부딪히지 않아") + " 얽혀 있어요." });
  }
  const tip = [
    P.sub.surgery
      ? (mc && mc.grade !== "주의"
        ? "이 달은 수술·검사에 무난하니, 전날 잠을 충분히 자고 들어가세요."
        : "수술·검사는 " + (chFirstGood(X.months, td.year, mc ? mc.mm : 0) || chBestMonths(X.months, td.year, 1)[0] || { mm: "" }).mm + "월로 잡고, 그 전에 미리 검진해 두세요.")
      : "잠과 식사 시간을 먼저 고정하고, 검진은 " + (warn.length ? warn[0].mm + "월 전" : "연초") + "에 한 번 받아 두세요.",
    EL_TIP[mxEl]
  ];
  return { lead: lead, ev: ev, tip: tip };
}

function chSpouse(X) {
  const c = X.c, td = X.td, rol = sexRole(c), n = c.elements[rol.spouseEl];
  /* 20세 미만은 결혼한 성인 기준의 조언을 쓰지 않는다 */
  if (chatNowYear(X.S) - c.birth.y + 1 < 20) return chLoveYoung(X, "spouse");
  const ev = [];
  const lead = chLead(X, [
    X.nm + "배우자 자리는 일지 " + BRANCHES[c.day.branch] + "(" + BRANCH_KO[c.day.branch] + ")이고 " + rol.spouseShort + "이 " + n + "개예요 — " + (n === 0 ? "인연이 늦게 오는 대신 한 번 맺으면 길게 가요." : n >= 4 ? "인연이 여러 번 겹칠 수 있어 한 사람에게 집중하는 게 좋아요." : "인연의 자리가 한 번 잡히면 오래 가는 편이에요."),
    "배우자를 보는 자리는 일지 " + BRANCHES[c.day.branch] + "이고, " + rol.spouseShort + " " + n + "개가 그 자리를 받쳐요."
  ]);
  const dayRels = (c.relations || []).filter(function (r) { return r.a === "일지" || r.b === "일지"; });
  const natLine = dayRels.length
    ? { sig: "snat", text: "원국에서도 일지 " + BRANCHES[c.day.branch] + chBrPa(c.day.branch, "eun") + " " + dayRels.map(function (r) { const other = r.a === "일지" ? r.sb : r.sa; return other + chGzPa(other, "gwa") + " " + r.kinds.map(chRelKo).join("·"); }).join(", ") + " 관계예요." }
    : { sig: "snat2", text: "원국에서 일지 " + BRANCHES[c.day.branch] + chBrPa(c.day.branch, "eun") + " 다른 자리와 부딪히지 않아 배우자 인연이 잔잔한 편이에요." };
  if (X.none) {
    ev.push(natLine);
    const risky = chYearsTrouble(X, "일지", ["충", "형", "해", "파"], 4);
    ev.push({ sig: "s5", text: risky.length ? "앞으로 몇 해 중 " + risky.slice(0, 3).join("·") + "년에 일지가 흔들리니 그때는 결정을 한 박자 늦추세요." : "앞으로 몇 해는 일지가 크게 흔들리지 않아 관계를 안정적으로 다질 수 있어요." });
  } else {
    const hit = (td.links.natalRels || []).filter(function (r) { return r.pos === "일지"; })[0];
    if (hit) ev.push({ sig: "srel:" + td.year, text: chSeunName(td) + "의 " + chSeunBr(td) + bJ(td.yb, "i") + " 일지 " + BRANCHES[c.day.branch] + bJ(c.day.branch, "gwa") + " " + hit.kinds.map(chRelKo).join("·") + " 관계라 " + (hit.kinds.indexOf("해") >= 0 ? "서운함이 조용히 쌓이기 쉬워요." : hit.kinds.indexOf("충") >= 0 ? "생활 조건을 두고 부딪히기 쉬워요." : hit.kinds.indexOf("형") >= 0 ? "말투에서 마찰이 생겨요." : "관계가 부드럽게 이어져요.") });
    else ev.push({ sig: "srel:" + td.year, text: chSeunName(td) + "는 일지와 직접 부딪히지 않아 부부 사이가 잔잔한 해예요." });
    if (dayRels.length) ev.push(natLine);
    if (/해는|어느\s*해|몇\s*년|언제/.test(String(X.q || ""))) {
      const risky = chYearsTrouble(X, "일지", ["충", "해", "형"], 4);
      ev.push({ sig: "srisk", text: risky.length ? "앞으로 5년 중에서는 " + risky.slice(0, 3).map(function (y) { return y + "년"; }).join(", ") + "에 일지가 흔들려요." : "앞으로 5년은 일지가 크게 흔들리지 않아요." });
    }
  }
  const gy = chGyounEv(td); if (gy) ev.push(gy);
  const tip = [
    "서운한 건 그날 말로 풀고, 고맙다는 말을 먼저 꺼내 두세요.",
    "큰 결정은 하루 두고 다시 이야기하면 다툼이 줄어요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

/* 청소년·학생의 인연 — 결혼한 성인 조언을 쓰지 않고, 지금 해야 할 관계 연습과 앞으로의 인연 창을 말한다 */
function chLoveYoung(X, mode) {
  const c = X.c, rol = sexRole(c), n = c.elements[rol.spouseEl];
  const age = chatNowYear(X.S) - c.birth.y + 1;
  const rows = chScanYears(X, function (td) { return chMarryScore(c, td, rol); }, 26)
    .filter(function (r) { return r.age >= 22 && r.age <= 36; });
  const top = chScanTop(rows, 2);
  const names = ((c.sinsal && c.sinsal.list) || []).map(function (x) { return x.name; });
  const charm = names.indexOf("도화살") >= 0 ? "사람을 끄는 힘이 있어 친구 사이에서도 눈에 띄는 편이에요"
    : n === 0 ? "인연이 늦게 오는 대신 한 사람에게 깊어지는 결이에요"
      : n >= 4 ? "호감이 여러 갈래로 번지기 쉬운 결이에요"
        : "한 사람에게 오래 깊어지는 결이에요";
  const yrs = top.map(function (r) { return r.y + "년(" + r.age + "세)"; }).join("·");
  const span = top.length ? (top[0].age <= 29 ? "20대 후반~30대" : "30대") : "20대 후반~30대";
  const du = top.length && top[0].td && top[0].td.daeun ? top[0].td.daeun.gz + " 대운" : "";
  const lead = mode === "when"
    ? X.nm + "지금은 " + age + "세 학생 시기라 결혼을 논할 때는 아니에요. 인연의 문은 " + span + "에 크게 열려요."
    : X.nm + "지금은 아직 학생·청소년 시기라 당장 결혼을 논할 때는 아니에요.";
  const ev = [];
  ev.push({ sig: "yl0", text: "훗날 인연은 배우자 자리 일지 " + BRANCHES[c.day.branch] + "와 " + rol.spouseShort + " " + n + "개를 보면 " + charm + "." });
  if (top.length) ev.push({ sig: "yl1", text: span + "인 " + yrs + "에 인연의 문이 크게 열려요" + (du ? " — " + du + " 시기예요" : "") + "." });
  else ev.push({ sig: "yl1b", text: "20대 후반에서 30대 사이에 인연의 문이 열리니 그 전에 사람을 보는 눈을 길러 두세요." });
  ev.push({ sig: "yl2", text: "지금은 학교와 친구 사이의 관계가 훗날 인연의 바탕이 되니, 사람을 오래 보는 눈을 만들어 두세요." });
  const tip = [
    "지금은 친구·선후배와 부딪혀도 먼저 사과하고 다시 말 거는 연습이 훗날 인연의 바탕이 돼요.",
    "좋아하는 마음이 생기면 숨기지 말고 한 걸음씩 표현해 보세요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

function chChild(X) {
  const c = X.c, td = X.td, rol = sexRole(c), n = c.elements[rol.childEl];
  const preg = /임신|출산|태몽|첫째|둘째|셋째/.test(String(X.q || ""));
  const ev = [];
  const lead = chLead(X, preg ? [
    X.nm + "임신·출산은 시지 " + (c.hour ? STEMS[c.hour.stem] + BRANCHES[c.hour.branch] : "자리") + "와 자식성(" + rol.childShort + ") " + n + "개로 보는데, " +
      (n === 0 ? "자리가 비어 시기가 늦게 잡히니 서두르지 마세요." : "무리 없이 잡히는 자리예요.") +
      (td.daeun ? " 지금 " + td.daeun.gz + " 대운에 자식성 뿌리가 " + (rootsIn(c, td.daeun.branch, rol.childEl) ? "있어요." : "없어 세운이 채워 줘야 해요.") : ""),
    X.nm + "임신·출산은 몸이 먼저라 시지와 자식성(" + rol.childShort + " " + n + "개)을 함께 봐요."
  ] : [
    X.nm + (c.hour ? "자녀 자리는 시주 " + STEMS[c.hour.stem] + BRANCHES[c.hour.branch] + "이고 " : "시주를 몰라 자녀 자리는 비어 있고 ") + "자식성(" + rol.childShort + ")이 " + n + "개예요 — " + (n === 0 ? "인연이 담백한 대신 서두르지 않아도 제때 와요." : n >= 3 ? "자녀 일로 움직일 일이 잦아요." : "무난하게 이어지는 인연이에요."),
    "자식성은 " + rol.childShort + " " + n + "개" + (c.hour ? "에 시주 " + STEMS[c.hour.stem] + BRANCHES[c.hour.branch] + chGzPa(STEMS[c.hour.stem] + BRANCHES[c.hour.branch], "ro") : "로") + " 봐요."
  ]);
  if (X.none) {
    if (c.hour) {
      const hourRels = (c.relations || []).filter(function (r) { return r.a === "시지" || r.b === "시지"; });
      ev.push(hourRels.length
        ? { sig: "cnat", text: "원국에서 시지 " + BRANCHES[c.hour.branch] + chBrPa(c.hour.branch, "eun") + " " + hourRels.map(function (r) { const other = r.a === "시지" ? r.sb : r.sa; return other + chGzPa(other, "gwa") + " " + r.kinds.map(chRelKo).join("·"); }).join(", ") + " 관계로 짜여 있어요." }
        : { sig: "cnat2", text: "원국 시지 " + BRANCHES[c.hour.branch] + chBrPa(c.hour.branch, "eun") + " 다른 자리와 부딪히지 않아 자녀 자리가 잔잔해요." });
    }
    if (td.daeun) ev.push({ sig: "cdu2:" + td.daeun.gz, text: "지금 " + td.daeun.gz + " 대운에는 자식성(" + EL_KO[rol.childEl] + ") " + (rootsIn(c, td.daeun.branch, rol.childEl) ? "뿌리가 있어 10년 동안 자녀 자리가 단단해요." : "뿌리가 없어 해마다 세운으로 다시 채워져요.") });
    const risky = chYearsTrouble(X, "시지", ["충", "형", "해"], 4);
    ev.push({ sig: "c5", text: risky.length ? "앞으로 몇 해 중 " + risky.slice(0, 3).join("·") + "년에 자녀 자리가 움직이니 그때 대화를 미리 열어 두세요." : "앞으로 몇 해는 자녀 자리가 크게 흔들리지 않아요." });
  } else {
    const hit = c.hour ? (td.links.natalRels || []).filter(function (r) { return r.pos === "시지"; })[0] : null;
    if (hit) ev.push({ sig: "crel:" + td.year, text: chSeunName(td) + "의 " + chSeunBr(td) + bJ(td.yb, "i") + " 시지 " + BRANCHES[c.hour.branch] + bJ(c.hour.branch, "gwa") + " " + hit.kinds.map(chRelKo).join("·") + " 관계라 " + (hit.kinds.indexOf("충") >= 0 ? "자녀가 자리를 옮기는 일이 생겨요." : hit.kinds.indexOf("형") >= 0 ? "진로·이동 문제로 조율할 일이 생겨요." : "자녀와의 관계가 가까워져요.") });
    else ev.push({ sig: "crel:" + td.year, text: "시주가 세운과 직접 부딪히지 않아 자녀 문제는 잔잔하게 흐르는 해예요." });
    if (c.hour) {
      const hourRels = (c.relations || []).filter(function (r) { return r.a === "시지" || r.b === "시지"; });
      if (hourRels.length) ev.push({ sig: "cnat", text: "원국에서 시지 " + BRANCHES[c.hour.branch] + chBrPa(c.hour.branch, "eun") + " " + hourRels.map(function (r) { const other = r.a === "시지" ? r.sb : r.sa; return other + chGzPa(other, "gwa") + " " + r.kinds.map(chRelKo).join("·"); }).join(", ") + " 관계로 짜여 있어요." });
    }
    if (td.daeun) ev.push({ sig: "cdu:" + td.daeun.gz, text: "대운 " + td.daeun.gz + "에는 자식성(" + EL_KO[rol.childEl] + ") " + (rootsIn(c, td.daeun.branch, rol.childEl) ? "뿌리가 있어 10년 동안 자녀 자리가 단단해요." : "뿌리가 없어 해마다 세운으로 다시 채워져요.") });
  }
  const tip = preg ? [
    "임신·출산은 병원 일정이 먼저예요 — 시지와 자식성이 서는 해에 검진을 함께 잡으세요.",
    "몸을 조심할 달은 무리한 이동·야근을 비우고, 사주는 참고로만 두세요."
  ] : [
    "조언보다 기다림이 약이 돼요. 대화의 문을 먼저 여세요.",
    "금전 지원은 미리 선을 정해 두면 관계가 오래가요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

/* 연도를 말하지 않은 '내 사주 어때?' — 원국 + 지금 대운 + 앞으로의 궤적 */
function chOverview(X) {
  const c = X.c, g = X.g, td = X.td, du = td.daeun, m = mulsangText(c);
  const dEl = STEM_EL[c.day.stem];
  const gyeokOne = c.gyeok.isWealth ? "돈과 실속을 보는 눈이 밝은 사람"
    : c.gyeok.isOfficer ? "책임과 자리를 지키는 힘이 좋은 사람"
      : c.gyeok.isOutput ? "만들어 내고 알리는 재주가 있는 사람"
        : c.gyeok.isResource ? "배우고 정리하는 힘이 좋은 사람"
          : "스스로 판을 만드는 사람";
  const lead = chLead(X, [
    X.nm + "뼈대부터 보면 " + STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") 일간에 " + mainGyeokName(c) + ", " + c.strength.label + "(" + c.strength.pct + "%) — " + gyeokOne + "이에요.",
    X.nm + "이 사주는 " + mainGyeokName(c) + "에 " + c.strength.label + "(" + c.strength.pct + "%)이고, 물상은 ‘" + m.img + "’이에요."
  ]);
  const ev = [];
  ev.push({ sig: "ov1", text: "관성 " + g.gwan + "·재성 " + g.jae + "·식상 " + g.sik + "·인성 " + g.in + "개로 짜여 " + (g.jae >= g.gwan ? "현실 감각과 실속이 앞서요." : g.gwan > 0 ? "책임과 절차가 앞서요." : "내 힘으로 판을 만드는 쪽이에요.") });
  ev.push({ sig: "ov2", text: "필요한 기운은 " + EL_HANJA[c.yong.yong] + "(" + EL_KO[c.yong.yong] + ")" + (c.yong.johu === null ? "" : ", 조후로는 " + EL_HANJA[c.yong.johu] + "(" + EL_KO[c.yong.johu] + ")") + "이에요." });
  if (du) ev.push({ sig: "ov3", text: "지금은 " + du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세)의 " + chDuPos(td) + "이라 " + (TG_FLOW[du.tgS] || "무난한 흐름") + "이 바탕이에요." });
  let best = null, worst = null;
  try {
    const rows = chScanYears(X, function (t) { return { score: t.flow.score, why: [] }; }, 4);
    best = rows.slice().sort(function (a, b) { return b.score - a.score; })[0];
    worst = rows.slice().sort(function (a, b) { return a.score - b.score; })[0];
  } catch (e) { best = null; }
  if (best && worst) ev.push({ sig: "ov4", text: "앞으로 몇 해로는 " + best.y + "년이 가장 가볍고 " + worst.y + "년이 가장 무거워요." });
  const tip = ["진로·인연·재물·건강 중 어디부터 볼까요? ‘언제’를 붙여 물으시면 그 해까지 짚어 드려요.", EL_HELP[c.yong.yong]];
  return { lead: lead, ev: ev, tip: tip };
}

/* ---------- D-2. '언제' — 앞으로 10년을 실제로 훑어 때를 고른다 ---------- */
/* 세운 지지 글자 — 원국 지지(relations의 b)와 헷갈리지 않게 따로 둔다 */
function chSeunBr(td) { return BRANCHES[td.yb]; }
/* 원국 지지 → 12신살 이름 */
function chS12(c, bi) {
  const ref = c.year.branch;
  return S12_NAMES[mod(bi - mod(SAMHAP_LS[ref] - 3, 12), 12)];
}
/* 홍란(紅鸞)·천희(天喜) — 년지 기준 */
function chHonglan(c) { return mod(3 - c.year.branch, 12); }
function chCheonhui(c) { return mod(chHonglan(c) + 6, 12); }

function chScanYears(X, score, span) {
  const c = X.c, d = X.d || buildDaeun(c);
  const y0 = Math.max(chatNowYear(X.S), c.birth.y);
  const rows = [];
  for (let y = y0; y <= y0 + (span === undefined ? 9 : span); y++) {
    let td = null;
    try { td = seunDeep(c, y, d); } catch (e) { td = null; }
    if (!td) continue;
    let s = null;
    try { s = score(td); } catch (e) { s = null; }
    rows.push({ y: y, td: td, age: y - c.birth.y + 1, score: s && s.score ? s.score : 0, why: (s && s.why) || [] });
  }
  return rows;
}
/* 점수가 높은 순서로 n개, 다시 연도 순으로 돌려준다 */
function chScanTop(rows, n) {
  const sorted = rows.slice().sort(function (a, b) { return (b.score - a.score) || (a.y - b.y); });
  const top = [];
  for (let i = 0; i < sorted.length && top.length < (n || 2); i++) {
    if (sorted[i].score > 1.2) top.push(sorted[i]);
  }
  if (!top.length && sorted.length) top.push(sorted[0]);
  return top.sort(function (a, b) { return a.y - b.y; });
}
function chScanWorst(rows) {
  const bad = rows.filter(function (r) { return r.score < -1.2; })
    .sort(function (a, b) { return a.score - b.score; })[0];
  return bad || null;
}
/* 배우자성(남=재성·여=관살) 투출·입성 + 일지 合 + 홍란·천희·도화 + 교운기 */
function chMarryScore(c, td, rol) {
  const why = [];
  let sc = 0;
  const dayBr = BRANCHES[c.day.branch];
  const sTG = td.sTG || (td.flow && td.flow.sTG) || "";
  const bTG = td.bTG || (td.flow && td.flow.bTG) || "";
  const neg = function (k) { return k === "충" || k === "형" || k === "해" || k === "파"; };
  if (rol.spouseTG.indexOf(sTG) >= 0) { sc += 3.2; why.push("천간 " + STEMS[td.ys] + "의 " + rol.spouseShort + " 투출"); }
  if (rol.spouseTG.indexOf(bTG) >= 0) { sc += 2.4; why.push("지지 " + chSeunBr(td) + "의 " + rol.spouseShort + " 입성"); }
  else if (!why.length && tgInBranch(c, td.yb, rol.spouseTG)) { sc += 1.0; why.push("숨은 " + rol.spouseShort); }
  const hit = (td.links.natalRels || []).filter(function (r) { return r.pos === "일지"; })[0];
  if (hit) {
    if (hit.kinds.indexOf("합") >= 0) { sc += 2.8; why.push("일지 " + dayBr + chGzPa(dayBr, "gwa") + "의 육합"); }
    else if (hit.kinds.indexOf("반합") >= 0) { sc += 1.9; why.push("일지 " + dayBr + chGzPa(dayBr, "gwa") + "의 반합"); }
    if (hit.kinds.some(neg)) sc -= 2.2;
  }
  (td.links.samhap || []).forEach(function (g) {
    if (g.set.indexOf(c.day.branch) >= 0 && why.length < 3) { sc += 1.4; why.push(g.n + " 삼합"); }
  });
  if (td.yb === chHonglan(c)) { sc += 1.8; why.push("홍란"); }
  if (td.yb === chCheonhui(c)) { sc += 1.5; why.push("천희"); }
  if (chS12(c, td.yb) === "도화살") { sc += 1.3; why.push("도화"); }
  if ((CHEONEUL[c.day.stem] || []).indexOf(td.yb) >= 0) { sc += 0.8; why.push("천을귀인"); }
  if (td.gyoun && td.gyoun.delta === 0) { sc += 1.2; why.push("대운 교체"); }
  if (td.flow.grade === "최적기") sc += 0.8;
  else if (td.flow.grade === "귀인") sc += 0.4;
  else if (td.flow.grade === "주의") sc -= 1.0;
  return { score: sc, why: why };
}
/* 일(취업·이직·창업)과 재물 — 관성·재성 투출·입성 + 월지 合 + 귀인·역마·개고 */
function chWorkScore(c, td, rol, kind) {
  const why = [];
  let sc = 0;
  const money = kind === "money";
  const retire = kind === "retire";
  const star = money ? "재성" : retire ? "식상" : "관성";
  const tgs = money ? ["정재", "편재"] : retire ? ["식신", "상관"] : ["정관", "편관"];
  const monthBr = BRANCHES[c.month.branch];
  const sTG = td.sTG || (td.flow && td.flow.sTG) || "";
  const bTG = td.bTG || (td.flow && td.flow.bTG) || "";
  const neg = function (k) { return k === "충" || k === "형" || k === "해" || k === "파"; };
  if (tgs.indexOf(sTG) >= 0) { sc += retire ? 1.8 : 3.0; why.push("천간 " + STEMS[td.ys] + "의 " + star + " 투출"); }
  if (tgs.indexOf(bTG) >= 0) { sc += retire ? 1.4 : 2.4; why.push("지지 " + chSeunBr(td) + "의 " + star + " 입성"); }
  else if (!why.length && tgInBranch(c, td.yb, tgs)) { sc += 0.9; why.push("숨은 " + star); }
  const hit = (td.links.natalRels || []).filter(function (r) { return r.pos === "월지"; })[0];
  if (hit) {
    if (hit.kinds.indexOf("합") >= 0) { sc += 2.5; why.push("직장 자리 " + monthBr + chGzPa(monthBr, "gwa") + "의 육합"); }
    else if (hit.kinds.indexOf("반합") >= 0) { sc += 1.6; why.push("직장 자리 " + monthBr + chGzPa(monthBr, "gwa") + "의 반합"); }
    if (hit.kinds.some(neg)) sc -= 2.0;
  }
  if ((CHEONEUL[c.day.stem] || []).indexOf(td.yb) >= 0) { sc += 0.8; why.push("천을귀인"); }
  if (chS12(c, td.yb) === "역마살") { sc += 0.7; why.push("역마"); }
  if ((money || retire) && (td.links.grave || []).some(function (g) { return g.kind === "개고"; })) { sc += 1.8; why.push("창고 개고"); }
  if (td.gyoun && td.gyoun.delta === 0) { sc += retire ? 1.4 : 1.1; why.push("대운 교체"); }
  if (td.flow.grade === "최적기") sc += 0.8;
  else if (td.flow.grade === "귀인") sc += 0.4;
  else if (td.flow.grade === "주의") sc -= 0.9;
  return { score: sc, why: why };
}
/* 근거 조각들을 'A와 B가' 꼴로 잇는다 */
function chWhyPhrase(list, max) {
  const L = (list || []).slice(0, max || 2);
  if (!L.length) return "";
  const head = L.slice(0, L.length - 1).map(function (x) { return x + chPa(x, "gwa"); }).join(" ");
  const last = L[L.length - 1] + chPa(L[L.length - 1], "i");
  return head ? head + " " + last : last;
}
function chTimeClose(kind) {
  if (kind === "marry") return "인연이 실제로 이어지는 해";
  if (kind === "romance") return "마음이 먼저 움직이는 해";
  if (kind === "work") return "자리를 옮기기 좋은 해";
  if (kind === "startup") return "새 일을 시작하기 좋은 해";
  if (kind === "retire") return "회사를 나오기 좋은 해";
  return "돈이 크게 도는 해";
}
/* 한 해 문장 — "2028년 戊申(24세)은 천간 戊의 재성 투출과 일지 戌과의 반합이 겹쳐 …" */
function chTimeYearText(row, kind) {
  const ph = chWhyPhrase(row.why, 2);
  const head = row.y + "년 " + row.td.gz + "(" + row.age + "세)" + chPa(row.age + "세", "eun");
  if (!ph) return head + " 흐름이 무난해 " + chTimeClose(kind) + "예요.";
  return head + " " + ph + " 겹쳐 " + chTimeClose(kind) + "예요.";
}
function chTimeLead(X, kind, top) {
  const nm = X.name ? X.name + " 님, " : "";
  const age = chatNowYear(X.S) - X.c.birth.y + 1;
  const label = kind === "marry" ? (age >= 45 ? "인연의 때" : "결혼·인연") : kind === "romance" ? "연애의 때" : kind === "work" ? "일의 때" : kind === "startup" ? "새 일의 때" : kind === "retire" ? "퇴직의 때" : "재물의 때";
  const one = function (r) { return r.y + "년 " + r.td.gz + "(" + r.age + "세)"; };
  if (!top.length) return nm + label + chPa(label, "eun") + " 앞으로 10년 안에 크게 열리는 해가 드물어요. 흐름을 고르게 쓰는 쪽이 좋아요.";
  if (top.length === 1) return nm + label + chPa(label, "eun") + " " + one(top[0]) + "에 가장 크게 열려요.";
  return nm + label + chPa(label, "eun") + " " + one(top[0]) + ", " + one(top[1]) + " 순서로 열려요.";
}
function chTimeTips(kind, age) {
  if (kind === "marry") {
    return [
      "곁에 사람이 이미 있으면 그 해에 관계를 새로 다지고, 없으면 소개·모임에서 먼저 다가가 보세요.",
      "좋은 해에 만난 사람을 오래 보는 쪽이 결국 남아요.",
      age >= 40 ? "새로 맺는 것보다 곁의 관계를 매듭짓는 쪽이 오래가요." : "먼저 마음을 여는 쪽이 이 사주에 맞아요."
    ];
  }
  if (kind === "romance") {
    return [
      "마음이 가는 사람에게 먼저 말을 거는 쪽이 맞아요.",
      "만남은 소개·모임처럼 사람을 통해 오니 그 자리를 피하지 마세요.",
      "좋아하는 마음은 오래 숨기지 말고 한 번에 한 걸음씩 보여 주세요."
    ];
  }
  if (kind === "work") {
    return [
      "좋은 해에는 서류·지원을 미루지 말고 그 안에 끝내세요.",
      "자리를 옮길 때는 연봉보다 3년 뒤 남는 일을 먼저 보세요.",
      "그 해 봄과 가을에 기회가 한 번씩 오니 둘 다 확인하세요."
    ];
  }
  if (kind === "startup") {
    return [
      "법인·사업자 서류는 그 해 안에 끝내고, 첫 계약을 하나 남겨 두세요.",
      "초기 1년은 고정비를 작게 잡고, 수입은 두 갈래로 나누세요.",
      "혼자 다 하지 말고 세무·문서를 봐 줄 사람을 곁에 두세요."
    ];
  }
  if (kind === "retire") {
    return [
      "퇴직금·연금·보험 서류는 그 해 안에 끝내 두세요.",
      "나온 다음 할 일을 하나 정해 두고 매듭지으면 다음 해가 편해요.",
      "마무리는 서류로 남기세요. 말로만 끝내면 뒤가 지저분해져요."
    ];
  }
  return [
    "좋은 해에는 들어온 돈의 3분의 1을 손대지 않는 통장으로 옮겨 두세요.",
    "큰 지출은 그 해의 좋은 달로 미루면 새는 돈이 줄어요.",
    "한 번에 크게 거는 것보다 두 갈래로 나눠 굴리는 쪽이 오래 남아요."
  ];
}
function chWhen(X, kind) {
  const c = X.c, rol = sexRole(c);
  const age0 = chatNowYear(X.S) - c.birth.y + 1;
  const rows = chScanYears(X, function (td) {
    if (kind === "marry" || kind === "romance") return chMarryScore(c, td, rol);
    return chWorkScore(c, td, rol, kind === "money" ? "money" : kind === "retire" ? "retire" : "work");
  }, 9);
  const top = chScanTop(rows, 2);
  const ev = [];
  top.forEach(function (r) { ev.push({ sig: "when:" + kind + ":" + r.y, text: chTimeYearText(r, kind) }); });
  const worst = chScanWorst(rows);
  if (worst) {
    const bad = (kind === "marry" || kind === "romance") ? "배우자 자리가 흔들려" : kind === "money" ? "들어온 돈이 새기 쉬워" : "직장 자리가 흔들려";
    ev.push({ sig: "whenwarn:" + kind + ":" + worst.y, text: "반대로 " + worst.y + "년 " + worst.td.gz + "(" + worst.age + "세)" + chPa(worst.age + "세", "eun") + " " + bad + " 서두르지 않는 게 좋아요." });
  }
  return {
    lead: [chTimeLead(X, kind, top)],
    ev: ev,
    tip: chTimeTips(kind, age0)
  };
}
function chSpouseTime(X) {
  if (chatNowYear(X.S) - X.c.birth.y + 1 < 20) return chLoveYoung(X, "when");
  return chWhen(X, "marry");
}
function chWorkTime(X) { return chWhen(X, "work"); }
function chStartupTime(X) { return chWhen(X, "startup"); }
function chMoneyTime(X) { return chWhen(X, "money"); }
function chRetireTime(X) { return chWhen(X, "retire"); }

/* 연애·인연 질문 — 결혼한 사람에게 하는 조언이 아니라 만남의 결로 답한다 */
function chRomance(X) {
  const c = X.c, rol = sexRole(c);
  if (chatNowYear(X.S) - c.birth.y + 1 < 20) return chLoveYoung(X, "romance");
  const rows = chScanYears(X, function (td) { return chMarryScore(c, td, rol); }, 5);
  const top = chScanTop(rows, 2);
  const names = (c.sinsal.list || []).map(function (x) { return x.name; });
  const nSp = c.elements[rol.spouseEl];
  const charm = names.indexOf("도화살") >= 0 ? "원국에 도화가 있어 사람을 끄는 힘이 있어요" : names.some(function (n) { return /홍란|천희/.test(n); }) ? "인연을 부르는 별이 원국에 앉아 있어요" : nSp === 0 ? "배우자성(" + rol.spouseShort + ")이 원국에 비어 있어 인연이 늦게 오는 편이에요" : "크게 드러나는 매력보다 한 사람에게 깊어지는 결이에요";
  const lead = X.nm + "인연은 " + charm + ". " + chTimeLead(X, "romance", top).replace(/^[^,]*, /, "");
  const ev = [];
  top.forEach(function (r) { ev.push({ sig: "rom:" + r.y, text: chTimeYearText(r, "romance") }); });
  ev.push({ sig: "romnat", text: "배우자를 보는 자리는 일지 " + BRANCHES[c.day.branch] + "이고 " + rol.spouseShort + "이 " + nSp + "개라, " + (nSp === 0 ? "기회가 와도 내가 잡아야 남아요." : nSp >= 4 ? "인연이 여러 번 겹치니 한 사람에게 집중하세요." : "만나면 오래 가는 자리예요.") });
  return { lead: [lead], ev: ev, tip: chTimeTips("romance", 0) };
}

/* '언제' 질문을 시기 스캔으로 보낼지 판단 */
function chatWhenTopic(q, P) {
  const s = String(q === null || q === undefined ? "" : q);
  if (!P || !P.when) return null;
  if (P.why) return null;
  if (/대운|용신|조후|격국|신살|공망|개고|입묘|물상|십신/.test(s)) return null;
  if (/결혼|혼인|상견례|연애|인연|이성|애인|배우자|만남|신부|신랑/.test(s)) return "spouseTime";
  if (/퇴직|퇴사|은퇴|사직|명예퇴직/.test(s)) return "retireTime";
  if (/취업|이직|전직|재취업|면접|채용|입사|자리\s*옮/.test(s)) return "workTime";
  if (/창업|개업|법인|사업자|사업\s*시작|프리랜서/.test(s)) return "startupTime";
  if (/재물|돈|대박|목돈|수입|투자|계약|수금|정산/.test(s)) return "moneyTime";
  if (/진로|직장|회사/.test(s)) return "workTime";
  return null;
}

function chAge(X) {
  const c = X.c, tp = X.tp;
  const y0 = tp.from, y1 = Math.min(tp.to, tp.from + 20);
  const rows = [];
  for (let y = y0; y <= y1; y++) { try { rows.push(seunDeep(c, y, X.d)); } catch (e) { /* 건너뜀 */ } }
  if (!rows.length) return chYear(X);
  const past = y1 < chatNowYear(X.S);
  const best = rows.slice().sort(function (a, b) { return b.flow.score - a.flow.score; })[0];
  const worst = rows.slice().sort(function (a, b) { return a.flow.score - b.flow.score; })[0];
  const gyRow = rows.filter(function (r) { return r.gyoun && r.gyoun.delta === 0; })[0];
  const du0 = rows[0].daeun;
  const ev = [];
  const lead = chLead(X, [
    X.nm + tp.label + " 무렵" + (past ? "은 " : "은 ") + (gyRow ? gyRow.gyoun.from + "에서 " + gyRow.gyoun.to + chGzPa(gyRow.gyoun.to, "ro") + " 대운이 바뀌는 " + gyRow.year + "년이 " + (past ? "갈림길이었어요." : "갈림길이에요.") : du0 ? du0.gz + " 대운(" + du0.age + "~" + (du0.age + 9) + "세) 안에 " + (past ? "있었어요." : "들어 있어요.") : "대운이 시작되기 전이에요."),
    tp.label + " 무렵" + (past ? "을 돌아보면 " : "은 ") + (gyRow ? "대운이 바뀌는 " + gyRow.year + "년이 가장 큰 변수" + (past ? "였어요." : "예요.") : "한 해씩 결이 달라요.")
  ]);
  if (gyRow && gyRow.daeun) ev.push({ sig: "agy:" + gyRow.year, text: gyRow.year + "년부터 10년 결이 " + gyRow.daeun.gz + " 대운의 " + chTgPair(gyRow.daeun) + chPa(chTgPair(gyRow.daeun), "ro") + " 바뀌는 셈이에요." });
  else if (du0) ev.push({ sig: "agy2", text: "그때 10년 결은 " + du0.gz + " 대운의 " + chTgPair(du0) + chPa(chTgPair(du0), "i") + " 바탕이었어요." });
  if (best.year !== worst.year) ev.push({ sig: "ab:" + best.year, text: "가장 힘이 실린 해는 " + best.year + "년 " + best.gz + "(" + GRADE_KO_Y[best.flow.grade] + "), 가장 무거웠던 해는 " + worst.year + "년 " + worst.gz + "(" + GRADE_KO_Y[worst.flow.grade] + ")" + (past ? "였어요." : "예요.") });
  else ev.push({ sig: "ab1:" + best.year, text: best.year + "년 " + best.gz + chGzPa(best.gz, "eun") + " " + GRADE_KO_Y[best.flow.grade] + " — " + best.flow.sTG + "·" + best.flow.bTG + chPa(best.flow.bTG, "i") + " 얹힌 한 해" + (past ? "였어요." : "예요.") });
  ev.push({ sig: "ak:" + best.year, text: "그 무렵 일은 " + plainKey(best.keys.job) + ", 몸은 " + plainKey(best.keys.health) + " 쪽이 화두" + (past ? "였어요." : "예요.") });
  const tip = [
    past ? "그 시기는 이미 지나갔으니, 지금 남은 과제만 정리하면 돼요." : "그 시기를 앞두고 지금부터 세 달 단위로 준비해 두면 편해요.",
    "무거운 해에는 새 일을 하나만 남기고, 회복 시간을 일정에 먼저 넣으세요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

function chParents(X) {
  const c = X.c, g = X.g, tp = X.tp;
  const y0 = tp.kind === "age" ? tp.from : X.year, y1 = tp.kind === "age" ? tp.to : X.year;
  const rows = [];
  for (let y = y0; y <= Math.min(y1, y0 + 12); y++) {
    try { rows.push(seunDeep(c, y, X.d)); } catch (e) { /* 건너뜀 */ }
  }
  const best = rows.slice().sort(function (a, b) { return b.flow.score - a.flow.score; })[0];
  const worst = rows.slice().sort(function (a, b) { return a.flow.score - b.flow.score; })[0];
  const gyRow = rows.filter(function (r) { return r.gyoun && r.gyoun.delta === 0; })[0];
  const ev = [];
  const span = tp.kind === "age" ? tp.label : X.year + "년";
  const pastP = y1 < chatNowYear(X.S);
  const lead = chLead(X, [
    X.nm + span + " 시기를 보면 " + (gyRow ? gyRow.gyoun.from + "에서 " + gyRow.gyoun.to + " 대운으로 갈아타는 " + gyRow.year + "년이 " + (y0 === y1 ? "" : "한가운데 ") + (pastP ? "있었어요." : "있어요.") : rows[0].daeun ? rows[0].daeun.gz + " 대운(" + rows[0].daeun.age + "~" + (rows[0].daeun.age + 9) + "세) 안에 " + (pastP ? "있었어요." : "들어 있어요.") : "대운이 시작되기 전이었어요."),
    span + " 시기는 " + (gyRow ? "대운이 " + gyRow.gyoun.to + chGzPa(gyRow.gyoun.to, "ro") + " 바뀌는 " + gyRow.year + "년이 갈림길이었어요." : "부모 자리의 흔들림이 " + (worst ? worst.year + "년" : "그 시기") + "에 몰려 있었어요.")
  ]);
  const negKinds = ["충", "형", "해", "파"];
  const parentsHits = [];
  rows.forEach(function (r) {
    (r.links.natalRels || []).forEach(function (x) {
      if (x.pos === "월지" || x.pos === "년지") parentsHits.push({ r: r, h: x });
    });
  });
  const hitParent = parentsHits.filter(function (p) { return p.h.kinds.some(function (k) { return negKinds.indexOf(k) >= 0; }); })[0] || parentsHits[0];
  if (hitParent) {
    const neg = hitParent.h.kinds.some(function (k) { return negKinds.indexOf(k) >= 0; });
    ev.push({ sig: "prel:" + hitParent.r.year, text: hitParent.r.year + "년 " + hitParent.r.gz + chGzPa(hitParent.r.gz, "i") + " 부모 자리인 " + hitParent.h.pos + " " + BRANCHES[hitParent.h.b] + chBrPa(hitParent.h.b, "gwa") + " " + hitParent.h.kinds.map(chRelKo).join("·") + " 관계로 " + (neg ? "집안 살림이 한 번 크게 흔들" + (pastP ? "렸어요." : "려요.") : "집안이 단단하게 묶여 " + (pastP ? "있었어요." : "있어요.")) });
  }
  if (best && worst && best !== worst) ev.push({ sig: "pbest:" + best.year, text: "가장 풀린 해는 " + best.year + "년 " + best.gz + ", 가장 무거웠던 해는 " + worst.year + "년 " + worst.gz + (pastP ? "였어요." : "예요.") });
  ev.push({ sig: "pg", text: "부모 자리는 인성 " + g.in + "개·재성 " + g.jae + "개로 봐요 — 인성은 어머니·후원, 재성은 아버지·살림살이예요." });
  const tip = [
    (pastP ? "지금은" : "그 시기를 앞두고는") + " 부모 자리를 챙길 여지가 얇으니, 건강 검진과 생활비는 미리 여유를 두고 보세요.",
    "그 시절의 흔들림은 이미 지나갔으니, 지금은 " + (chBestMonths(X.months, X.year, 1).map(function (m) { return m.mm + "월 "; })[0] || "") + "에 안부와 검진을 함께 챙기면 좋아요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

function chClassic(X) {
  const c = X.c, g = X.g, P = X.P || {};
  const q = String(X.q || "");
  const ev = [];
  let lead = "";

  if (P.missingEl !== null && P.missingEl !== undefined) {
    const el = P.missingEl;
    const role = chElRole(c, el);
    const miss = c.elements[el] === 0;
    lead = chLead(X, [
      X.nm + EL_HANJA[el] + "(" + EL_KO[el] + ")는 이 사주에서 " + role + "이에요." + (miss ? " 원국에 하나도 없어서 그 역할이 비어 있는 채로 대운·세운을 기다리고 있어요." : " 원국에 " + c.elements[el] + "개 있어 아주 비어 있지는 않아요."),
      EL_HANJA[el] + "(" + EL_KO[el] + ")가 " + role + "인데 " + (miss ? "0개라 그 자리가 계속 비어 있어요." : c.elements[el] + "개로 얇아요.")
    ]);
    if (el === c.yong.johu) ev.push({ sig: "cl:johu", text: "태어난 " + BRANCHES[c.month.branch] + "月이 차서 " + EL_HANJA[el] + chPa(EL_KO[el], "ro") + " 데워야 木氣가 살아나요 — 그래서 조후를 우선으로 잡았어요." });
    if (el === c.yong.yong) ev.push({ sig: "cl:yong", text: "抑扶로도 " + EL_HANJA[el] + "가 용신이라 필요한 만큼 채우면 일이 풀려요." });
    if (c.yong.boWan === el) ev.push({ sig: "cl:bowan", text: "실제로 채우는 기운도 " + EL_HANJA[el] + "(" + EL_KO[el] + ")로 잡았어요." });
    if (g.sik === 0 && el === mod(STEM_EL[c.day.stem] + 1, 5)) ev.push({ sig: "cl:sik", text: "게다가 식상이 0개라, 내 재주를 밖으로 꺼내는 통로 자체가 좁아요." });
    ev.push({ sig: "cl:help", text: EL_HELP[el] });
    const tip = [
      "없는 기운은 억지로 늘리기보다, 그 기운이 들어오는 해·달에 일을 몰아 두는 게 실용적이에요.",
      "색·방향·시간보다 생활 습관으로 채우는 편이 오래가요."
    ];
    return { lead: lead, ev: ev, tip: tip };
  }

  if (/조후|추운|더운|차가|건조|습/.test(q)) {
    const j = c.yong.johu;
    lead = X.nm + "이 사주는 " + BRANCHES[c.month.branch] + "월(" + SEASON_OF[c.month.branch] + ")에 태어나 " + (j === null ? "寒暖이 크게 치우치지 않아요" : EL_HANJA[j] + "(" + EL_KO[j] + ")로 온도를 맞춰야 해요") + ".";
    if (j !== null) {
      ev.push({ sig: "jo1", text: "원국 " + EL_HANJA[j] + "가 " + c.elements[j] + "개라 " + (c.elements[j] <= 1 ? "조후가 급해 먼저 채우는 기운으로 잡았어요." : "이미 어느 정도 있어 조후는 보조로 봐요.") });
      ev.push({ sig: "jo2", text: c.yong.johuWhy || "" });
      ev.push({ sig: "jo3", text: EL_HELP[j] });
    } else {
      ev.push({ sig: "jo4", text: "그래서 이 사주는 계절 탓보다 필요한 기운(" + EL_HANJA[c.yong.yong] + "·" + EL_HANJA[c.yong.hui] + ")을 채우는 쪽이 더 중요해요." });
      ev.push({ sig: "jo5", text: EL_HELP[c.yong.yong] });
    }
    const tip = ["따뜻한 음식과 햇빛, 사람 만나 말하는 시간이 이 사주의 온도를 올려요.", "찬 음식과 늦은 밤보다 규칙적인 식사가 먼저예요."];
    return { lead: [lead], ev: ev, tip: tip };
  }
  if (/용신/.test(q)) {
    lead = chLead(X, [
      X.nm + "이 사주의 용신은 " + EL_HANJA[c.yong.yong] + "(" + EL_KO[c.yong.yong] + "), 희신은 " + EL_HANJA[c.yong.hui] + "(" + EL_KO[c.yong.hui] + "), 기신은 " + EL_HANJA[c.yong.gi] + "(" + EL_KO[c.yong.gi] + ")이에요.",
      "필요한 기운은 " + EL_HANJA[c.yong.yong] + "(" + EL_KO[c.yong.yong] + ") — " + c.yong.ukBuWhy + "."
    ]);
    ev.push({ sig: "y1", text: "조후로는 " + (c.yong.johu === null ? "보조가 필요 없고" : EL_HANJA[c.yong.johu] + "(" + EL_KO[c.yong.johu] + ")가 필요하고") + ", 실제로는 " + EL_HANJA[c.yong.boWan] + "(" + EL_KO[c.yong.boWan] + ")를 먼저 채우는 쪽으로 잡았어요." });
    ev.push({ sig: "y2", text: "그래서 " + EL_HANJA[c.yong.gi] + "(" + EL_KO[c.yong.gi] + ")가 강한 해·달에는 확장보다 지키는 쪽이 나아요." });
    return { lead: lead, ev: ev, tip: [EL_HELP[c.yong.yong]] };
  }
  if (/격국|격이|무슨\s*격/.test(q)) {
    lead = X.nm + "이 사주는 " + mainGyeokName(c) + "이에요. " + (c.gyeok.isWealth ? "돈과 실속을 보는 눈" : c.gyeok.isOfficer ? "책임과 절차" : c.gyeok.isOutput ? "표현과 재주" : c.gyeok.isResource ? "배움과 기록" : "스스로 판을 만드는 힘") + "이 뼈대예요.";
    ev.push({ sig: "g1", text: "월령 " + BRANCHES[c.month.branch] + "의 " + (c.gyeok.tou ? STEMS[c.gyeok.chosen] + "가 " + c.gyeok.via + "에 드러나" : "藏干이 드러나지 않아 本氣로") + " 격을 세웠어요." });
    ev.push({ sig: "g2", text: "상신은 " + String(c.gyeok.sang || "").split("—")[0] + "이고, " + (c.gyeok.verdict || "") });
    return { lead: [lead], ev: ev, tip: ["격에 맞는 일을 고르면 같은 노력으로 결과가 더 남아요."] };
  }
  if (/공망/.test(q)) {
    const gm = c.gongmang.day.map(function (b) { return BRANCHES[b]; }).join("");
    lead = X.nm + "일주 기준 공망은 " + gm + " — 힘이 제대로 쓰이지 않는 자리예요.";
    const gmHitN = c.natal.filter(function (n) { return n.kongDay || n.kongYear; });
    const gmHits = gmHitN.map(function (n) { return n.pos + " " + BRANCHES[n.b] + bJ(n.b, "i"); });
    ev.push({ sig: "gm1", text: (gmHits.length ? "원국에서는 " + gmHits.join(", ") + " 공망에 걸려 있고, " : "원국 지지에는 공망이 앉지 않았고, ") + "그 글자가 세운·대운으로 오면 비어 있던 자리가 풀려요." });
    ev.push({ sig: "gm2", text: "공망은 충이나 합으로 풀리면 오히려 크게 쓰이니, " + gm + chGzPa(gm, "i") + " 들어오는 해를 살펴보면 좋아요." });
    return { lead: [lead], ev: ev, tip: ["비어 있는 자리를 붙잡고 늘어지기보다 돌아가는 편이 나아요."] };
  }
  if (/개고|입묘|창고|사고/.test(q)) {
    const gv = (X.td.links.grave || []).map(function (x) { return x.kind; });
    lead = X.nm + "창고(辰戌丑未)는 " + (gv.indexOf("개고") >= 0 ? chSeunName(X.td) + "에 沖이 들어와 열리는 중이에요." : "닫혀 있다가 沖·刑이 들어오는 해에 열려요.");
    ev.push({ sig: "gr1", text: "개고는 밀린 돈·문서·거처가 풀리는 쪽이고, 입묘는 기운이 안으로 갈무리되는 쪽이에요." });
    const gvU = [];
    gv.forEach(function (k) { if (gvU.indexOf(k) < 0) gvU.push(k); });
    if (gvU.length) ev.push({ sig: "gr2", text: chSeunName(X.td) + "에는 " + gvU.join("·") + chPa(gvU[gvU.length - 1], "i") + " 걸려 있어요." });
    return { lead: [lead], ev: ev, tip: ["열리는 해에는 정산·보증금·서류를 먼저 챙기세요."] };
  }
  if (/물상|비유|형상|어떤\s*나무|어떤\s*모습/.test(q)) {
    const m2 = mulsangText(c);
    lead = X.nm + "이 사주의 물상은 ‘" + m2.img + "’이에요. " + mulsangPersona(c);
    ev.push({ sig: "mu1", text: m2.season + "(" + BRANCHES[c.month.branch] + "월)에 태어나 " + EL_HANJA[BRANCH_EL[c.month.branch]] + "(" + EL_KO[BRANCH_EL[c.month.branch]] + ") 기운이 계절을 주관해요." });
    if (m2.miss.length) ev.push({ sig: "mu2", text: "원국에 " + m2.miss.join("·") + " 기운이 없어 그 자리는 비어 있는 채로 대운·세운을 기다려요." });
    return { lead: [lead], ev: ev, tip: ["이 결을 살리는 자리가 곧 진로의 답이에요.", EL_HELP[STEM_EL[c.day.stem]]] };
  }
  if (/신살|귀인|도화|역마|화개|천을/.test(q)) {
    const names = c.sinsal.list.map(function (x) { return x.name; });
    const good = [];
    if (names.indexOf("천을귀인") >= 0) good.push("천을귀인 丑이 시지에 앉아 어려울 때 돕는 사람이 나타나요");
    if (names.some(function (n) { return n.indexOf("문창") >= 0; })) good.push("문창귀인이 글·표현의 재능을 받쳐요");
    if (names.some(function (n) { return n.indexOf("학당") >= 0; })) good.push("학당귀인이 배움의 인연을 이어 줘요");
    lead = X.nm + (good.length ? good[0] + "." : "두드러진 귀인성은 없지만 흐름이 고르게 잡혀 있어요.");
    ev.push({ sig: "s1", text: "센 기세로는 " + (names.filter(function (n) { return /양인|괴강|백호|현침|비인/.test(n); }).join(", ") || "없음") + "이 있어요." });
    ev.push({ sig: "s2", text: "도화·화개·역마는 사람을 끄는 힘과 혼자 몰입하는 결, 이동의 결로 나눠 읽어요." });
    return { lead: [lead], ev: ev, tip: ["귀인은 사람을 통해 오니, 인연을 끊지 않는 것이 가장 큰 개운이에요."] };
  }
  if (/대운/.test(q)) {
    const du = X.td.daeun;
    const gy = chGyounEv(X.td);
    lead = X.nm + (du ? "지금은 " + du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세, " + du.year + "~" + (du.year + 9) + "년)이에요." : "아직 대운이 시작되기 전이에요.") + (gy ? " " + gy.text : "");
    if (du) ev.push({ sig: "d1", text: "10년의 결은 " + chTgPair(du) + "이고, " + (chDuPos(X.td) === "마지막 구간" ? "이제 다음 대운을 준비할 때예요." : "아직 안에서 실력을 쌓을 때예요.") });
    ev.push({ sig: "d2", text: "대운은 10년마다 갈아타니 큰 결정은 그 앞뒤 1년에 모으는 게 안전해요." });
    return { lead: [lead], ev: ev, tip: ["다음 대운이 들어오는 해에 일·거처·인연의 틀이 한 번 정리돼요."] };
  }
  /* 그 밖의 명리 질문 — 오행 배분으로 답한다 */
  const mx = Math.max.apply(null, c.elements), mxEl = c.elements.indexOf(mx);
  lead = X.nm + "오행은 " + EL_KO.map(function (n, i) { return n + " " + c.elements[i]; }).join(", ") + "개로 짜여 있어요. " + EL_HANJA[mxEl] + "(" + EL_KO[mxEl] + ")가 가장 두텁고 " + (chMissEls(c).length ? EL_KO[chMissEls(c)[0]] + "가 비어 있어요." : "다 갖춰져 있어요.");
  ev.push({ sig: "e1", text: "그래서 " + EL_CARE[mxEl] + " 쪽은 과열되기 쉽고, " + (chMissEls(c).length ? EL_KO[chMissEls(c)[0]] + " 쪽은 약해요." : "모든 자리가 고르게 쓰여요.") });
  ev.push({ sig: "e2", text: "필요한 기운은 " + EL_HANJA[c.yong.yong] + "(" + EL_KO[c.yong.yong] + ")이에요." });
  return { lead: [lead], ev: ev, tip: [EL_HELP[c.yong.yong]] };
}

function chNature(X) {
  const c = X.c, dEl = STEM_EL[c.day.stem], m = mulsangText(c);
  const lead = chLead(X, [
    X.nm + "바탕은 " + STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") — " + EL_TRAIT[dEl] + "이 강한 사람이에요.",
    "이 사주는 " + STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") 일간에 " + mainGyeokName(c) + " — " + EL_TRAIT[dEl] + "이 중심이에요."
  ]);
  const ev = [];
  ev.push({ sig: "n1", text: "물상으로는 ‘" + m.img + "’ — " + mulsangPersona(c).replace(/\.$/, "") + "예요." });
  ev.push({ sig: "n2", text: c.strength.label + "(" + c.strength.pct + "%)이라 " + (c.strength.grade >= 4 ? "내 방식을 밀어붙이다 주변 의견을 놓치기 쉬워요." : c.strength.grade <= 2 ? "결정을 미루면 기운이 새니, 작게라도 먼저 정하는 습관이 약이에요." : "큰 흔들림 없이 꾸준히 쌓는 방식이 맞아요.") });
  const tip = ["이 결을 살리는 자리가 곧 진로의 답이에요.", EL_HELP[dEl]];
  return { lead: lead, ev: ev, tip: tip };
}

function chDaeun(X) {
  const td = X.td, du = td.daeun, gy = chGyounEv(td);
  const lead = chLead(X, [
    X.nm + (du ? "지금은 " + du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세, " + du.year + "~" + (du.year + 9) + "년)의 " + chDuPos(td) + "이에요." : "아직 대운이 시작되기 전이에요."),
    du ? "10년의 틀은 " + du.gz + " 대운이 잡고 있어요 — " + du.year + "년부터 " + (du.year + 9) + "년까지, " + du.age + "~" + (du.age + 9) + "세예요." : "대운이 아직 시작되지 않았어요."
  ]);
  const ev = [];
  if (du) ev.push({ sig: "dd1", text: "이 10년의 결은 " + chTgPair(du) + " — " + (TG_FLOW[du.tgS] || "무난한 흐름") + "이에요." });
  if (du) ev.push({ sig: "ddus", text: "기운의 단계로는 " + SS_NAMES[du.us] + " — " + ssWhy(du.us) });
  if (gy) ev.push(gy);
  const next = (X.d.list || []).filter(function (x) { return du && x.age === du.age + 10; })[0];
  if (next) ev.push({ sig: "dd2", text: "다음은 " + next.gz + " 대운(" + next.age + "세·" + next.year + "년 시작)이고, 10년 결이 " + chTgPair(next) + chPa(chTgPair(next), "ro") + " 바뀌어요." });
  const tip = ["큰 변화는 대운이 바뀌는 앞뒤 1년에 몰아서 결정하면 탈이 적어요.", "이 10년 안에서 실력을 쌓으면 다음 대운에 결실이 와요."];
  return { lead: lead, ev: ev, tip: tip };
}

/* 이 달이 원국 어느 자리와 어떻게 얽혀 무엇이 생기는지 — 태그 대신 문장 */
/* 이 달이 원국 어느 자리와 어떻게 얽혀 무엇이 생기는지 — 태그 대신 문장 */
function chMonthCause(c, m, n) {
  const parts = [];
  const neg = { "충": 1, "형": 1, "해": 1, "파": 1, "자형": 1 };
  let hasNeg = false;
  const sam = (m.flow && m.flow.samhap) ? m.flow.samhap[0] : null;
  if (sam) {
    parts.push(sam.set.map(function (v) { return BRANCHES[v]; }).join("") + " 三合 " + EL_HANJA[sam.el] + "局이 서서 " + EL_KO[sam.el] + " 기운이 한 덩어리로 뭉치고");
  }
  const order = { "월지": 0, "일지": 1, "시지": 2, "년지": 3 };
  const ord = function (p) { return order[p] === undefined ? 9 : order[p]; };
  const rels = (m.rels || []).filter(function (r) { return r.kinds.length; })
    .slice().sort(function (a, b) { return ord(a.pos) - ord(b.pos); });
  rels.slice(0, n || 2).forEach(function (r) {
    const bi = chRelBi(r);
    const k = (r.kinds || []).filter(function (x) { return PALACE_EFFECT[palaceCat(r.pos)][x]; })[0] || (r.kinds || [])[0];
    if (neg[k]) hasNeg = true;
    parts.push((PALACE_LIFE[r.pos] || r.pos) + " 자리 " + BRANCHES[bi] + chGzPaSafe(bi, "gwa") + " " +
      r.kinds.map(chRelKo).join("·") + (palaceEffect(r.pos, k) ? " — " + palaceEffect(r.pos, k) : ""));
  });
  if (!parts.length) {
    const ch0 = (m.flow && m.flow.chains) ? m.flow.chains.map(function (x) { return x.k; }) : [];
    return ch0.length ? ch0.join("·") + "의 통로만 열려 있어요." : "원국과 직접 부딪히는 자리가 없어 매끄럽게 지나가요.";
  }
  return parts.join(", ") + (hasNeg ? " 같은 작용이 겹쳐요." : " 같은 힘이 붙어요.");
}

function chMonth(X) {
  const mc = X.mc;
  if (!mc) return chYear(X);
  const td = X.td, P = X.P || {};
  const okG = mc.grade === "최적기" || mc.grade === "귀인";
  const bad = mc.grade === "주의";
  const rels = (mc.rels || []).filter(function (r) { return r.kinds.length; });
  const deal = mc.deal || dealScore(X.c, mc.flow);
  const label = td.year + "년 " + mc.mm + "월 " + mc.gz + "월";
  const ev = [];
  let lead;

  if (P.why) {
    /* “왜 9월이 제일 좋아?”처럼 전제가 틀린 질문은 먼저 바로잡는다 */
    const best = chBestMonths(X.months, td.year, 2);
    lead = X.nm + mc.mm + "월 " + mc.gz + chGzPa(mc.gz, "eul") + " 제가 가장 좋다고 본 달은 아니에요 — 판정은 " + GRADE_KO[mc.grade] + "이거든요.";
    ev.push({ sig: "mw:" + mc.ym, text: chMonthCause(X.c, mc, 2) });
    if (best.length) ev.push({ sig: "mb:" + td.year, text: "이 해에 힘 실리는 달은 " + best.map(chMLab).join("·") + chBeMonth(best) + "." });
    if (P.sub.contract) ev.push({ sig: "md:" + mc.ym, text: "계약만 놓고 보면 " + (deal.grade === "성사" ? "성사 쪽이라 서명은 다만 조항 확인이 먼저예요." : deal.grade === "무난" ? "무리 없이 진행할 수 있는 달이에요." : "피하는 편이 좋아요.") });
  } else if (P.sub.contract || (P.sub.business && mc)) {
    /* 계약·사업 서류는 일반 흐름 점수와 다른 잣대로 답한다 */
    const dv = deal.grade === "성사" ? "성사 쪽이에요" : deal.grade === "무난" ? "무난한 달이에요" : "피하는 게 좋아요";
    lead = chLead(X, [
      X.nm + label + "은 계약·서류로 보면 " + dv + " — " + (deal.grade === "성사" ? "합과 관성이 같이 서서 서명이 실제로 매듭지어지는 달이에요." : deal.grade === "무난" ? "큰 매듭은 되지만 조항을 한 번 더 봐야 해요." : "충·형이 서류에 걸려 조건이 자꾸 흔들려요."),
      label + " 계약 판정은 " + dv + " — " + mc.sTG + "·" + mc.bTG + "에 " + (deal.why.length ? deal.why.slice(0, 3).join("·") + "이 겹친 달이에요." : "원국과 부딪히는 자리가 적은 달이에요.")
    ]);
    ev.push({ sig: "mc:" + mc.ym, text: chMonthCause(X.c, mc, 2) });
    if (deal.grade === "성사" && bad) ev.push({ sig: "md2:" + mc.ym, text: "다만 흐름 자체는 " + GRADE_KO[mc.grade] + chRa(GRADE_KO[mc.grade]) + " 서류·일정을 세 번 확인하고 서명하세요." });
    if (deal.grade !== "성사" && okG) ev.push({ sig: "md3:" + mc.ym, text: "흐름은 좋아도 서류의 합은 약하니 특약과 해지 조항을 직접 읽어 보세요." });
  } else {
    lead = chLead(X, [
      X.nm + label + "은 " + GRADE_KO[mc.grade] + " — " + mc.sTG + "·" + mc.bTG + chPa(mc.bTG, "i") + " 얹힌 달이에요.",
      label + "의 결은 " + mc.sTG + "·" + mc.bTG + "이고 판정은 " + GRADE_KO[mc.grade] + "예요."
    ]);
    ev.push({ sig: "mrel:" + mc.ym, text: chMonthCause(X.c, mc, 2) });
    /* 천을귀인 달은 그 사실을 가장 앞에 둔다 */
    if ((CHEONEUL[X.c.day.stem] || []).indexOf(mc.branch) >= 0) {
      ev.push({ sig: "mel:" + mc.ym, text: BRANCHES[mc.branch] + chPa(BRANCH_KO[mc.branch], "i") + " 일간 " + STEMS[X.c.day.stem] + "의 천을귀인 자리라, " + ((mc.grade === "주의") ? "막힌 곳에 도움은 오지만 판정은 주의예요." : "막힌 일이 사람을 통해 풀리는 달이에요.") });
    }
    ev.push({ sig: "mus:" + mc.ym, text: "이 달은 " + STEMS[X.c.day.stem] + " 기준 " + SS_NAMES[mc.us] + " 자리 — " + ssWhy(mc.us) });
    const sinM = flowSinNotes(X.c, mc.stem, mc.branch, "job", "이 달")[0] || flowSinNotes(X.c, mc.stem, mc.branch, "money", "이 달")[0];
    if (sinM) ev.push({ sig: "msin:" + mc.ym, text: sinM });
  }
  if (X.tp.askedMonth && X.tp.askedMonth !== mc.mm && X.tp.gm) {
    lead = chClean("말씀하신 " + X.tp.askedMonth + "월에는 그 간지가 오지 않아 " + mc.yy + "년 " + mc.mm + "월로 봤어요. " + lead);
  }
  if (!P.why && !P.sub.contract) {
    const isGui = (CHEONEUL[X.c.day.stem] || []).indexOf(mc.branch) >= 0;
    if (isGui) ev.push({ sig: "mel:" + mc.ym, text: BRANCHES[mc.branch] + chPa(BRANCH_KO[mc.branch], "i") + " 일간 " + STEMS[X.c.day.stem] + "의 천을귀인 자리라, " + (bad ? "막힌 곳에 도움은 오지만 판정은 주의예요." : "막힌 일이 사람을 통해 풀리는 달이에요.") });
    else if ((mc.flow.chains || []).length) ev.push({ sig: "mch:" + mc.ym, text: mc.flow.chains.map(function (ch) { return ch.t; }).join(", ") + "예요." });
  }
  let tip;
  const nextGood = chFirstGood(X.months, td.year, mc.mm) || chFirstGood(chatMonths(X.c, td.year + 1), td.year + 1, 0);
  const nextLab = nextGood ? (nextGood.yy !== td.year ? nextGood.yy + "년 " : "") + nextGood.mm + "월 " + nextGood.gz : "다음 달";
  if (P.sub.contract) tip = deal.grade === "회피" ? "계약·서명은 이 달을 피하고 " + nextLab + chGzPa(nextGood ? nextGood.gz : "", "ro") + " 미루세요." : "계약서 특약·해지 조항을 두 번 읽고 그 달에 서명하세요.";
  else if (P.sub.surgery) tip = bad ? "수술·검사는 이 달 말고 " + nextLab + "로 잡으세요." : "검사·시술은 이 달에 잡아도 무난해요.";
  else if (P.sub.move) tip = bad ? "이사는 이 달을 피하고 " + nextLab + "로 옮기세요." : "이사·계약은 이 달에 밀어붙여도 좋아요.";
  else tip = okG ? "미뤄 둔 일을 이 달에 몰아 처리하세요." : bad ? "새 일은 벌이지 말고 정리와 점검에 쓰세요." : "무리만 피하면 무난하게 지나가는 달이에요.";
  return { lead: lead, ev: ev, tip: [tip] };
}

function chMulti(X) {
  const c = X.c, tp = X.tp;
  const y0 = tp.from, y1 = tp.to;
  const rows = [];
  for (let y = y0; y <= Math.min(y1, y0 + 9); y++) { try { rows.push(seunDeep(c, y, X.d)); } catch (e) { /* 건너뜀 */ } }
  const best = rows.slice().sort(function (a, b) { return b.flow.score - a.flow.score; })[0];
  const worst = rows.slice().sort(function (a, b) { return a.flow.score - b.flow.score; })[0];
  const gyRow = rows.filter(function (r) { return r.gyoun && r.gyoun.delta === 0; })[0];
  const after = [];
  for (let y = y1 + 1; y <= y1 + 3; y++) { try { after.push(seunDeep(c, y, X.d)); } catch (e) { /* 건너뜀 */ } }
  const later = after.slice().sort(function (a, b) { return b.flow.score - a.flow.score; })[0];
  const ev = [];
  const lead = chLead(X, [
    X.nm + y0 + "~" + y1 + "년 중에서는 " + best.year + "년 " + best.gz + chGzPa(best.gz, "i") + " 가장 낫고, " + worst.year + "년 " + worst.gz + chGzPa(worst.gz, "eun") + " 속도를 늦출 해예요.",
    y0 + "~" + y1 + "년 흐름은 " + worst.year + "년이 가장 무겁고 " + best.year + "년이 가장 가벼워요."
  ]);
  if (gyRow) ev.push({ sig: "m1:" + gyRow.year, text: gyRow.year + "년에 " + gyRow.gyoun.to + " 대운으로 갈아타니 그 앞뒤 1년이 가장 큰 갈림길이에요." });
  if (later) ev.push({ sig: "m2:" + later.year, text: "이어서 " + (y1 + 1) + "~" + (y1 + 3) + "년 중에서는 " + later.year + "년 " + later.gz + "(" + GRADE_KO_Y[later.flow.grade] + ")가 가장 좋아요." });
  ev.push({ sig: "m3", text: best.year + "년은 " + best.flow.sTG + "·" + best.flow.bTG + ", " + worst.year + "년은 " + worst.flow.sTG + "·" + worst.flow.bTG + chPa(worst.flow.bTG, "i") + " 얹혀 있어요." });
  const tip = ["큰 결정은 " + (gyRow ? gyRow.gyoun.atYear + "년 앞뒤" : best.year + "년") + "에 모으고, 해마다 세 달 단위로 점검하세요.", "무거운 해에는 새 일을 하나만 남기세요."];
  return { lead: lead, ev: ev, tip: tip };
}

/* ================================================================
   E-2. 확장 의도 — 분야 전환 / 시험·승진 / 부동산 / 동업 / 소송 / 회복
   그리고 두 시점을 겹쳐 묻는 복합 질문
   ================================================================ */
function chNowMonth() { try { return new Date().getMonth() + 1; } catch (e) { return 1; } }
/* 지금 달부터 span개월을 훑어 점수를 매긴다 */
function chMonthScan(c, fromY, fromM, span, fn) {
  const rows = [];
  let y = fromY, m = fromM;
  for (let i = 0; i < span; i++) {
    const pool = chatMonths(c, y);
    const mm = pool.filter(function (x) { return x.yy === y && x.mm === m; })[0];
    if (mm) {
      let r = null;
      try { r = fn(mm) || {}; } catch (e) { r = {}; }
      rows.push({ m: mm, score: r.score || 0, why: r.why || [] });
    }
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return rows;
}
function chTopMonths(rows, n, min) {
  return rows.slice().sort(function (a, b) {
    return (b.score - a.score) || (a.m.yy - b.m.yy) || (a.m.mm - b.m.mm);
  }).filter(function (r) { return r.score >= (min === undefined ? 1.2 : min); }).slice(0, n || 2);
}
function chMonthLab(m) { return m.yy + "년 " + m.mm + "월 " + m.gz; }
/* 그 해에서 계약(성사) 쪽으로 가장 좋은 달 */
function chBestDeal(months, year, n) {
  return (months || []).filter(function (m) { return m.yy === year && m.deal && m.deal.grade === "성사"; })
    .sort(function (a, b) { return b.deal.score - a.deal.score; }).slice(0, n || 1);
}
function chWorstMonths(rows, n) {
  return rows.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, n || 1);
}

/* ---------- 분야 전환 — 원국의 연속성 vs 새 통로 ---------------- */
function chSwitch(X) {
  const c = X.c, g = X.g, td = X.td, du = td.daeun, P = X.P || {};
  let syn = null;
  try { syn = synth(X.S); } catch (e) { syn = null; }
  const cc = syn ? syn.career.concrete : null;
  const traj = syn ? syn.trajectory : null;
  const cont = g.gwan + g.in, novel = g.sik;
  const verdict = novel === 0
    ? "지금 일을 통째로 버리는 쪽은 위험해요"
    : novel <= 1 ? "아예 다른 분야보다 ‘고객을 바꾸는’ 쪽이 맞아요"
      : "옮겨도 통하는 힘이 있어요";
  const lead = P.why
    ? [
      "그 이유는 원국의 배분에 있어요 — 관성·인성 " + cont + "개는 지금 쌓은 신뢰와 자격, 식상 " + novel + "개는 새 이름을 알리는 힘이에요.",
      "분야를 바꾼다는 건 실력을 버리는 게 아니라 고객을 바꾸는 일이라, 관성·인성 " + cont + "개를 새 산업의 말로 번역할 수 있느냐가 관건이에요."
    ]
    : [
      X.nm + verdict + " — 관성·인성 " + cont + "개로 쌓은 자격·문서가 지금의 무기예요.",
      X.nm + "분야를 바꾸는 문제는 원국의 연속성부터 봐요 — 관성·인성 " + cont + "개, 식상 " + novel + "개라 " + (novel === 0 ? "새 이름을 알리는 통로가 거의 없어요." : "내 말로 알리는 힘은 " + novel + "개만큼 있어요.")
    ];
  const ev = [];
  ev.push({
    sig: "sw1",
    text: novel === 0
      ? "식상이 0개라 새 분야에서 내 이름을 알릴 통로가 없어, 3년은 실력보다 영업에서 시간을 잃어요."
      : "식상이 " + novel + "개라 겸업으로 먼저 검증하면 새 분야에서도 말이 통해요."
  });
  if (cc && cc.roles.length) ev.push({ sig: "sw2", text: "통하는 자리는 " + cc.roles[0] + " 쪽이고, 여기에 지금 쌓은 자격·문서를 얹으면 산업만 바꿔도 경력이 이어져요." });
  if (traj && traj.next) {
    ev.push({ sig: "sw3", text: traj.next.gz + " 대운(" + traj.next.year + "년 시작)이 " + chTgPair(traj.next) + chPa(chTgPair(traj.next), "ro") + " 갈아타니 그때 중심을 옮기고 지금은 겸업으로 검증하세요." });
  } else if (du) {
    ev.push({ sig: "sw3", text: "지금 " + du.gz + " 대운은 " + chTgPair(du) + chRa(chTgPair(du)) + " 새 분야를 벌이기보다 다듬는 10년이에요." });
  }
  if (g.jae >= 3) ev.push({ sig: "sw4", text: "재성이 " + g.jae + "개라 사무실·보증금 같은 고정비가 걸리면 바로 눌려요." });
  const tip = [
    P.sub.switch
      ? "기존 자격(ISO·품질 문서)을 새 산업의 말로 번역한 제안서 한 장을 먼저 만들어 보세요."
      : "지금 하는 일의 고객만 바꿔 보는 쪽이 가장 손실이 적어요.",
    "새 분야는 3개월 겸업으로 검증한 뒤 옮기면 실패 비용이 작아요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

/* ---------- 시험 · 자격 · 승진 — 관성·인성·문창이 서는 달 ---- */
function examMonthScore(c, m, promo) {
  let s = 0;
  const why = [];
  if (/정관|편관/.test(m.sTG || "")) { s += 2.2; why.push("천간 " + m.sTG); }
  if (/정관|편관/.test(m.bTG || "")) { s += 1.6; why.push("지지 " + m.bTG); }
  if (/정인|편인/.test(m.sTG || "")) { s += 1.0; why.push("인성 투출"); }
  (m.tags || []).forEach(function (t) {
    if (/문창|학당/.test(t.t)) { s += 1.2; why.push(t.t); }
    if (/천을귀인/.test(t.t)) { s += 0.8; why.push("천을귀인"); }
  });
  const w = (m.rels || []).filter(function (r) { return r.pos === "월지"; })[0];
  if (w) {
    if (w.kinds.indexOf("합") >= 0) { s += 1.6; why.push("직장 자리 합"); }
    else if (w.kinds.indexOf("반합") >= 0) { s += 0.8; why.push("직장 자리 반합"); }
    if (w.kinds.indexOf("충") >= 0) s -= 1.8;
    if (w.kinds.indexOf("형") >= 0) s -= 1.0;
  }
  if ((m.flow.samhap || []).length) { s += 0.6; why.push("삼합"); }
  if ((m.tags || []).some(function (t) { return /공망$/.test(t.t); })) s -= 0.8;
  if (promo && /정관/.test(m.sTG || "")) s += 0.4;
  return { score: s, why: why };
}
function chExam(X) {
  const c = X.c, q = X.q || "", P = X.P || {};
  const promo = /승진|진급|보직|발령|인사/.test(q);
  const cert = /자격|기술사|면허|공무원|논문/.test(q);
  const study = !promo && !cert && /학업|공부|학습/.test(q);
  const kind = study ? "학업·공부" : promo ? "승진·발령" : cert ? "자격·시험" : "시험·합격";
  /* 특정 달을 물으면 그 달만 본다 */
  if (X.mc) {
    const r = examMonthScore(c, X.mc, promo);
    const ok = r.score >= 1.4;
    const lead = X.nm + chMonthLab(X.mc) + chGzPa(X.mc.gz, "eun") + " " + kind + chPa(kind, "eun") + " " + (ok ? "매듭지을 만한 달이에요" : r.score < 0 ? "피하는 편이 좋아요" : "무난한 달이에요") + " — " + (r.why.length ? chWhyPhrase(r.why, 2) + " 겹쳤어요." : "관성·인성이 크게 서지 않았어요.");
    const ev = [{ sig: "exm:" + X.mc.id, text: chMonthCause(c, X.mc, 2) }];
    if (!ok) {
      const top = chTopMonths(chMonthScan(c, chatNowYear(X.S), chNowMonth(), 24, function (m) { return examMonthScore(c, m, promo); }), 2, 1.4);
      if (top.length) ev.push({ sig: "exm2", text: "대신 " + top.map(function (x) { return chMonthLab(x.m); }).join(", ") + " 쪽이 더 낫습니다." });
    }
    return { lead: [lead], ev: ev, tip: ["접수·서류는 시험 달의 앞달에 끝내 두세요."] };
  }
  const rows = chScopeScan(X, function (m) { return examMonthScore(c, m, promo); }, 24);
  const ranked = chTopMonths(rows, 3, 1.4);
  const best = ranked[0] || null;
  const ev = [];
  if (!ranked.length) {
    const inYear = !!(X.tp && X.tp.explicit && !X.none);
    const lead = X.nm + kind + chPa(kind, "eun") + (inYear ? " " + X.year + "년 안에는 크게 열리는 달이 없어요 — 준비 기간으로 두세요." : " 앞으로 두 해 안에 크게 열리는 달이 드물어요 — 실력을 쌓는 쪽이 남아요.");
    ev.push({ sig: "ex0", text: "관성·인성이 서는 달이 얇아 시험은 준비 기간을 길게 잡는 편이 안전해요." });
    ev.push({ sig: "ex1", text: "월지(직장·사회 자리) " + BRANCHES[c.month.branch] + chBrPa(c.month.branch, "i") + " 조용해 실무 성과로 말하는 쪽이 나아요." });
    return { lead: [lead], ev: ev, tip: ["원서·서류 일정을 세 달 전에 잡아 두고 기회를 두 번 남겨 두세요."] };
  }
  const lead = P.why
    ? [
      X.nm + "그 달을 고른 이유는 관성과 인성이 함께 서기 때문이에요 — " + (best.why.length ? chWhyPhrase(best.why, 2) + "이 겹쳤어요." : "직장 자리가 조용해 원서·서류가 덜 틀어져요."),
      X.nm + kind + "은 관성(직책·평가)과 인성(자격·문서)이 같이 서는 달에 결과가 남아요 — " + chMonthLab(best.m) + chGzPa(best.m.gz, "i") + " 그 조건을 채운 달이에요."
    ]
    : [
      X.nm + kind + chPa(kind, "eun") + " " + chMonthLab(best.m) + chGzPa(best.m.gz, "i") + " 가장 좋아요 — " + (best.why.length ? chWhyPhrase(best.why, 2) + " 겹친 달이에요." : "원국과 크게 부딪히지 않는 달이에요."),
      X.nm + kind + "은 " + ranked.slice().sort(function (a, b) { return (a.m.yy - b.m.yy) || (a.m.mm - b.m.mm); }).map(function (r) { return chMonthLab(r.m); }).join(", ") + " 무렵에 열려요."
    ];
  ranked.forEach(function (r) {
    if (best && r.m.id === best.m.id && ranked.length > 1) return; /* 첫 달은 lead가 이미 설명했다 */
    ev.push({
      sig: "ex:" + r.m.id,
      text: chMonthLab(r.m) + chGzPa(r.m.gz, "eun") + " " + (r.why.length ? r.why.slice(0, 2).join("·") + "이 겹쳐 " : "") + "그 달에 매듭지을 수 있어요."
    });
  });
  ev.push({ sig: "exr", text: "직장·사회 자리(월지) " + BRANCHES[c.month.branch] + "와 관성·인성이 함께 서는 달을 골랐어요." });
  const bad = chWorstMonths(rows, 1)[0];
  if (bad && bad.score < 0) ev.push({ sig: "exw:" + bad.m.id, text: "반대로 " + chMonthLab(bad.m) + "은 직장 자리가 흔들려 접수·면접을 겹쳐 잡지 마세요." });
  return { lead: lead, ev: ev, tip: ["접수·서류는 좋은 달의 앞달에 끝내고, 기회를 두 번 남겨 두세요."] };
}

/* ---------- 부동산 · 매매 · 이사 --------------------------------- */
function estateMonthScore(c, m) {
  const jaeEl = mod(STEM_EL[c.day.stem] + 2, 5);
  let s = 0;
  const why = [];
  const bEl = BRANCH_EL[m.branch];
  if (bEl === jaeEl) { s += 1.2; why.push("재성 자리"); }
  if (bEl === 2) { s += 0.8; why.push("토(땅) 기운"); }
  if ((m.tags || []).some(function (t) { return /開庫/.test(t.t); })) { s += 1.4; why.push("창고 개고"); }
  (m.rels || []).forEach(function (r) {
    if (r.pos === "일지") {
      if (r.kinds.indexOf("합") >= 0) { s += 1.2; why.push("생활 기반 합"); }
      if (r.kinds.indexOf("충") >= 0) s -= 1.4;
      if (r.kinds.indexOf("형") >= 0) s -= 0.6;
    }
    if (r.pos === "월지" && r.kinds.indexOf("합") >= 0) { s += 0.8; why.push("직장 자리 합"); }
  });
  if ((m.flow.samhyeong || []).length) { s -= 1.6; why.push("삼형"); }
  if (m.deal) s += m.deal.score * 0.4;
  return { score: s, why: why };
}
function chEstate(X) {
  const c = X.c, g = X.g;
  const inYear = !!(X.tp && X.tp.explicit && !X.none);
  const q = String(X.q || "");
  const sellOnly = /매도|팔|처분|전세\s*내|월세\s*내/.test(q);
  const both = /매매/.test(q) && !sellOnly;
  const sell = sellOnly;
  const act = both ? "거래" : sell ? "매도" : "매수";
  const jaeEl = mod(STEM_EL[c.day.stem] + 2, 5);
  const soil = c.elements[2];
  const weak = c.strength.grade <= 2;
  /* 특정 달을 물으면 그 달만 본다 */
  if (X.mc) {
    const r = estateMonthScore(c, X.mc);
    const ok = r.score >= 1.2;
    const lead = X.nm + chMonthLab(X.mc) + chGzPa(X.mc.gz, "eun") + " " + act + "에 " + (ok ? "밀어붙일 만한 달이에요" : r.score < 0 ? "잔금·서류가 얽히기 쉬운 달이에요" : "무난한 달이에요") + " — " + (r.why.length ? chWhyPhrase(r.why, 2) + " 겹쳤어요." : "재성·창고가 크게 서지 않았어요.");
    const ev = [{ sig: "esm:" + X.mc.id, text: chMonthCause(c, X.mc, 2) }];
    if (weak) ev.push({ sig: "esm2", text: "신약(" + c.strength.pct + "%)이라 대출·보증이 걸리면 그 달 이익이 바로 상쇄돼요." });
    return { lead: [lead], ev: ev, tip: ["잔금일은 창고가 열리는 달로 잡고, 계약금·중도금 일정을 서류로 남기세요."] };
  }
  const rows = chScopeScan(X, function (m) { return estateMonthScore(c, m); }, 18);
  const top = chTopMonths(rows, 2, 1.2);
  const ev = [];
  const lead = [
    X.nm + act + "는 " + (top.length ? top.slice().sort(function (a, b) { return (a.m.yy - b.m.yy) || (a.m.mm - b.m.mm); }).map(function (r) { return chMonthLab(r.m); }).join(", ") + " 쪽이 낫고" : (inYear ? "그해 안에 크게 밀어붙일 달이 없고" : "두 해 안에 크게 밀어붙일 달이 없고")) + ", " + (weak ? "신약(" + c.strength.pct + "%)이라 대출·보증이 먼저 부담이에요." : "몸과 자리도 함께 움직이는 때라 서류를 먼저 챙겨야 해요."),
    X.nm + "부동산은 재성(" + EL_HANJA[jaeEl] + "·" + EL_KO[jaeEl] + ") " + g.jae + "개와 토(땅) " + soil + "개로 그릇을 보고, " + (act === "매수" ? "매수는 재성이 서는 달에" : "매도·거래는 창고가 열리는 달에") + " 움직이는 게 맞아요."
  ];
  if (top.length) ev.push({ sig: "es:" + top[0].m.id, text: chMonthLab(top[0].m) + chGzPa(top[0].m.gz, "eun") + " " + (top[0].why.length ? top[0].why.slice(0, 2).join("·") + "이 겹쳐 " : "") + (act === "매수" ? "계약·잔금을 밀어붙이기 좋은 달이에요." : "처분·정산이 매끄러운 달이에요.") });
  const tri = rows.filter(function (r) { return (r.m.flow.samhyeong || []).length; })[0];
  if (tri) {
    const set = (tri.m.flow.samhyeong[0] || []).map(function (v) { return BRANCHES[v]; }).join("");
    ev.push({ sig: "esw:" + tri.m.id, text: chMonthLab(tri.m) + chGzPa(tri.m.gz, "eun") + " " + set + " 삼형이라 보증금·잔금 서류가 얽히니 이 달만 피하세요." });
  } else {
    ev.push({ sig: "esw", text: "창고(辰戌丑未)가 " + c.natal.filter(function (n) { return WAREHOUSE[n.b]; }).length + "곳이라 큰돈은 막혔다가 한 번에 풀리는 방식으로 움직여요." });
  }
  return {
    lead: lead, ev: ev,
    tip: [weak ? "매수는 대출 한도를 6개월 전에 확정하고, 보증은 이번 10년 안에 서지 마세요." : "잔금일은 창고가 열리는 달로 잡고, 계약금·중도금 일정을 서류로 남기세요."]
  };
}

/* ---------- 동업 · 파트너 -------------------------------------- */
function chCoop(X) {
  const c = X.c, g = X.g, P = X.P || {};
  const bi = g.bi, jae = g.jae;
  const lead = P.why
    ? [
      "동업의 답은 비겁 " + bi + "개와 재성 " + jae + "개의 배분에서 나와요 — 사람은 붙지만 몫이 흐려지기 쉬운 구조예요.",
      "비겁이 " + bi + "개면 같은 편이 여럿 생겨 힘이 세지지만, 재성 " + jae + "개가 그 사이에서 갈라지면 결국 누가 더 가져가느냐로 갈라져요."
    ]
    : [
      X.nm + (bi >= 2 ? "동업은 사람이 붙는 구조라 가능해요 — 다만 몫을 먼저 정해야 해요." : "동업보다 혼자 또는 자문 계약 쪽이 맞아요.") + " 비견·겁재가 " + bi + "개라 경쟁과 배분이 늘 붙어 다녀요.",
      X.nm + "동업 판단은 비겁 " + bi + "개와 재성 " + jae + "개로 봐요 — " + (jae >= 3 ? "돈이 크게 도는 구조라 배분에서 틀어지기 쉬워요." : "돈의 그릇이 좁지 않아 역할만 나누면 굴러가요.")
    ];
  const ev = [];
  ev.push({ sig: "co1", text: bi >= 3 ? "비겁이 " + bi + "개로 셋이 넘으면 지분이 흐려져 결국 힘센 쪽으로 쏠려요 — 둘까지가 한계예요." : "비겁이 " + bi + "개라 둘까지는 역할이 갈려요." });
  ev.push({ sig: "co2", text: "월지(직장·사업 자리) " + BRANCHES[c.month.branch] + chBrPa(c.month.branch, "i") + " " + ((c.relations || []).filter(function (r) { return (r.a === "월지" || r.b === "월지") && r.kinds.some(function (k) { return k === "형" || k === "충"; }); }).length ? "형·충을 맞고 있어 같은 판에서 마찰이 반복돼요." : "조용해 큰 틀은 흔들리지 않아요.") });
  const m0 = chBestDeal(chatMonths(c, chatNowYear(X.S) + 1), chatNowYear(X.S) + 1, 1)[0];
  if (m0) ev.push({ sig: "co3", text: "계약서는 " + chMonthLab(m0) + "에 쓰는 게 좋아요 — 합과 관성이 서서 서명이 남는 달이에요." });
  return {
    lead: lead, ev: ev,
    tip: ["지분·역할·출구(나가는 조건) 세 가지를 계약서에 먼저 적고 시작하세요.", "수입 통장과 지출 통장을 처음부터 나눠 두세요."]
  };
}

/* ---------- 소송 · 분쟁 ---------------------------------------- */
function legalMonthScore(c, m) {
  let s = 0;
  (m.rels || []).forEach(function (r) {
    if (r.kinds.indexOf("형") >= 0) s -= 2.0;
    if (r.kinds.indexOf("충") >= 0) s -= 1.6;
    if (r.kinds.indexOf("합") >= 0) s += 1.0;
  });
  if (/정관/.test(m.sTG || "")) s += 1.2;
  if (m.deal) s += m.deal.score * 0.2;
  return { score: s, why: [] };
}
function chLegal(X) {
  const c = X.c, g = X.g, P = X.P || {};
  const hits = (c.relations || []).filter(function (r) {
    return r.kinds.some(function (k) { return k === "형" || k === "충"; });
  });
  const hyeong = (c.relations || []).filter(function (r) { return r.kinds.indexOf("형") >= 0; }).length;
  const lead = P.why
    ? [
      "분쟁이 길어지는 이유는 원국의 형 " + hyeong + "쌍과 관성 " + g.gwan + "개예요 — 형은 서류가 얽히는 힘이고, 관성은 제도권에서 밀어붙이는 힘이에요.",
      "이 사주는 형·충이 " + hits.length + "쌍이라 감정이 붙으면 오래 끌지만, 관성 " + g.gwan + "개로 절차를 세우면 빨리 끝나는 구조예요."
    ]
    : [
      X.nm + "이 사주는 " + (hits.length ? "원국에 형·충이 " + hits.length + "쌍 있어 분쟁이 길어지는 구조예요 — 이기기보다 빨리 매듭짓는 쪽이 이득이에요." : "원국에 형·충이 적어 분쟁이 길게 번지지는 않아요 — 문서로 정리하면 빨리 끝나요."),
      X.nm + "소송·분쟁은 관성 " + g.gwan + "개로 제도권의 힘을 보고, 형 " + hyeong + "쌍으로 길어질 위험을 봐요."
    ];
  const ev = [];
  ev.push({ sig: "lg1", text: g.gwan >= 2 ? "관성이 " + g.gwan + "개라 절차·기관을 통한 해결이 힘을 받아요." : "관성이 " + g.gwan + "개로 얇아 소송보다 합의·조정이 실제로 남는 쪽이에요." });
  const rows = chMonthScan(c, chatNowYear(X.S), chNowMonth(), 12, function (m) { return legalMonthScore(c, m); });
  const calm = rows.slice().sort(function (a, b) { return b.score - a.score; })[0];
  const hot = chWorstMonths(rows, 1)[0];
  if (calm && calm.score > 0) ev.push({ sig: "lg2", text: chMonthLab(calm.m) + chGzPa(calm.m.gz, "i") + " 합의·조정으로 매듭짓기 가장 수월한 달이에요." });
  else ev.push({ sig: "lg2", text: "형·충이 잇따라 서는 해라 합의 시점을 서두르는 게 좋아요." });
  if (hot && hot.score < 0) ev.push({ sig: "lg3", text: "특히 " + chMonthLab(hot.m) + chGzPa(hot.m.gz, "eun") + " 형이 겹쳐 변론·서류가 길어지니 그 달엔 새 주장을 꺼내지 마세요." });
  return {
    lead: lead, ev: ev,
    tip: ["감정 서류·내용증명·통화 기록을 날짜순으로 묶어 두면 합의금이 달라져요.", "소송보다 조정으로 한 번 앉는 쪽이 시간과 비용을 아껴요."]
  };
}

/* ---------- 회복 · 치료 ---------------------------------------- */
function recoveryMonthScore(c, m) {
  let s = 0;
  const why = [];
  const eS = elTag(c, STEM_EL[m.stem]), eB = elTag(c, BRANCH_EL[m.branch]);
  if (eS.good) { s += 1.0; why.push("천간 " + eS.t); }
  if (eB.good) { s += 1.2; why.push("지지 " + eB.t); }
  (m.rels || []).forEach(function (r) {
    if (r.pos === "일지") {
      if (r.kinds.indexOf("합") >= 0) { s += 1.4; why.push("일지 합"); }
      if (r.kinds.indexOf("충") >= 0) s -= 1.6;
      if (r.kinds.indexOf("형") >= 0) s -= 0.8;
    }
  });
  if (m.grade === "최적기" || m.grade === "귀인") s += 0.6;
  return { score: s, why: why };
}
function chRecovery(X) {
  const c = X.c, td = X.td;
  const mxEl = c.elements.indexOf(Math.max.apply(null, c.elements));
  const need = (c.yong.boWan === null || c.yong.boWan === undefined) ? c.yong.yong : c.yong.boWan;
  if (X.mc) {
    const r = recoveryMonthScore(c, X.mc);
    const lead = X.nm + chMonthLab(X.mc) + chGzPa(X.mc.gz, "eun") + " 회복에 " + (r.score >= 1.0 ? "힘이 실리는 달이에요" : r.score < 0 ? "몸이 눌리는 달이라 무리하면 더뎌져요" : "무난한 달이에요") + " — " + (r.why.length ? chWhyPhrase(r.why, 2) + " 겹쳤어요." : "필요한 기운이 크게 들어오지 않았어요.");
    return { lead: [lead], ev: [{ sig: "rcm:" + X.mc.id, text: chMonthCause(c, X.mc, 2) }], tip: ["치료·재활은 이 달에 시작해 세 달을 채우면 리듬이 잡혀요."] };
  }
  const rows = chMonthScan(c, chatNowYear(X.S), chNowMonth(), 12, function (m) { return recoveryMonthScore(c, m); });
  const top = chTopMonths(rows, 2, 1.0);
  const lead = [
    X.nm + "회복은 몸이 필요로 하는 " + EL_HANJA[need] + "(" + EL_KO[need] + ") 기운이 들어오는 달에 빨라져요 — " + (top.length ? (function(){const st = top.slice().sort(function (a, b) { return (a.m.yy - b.m.yy) || (a.m.mm - b.m.mm); }); return st.map(function (r) { return chMonthLab(r.m); }).join(", ") + chGzPa(st[st.length - 1].m.gz, "eun") + " 그 달이에요.";})() : "앞으로 1년은 그 기운이 얇아 회복이 더뎌요."),
    X.nm + "지금 몸은 " + EL_HANJA[mxEl] + "(" + EL_KO[mxEl] + ") " + c.elements[mxEl] + "개에 " + (chMissEls(c).length ? EL_HANJA[chMissEls(c)[0]] + "가 비어 " : "") + "회복이 느린 구조예요."
  ];
  const ev = [];
  if (top.length) ev.push({ sig: "rc1", text: chMonthLab(top[0].m) + chGzPa(top[0].m.gz, "eun") + " " + (top[0].why.length ? top[0].why.slice(0, 2).join("·") + "이 겹쳐 " : "") + "치료·재활 일정을 몰아 잡기 좋은 달이에요." });
  if (td.daeun) ev.push({ sig: "rc2", text: td.daeun.gz + " 대운은 " + BRANCHES[td.daeun.branch] + "(" + EL_KO[BRANCH_EL[td.daeun.branch]] + ") 기운이라 " + EL_CARE_SHORT[BRANCH_EL[td.daeun.branch]] + " 쪽을 10년 내내 챙겨야 해요." });
  ev.push({ sig: "rc3", text: "일지 " + BRANCHES[c.day.branch] + "가 충을 맞는 달은 회복이 더디니 수술·검사를 겹쳐 잡지 마세요." });
  return {
    lead: lead, ev: ev,
    tip: ["잠과 식사 시간을 먼저 고정하고, 재활은 좋은 달에 시작해 세 달을 채우세요.", "검진 결과지는 날짜순으로 모아 두면 다음 달 판단이 빨라져요."]
  };
}

/* ---------- 특정 해의 이직·법인 판단 ---------------------------- */
/* 때를 말한 질문은 그 해 안에서만, 말하지 않은 질문은 앞으로 defSpan개월을 훑는다 */
function chScopeScan(X, fn, defSpan) {
  const nowY = chatNowYear(X.S);
  const ex = !!(X.tp && X.tp.explicit && !X.none);
  const y0 = ex ? X.year : nowY;
  const m0 = (y0 === nowY) ? chNowMonth() : 1;
  const n0 = ex ? ((y0 === nowY) ? Math.max(1, 13 - chNowMonth()) : 12) : (defSpan || 24);
  return chMonthScan(X.c, y0, m0, n0, fn);
}
function chJobYear(X) {
  const c = X.c, td = X.td, du = td.daeun;
  const g = X.g;
  const biz = /법인|창업|개업|사업|프리랜서|새\s*일|새\s*출발/.test(String(X.q || ""));
  const what = biz ? "새 일을 여는 것" : "자리를 옮기는 것";
  const okG = td.flow.grade === "최적기" || td.flow.grade === "귀인";
  const bad = td.flow.grade === "주의";
  const deal = dealScore(c, td.flow);
  const best = chBestDeal(chatMonths(c, td.year), td.year, 2);
  const lead = [
    X.nm + td.year + "년 " + td.gz + "에 " + what + chPa(what, "eun") + " " + (bad ? "시기를 골라야 해요 — 해 전체로는 서류·자리가 함께 흔들려요" : okG ? "힘이 실리는 선택이에요" : "무난하게 진행할 수 있어요") + ".",
    X.nm + td.year + "년은 " + td.sTG + "·" + td.bTG + chPa(td.bTG, "i") + " 얹힌 " + GRADE_KO_Y[td.flow.grade] + "라 " + what + chPa(what, "eun") + " " + (bad ? "정산·서류를 먼저 매듭지어야 해요." : "미루지 말고 서류로 확정하는 쪽이 남아요.")
  ];
  const ev = [];
  if (/정관|편관/.test(td.sTG) || /정관|편관/.test(td.bTG)) ev.push({ sig: "jy1:" + td.year, text: "관성이 들어와 직책·계약·자격이 실제로 움직이는 해예요." });
  else if (/정재|편재/.test(td.sTG) || /정재|편재/.test(td.bTG)) ev.push({ sig: "jy1:" + td.year, text: "재성이 들어와 연봉·수주·정산이 눈에 보이게 움직여요." });
  else ev.push({ sig: "jy1:" + td.year, text: td.sTG + "·" + td.bTG + chRa(td.bTG) + " 자리 자체보다 실속을 확인하는 해예요." });
  if (du) ev.push({ sig: "jy2:" + du.gz, text: du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세)의 " + chDuPos(td) + "이라 10년 결이 " + chTgPair(du) + chPa(chTgPair(du), "ro") + " 깔려 있어요." });
  const bestLab = best.slice().sort(function (a, b) { return a.mm - b.mm; }).map(function (m) { return m.mm + "월 " + m.gz; }).join("·");
  if (best.length) ev.push({ sig: "jy3:" + td.year, text: (bad ? "다만 " + bestLab + "은 성사 쪽이라 그 달에만 매듭지으면 돼요." : "서류·계약은 " + bestLab + "에 매듭지어지는 달이 있어요.") });
  else ev.push({ sig: "jy3:" + td.year, text: "계약이 성사되는 달이 드물어 " + (deal.grade === "회피" ? "올해는 서명보다 준비에 두는 게 나아요." : "무난한 달에 서류를 끝내세요.") });
  const gy = chGyounEv(td);
  if (gy) ev.push(gy);
  const tip = [
    biz ? "법인·사업자 서류는 그 해 안에 끝내고 첫 계약을 하나 남기세요." : "연봉보다 3년 뒤 남는 일을 먼저 보고, 지원은 좋은 달에 몰아 두세요.",
    bad ? "무거운 해에는 삼형·충이 걸린 달을 비켜 잡고, 새 일은 하나만 남기세요." : "자리를 옮겨도 기존 고객·자격은 끊지 말고 이름만 바꿔 이어 가세요."
  ];
  return { lead: lead, ev: ev, tip: tip };
}

/* ---------- 20세 전 — 퇴직·법인·소송 같은 판단은 아직 이르다 ---- */
function chYouth(X) {
  const c = X.c, td = X.td, du = td.daeun;
  const age = chatNowYear(X.S) - c.birth.y + 1;
  const g = X.g;
  const dEl = STEM_EL[c.day.stem];
  const rows = chMonthScan(c, chatNowYear(X.S), chNowMonth(), 18, function (m) {
    let s = 0;
    const why = [];
    if (/정관|편관/.test(m.sTG || "")) { s += 1.6; why.push("천간 " + m.sTG); }
    if (/정인|편인/.test(m.sTG || "")) { s += 1.4; why.push("인성 투입"); }
    (m.tags || []).forEach(function (t) { if (/문창|학당/.test(t.t)) { s += 1.2; why.push(t.t); } });
    if (m.grade === "최적기" || m.grade === "귀인") s += 0.6;
    return { score: s, why: why };
  });
  const top = chTopMonths(rows, 2, 1.2).sort(function (a, b) { return (a.m.yy - b.m.yy) || (a.m.mm - b.m.mm); });
  const asked = (X.P && X.P.primary) || "";
  const word = { retire: "퇴직", biz: "법인·사업", compare: "1인·재취업", coop: "동업", legal: "소송", estate: "부동산", switch: "분야 전환", recovery: "회복" }[asked] || "그 결정";
  const lead = [
    X.nm + "지금은 " + age + "세라 " + word + " 같은 판단보다 무엇을 배워 둘지가 그 해의 답이에요 — " + (top.length ? top.map(function (r) { return chMonthLab(r.m); }).join(", ") + "에 공부·시험이 잘 붙어요." : "두 해 안에 크게 열리는 달이 없어 지금 쌓는 쪽이 남아요."),
    X.nm + age + "세의 사주는 " + STEMS[c.day.stem] + "(" + EL_KO[dEl] + ") 일간에 " + mainGyeokName(c) + " — " + (g.in >= 2 ? "인성이 " + g.in + "개로 배움의 힘이 두터워 자격·공부 쪽이 유리해요." : "지금은 실력을 쌓는 쪽이 남아요.")
  ];
  const ev = [];
  if (top.length) ev.push({ sig: "yt:" + top[0].m.id, text: chMonthLab(top[0].m) + chGzPa(top[0].m.gz, "eun") + " " + (top[0].why.length ? top[0].why.slice(0, 2).join("·") + "이 겹쳐 " : "") + "시험·공부에 힘이 실려요." });
  if (du) ev.push({ sig: "ytd:" + du.gz, text: "지금 " + du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세)은 " + chTgPair(du) + " — 이 10년에 익힌 것이 20대의 바탕이 돼요." });
  ev.push({ sig: "ytn", text: "20대 초반까지의 결정은 자격·학업·인턴처럼 되돌릴 수 있는 쪽으로 잡으세요." });
  return {
    lead: lead, ev: ev,
    tip: ["시험·자격 일정은 좋은 달의 앞달에 접수해 두고, 결과는 두 번 기회를 남겨 두세요.", "지금은 고정비를 만들지 말고 배움과 사람에 먼저 쓰세요."]
  };
}

/* ---------- 복합 질문 — 두 시점·두 주제를 한 번에 ------------- */
const CHAT_SPLIT_RE = /\s*(?:,\s*|하고\s+|하고서\s+|한\s*뒤\s*|하고\s*나서|그리고\s*|이어서\s*)\s*/;
function chCompoundParts(q, S) {
  const s = String(q || "").trim();
  if (!s || s.length < 10) return [];
  if (/나을까|나은가|vs|비교|어느\s*쪽|차라리|둘\s*중/.test(s)) return [];
  const raw = s.split(CHAT_SPLIT_RE).map(function (x) { return x.replace(/^[\s,]+|[\s,]+$/g, ""); })
    .filter(function (x) { return x.length >= 2; });
  if (raw.length < 2 || raw.length > 3) return [];
  const parts = raw.map(function (t) {
    const tp = chatTime(S, t);
    const P = chatParse(t, S);
    return { text: t, tp: tp, P: P, topic: P.primary };
  });
  /* 앞 구간의 해를 이어받는 표현 — '그다음 해', '1년 뒤' */
  for (let k = 1; k < parts.length; k++) {
    const tk = parts[k], pv = parts[k - 1].tp;
    if (/그다음\s*해|그\s*이듬해|그\s*다음\s*해/.test(tk.text) && pv && pv.year) {
      tk.tp.year = pv.year + 1; tk.tp.explicit = true; tk.tp.kind = "year"; tk.tp.label = tk.tp.year + "년";
      continue;
    }
    if (tk.tp.explicit) continue;
    let add = 0;
    if (/그다음\s*해|그\s*이듬해|그\s*다음\s*해/.test(tk.text)) add = 1;
    else if (/다음\s*해|이듬해|그\s*후|한\s*해\s*뒤|일\s*년\s*뒤|1년\s*뒤/.test(tk.text)) add = 1;
    else { const yb2 = tk.text.match(/(\d)\s*년\s*(?:뒤|후)/); if (yb2) add = parseInt(yb2[1], 10); }
    if (add && pv && pv.year) {
      const yy2 = pv.year + add;
      tk.tp.year = yy2; tk.tp.explicit = true; tk.tp.kind = "year";
      tk.tp.label = yy2 + "년";
    }
  }
  for (let k = parts.length - 2; k >= 0; k--) {
    const tk = parts[k], nx = parts[k + 1].tp;
    if (tk.tp.explicit || !nx || !nx.explicit) continue;
    const yy3 = (nx.year || chatNowYear(S)) - 1;
    tk.tp.year = yy3; tk.tp.explicit = true; tk.tp.kind = "year"; tk.tp.label = yy3 + "년";
  }
  const exp = parts.filter(function (x) { return x.tp.explicit; });
  const tops = parts.filter(function (x) { return x.topic !== "open" && x.topic !== "luck" && x.topic !== "greet" && x.topic !== "month"; });
  const uniq = [];
  tops.forEach(function (x) { if (uniq.indexOf(x.topic) < 0) uniq.push(x.topic); });
  if (parts.length < 2 || uniq.length < 2) return [];
  if (!(exp.length >= 2 || (exp.length >= 1 && tops.length >= 2))) return [];
  return parts;
}
/* 한 구간의 짧은 판정 문장 */
function chSegLine(Xp) {
  const c = Xp.c, td = Xp.td, mc = Xp.mc;
  const when = mc ? td.year + "년 " + mc.mm + "월 " + mc.gz + "월" : td.year + "년 " + td.gz;
  const grade = mc ? mc.grade : td.flow.grade;
  const josa = mc ? "은" : chGzPa(td.gz, "eun");
  const topic = Xp.topic;
  if (topic === "retire") {
    const v = mc
      ? (grade === "주의" ? "퇴직 서류가 틀어지니 미루는 편이 좋아요" : (grade === "최적기" || grade === "귀인") ? "퇴직을 매듭짓기 좋은 달이에요" : "퇴직을 매듭지어도 무난해요")
      : (grade === "주의" ? "준비가 더 필요해요" : "무난하게 진행할 수 있어요");
    return when + josa + " " + v;
  }
  if (topic === "biz" || topic === "compare") {
    if (mc) {
      const d = mc.deal || dealScore(c, mc.flow);
      const v = d.grade === "성사" ? "계약이 성사되는 달이에요" : d.grade === "무난" ? "새 일을 열어도 무난한 달이에요" : "서류가 약해 피하는 게 좋은 달이에요";
      return when + josa + " " + v;
    }
    const y = td.year;
    const dBest = chBestDeal(chatMonths(c, y), y, 2);
    if (dBest.length) return when + josa + " " + dBest.slice().sort(function (a, b) { return a.mm - b.mm; }).map(function (m) { return m.mm + "월 " + m.gz; }).join("·") + "에 계약이 성사되는 해예요";
    const d = dealScore(c, td.flow);
    return when + josa + " " + (d.grade === "회피" ? "새 일을 벌이기엔 서류·자금이 약한 때예요" : "새 일을 열어도 무난한 때예요");
  }
  const gtxt = mc ? GRADE_KO[grade] : GRADE_KO_Y[grade];
  if (topic === "money" || topic === "estate") {
    return when + josa + " " + (gtxt || "돈을 보는 때") + (mc ? "이에요 — " : "라 ") + "돈은 " + (grade === "주의" ? "새는 쪽을 먼저 막아야 해요" : "들어오는 만큼 지킬 수 있어요");
  }
  if (topic === "health") {
    return when + josa + " " + (gtxt || "무난한 때") + (mc ? "이에요 — " : "라 ") + "몸은 " + EL_CARE_SHORT[BRANCH_EL[mc ? mc.branch : td.yb]] + " 쪽을 보세요";
  }
  return when + josa + " " + (gtxt || "무난하게 흐르는 때") + "예요";
}
function chCompoundReply(S, parts, prev, alt) {
  const c = S.chart;
  const Xs = parts.map(function (p) { return chatCtx(S, p.tp, p.text, p.P); })
    .map(function (X, i) { X.topic = parts[i].topic; return X; });
  Xs.forEach(function (X) { if (!X.topic || X.topic === "open") X.topic = "luck"; });
  const lines = Xs.map(chSegLine);
  const ev = [];
  const topic2 = Xs[Xs.length - 1].topic;
  const act2 = ({ spouse: "인연을 맺", romance: "인연을 맺", estate: "거처를 옮기", health: "몸을 회복하", money: "돈을 움직이", exam: "시험을 치르", legal: "분쟁을 매듭짓", coop: "동업을 시작하", job: "자리를 옮기", biz: "새 일을 여" }[topic2] || "새 일을 여");
  const y1 = Xs[0].mc ? Xs[0].mc.yy : Xs[0].td.year;
  const y2 = Xs[Xs.length - 1].mc ? Xs[Xs.length - 1].mc.yy : Xs[Xs.length - 1].td.year;
  const t1 = Xs[0].td, t2 = Xs[Xs.length - 1].td;
  /* 두 시점 사이의 순서와 틈 */
  if (y2 >= y1) {
    const gap = y2 - y1;
    ev.push({
      sig: "cp1:" + y1 + ":" + y2,
      text: gap === 0
        ? "두 시점이 같은 해라 순서만 지키면 돼요 — 앞의 일을 먼저 매듭짓고 뒤의 일을 시작하세요."
        : gap === 1
          ? "두 시점이 붙어 있어 " + y1 + "년에 매듭짓고 곧바로 " + y2 + "년에 " + act2 + "는 순서가 자연스러워요."
          : "두 시점 사이 " + gap + "년이 있으니 " + y1 + "년에 매듭짓고 " + y2 + "년 전까지 자격·서류를 갖춰 두세요."
    });
  }
  /* 두 번째 시점에서 피할 달 — 삼형·충이 걸린 달 */
  const pool = chatMonths(c, y2);
  const tri = (pool || []).filter(function (m) {
    return (m.flow.samhyeong || []).length || (m.rels || []).some(function (r) { return r.pos === "일지" && r.kinds.indexOf("충") >= 0; });
  })[0];
  if (tri) ev.push({ sig: "cp2:" + tri.id, text: y2 + "년 " + tri.mm + "월 " + tri.gz + "월은 " + ((tri.flow.samhyeong || []).length ? "삼형" : "일지 충") + "이 걸려 서류·건강이 함께 흔들리니 그 달만 비켜 잡으세요." });
  const good = chBestDeal(pool, y2, 1)[0];
  if (good) ev.push({ sig: "cp3:" + good.id, text: "새 일의 계약은 " + y2 + "년 " + good.mm + "월 " + good.gz + "월이 성사 쪽이라 그때 서명하세요." });
  if (t1.daeun && t2.daeun && t1.daeun.gz !== t2.daeun.gz) ev.push({ sig: "cp4", text: t1.daeun.gz + "에서 " + t2.daeun.gz + " 대운으로 갈아타는 구간이라, 두 일을 겹쳐 두지 말고 하나씩 매듭지으세요." });
  const tip = [
    "퇴직·정산 서류는 앞 시점에, 새 일의 계약은 뒤 시점의 성사 달에 두면 틈이 메워져요.",
    "두 가지를 한 달에 겹치지 말고 세 달 간격을 두면 체력이 버텨요."
  ];
  const used = (chatMem(S).sigs || []).slice(-4);
  const lead = Xs.length >= 2 ? (Xs[0].nm + lines[0] + ". " + (Xs[1].nm ? "" : "") + "이어서 " + lines[1] + ".") : lines[0] + ".";
  /* 판정(두 시점) · 근거(순서·피할 달) · 조언(서류 일정) 세 문단 */
  const cands = chPrime(ev, used, 3).map(function (e) { return e.text; })
    .concat("각 시점의 달까지 짚어 드렸으니 서류 일정을 그 달에 맞춰 잡아 보세요.");
  let text = chatComposeText(lead, cands, tip[(alt || 0) % tip.length]);
  if (text.length < 160) text = chatComposeText(lead, cands.concat([tip[((alt || 0) + 1) % tip.length]]), tip[(alt || 0) % tip.length]);
  const mem = chatMem(S);
  mem.last = text;
  mem.topic = Xs[Xs.length - 1].topic;
  const lastTp = parts[parts.length - 1].tp;
  mem.tp = { kind: lastTp.kind, year: Xs[Xs.length - 1].year, month: lastTp.month, from: lastTp.from, to: lastTp.to, label: lastTp.label };
  mem.n = (mem.n || 0) + 1;
  mem.sigs = used.concat(ev.map(function (x) { return x.sig; })).slice(-6);
  return text;
}

/* ---------- 이동수 · 해외운 — 역마(驛馬) · 생지 · 沖 · 문서 ---------- */
/* 삼합국마다 정해진 역마 — 申子辰→寅 · 寅午戌→申 · 巳酉丑→亥 · 亥卯未→巳 */
const MOVE_MA_OF = { 8: 2, 0: 2, 4: 2, 2: 8, 6: 8, 10: 8, 5: 11, 9: 11, 1: 11, 11: 5, 3: 5, 7: 5 };
const MOVE_SAENG = [2, 5, 8, 11];   /* 寅巳申亥 — 생지(시작·이동) */
const MOVE_ABROAD = /해외|외국|유학|이민|이주|출장|비자|워홀|파견|해외\s*취업|외국\s*나가|나라\s*밖/;
const MOVE_DOMESTIC = /이사|이전|전입|전근|전출|발령|부서|집\s*옮|자리\s*옮|통근/;

/* 원국의 년지·일지가 정하는 역마 자리 — 대운·세운·월운이 이 지지를 만나면 이동이 발동한다 */
function chMaList(c) {
  const out = [];
  [c.year.branch, c.day.branch].forEach(function (b) {
    const m = MOVE_MA_OF[b];
    if (m !== undefined && out.indexOf(m) < 0) out.push(m);
  });
  return out;
}
function chMaPos(c, ma) {
  const out = [];
  (c.natal || []).forEach(function (n) { if (ma.indexOf(n.b) >= 0) out.push({ pos: n.pos, b: n.b }); });
  return out;
}
/* 십신 개수 — 천간 넷과 지지 본기(本氣)를 함께 센다 */
function chTgCount(c, tgs) {
  let n = 0;
  const ds = c.day.stem;
  const stems = [c.year.stem, c.month.stem, c.day.stem];
  if (c.hour) stems.push(c.hour.stem);
  stems.forEach(function (s) { if (tgs.indexOf(tenGod(ds, s)) >= 0) n++; });
  (c.natal || []).forEach(function (nd) {
    const hs = HIDDEN_ROLE[nd.b] || [];
    if (hs.length && tgs.indexOf(tenGod(ds, hs[0][0])) >= 0) n++;
  });
  return n;
}
/* 그 해의 이동 재료 — 역마·생지·충(년지=먼 곳·환경 / 월지=직장·거주 / 일지=집·몸 / 시지=가족)·수(水)·문서 */
function chMoveFacts(c, td, ma) {
  const f = {
    maNatal: chMaPos(c, ma), maDaeun: false, maSeun: false,
    saengY: false, saengD: false, saengNatal: 0,
    chung: [], tied: [], sam: null, samMonth: false,
    water: c.elements[4],
    pin: chTgCount(c, ["편인"]), inN: chTgCount(c, ["정인", "편인"]),
    sik: chTgCount(c, ["식신", "상관"])
  };
  if (!td) return f;
  if (td.daeun && ma.indexOf(td.daeun.branch) >= 0) f.maDaeun = true;
  if (ma.indexOf(td.yb) >= 0) f.maSeun = true;
  (c.natal || []).forEach(function (n) { if (MOVE_SAENG.indexOf(n.b) >= 0) f.saengNatal++; });
  if (MOVE_SAENG.indexOf(td.yb) >= 0) f.saengY = true;
  if (td.daeun && MOVE_SAENG.indexOf(td.daeun.branch) >= 0) f.saengD = true;
  (((td.links || {}).natalRels) || []).forEach(function (r) {
    if (r.kinds.indexOf("충") >= 0) f.chung.push(r);
    else if (r.kinds.indexOf("합") >= 0 || r.kinds.indexOf("반합") >= 0) f.tied.push(r);
  });
  f.sam = (((td.links || {}).samhyeong) || [])[0] || null;
  f.samMonth = f.sam ? f.sam.indexOf(c.month.branch) >= 0 : false;
  return f;
}
/* 내가 실제로 움직이는 힘 — 가족(시지) 쪽 흔들림은 빼고 센다 */
function chMoveScore(f) {
  let s = 0;
  if (f.maSeun) s += 2.2;
  if (f.maDaeun) s += 1.4;
  if (f.saengY) s += 1.2;
  if (f.saengD) s += 0.5;
  f.chung.forEach(function (r) {
    s += r.pos === "년지" ? 1.8 : r.pos === "월지" ? 1.5 : r.pos === "일지" ? 1.2 : 0.1;
  });
  if (f.samMonth) s += 1.3;
  f.tied.forEach(function (r) { s -= r.pos === "일지" ? 0.6 : 0.3; });
  if (f.water >= 2) s += 0.5;
  return Math.round(s * 100) / 100;
}
/* 해외로 나가는 문 — 년지(먼 곳) 沖, 수(水) 기운, 편인(비자·서류)이 함께 서야 열린다 */
function chAbroadScore(c, td, f) {
  let s = 0;
  const why = [];
  if (f.maSeun) { s += 1.2; why.push("역마"); }
  f.chung.forEach(function (r) { if (r.pos === "년지") { s += 1.6; why.push("년지 沖"); } });
  const waterNow = f.water + (BRANCH_EL[td.yb] === 4 ? 1 : 0) + (STEM_EL[td.ys] === 4 ? 1 : 0);
  if (waterNow >= 3) { s += 1.2; why.push("수(水)"); }
  else if (waterNow >= 2) { s += 0.6; why.push("수(水)"); }
  if (f.pin) { s += 0.7; why.push("편인 문서"); }
  if (BRANCH_EL[td.yb] === 4) s += 0.5;
  return { s: s, why: why, water: waterNow };
}
/* 그 달에 이동이 실제로 붙는가 — 역마·생지 + 궁성 沖 + 계약 성사 */
function chMoveMonthScore(c, m, ma) {
  let s = 0;
  const why = [];
  if (ma.indexOf(m.branch) >= 0) { s += 1.6; why.push("역마 " + BRANCHES[m.branch]); }
  if (MOVE_SAENG.indexOf(m.branch) >= 0) { s += 0.7; why.push("생지"); }
  (m.rels || []).forEach(function (r) {
    if (r.kinds.indexOf("충") < 0) return;
    if (r.pos === "년지") { s += 1.0; why.push("집안 자리 沖"); }
    else if (r.pos === "월지") { s += 1.0; why.push("직장 자리 沖"); }
    else if (r.pos === "일지") { s += 0.8; why.push("일지 沖"); }
    else { s += 0.2; }
  });
  if (m.deal && m.deal.grade === "성사") { s += 0.7; why.push("계약 성사"); }
  if (m.grade === "주의") { s -= 1.0; why.push("원국과 부딪힘"); }
  else if (m.grade === "최적기" || m.grade === "귀인") s += 0.4;
  return { score: s, why: why };
}
function chMoveBest(c, months, ma) {
  const rows = (months || []).map(function (m) { return { m: m, r: chMoveMonthScore(c, m, ma) }; });
  const good = rows.filter(function (x) { return x.r.score >= 1.3 && x.m.grade !== "주의"; })
    .sort(function (a, b) { return b.r.score - a.r.score; }).slice(0, 2)
    .sort(function (a, b) { return a.m.mm - b.m.mm; });
  const bad = rows.filter(function (x) {
    const day = (x.m.rels || []).filter(function (r) { return r.pos === "일지"; })[0];
    return x.m.grade === "주의" || (x.m.flow.samhyeong || []).length ||
      (day && (day.kinds.indexOf("충") >= 0 || day.kinds.indexOf("형") >= 0));
  }).sort(function (a, b) { return a.r.score - b.r.score; })[0] || null;
  return { good: good, bad: bad, rows: rows };
}
/* 왜 움직이는가 — 내 이동(역마·직장·거처 沖)을 먼저, 없으면 가족 쪽 흔들림을 짚는다 */
function chMoveCause(c, td, f, dir) {
  const abroad = dir === "abroad", yB = chSeunBr(td);
  if (f.maSeun) return yB + bJ(td.yb, "i") + " 역마라 " + (abroad ? "출국·이주가 실제로 붙어요" : "발령·이사가 실제로 붙어요");
  if (f.maDaeun) return td.daeun.gz + " 대운의 " + BRANCHES[td.daeun.branch] + bJ(td.daeun.branch, "i") + " 역마라 10년 내내 이동이 깔려 있어요";
  const monCh = f.chung.filter(function (r) { return r.pos === "월지"; })[0];
  if (monCh) return "직장 자리 " + BRANCHES[chRelBi(monCh)] + bJ(chRelBi(monCh), "i") + " 세운 " + yB + bJ(td.yb, "gwa") + " 沖이라 발령·이직이 먼저 와요";
  const dayCh = f.chung.filter(function (r) { return r.pos === "일지"; })[0];
  if (dayCh) return "일지 " + BRANCHES[chRelBi(dayCh)] + bJ(chRelBi(dayCh), "i") + " 세운 " + yB + bJ(td.yb, "gwa") + " 沖이라 거처·몸이 먼저 흔들려요";
  if (f.samMonth) return f.sam.map(function (v) { return BRANCHES[v]; }).join("") + " 三刑이 직장 자리에 걸려 발령·부서 이동이 실제로 붙어요";
  if (f.saengY) return "세운 지지 " + yB + bJ(td.yb, "i") + " 생지라 몸이 먼저 움직이는 해예요";
  const yCh = f.chung.filter(function (r) { return r.pos === "년지"; })[0];
  if (yCh) return "집안·오랜 인연 자리 " + BRANCHES[chRelBi(yCh)] + bJ(chRelBi(yCh), "i") + " 세운 " + yB + bJ(td.yb, "gwa") + " 沖이라 먼 곳 일로 움직여요";
  const hCh = f.chung.filter(function (r) { return r.pos === "시지"; })[0];
  if (hCh) return "자녀·말년 자리 " + BRANCHES[chRelBi(hCh)] + bJ(chRelBi(hCh), "i") + " 세운 " + yB + bJ(td.yb, "gwa") + " 沖이라 자녀·부하가 자리를 옮겨요";
  if (f.maNatal.length) return "원국 " + f.maNatal[0].pos + " " + BRANCHES[f.maNatal[0].b] + bJ(f.maNatal[0].b, "i") + " 역마라 자리를 옮기는 결이에요";
  return "세운에 역마가 없어 해 전체로는 잠잠하고, 역마 달에만 움직여요";
}
function chMoveVerdict(s) {
  return s >= 4 ? "이동이 실제로 일어나는 해" : s >= 2.4 ? "움직임이 잡히는 해" : s >= 0.9 ? "이사·출장 정도는 되는 해" : "큰 이주보다 짧은 이동(출장·여행)으로 푸는 해";
}
function chMove(X) {
  const c = X.c, q = String(X.q || ""), ma = chMaList(c);
  const abroad = MOVE_ABROAD.test(q), domestic = MOVE_DOMESTIC.test(q);
  const dir = abroad && !domestic ? "abroad" : (domestic && !abroad) ? "domestic" : "both";
  /* 연도를 말하지 않으면 앞으로 다섯 해에서 내가 가장 크게 움직이는 해를 잡는다 */
  let td = X.td, span = false;
  if (X.none || !td) {
    let bestRow = null, bestS = -999;
    for (let y = X.year; y <= X.year + 4; y++) {
      let row = null;
      try { row = seunDeep(c, y, X.d); } catch (e) { row = null; }
      if (!row) continue;
      const s0 = chMoveScore(chMoveFacts(c, row, ma));
      if (s0 > bestS) { bestS = s0; bestRow = row; }
    }
    if (bestRow) { td = bestRow; span = true; }
  }
  if (!td) return chYear(X);
  const f = chMoveFacts(c, td, ma), sc = chMoveScore(f), ab = chAbroadScore(c, td, f);
  const months = span ? chatMonths(c, td.year) : (X.months || []);
  /* 올해를 물었는데 그 달이 이미 지났으면 남은 달부터 본다 */
  const after = (td.year === chatNowYear(X.S)) ? chNowMonth() : 0;
  const pool = after ? months.filter(function (m) { return m.mm >= after; }) : months;
  const mb = chMoveBest(c, pool, ma);
  let nextHint = null;
  if (after && !mb.good.length) {
    const nx = chMoveBest(c, chatMonths(c, td.year + 1).filter(function (m) { return m.yy === td.year + 1; }), ma);
    if (nx.good.length) nextHint = nx.good[0];
  }
  const inGood = pool.filter(function (m) {
    return (/정인|편인/.test(m.sTG || "") || /정인|편인/.test(m.bTG || "")) && m.grade !== "주의";
  })[0] || null;
  const monCh = f.chung.filter(function (r) { return r.pos === "월지"; })[0];
  const dayCh = f.chung.filter(function (r) { return r.pos === "일지"; })[0];
  const domWhy = f.samMonth
    ? "직장 자리가 三刑으로 흔들려 발령·전근처럼 자리만 옮기는 쪽이 먼저 와요"
    : monCh ? "직장 자리 " + BRANCHES[chRelBi(monCh)] + bJ(chRelBi(monCh), "i") + " 沖이라 발령·이직이 먼저 와요"
      : dayCh ? "일지 " + BRANCHES[chRelBi(dayCh)] + bJ(chRelBi(dayCh), "i") + " 沖이라 이사·거처 변경이 먼저 와요"
        : f.tied.length ? "일지가 합으로 묶여 이사보다 계약 갱신·전세 연장이 맞아요"
          : "국내는 신호가 약해 통근·부서 조정으로 푸는 게 나아요";
  const abWhy = ab.s >= 1.6 ? (ab.why.length ? ab.why.join("·") + chPa(ab.why[ab.why.length - 1], "i") + " 서서" : "문서가 서서") + " 비자·이주가 실제로 통하는 해예요"
    : ab.s >= 0.7 ? "단기 출장·체류까지가 무리 없고 이주는 한 해 더 두세요"
      : "수(水)·년지 沖이 약해 이주보다 국내 이동이 먼저예요";
  /* 달을 콕 집은 질문 — 그 달만 판정한다 */
  if (X.mc) {
    const r = chMoveMonthScore(c, X.mc, ma);
    const okM = r.score >= 1.1 && X.mc.grade !== "주의";
    const lead = X.nm + chMonthLab(X.mc) + chGzPa(X.mc.gz, "eun") + " 이동·이사에 " +
      (okM ? "밀어붙일 만한 달이에요" : r.score < 0 ? "서류·계약이 얽히는 달이라 역마도 비켜 가요" : "무난한 달이에요") + " — " +
      (r.why.length ? r.why.join("·") + " 겹쳤어요." : "역마·생지가 크게 서지 않았어요.");
    const ev = [{ sig: "mvm:" + X.mc.id, text: chMonthCause(c, X.mc, 2) }];
    if (!okM) {
      const alt = mb.rows.filter(function (x) { return x.m.mm !== X.mc.mm && x.r.score >= 1.3 && x.m.grade !== "주의"; })
        .sort(function (a, b) { return a.m.mm - b.m.mm; })[0];
      if (alt) ev.push({ sig: "mvm2:" + alt.m.id, text: "대신 " + chMonthLab(alt.m) + chGzPa(alt.m.gz, "i") + " 이동·계약에 더 낫습니다." });
    }
    return {
      lead: [lead], ev: ev,
      tip: [inGood ? "서류·비자는 인성이 드는 " + chMLab(inGood) + "에 끝내고, 계약은 특약·해지 조항을 직접 읽으세요." : "계약은 특약·해지 조항을 직접 읽고, 보증금은 등기부로 확인하세요.",
        "이사 날짜는 역마 달에 붙이고, 통근·학군은 낮에 직접 확인하세요."]
    };
  }
  const verdict = chMoveVerdict(sc);
  const cause = chMoveCause(c, td, f, dir);
  const lead = chLead(X, [
    X.nm + (span ? td.year + "년 " + td.gz + chGzPa(td.gz, "i") + " 이동이 가장 크게 잡히는 해예요" : chSeunName(td) + chGzPa(td.gz, "eun") + " " + verdict) + " — " + cause + ".",
    X.nm + (span ? "가장 가까운 이동 문은 " + td.year + "년 " + td.gz + chGzPa(td.gz, "i") + "에 열려요" : td.year + "년 " + td.gz + chGzPa(td.gz, "eun") + " " + verdict) + " — " + cause + "."
  ]);
  const ev = [];
  if (mb.good.length) {
    ev.push({ sig: "mv1:" + td.year, text: (dir === "abroad" ? "출국·비행은 " : "이사·출장은 ") +
      mb.good.map(function (x) { return chMLab(x.m); }).join("·") + "에 잡고" +
      (mb.bad ? ", " + chMLab(mb.bad.m) + chGzPa(mb.bad.m.gz, "eun") + " 서류·계약이 얽혀요." : " 서류를 그 안에 끝내세요.") });
  } else if (nextHint) {
    ev.push({ sig: "mv1n:" + td.year, text: "올해 남은 달에는 역마가 없어 " + nextHint.m.yy + "년 " + chMLab(nextHint.m) + chGzPa(nextHint.m.gz, "i") + " 첫 창이에요" +
      (mb.bad ? ", " + chMLab(mb.bad.m) + chGzPa(mb.bad.m.gz, "eun") + " 피하세요." : ".") });
  } else if (mb.rows.length) {
    const least = mb.rows.slice().sort(function (a, b) { return b.r.score - a.r.score; })
      .filter(function (x) { return x.m.grade !== "주의"; })[0] || mb.rows[0];
    ev.push({ sig: "mv1:" + td.year, text: td.year + "년은 역마 달이 얇아 " + chMLab(least.m) + " 한 번에 몰고" +
      (mb.bad ? ", " + chMLab(mb.bad.m) + chGzPa(mb.bad.m.gz, "eun") + " 피하세요." : " 서류를 미리 끝내세요.") });
  }
  const abHalf = ab.s >= 1.6 ? "비자·이주까지 통하고" : ab.s >= 0.7 ? "단기 체류까지이고" : "문이 좁아 이주보다 국내가 먼저고";
  const abShort = ab.s >= 1.6 ? "비자·이주까지 통하는 해예요" : ab.s >= 0.7 ? "단기 출장·체류까지가 무리 없어요" : "문이 좁아 이주보다 국내 이동이 먼저예요";
  const causeDom = /沖|三刑|역마|생지/.test(cause);
  if (dir === "abroad") ev.push({ sig: "mv2ab:" + td.year, text: "해외는 " + abWhy + "." });
  else if (dir === "domestic") ev.push({ sig: "mv2do:" + td.year, text: causeDom ? "해외는 " + abShort + "." : "국내는 " + domWhy + "." });
  else ev.push({ sig: "mv2bo:" + td.year, text: causeDom ? "해외는 " + abShort + "." : "해외는 " + abHalf + ", 국내는 " + domWhy + "." });
  const tip = dir === "abroad"
    ? [(inGood ? "비자·서류는 인성이 드는 " + chMLab(inGood) + "에 넣고" : "비자·서류는 대행사 말보다 원문으로 확인하고") + ", 계약은 특약·해지 조항을 직접 읽으세요.",
      "출국은 역마 달 앞뒤로 잡고, 체류 자금은 석 달치를 먼저 마련해 두세요."]
    : dir === "domestic"
      ? [(inGood ? "전입·계약 서류는 " + chMLab(inGood) + "에 끝내고" : "전입·계약 서류는 하루 묵혀 다시 보고") + ", 보증금은 등기부로 확인하세요.",
        "이사 날짜는 역마 달에 붙이고, 통근·학군은 낮에 직접 걸어 확인하세요."]
      : ["국내 이사는 전입·보증금, 해외는 비자·체류 자금을 먼저 챙기세요.",
        "이사와 출국을 한 달에 겹치지 말고 두 달 간격을 두세요."];
  return { lead: lead, ev: ev, tip: tip };
}

/* ---------- 대인관계 · 인복 — 천을귀인 · 비겁 · 원진 · 귀문 · 도화 · 형충 ---------- */
function chPeople(X) {
  const c = X.c, td = X.td, g = X.g, q = String(X.q || "");
  const list = (c.sinsal && c.sinsal.list) || [];
  const pick = function (re) { return list.filter(function (x) { return re.test(x.name); }); };
  const gui = pick(/천을귀인/), wonjin = pick(/원진/), gwimun = pick(/귀문/), dohwa = pick(/도화/);
  const sang = chTgCount(c, ["상관"]), bi = g.bi;
  const boss = /상사|윗사람|선배|팀장|사장|직장\s*상사/.test(q);
  const gossip = /구설|소문|오해|험담|말\s*때문/.test(q);
  const wRel = (((td && td.links || {}).natalRels) || []).filter(function (r) { return r.pos === "월지"; })[0] || null;
  const baseLead = [
    X.nm + (gui.length
      ? "천을귀인이 " + gui[0].pos + "에 앉아 막힐 때 사람이 먼저 손을 내미는 인복이에요 — " + (bi >= 3 ? "다만 비겁 " + bi + "개라 동료와 몫을 다투기 쉬워요." : "사람을 통해 일이 풀리는 구조예요.")
      : bi >= 3 ? "비겁이 " + bi + "개로 동료·경쟁이 많은 편이라 사람 사이 셈을 분명히 해야 하는 인복이에요."
        : "사람은 넓게보다 몇 명과 깊게 가는 편이 맞는 인복이에요."),
    X.nm + "인복은 " + (gui.length ? "귀인(" + gui[0].pos + ")이 받쳐 주는 쪽" : bi >= 3 ? "동료가 많은 대신 몫이 갈리는 쪽" : "좁고 깊은 쪽") + "이고, " + (sang ? "상관 " + sang + "개라 말이 세서 구설이 붙기 쉬워요." : "말로 인한 탈은 적은 편이에요.")
  ];
  if (gossip) baseLead.unshift(X.nm + "구설은 말을 뜻하는 상관과 원진·귀문으로 보는데, " + (sang ? "상관 " + sang + "개라 말이 세서 " : "상관은 비었지만 ") +
    (wonjin.length || gwimun.length ? (wonjin.length ? "원진" : "귀문") + "이 " + (wonjin.length ? wonjin[0].pos : gwimun[0].pos) + "에 있어 오해가 오래 남아요." : "원진·귀문도 없어 말로 번질 자리는 적어요."));
  if (boss) baseLead.unshift(X.nm + "상사 문제는 직장 자리 " + BRANCHES[c.month.branch] + bJ(c.month.branch, "gwa") + " " + td.year + "년 " + chSeunBr(td) + bJ(td.yb, "gwa") + "의 관계로 보는데, " +
    (wRel ? wRel.kinds.map(chRelKo).join("·") + "이라 감정보다 지시·기한을 글로 남기는 쪽이 풀려요." : "부딪히는 자리가 없어 사람보다 업무량·보고 방식에서 갈려요."));
  const lead = chLead(X, baseLead);
  const ev = [];
  if (boss || wRel) {
    ev.push({ sig: "p1:" + (td ? td.year : ""), text: wRel
      ? (td.year + "년은 직장 자리 " + BRANCHES[chRelBi(wRel)] + bJ(chRelBi(wRel), "i") + " 세운 " + chSeunBr(td) + bJ(td.yb, "gwa") + " " + wRel.kinds.map(chRelKo).join("·") + " 관계라 " +
        (wRel.kinds.indexOf("충") >= 0 ? "상사와 정면으로 부딪히니 지시는 글로 남기세요." : wRel.kinds.indexOf("형") >= 0 ? "상사와 절차로 얽히니 순서를 문서로 맞추세요." : wRel.kinds.indexOf("해") >= 0 ? "윗사람과 서먹해지니 보고를 자주 하세요." : "윗사람의 후원이 붙는 해예요."))
      : "직장 자리가 이 해 크게 부딪히지 않아 상사 문제는 잔잔한 편이에요." });
  }
  if (sang || wonjin.length || gwimun.length) {
    ev.push({ sig: "p2", text: (sang ? "상관 " + sang + "개로 말이 앞서" : (wonjin.length ? "원진" : "귀문") + "이 " + (wonjin.length ? wonjin[0].pos : gwimun[0].pos) + "에 있어") +
      " 구두 지시·약속이 오해로 번지기 쉬워요 — 문자·메모로 남기면 구설이 줄어요." });
  } else ev.push({ sig: "p2b", text: "원진·귀문이 없어 사람 사이 서운함이 오래 남는 편은 아니에요." });
  if (dohwa.length) ev.push({ sig: "p3", text: "도화가 " + dohwa[0].pos + "에 있어 사람을 끄는 힘은 크지만 접대·유흥 지출로 새기 쉬워요." });
  if (bi >= 3) ev.push({ sig: "p4", text: "비겁 " + bi + "개라 동업·지분·정산은 시작 전에 종이에 남겨야 뒤탈이 없어요." });
  const tip = boss
    ? ["보고는 결론·숫자·기한 순서로 올리고, 상사가 바뀌는 달에는 인수인계 문서를 남기세요.",
      "부탁은 문자로 남기고, 술자리에서 정한 일은 다음 날 글로 확인하세요."]
    : gossip
      ? ["말은 짧게, 근거는 문서로 대세요 — 통화 뒤에는 요점을 문자로 남기세요.",
        "사람 얘기는 당사자에게 직접 하고, 제삼자에게 옮기지 마세요."]
      : ["부탁은 문자로 남기고, 약속은 그날 안에 정리해 두세요.",
        "귀인은 소개와 추천으로 오니, 감사 인사를 먼저 하는 쪽이 오래갑니다."];
  return { lead: lead, ev: ev, tip: tip };
}

const CHAT_MAKERS = {
  greet: chGreet, open: chOpen, overview: chOverview, year: chYear, luck: chYear, retire: chRetire, compare: chCompare,
  industry: chIndustry, job: chIndustry, biz: chCompare, money: chMoney, health: chHealth,
  spouse: chSpouse, child: chChild, parents: chParents, age: chAge, classic: chClassic, nature: chNature,
  daeun: chDaeun, month: chMonth, multi: chMulti,
  switch: chSwitch, exam: chExam, estate: chEstate, coop: chCoop, legal: chLegal, recovery: chRecovery, youth: chYouth, jobYear: chJobYear,
  spouseTime: chSpouseTime, workTime: chWorkTime, startupTime: chStartupTime,
  moneyTime: chMoneyTime, retireTime: chRetireTime, romance: chRomance,
  major: chMajor, career: chCareer, love: chSpouse,
  move: chMove, people: chPeople
};

/* ---------- E. 조립 · 길이 · 반복 방지 ---------- */
const CHAT_MEM = {};
function chatMem(S) {
  const k = (S && S.key) ? String(S.key) : "saju:guest";
  if (!CHAT_MEM[k]) CHAT_MEM[k] = { last: "", topic: "", sigs: [], n: 0 };
  return CHAT_MEM[k];
}
/* 쓸 수 있는 근거 중 '최근에 이미 쓴 것'을 뒤로 미루고 앞에서 count개 */
function chPrime(list, used, count) {
  const clean = [];
  (list || []).forEach(function (x) {
    if (!x || !x.text) return;
    if (String(x.text).replace(/\s/g, "").length <= 3) return;
    for (let i = 0; i < clean.length; i++) if (clean[i].sig === x.sig || clean[i].text === x.text) return;
    clean.push(x);
  });
  const fresh = clean.filter(function (x) { return used.indexOf(x.sig) < 0; });
  const order = fresh.concat(clean.filter(function (x) { return used.indexOf(x.sig) >= 0; }));
  return order.slice(0, count || 1);
}
/* 아무 근거도 없을 때 길이를 채우는, 그 사주에 늘 참인 문장들 */
function chatExtras(X) {
  const c = X.c, td = X.td, du = td.daeun, g = X.g;
  const out = [];
  if (du) out.push({ sig: "x:du", text: "지금은 " + du.gz + " 대운(" + du.age + "~" + (du.age + 9) + "세)의 " + chDuPos(td) + "이에요." });
  out.push({ sig: "x:yong", text: "이 사주에 필요한 기운은 " + EL_HANJA[c.yong.yong] + "(" + EL_KO[c.yong.yong] + "), 보탬은 " + EL_HANJA[c.yong.hui] + "(" + EL_KO[c.yong.hui] + ")이에요." });
  out.push({ sig: "x:johu", text: c.yong.johu === null ? "寒暖이 크게 치우치지 않아 계절 탓은 적은 편이에요." : "조후로는 " + EL_HANJA[c.yong.johu] + "(" + EL_KO[c.yong.johu] + ")가 필요해요." });
  out.push({ sig: "x:g", text: "원국은 관성 " + g.gwan + "·재성 " + g.jae + "·식상 " + g.sik + "·인성 " + g.in + "개로 짜여 있어요." });
  if ((c.sinsal.list || []).some(function (x) { return x.name.indexOf("천을귀인") >= 0; }))
    out.push({ sig: "x:gui", text: "천을귀인 丑이 시지에 앉아 어려울 때 돕는 사람이 나타나요." });
  out.push({ sig: "x:gy", text: "대운은 10년마다 갈아타니 큰 결정은 그 앞뒤 1년에 모으는 게 안전해요." });
  out.push({ sig: "x:s", text: "사주 전체의 힘은 " + c.strength.label + "(" + c.strength.pct + "%)로 봐요." });
  out.push({ sig: "x:g2", text: "뼈대는 " + mainGyeokName(c) + "이고, " + (c.gyeok.verdict || "격이 무난하게 서 있어요.") });
  return out;
}
/* 문장 다듬기 — 띄어쓰기·문장부호 정리 */
function chClean(s) {
  let t = fixJosa(String(s === null || s === undefined ? "" : s));
  t = t.replace(/\s+/g, " ").trim();
  t = t.replace(/\s+([.,!?])/g, "$1");
  t = t.replace(/([.,!?])\1+/g, "$1");
  t = t.replace(/,\s*\./g, ".");
  t = t.replace(/\.\s*,/g, ".");
  return t;
}
/* 목표 길이(170~230자)에 맞춘다 — 문장 단위로 자르고, 끝은 반드시 존댓말 */
function fitChat(s) {
  /* 문단(빈 줄)은 그대로 살리고, 문단마다 따로 다듬는다 */
  const paras = String(s === null || s === undefined ? "" : s).split(/\n{2,}/)
    .map(function (p) { return chClean(p); }).filter(function (p) { return p.length > 0; });
  let t = paras.length > 1 ? paras.join("\n\n") : chClean(s);
  /* 넘치면 뒤 문단(조언) → 앞 문단 순으로 문장 단위로 덜어낸다 */
  if (t.length > 238 && paras.length > 1) {
    const arr = paras.slice();
    while (arr.length > 1 && t.length > 238) {
      const last = arr[arr.length - 1];
      const keep = last.length - (t.length - 238) - 2;
      if (keep < 24) { arr.pop(); }
      else {
        const c = chatCutSentence(last, keep);
        if (c.length >= last.length) arr.pop();
        else arr[arr.length - 1] = c;
      }
      t = arr.join("\n\n");
    }
  }
  if (t.length > 238) {
    const cut = t.slice(0, 238);
    const i = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "));
    if (i > 150) t = cut.slice(0, i + 1);
    else {
      const sp = cut.lastIndexOf(" ");
      t = (sp > 140 ? cut.slice(0, sp) : cut).replace(/[,·\s]+$/, "");
      t = /(요|다|죠|세요|까)$/.test(t) ? t + "." : /[.!?]$/.test(t) ? t : t + "요.";
    }
    t = t.replace(/\n{2,}$/, "").trim();
  }
  return t;
}

/* ---------- 문단 조립 — 판정 / 근거 / 조언을 빈 줄로 나눈다 ---------- */
const CHAT_MAX = 234;
function chatParagraphs(lead, ev, tip) {
  const segs = [];
  const L = chClean(lead || ""), E = chClean(ev || ""), T = chClean(tip || "");
  if (L) segs.push(L);
  if (E) segs.push(E);
  if (T) segs.push(T);
  return segs.join("\n\n");
}
/* 문장 하나를 max자에 맞춰 자른다 — 끝은 존댓말로 */
function chatCutSentence(t, max) {
  const str = chClean(t || "");
  if (str.length <= max) return str;
  const cut = str.slice(0, Math.max(12, max));
  const i = cut.lastIndexOf(". ");
  if (i > 15) return cut.slice(0, i + 1);
  const sp = cut.lastIndexOf(" ");
  let out = (sp > 8 ? cut.slice(0, sp) : cut).replace(/[,·\s]+$/, "");
  return /(요|다|죠|까|세요)$/.test(out) ? out + "." : /[.!?]$/.test(out) ? out : out + "요.";
}
/* 후보 문장을 238자 안에서 차례로 담아 세 문단짜리 답을 만든다.
   조언 자리를 미리 60자까지 떼어 두어 근거 문단이 굶지 않게 한다. */
const CHAT_MIN_TIP = 46;   /* 조언 문단 자리로 늘 떼어 두는 글자 수 */
function chatComposeText(lead, evList, tip) {
  const L = chClean(lead || "");
  const tips = (Array.isArray(tip) ? tip : [tip]).map(function (t) { return chClean(t || ""); })
    .filter(function (t) { return t.length > 0; });
  const T0 = tips[0] || "";
  const reserve = tips.length ? Math.min(Math.max.apply(null, tips.map(function (t) { return t.length; })), CHAT_MIN_TIP) : 0;
  const picked = [];
  const body = function () { return chClean(picked.join(" ")); };
  (evList || []).forEach(function (raw) {
    const t = chClean(raw || "");
    if (!t || t.length <= 3) return;
    if (L.indexOf(t) >= 0) return;
    if (T0 && T0.indexOf(t) >= 0) return;        /* 조언과 같은 문장은 근거에 넣지 않는다 */
    const b0 = body();
    if (b0.indexOf(t) >= 0) return;
    const b1 = b0 ? b0 + " " + t : t;
    if (L.length + 2 + b1.length + (tips.length ? 2 + reserve : 0) > CHAT_MAX) return;
    picked.push(t);
  });
  const b = body();
  const room = CHAT_MAX - L.length - (b ? 2 + b.length : 0) - 2;
  /* 자리에 들어가는 조언을 고른다 — 첫 후보가 길면 다음 후보, 마지막엔 짧은 안내 */
  let T = "";
  const slack = 6;   /* 238자 상한까지는 몇 자 넘겨도 문장을 살린다 */
  for (let i = 0; i < tips.length && !T; i++) if (tips[i].length <= room + slack) T = tips[i];
  if (!T && T0) {
    const first = chClean(T0.split(". ")[0] + ".");
    const short = "더 좁혀 물어보시면 그 달까지 짚어 드릴게요.";
    if (first.length <= room + slack && first.length >= 12) T = first;
    else if (short.length <= room) T = short;
  }
  return chatParagraphs(L, b, T);
}
function chatCompose(S, q, prev, alt) {
  /* 두 시점·두 주제를 한 번에 묻는 질문은 단일 주제로 깎지 않고 따로 조립한다
     (예: “올해 말 퇴직하고 내년에 1인 법인 차려도 될까?”) */
  const cps = (chatNowYear(S) - S.chart.birth.y + 1) >= 20 ? chCompoundParts(q, S) : [];
  if (cps.length >= 2) {
    try {
      const out = chCompoundReply(S, cps, prev, alt);
      if (out && !/undefined|NaN/.test(out)) return out;
    } catch (e) { /* 단일 주제 경로로 되돌아간다 */ }
  }
  const P = chatParse(q, S);
  const tp = chatTime(S, q);
  const mem0 = chatMem(S);
  /* 때를 말하지 않은 후속 질문은 직전에 보던 때를 이어받는다 */
  if (!tp.explicit && (P.why || P.follow) && mem0.tp) {
    if (mem0.tp.kind === "month") { tp.kind = "month"; tp.year = mem0.tp.year; tp.month = mem0.tp.month; tp.label = mem0.tp.year + "년 " + mem0.tp.month + "월"; }
    else if (mem0.tp.kind === "age" || mem0.tp.kind === "multi") { tp.kind = mem0.tp.kind; tp.year = mem0.tp.year; tp.from = mem0.tp.from; tp.to = mem0.tp.to; tp.label = mem0.tp.label || tp.label; }
  }
  const X = chatCtx(S, tp, q, P);
  X.alt = alt || 0;
  const mem = chatMem(S);

  /* 주제 확정 — 질문이 말한 분야 → 직전 분야(후속) → 때(달·기간) 순으로 고른다 */
  const domain = ["retire", "compare", "biz", "money", "health", "spouse", "child", "parents", "classic", "major", "career", "industry", "job", "nature",
    "switch", "exam", "estate", "coop", "legal", "recovery", "move", "people"];
  /* 직전 질문의 분야 → 없으면 직전 답의 분야(대화 기억) 순으로 문맥을 잡는다 */
  const prevParsed = (prev && prev.q) ? chatParse(prev.q, S).primary : "";
  const prevTopicRaw = (domain.indexOf(prevParsed) >= 0) ? prevParsed : (prev ? prev.topic : "");
  const prevDomain = domain.indexOf(prevTopicRaw) >= 0 ? prevTopicRaw : null;
  const askedDomain = domain.indexOf(P.primary) >= 0 ? P.primary : null;
  const namedMonth = !!(tp.askedMonth || tp.gm);
  let topic = P.primary;
  if (P.why && namedMonth && !askedDomain) topic = "month";
  else if (askedDomain) topic = askedDomain;
  else if (tp.month && prevDomain && (P.follow || P.why)) topic = prevDomain;
  else if (prevDomain && (P.why || P.follow)) topic = prevDomain;
  else if (tp.month) topic = "month";
  else if (tp.kind === "multi") topic = "multi";
  else if (tp.kind === "age") topic = "age";
  else if (askedDomain) topic = askedDomain;
  else if (prevDomain && P.primary === "open" && !tp.explicit) topic = prevDomain;
  else if (tp.explicit) topic = "year";
  if (/대운/.test(q) && P.primary !== "classic") topic = "daeun";
  if (topic === "classic" && /대운/.test(q) && !/용신|조후|격국|공망|개고|신살|천을|물상/.test(q)) topic = "daeun";
  /* 연도를 말하지 않은 '어때?'류는 한 해가 아니라 원국·대운·여러 해로 답한다 */
  if (!tp.explicit && topic === "luck") topic = "overview";
  if (topic === "biz" && !P.compare) topic = "compare";
  if (topic === "job" && !P.sub.employment && !tp.explicit) topic = "industry";
  if (topic === "open" && prevDomain && (P.why || P.follow)) topic = prevDomain;
  /* 결혼·연애·취업·재물의 '언제'는 앞뒤 10년을 훑어 고른다 / 관계 질문과 구분한다 */
  const whenT = chatWhenTopic(q, P);
  if (whenT) topic = whenT;
  else if (topic === "spouse" && P.romance && !P.relate) topic = "romance";
  /* 학과를 말하지 않은 '적성·진로'는 학과론이 아니라 직업 적성론으로 답한다 */
  if (topic === "major" && !/전공|학과|학부|계열|진학|대학|문과|이과|무슨\s*과|어떤\s*과/.test(String(q || ""))) topic = "career";

  /* 세부 의도가 분명한 질문은 그 의도에 맞는 계산기로 보낸다 */
  if (P.compare) topic = "compare";
  else if (P.sub.switch) topic = "switch";
  else if (P.sub.legal) topic = "legal";
  else if (P.sub.coop) topic = "coop";
  else if (P.sub.exam) topic = "exam";
  else if (P.sub.estate) topic = "estate";
  if (topic === "health" && P.sub.recovery) topic = "recovery";
  /* 해를 특정한 이직·법인 질문은 그 해 판정으로 ('나을까' 비교는 제외) */
  const cmpAsk = /나을까|나은가|vs|비교|어느\s*쪽|차라리|둘\s*중/.test(String(q || ""));
  const yearOnly = tp.explicit && !tp.month && !tp.gm && tp.kind !== "multi" && tp.kind !== "age";
  if (!cmpAsk && yearOnly && !whenT && ["job", "biz", "compare"].indexOf(topic) >= 0) topic = "jobYear";
  /* 20세 전에는 퇴직·법인·소송 같은 판단을 성인 기준으로 답하지 않는다 */
  const ageNow = chatNowYear(S) - S.chart.birth.y + 1;
  if (ageNow < 20 && ["retire", "biz", "compare", "coop", "legal", "estate", "switch", "recovery"].indexOf(topic) >= 0) topic = "youth";

  const maker = CHAT_MAKERS[topic] || chOpen;
  let R;
  try { R = maker(X); } catch (e) { R = chOpen(X); }
  if (!R || !R.lead) R = chOpen(X);
  const leadArr = Array.isArray(R.lead) ? R.lead : [R.lead];
  if (!leadArr.length) leadArr.push("");
  if (P.why) R.ev = (R.ev || []).concat(chWhyPool(X, topic));

  const used = (mem.sigs || []).slice(-4);
  const leadTxt = chLead(X, leadArr);
  const evs = chPrime(R.ev, used, 2);
  const tipPool = (R.tip || []).map(function (t, i) { return { sig: "tip" + i + ":" + topic, text: t }; });
  const tipPick = chPrime(tipPool, used, 1);

  /* 조언 문단 — 맨 끝에서 ‘그래서 어떻게 할지’를 맡는다. 길이에 맞춰 후보를 넘긴다 */
  const tipCands = tipPool.map(function (x) { return x.text; });
  if (tipPick.length) tipCands.unshift(tipPick[0].text);
  if (!tipCands.length) tipCands.push("더 좁혀 물어보시면 그 달까지 짚어 드릴게요.");

  /* 근거 후보 — 대표 근거 2개를 먼저, 모자라면 아직 안 쓴 근거 → 늘 참인 문장 순 */
  const sigs = evs.map(function (x) { return x.sig; });
  const cands = evs.map(function (e) { return e.text; });
  const spare = chPrime(R.ev, used.concat(sigs), 2)
    .concat(chPrime(tipPool, used.concat(sigs), 1))
    .concat(chPrime(chatExtras(X), used.concat(sigs), 4));
  spare.forEach(function (x) {
    /* 이미 말한 대운·용신은 되풀이하지 않는다 */
    if (x.sig === "x:du" && X.td.daeun && cands.join(" ").indexOf(X.td.daeun.gz + " 대운") >= 0) return;
    if (x.sig === "x:yong" && cands.join(" ").indexOf("필요한 기운") >= 0) return;
    cands.push(x.text);
  });

  /* 판정(첫 문단) · 근거(둘째 문단) · 조언(셋째 문단) */
  let text = chatComposeText(leadTxt, cands, tipCands);
  if (text.length < 160) {
    tipCands.push("궁금한 때를 함께 말해 주시면 그 달까지 짚어 드릴게요.");
    text = chatComposeText(leadTxt, cands, tipCands);
  }

  /* 같은 답이 두 번 나오지 않게 — 표현과 근거를 한 단계 돌린다 */
  if (prev && prev.a && chClean(text) === chClean(prev.a)) {
    const altLead = chLead({ alt: (X.alt || 0) + 1 }, leadArr);
    const altTip = (R.tip || []).length ? R.tip[((X.alt || 0) + 1) % R.tip.length] : "더 좁혀 물어보시면 그 달까지 짚어 드릴게요.";
    const altCands = chPrime(R.ev, [], 2).map(function (x) { return x.text; })
      .concat(chPrime(chatExtras(X), [], 3).map(function (x) { return x.text; }));
    text = chatComposeText(altLead, altCands, altTip);
    if (chClean(text) === chClean(prev.a)) text = chatComposeText(chLead({ alt: (X.alt || 0) + 2 }, leadArr), altCands, "때와 분야를 함께 말해 주시면 더 좁혀 드릴게요.");
  }
  if (text.length > 240) text = fitChat(text);
  if (text.length < 100) text = fitChat(chClean(text + " " + leadArr[0]));
  if (text.indexOf("\n\n") < 0) text = fitChat(chatParagraphs(text, "", ""));

  mem.last = text;
  mem.topic = topic;
  mem.tp = { kind: tp.kind, year: X.year, month: tp.month, from: tp.from, to: tp.to, label: tp.label };
  mem.n = (mem.n || 0) + 1;
  mem.sigs = used.concat(evs.map(function (x) { return x.sig; })).slice(-6);
  return text;
}

function chatPrev(history, mem) {
  const h = Array.isArray(history) ? history : null;
  let q = "", a = "";
  if (h && h.length) {
    for (let i = h.length - 1; i >= 0; i--) {
      if (h[i] && (h[i].r === "g" || h[i].r === "a") && !a) a = String(h[i].t || "");
      else if (h[i] && h[i].r === "u" && !q) { q = String(h[i].t || ""); if (a) break; }
    }
  }
  return { q: q || "", a: a || "", topic: mem.topic || "" };
}

function chatReply(S, question, history) {
  if (!S || !S.chart) return "사주를 먼저 한 번 분석해 주세요. 이름과 생년월일을 넣고 ‘사주 분석하기’를 누르면 바로 이야기할 수 있어요.";
  const q = String(question === null || question === undefined ? "" : question).trim();
  if (!q) return "무엇이 궁금하세요? 때(예: ‘내년 3월’)와 분야(진로·인연·건강)를 함께 말해 주시면 그 시점을 계산해서 답해 드릴게요.";
  const mem = chatMem(S);
  const prev = chatPrev(history, mem);
  let out = "";
  try { out = chatCompose(S, q, prev, mem.n || 0); }
  catch (e) {
    try { out = chatCompose(S, "그냥 궁금한게 있어요", prev, 1); }
    catch (e2) { out = "그 부분은 계산이 막혔어요. 때나 분야를 조금만 좁혀서 다시 물어봐 주세요."; }
  }
  out = fitChat(out);
  if (!out || /undefined|NaN/.test(out)) {
    out = "그 부분은 계산이 막혔어요. ‘몇 년 몇 월’처럼 때를 붙여 다시 물어봐 주세요.";
  }
  return out;
}

/* ---------- 인사 · 질문 3개 제한 · 전문상담(카카오톡 temp21) ---------- */
const CHAT_Q_LIMIT = 3;
const KAKAO_ID = "temp21";   /* 전문상담 카카오톡 ID — 팝업에는 이 값만 보인다 */

/* 하루의 때 — 새벽 / 아침 / 오후 / 저녁 / 밤 */
function todPart(hour) {
  let h = (hour === undefined || hour === null) ? null : parseInt(hour, 10);
  if (h === null || isNaN(h) || h < 0 || h > 23) {
    try { h = new Date().getHours(); } catch (e) { h = 9; }
  }
  if (h >= 5 && h < 12) return "아침";
  if (h >= 12 && h < 18) return "오후";
  if (h >= 18 && h < 22) return "저녁";
  if (h >= 22 || h < 2) return "밤";
  return "새벽";
}
function todGreeting(hour) {
  const p = todPart(hour);
  if (p === "아침") return "좋은 아침이에요";
  if (p === "오후") return "좋은 오후예요";
  if (p === "저녁") return "좋은 저녁이에요";
  if (p === "밤") return "깊은 밤이에요";
  return "고요한 새벽이에요";
}
/* 프로필별 질문 사용 수 — localStorage에 남긴다 */
let userQuestionCount = 0;
function qCountKey(S) { return (S && S.key ? S.key : "saju:guest") + ":qcount"; }
function loadQCount(S) {
  try { const v = parseInt(store.getItem(qCountKey(S)), 10); return v > 0 ? v : 0; } catch (e) { return 0; }
}
function saveQCount(S, n) {
  userQuestionCount = n;
  try { store.setItem(qCountKey(S), String(n)); } catch (e) { /* 무시 */ }
}
function resetQCount(S) {
  userQuestionCount = 0;
  try { store.removeItem(qCountKey(S)); } catch (e) { /* 무시 */ }
}
function chatRecommend(S) {
  const nm = String((S && S.chart && S.chart.name) || "").trim();
  return (nm ? nm + " 님, " : "") + "여기까지 세 가지를 함께 짚었어요. 대운·세운의 시기, 계약·이직·건강처럼 바로 결정해야 하는 일은 1:1 전문상담에서 이어가면 훨씬 정확해요. 아래 💬 전문상담 이어가기를 눌러 주세요.";
}

/* 첫 인사 — 정해진 문장 그대로: “{이름} 님, {시간대 인사}. 저는 {이름}의 수호천사에요. 3가지 질문하시면 해답을 드릴께요.” */
function chatGreeting(S) {
  const c = S && S.chart ? S.chart : null;
  const nm = String((c && c.name) || "").trim() || "방문자";
  return nm + " 님, " + todGreeting() + ". 저는 " + nm + "의 수호천사에요. 3가지 질문하시면 해답을 드릴께요.";
}

function chatFacts(S) {
  const c = S.chart;
  const syn = synth(S);
  const months = S.months || [];
  const pick = function (g) { return months.filter(function (m) { return m.grade === g; }).map(function (m) { return m.mm; }); };
  return {
    c: c, syn: syn, cc: syn.career.concrete, du: syn.du, g: elGroupCounts(c),
    dEl: STEM_EL[c.day.stem], best: pick("최적기"), gwi: pick("귀인"), warn: pick("주의"),
    sd: seunDeep(c, S.year), nx: seunDeep(c, S.year + 1)
  };
}
/* [3,5,9] → "3·5·9월" */
function mmText(list, max) {
  const u = [];
  (list || []).forEach(function (m) { if (u.indexOf(m) < 0) u.push(m); });
  if (!u.length) return "";
  return u.slice(0, max || 3).join("·") + "월";
}

/* “기획·영업·개고” 같은 전문 표기를 대화에서는 빼고 보여 줍니다 */
function plainKey(k) {
  const t = String(k === null || k === undefined ? "" : k).replace(/·개고|·입묘|·입고|·토기/g, "").replace(/^교운\s*/, "").trim();
  return t || "무난";
}

/* 대화 기록 — 사람(personKey)별로 저장 */
function chatLogKey(S) { return (S && S.key ? S.key : "saju:guest") + ":chat"; }
function loadChatLog(S) {
  let raw = null;
  try { raw = store.getItem(chatLogKey(S)); } catch (e) { raw = null; }
  if (!raw) return [];
  try { const arr = JSON.parse(raw); return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
}
function saveChatLog(S, log) {
  try { store.setItem(chatLogKey(S), JSON.stringify(log.slice(-40))); } catch (e) { /* 무시 */ }
}
function clearChatLog(S) { try { store.removeItem(chatLogKey(S)); } catch (e) { /* 무시 */ } }

/* ---------------------------------------------------------------
   19. 앱 (브라우저)
   --------------------------------------------------------------- */
const STATE = { S: null, filter: "all", year: defaultSeunYear() };

function currentInput() {
  const dateStr = (document.getElementById("inDate").value || "").trim();
  const noTime = document.getElementById("inNoTime").checked;
  const timeStr = (document.getElementById("inTime").value || "").trim();
  const bd = parseBirthDate(dateStr);
  if (!bd) { alert("생년월일을 1969-10-16 또는 19691016 형식으로 입력해 주세요."); return null; }
  let hh = 12, mm = 0, timeKnown = !noTime;
  if (timeKnown) {
    const bt = parseBirthTime(timeStr);
    if (!bt) { alert("출생시각을 02:00 또는 0200 형식으로 입력하거나 ‘출생시각 모름’을 체크해 주세요."); return null; }
    hh = bt.hh; mm = bt.mm;
  }
  return {
    name: (document.getElementById("inName").value || "").trim(),
    gender: document.getElementById("inGender").value,
    y: bd.y, m: bd.m, d: bd.d, hh: hh, mm: mm, timeKnown: timeKnown,
    nextDayAt23: document.getElementById("inNextDay").checked,
    solarCorrection: document.getElementById("inSolar").checked
  };
}

/* 입력한 날짜·시각을 YYYY-MM-DD · HH:MM 으로 정리 */
function normalizeInputs() {
  const di = document.getElementById("inDate");
  if (di) { const bd = parseBirthDate(di.value); if (bd) di.value = bd.y + "-" + pad2(bd.m) + "-" + pad2(bd.d); }
  const ti = document.getElementById("inTime");
  if (ti && !document.getElementById("inNoTime").checked) {
    const bt = parseBirthTime(ti.value);
    if (bt) ti.value = pad2(bt.hh) + ":" + pad2(bt.mm);
  }
}

function run(fromInit) {
  const inp = currentInput();
  if (!inp) return;
  const year = isSeunYear(STATE.year) ? parseInt(STATE.year, 10) : defaultSeunYear();
  let c;
  try { c = computeChart(inp); } catch (err) { alert("계산 중 오류가 발생했습니다: " + err.message); return; }
  STATE.year = year;
  STATE.filter = "all";
  STATE.S = buildState(c, year);
  document.getElementById("report").innerHTML = renderReport(STATE.S);
  autosize();
  /* 분석할 때마다 저장 목록에 남깁니다 (같은 사람은 한 칸으로) */
  try { upsertProfile(inp); } catch (e) { /* 저장 실패는 무시 */ }
  renderSavedList();
  updateChatIdentity();
  const fc = document.getElementById("formCard");
  if (fc) {
    const wide = (window.innerWidth || 1200) >= 960;
    if (fromInit === true) { if (!wide) fc.open = false; }
    else fc.open = wide;   /* 넓은 화면은 오른쪽 입력창을 계속 열어 둔다 */
  }
  if (fromInit !== true) window.scrollTo({ top: 0, behavior: "smooth" });
}

/* 세운 연도만 바꿔 다시 그린다 — 원국·진로·만세력·대운은 건드리지 않는다 */
function paintSeun(S) {
  const z = document.getElementById("seunZone");
  if (z) z.innerHTML = renderSeun(S) + renderMonthsSection(S);
  const ez = document.getElementById("seunExpertZone");
  if (ez) ez.innerHTML = renderSeunExpertHead(S) + renderSeunExpert(S) + renderMonthsExpert(S);
  /* 1단계 요약의 ⑦(대운·올해)도 고른 해에 맞춰 다시 쓴다 */
  const sum = document.getElementById("secSummary");
  if (sum) sum.outerHTML = renderSummary(S);
  autosize();
  updateChatIdentity();
}

function setSeunYear(y) {
  const S = STATE.S;
  if (!S) return;
  const yy = isSeunYear(y) ? parseInt(y, 10) : defaultSeunYear();
  if (yy === S.year) return;
  if (!yearOpen(yy)) {
    let paid = false;
    try { if (typeof SAJU_API !== "undefined" && SAJU_API && typeof SAJU_API.requestYear === "function") paid = !!SAJU_API.requestYear(yy); } catch (e) { paid = false; }
    if (!paid) return;
  }
  STATE.year = yy;
  STATE.S = buildState(S.chart, yy, S.store);
  paintSeun(STATE.S);
}

function autosize() {
  document.querySelectorAll("textarea.memo-input").forEach(function (ta) {
    ta.style.height = "auto";
    ta.style.height = Math.max(34, ta.scrollHeight) + "px";
  });
}

function doPrint() {
  STATE.filter = "all";
  const g = document.getElementById("months");
  if (g && STATE.S) g.innerHTML = renderMonths(STATE.S);
  const f = document.getElementById("filters");
  if (f) f.querySelectorAll(".filter-btn").forEach(function (b) {
    b.classList.toggle("active", b.dataset.f === "all");
  });
  setTimeout(function () { window.print(); }, 60);
}

/* 부록 용어사전 팝업 */
function openGloss() {
  const md = document.getElementById("glossModal");
  if (!md) return;
  md.removeAttribute("hidden");
  document.documentElement.classList.add("modal-open");
  const c = document.getElementById("btnGlossClose");
  if (c && c.focus) c.focus();
}
function closeGloss() {
  const md = document.getElementById("glossModal");
  if (!md || md.hasAttribute("hidden")) return;
  md.setAttribute("hidden", "");
  document.documentElement.classList.remove("modal-open");
  const b = document.getElementById("btnGloss");
  if (b && b.focus) b.focus();
}

/* 저장된 상담자 목록 · 대화창 DOM */
function renderSavedList() {
  const box = document.getElementById("savedList");
  if (!box) return;
  const arr = listProfiles();
  const cnt = document.getElementById("savedCount");
  if (cnt) cnt.textContent = arr.length ? arr.length + "명" : "";
  if (!arr.length) {
    box.innerHTML = '<p class="saved-empty">아직 저장된 상담자가 없어요. 분석을 돌리면 여기에 자동으로 쌓여요.</p>';
    return;
  }
  box.innerHTML = arr.map(function (p) {
    const key = profileKeyOf(p);
    const nm = p.name || "무명";
    return '<div class="sp-item" data-key="' + esc(key) + '">' +
      '<button type="button" class="sp-load" data-load="' + esc(key) + '" title="불러와서 분석">' +
      '<b>' + esc(nm) + '</b><span>' + esc(fmtBirth(p)) + " · " + esc(p.gender) + '</span></button>' +
      '<button type="button" class="sp-del" data-del="' + esc(key) + '" aria-label="' + esc(nm) + ' 삭제" title="삭제">×</button>' +
      "</div>";
  }).join("");
}

function applyProfile(p) {
  if (!p) return;
  document.getElementById("inName").value = p.name || "";
  document.getElementById("inGender").value = p.gender === "여" ? "여" : "남";
  document.getElementById("inDate").value = p.y + "-" + pad2(p.m) + "-" + pad2(p.d);
  document.getElementById("inTime").value = p.timeKnown ? pad2(p.hh) + ":" + pad2(p.mm) : "";
  document.getElementById("inNoTime").checked = !p.timeKnown;
  document.getElementById("inTime").disabled = !p.timeKnown;
  run(false);
}

function updateChatIdentity() {
  const title = document.getElementById("chatTitle");
  if (!title) return;
  const c = STATE.S ? STATE.S.chart : null;
  title.textContent = guardianName(c ? c.name : "");
  if (STATE.S) userQuestionCount = loadQCount(STATE.S);
  renderChatGate();
  const sub = document.getElementById("chatSub");
  if (sub) {
    sub.textContent = c
      ? mainGyeokName(c) + " · " + c.strength.label + " · " + c.birth.y + "." + pad2(c.birth.m) + "." + pad2(c.birth.d)
      : "사주를 분석하면 그 사람에 맞춰 답해 드려요";
  }
}

function chatBubbleHTML(who, text) {
  const me = who === "u";
  return '<div class="chat-msg ' + (me ? "me" : "angel") + '">' +
    (me ? "" : '<span class="chat-ava" aria-hidden="true">👼</span>') +
    '<div class="chat-bubble">' + esc(text) + "</div></div>";
}
function chatBubble(who, text) { return chatBubbleHTML(who, text); }

/* 답변을 한 글자씩 찍어 준다(12~18ms/자) — 저장된 기록을 다시 그릴 때는 쓰지 않는다 */
const CHAT_TYPE_MS = 14;
let chatTypeTimer = null, chatTypeBubble = null;

function chatTypeBusy() { return !!chatTypeTimer || !!chatTypeBubble; }
function chatLockInput(on) {
  const gate = !!STATE.S && userQuestionCount >= CHAT_Q_LIMIT;
  const inp = document.getElementById("chatInput");
  const send = document.getElementById("btnChatSend");
  if (inp) inp.disabled = !!(on || gate);
  if (send) send.disabled = !!(on || gate);
}
function chatStopTyping(finish) {
  if (chatTypeTimer) { clearTimeout(chatTypeTimer); chatTypeTimer = null; }
  const el = chatTypeBubble;
  chatTypeBubble = null;
  if (el) {
    if (finish) el.textContent = el.getAttribute("data-full-text") || el.textContent;
    el.removeAttribute("data-typing");
  }
  chatLockInput(false);
}
function chatType(el, text, done) {
  const box = document.getElementById("chatLog");
  let i = 0;
  chatTypeBubble = el;
  el.setAttribute("data-typing", "1");
  el.setAttribute("data-full-text", text);
  el.textContent = "";
  chatLockInput(true);   /* 타이핑 중에는 입력을 잠근다 */
  const step = function () {
    chatTypeTimer = null;
    if (!el.isConnected) { chatStopTyping(true); if (done) done(); return; }
    i += 1;
    el.textContent = text.slice(0, i);
    if (box) box.scrollTop = box.scrollHeight;   /* 대화창을 따라 내린다 */
    if (i >= text.length) {
      el.removeAttribute("data-typing");
      chatTypeBubble = null;
      chatLockInput(false);
      if (done) done();
      return;
    }
    chatTypeTimer = setTimeout(step, CHAT_TYPE_MS);
  };
  chatTypeTimer = setTimeout(step, CHAT_TYPE_MS);
}

function renderChatThread(opts) {
  const box = document.getElementById("chatLog");
  if (!box) return;
  if (chatTypeBusy()) chatStopTyping(true);
  const S = STATE.S;
  const log = S ? loadChatLog(S) : [];
  const msgs = [{ r: "g", t: chatGreeting(S), greet: true }].concat(log.map(function (m) {
    return { r: m.r === "u" ? "u" : "g", t: String(m.t === null || m.t === undefined ? "" : m.t), kind: m.kind || "" };
  }));
  if (S && userQuestionCount >= CHAT_Q_LIMIT && !msgs.some(function (m) { return m.kind === "recommend"; })) {
    msgs.push({ r: "g", t: chatRecommend(S), kind: "recommend" });
  }
  /* 방금 온 수호천사 답변 하나만 타이핑 효과 — 기록 복원은 즉시 그린다 */
  let anim = -1;
  if (opts && opts.animate) {
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].r !== "u" && !msgs[i].greet && msgs[i].kind !== "recommend") { anim = i; break; }
    }
  }
  const draw = function (m) {
    const d = document.createElement("div");
    d.innerHTML = chatBubbleHTML(m.r === "u" ? "u" : "g", m.t);
    const node = d.firstElementChild;
    box.appendChild(node);
    return node;
  };
  const head = anim >= 0 ? msgs.slice(0, anim + 1) : msgs;
  const tail = anim >= 0 ? msgs.slice(anim + 1) : [];
  box.innerHTML = "";
  head.forEach(function (m) { draw(m); });
  renderChatGate();           /* 전문상담 자리가 열리면 로그 높이가 줄어드니 그 뒤에 맨 아래로 */
  box.scrollTop = box.scrollHeight;
  if (anim >= 0) {
    const node = box.lastElementChild;
    const bubble = node ? node.querySelector(".chat-bubble") : null;
    if (bubble) {
      chatType(bubble, msgs[anim].t, function () {
        tail.forEach(function (m) { draw(m); });
        renderChatGate();
        box.scrollTop = box.scrollHeight;
      });
      return;
    }
  }
  if (tail.length) {
    tail.forEach(function (m) { draw(m); });
    renderChatGate();
    box.scrollTop = box.scrollHeight;
  }
}

/* 질문 3개를 다 쓰면 입력란을 잠그고 ‘전문상담’ 자리를 연다 */
function renderChatGate() {
  const open = !!STATE.S && userQuestionCount >= CHAT_Q_LIMIT;
  const wrap = document.getElementById("chatConsultWrap");
  if (wrap) wrap.hidden = !open;
  const inp = document.getElementById("chatInput");
  if (inp) {
    inp.disabled = open;
    inp.placeholder = open ? "질문 3가지를 모두 사용했어요 — 전문상담으로 이어가 주세요" : "궁금한 점을 자유롭게 물어보세요 (예: 결혼 시기, 진로, 올해 운세)";
  }
  const send = document.getElementById("btnChatSend");
  if (send) send.disabled = open;
  const lock = document.getElementById("chatLock");
  if (lock) lock.hidden = !open;
  const cnt = document.getElementById("chatCount");
  if (cnt) {
    cnt.textContent = open ? "질문 3/3 사용 · 전문상담으로 이어가기"
      : "질문 " + userQuestionCount + "/3 사용 · " + Math.max(0, CHAT_Q_LIMIT - userQuestionCount) + "개 남음";
  }
}

/* 카카오톡 ID 복사 — 클립보드가 막힌 브라우저에서는 예전 방식으로 내려간다 */
function copyKakaoId(cb) {
  const id = KAKAO_ID;
  const fallback = function () {
    try {
      const ta = document.createElement("textarea");
      ta.value = id;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand ? document.execCommand("copy") : false;
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  };
  if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      navigator.clipboard.writeText(id).then(function () { if (cb) cb(true); }, function () { if (cb) cb(fallback()); });
      return;
    } catch (e) { /* 예전 방식으로 */ }
  }
  if (cb) cb(fallback());
}

/* 전문상담 — 작은 팝업에 카카오톡 ID 하나만 보여 준다 */
function openKakaoModal() {
  const md = document.getElementById("kakaoModal");
  if (!md) return;
  const idEl = document.getElementById("kakaoIdText");
  if (idEl) idEl.textContent = KAKAO_ID;
  md.removeAttribute("hidden");
  document.documentElement.classList.add("modal-open");
  const c = document.getElementById("btnKakaoCopy");
  if (c) { c.textContent = "복사"; if (c.focus) c.focus(); }
}
function closeKakaoModal() {
  const md = document.getElementById("kakaoModal");
  if (!md || md.hasAttribute("hidden")) return;
  md.setAttribute("hidden", "");
  const chat = document.getElementById("chatModal");
  if (!chat || chat.hasAttribute("hidden")) document.documentElement.classList.remove("modal-open");
  const b = document.getElementById("btnConsultContinue");
  if (b && b.focus) b.focus();
}
function copyKakaoFromModal() {
  const btn = document.getElementById("btnKakaoCopy");
  copyKakaoId(function (ok) {
    if (!btn) return;
    btn.textContent = ok ? "복사됨 ✓" : "복사 실패";
    clearTimeout(btn._t);
    btn._t = setTimeout(function () { btn.textContent = "복사"; }, 1500);
  });
}
function consultContinue() {
  openKakaoModal();                    /* 팝업을 먼저 띄우고 */
  copyKakaoId(function (ok) {          /* 곧바로 클립보드에 넣어 둔다 */
    if (!ok) return;
    const btn = document.getElementById("btnKakaoCopy");
    if (!btn) return;
    btn.textContent = "복사됨 ✓";
    clearTimeout(btn._t);
    btn._t = setTimeout(function () { btn.textContent = "복사"; }, 1500);
  });
}

function openChat() {
  const md = document.getElementById("chatModal");
  if (!md) return;
  if (STATE.S) userQuestionCount = loadQCount(STATE.S);
  updateChatIdentity();
  renderChatThread();
  md.removeAttribute("hidden");
  document.documentElement.classList.add("modal-open");
  const inp = document.getElementById("chatInput");
  if (inp && inp.focus && !inp.disabled) inp.focus();
}
function closeChat() {
  const md = document.getElementById("chatModal");
  if (!md || md.hasAttribute("hidden")) return;
  /* 타이핑 중에 닫으면 남은 글자는 바로 채워 두고 기록으로 되돌린다 */
  if (chatTypeBusy()) { chatStopTyping(true); renderChatThread(); }
  md.setAttribute("hidden", "");
  document.documentElement.classList.remove("modal-open");
  const fab = document.getElementById("chatFab");
  if (fab && fab.focus) fab.focus();
}
function sendChat(text) {
  const q = String(text === null || text === undefined ? "" : text).trim();
  if (!q) return;
  if (chatTypeBusy()) return;                /* 답을 쓰는 중에는 다음 질문을 받지 않는다 */
  if (!STATE.S) { alert("먼저 사주를 분석해 주세요."); return; }
  if (userQuestionCount >= CHAT_Q_LIMIT) { renderChatGate(); return; }
  const log = loadChatLog(STATE.S);
  const reply = chatReply(STATE.S, q, log);   /* 직전 대화를 넘겨 같은 답이 반복되지 않게 */
  log.push({ r: "u", t: q });
  log.push({ r: "g", t: reply });
  saveQCount(STATE.S, userQuestionCount + 1);
  if (userQuestionCount >= CHAT_Q_LIMIT) log.push({ r: "g", t: chatRecommend(STATE.S), kind: "recommend" });
  saveChatLog(STATE.S, log);
  renderChatThread({ animate: true });       /* 새 답변만 타이핑 효과 */
}
function resetChat() {
  if (!STATE.S) return;
  clearChatLog(STATE.S);
  resetQCount(STATE.S);
  closeKakaoModal();
  renderChatThread();
}

/* 17-1. 처음 들어왔을 때 — 저장된 사람이 있으면 그 사람으로, 없으면 입력 안내 */
function renderEmptyState() {
  const box = document.getElementById("report");
  if (!box) return;
  box.innerHTML =
    '<section class="empty-hero" id="emptyState" data-sec="empty">' +
    '<div class="eh-top"><div class="eh-seal">命</div><div>' +
    '<h1>정통명리 사주분석</h1>' +
    '<p class="eh-lead">이름과 양력 생년월일·시각만 넣으면 만세력·격국·용신·대운·세운·월별 흐름까지 한 번에 풀어 드려요.</p>' +
    '</div></div>' +
    '<ul class="eh-list">' +
    '<li><b>🧬 성향과 물상</b> — 타고난 기질과 열두 단계</li>' +
    '<li><b>🧭 진로 세 갈래</b> — 조직생활 · 사업 · 1인 전문직 적합도</li>' +
    '<li><b>🕰 대운과 13개월</b> — 10년 흐름과 달마다 일·돈·건강·계약 판정</li>' +
    '<li><b>👼 1:1 상담</b> — 수호천사에게 세 가지 질문까지</li>' +
    '</ul>' +
    '<button type="button" class="btn primary" id="btnEmptyStart">사주 입력하고 시작하기</button>' +
    '<p class="eh-sub">이미 분석한 사람이 있으면 <b>👤 저장된 상담자</b> 목록에서 눌러 바로 불러올 수 있어요. 메모와 질문 기록은 이 브라우저에만 저장됩니다.</p>' +
    '</section>';
}
function focusForm() {
  const fc = document.getElementById("formCard");
  if (fc) fc.open = true;
  const nm = document.getElementById("inName");
  if (fc && fc.scrollIntoView) fc.scrollIntoView({ behavior: "smooth", block: "start" });
  if (nm && nm.focus) setTimeout(function () { nm.focus(); }, 220);
}
function boot() {
  renderSavedList();
  updateChatIdentity();
  const arr = listProfiles();
  if (arr.length) { applyProfile(arr[0]); return; }
  renderEmptyState();
  const fc = document.getElementById("formCard");
  if (fc) fc.open = true;
}

function initApp() {
  document.getElementById("inNoTime").addEventListener("change", function (e) {
    document.getElementById("inTime").disabled = e.target.checked;
  });
  document.getElementById("btnRun").addEventListener("click", function () { run(false); });
  ["inName", "inDate", "inTime"].forEach(function (id) {
    document.getElementById(id).addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); run(false); }
    });
  });
  document.getElementById("btnPrint").addEventListener("click", doPrint);
  /* 상담 — 전문상담 이어가기 / 아이디 다시 복사 */
  const btnConsult = document.getElementById("btnConsultContinue");
  if (btnConsult) btnConsult.addEventListener("click", consultContinue);
  const btnKakaoCopy = document.getElementById("btnKakaoCopy");
  if (btnKakaoCopy) btnKakaoCopy.addEventListener("click", copyKakaoFromModal);
  const btnKakaoClose = document.getElementById("btnKakaoClose");
  if (btnKakaoClose) btnKakaoClose.addEventListener("click", closeKakaoModal);
  const btnKakaoDismiss = document.getElementById("btnKakaoDismiss");
  if (btnKakaoDismiss) btnKakaoDismiss.addEventListener("click", closeKakaoModal);
  const kakaoModal = document.getElementById("kakaoModal");
  if (kakaoModal) kakaoModal.addEventListener("click", function (e) { if (e.target === kakaoModal) closeKakaoModal(); });
  document.getElementById("btnClearMemo").addEventListener("click", function () {
    if (!STATE.S) return;
    if (!confirm("이 사람의 13개월 메모와 상태를 모두 지울까요?")) return;
    STATE.S.months.forEach(function (m) { setMemo(STATE.S, m.id, ""); setStatus(STATE.S, m.id, ""); });
    const g = document.getElementById("months");
    if (g) g.innerHTML = renderMonths(STATE.S);
  });

  /* 입력란을 벗어나면 1969-10-16 · 02:00 형식으로 정리해 준다 */
  ["inDate", "inTime"].forEach(function (id) {
    document.getElementById(id).addEventListener("blur", normalizeInputs);
  });

  /* 저장된 상담자 목록 — 불러오기 / 삭제 */
  const saved = document.getElementById("savedList");
  if (saved) {
    saved.addEventListener("click", function (e) {
      const del = e.target.closest(".sp-del");
      if (del) {
        e.preventDefault();
        deleteProfile(del.dataset.del);
        renderSavedList();
        return;
      }
      const load = e.target.closest(".sp-load");
      if (!load) return;
      const p = findProfile(load.dataset.load);
      if (p) applyProfile(p);
    });
  }

  /* 1:1 상담 — 프로팅 버튼 + 큰 대화창 */
  const fab = document.getElementById("chatFab");
  if (fab) fab.addEventListener("click", openChat);
  const chatModal = document.getElementById("chatModal");
  if (chatModal) {
    chatModal.addEventListener("click", function (e) { if (e.target === chatModal) closeChat(); });
  }
  const btnChatClose = document.getElementById("btnChatClose");
  if (btnChatClose) btnChatClose.addEventListener("click", closeChat);
  const btnChatReset = document.getElementById("btnChatReset");
  if (btnChatReset) btnChatReset.addEventListener("click", resetChat);
  const chatForm = document.getElementById("chatForm");
  if (chatForm) {
    chatForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const inp = document.getElementById("chatInput");
      const v = inp ? inp.value : "";
      if (inp) inp.value = "";
      sendChat(v);
    });
  }
  const report = document.getElementById("report");
  report.addEventListener("click", function (e) {
    if (e.target.closest("#btnEmptyStart")) { focusForm(); return; }
    if (e.target.closest("#btnProToggle")) { togglePro(); return; }
    if (e.target.closest("#btnGloss")) { openGloss(); return; }
    if (e.target.closest("#btnGlossClose")) { closeGloss(); return; }
    const md = document.getElementById("glossModal");
    if (md && e.target === md) { closeGloss(); return; }

    const yt = e.target.closest(".year-tab");
    if (yt) { setSeunYear(yt.dataset.year); return; }

    const fb = e.target.closest(".filter-btn");
    if (fb) {
      STATE.filter = fb.dataset.f;
      report.querySelectorAll(".filter-btn").forEach(function (b) { b.classList.toggle("active", b === fb); });
      const g = document.getElementById("months");
      if (g && STATE.S) g.innerHTML = renderMonths(STATE.S);
      return;
    }
    const st = e.target.closest(".st-btn");
    if (st) {
      const id = st.dataset.id, opt = st.dataset.opt;
      setStatus(STATE.S, id, getStatus(STATE.S, id) === opt ? "" : opt);
      const g = document.getElementById("months");
      if (g) g.innerHTML = renderMonths(STATE.S);
      return;
    }
    if (e.target.closest("#btnPrint2") || e.target.closest("#btnPrint3")) doPrint();
  });

  report.addEventListener("input", function (e) {
    const ta = e.target.closest("textarea.memo-input");
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.max(34, ta.scrollHeight) + "px";
    setMemo(STATE.S, ta.dataset.id, ta.value);
    const msg = document.getElementById("saved_" + ta.dataset.id);
    if (msg) {
      msg.textContent = "저장됨";
      clearTimeout(ta._t);
      ta._t = setTimeout(function () { msg.textContent = ""; }, 1200);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.key === "Esc") {
      const km = document.getElementById("kakaoModal");
      if (km && !km.hasAttribute("hidden")) { closeKakaoModal(); return; }
      closeChat(); closeGloss();
    }
  });

  boot();
}

/* =====================================================================
   D. 음력 ↔ 양력 변환 (외부 데이터 없이 천문 계산)
   ---------------------------------------------------------------------
   · 삭(new moon)은 Meeus 《Astronomical Algorithms》 49장 식으로 구한다.
   · 윤달은 '중기(中氣)가 들지 않는 달'이라는 한국·중국 역법의 원칙으로 정한다.
   · 冬至가 든 달을 11월로 잡고, 그 달부터 다음 冬至가 든 달까지 번호를 매긴다.
   · 시각은 한국 표준시(KST, UTC+9) 기준이다. 1961년 이전 한국 표준시 변경
     (1908~1911 UTC+8:30 등)은 반영하지 않았으므로, 1961년 이전 음력은
     하루 어긋날 수 있다는 것을 알고 써야 한다.
   ===================================================================== */

/* ΔT(지구 자전 변화) 근사 — Meeus/Espenak 다항식 */
function spyDeltaT(year) {
  var t, y = year;
  if (y < 1920) { t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t * t * t - 0.000197 * t * t * t * t; }
  if (y < 1941) { t = y - 1920; return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t * t * t; }
  if (y < 1961) { t = y - 1950; return 29.07 + 0.407 * t - t * t / 233 + t * t * t / 2547; }
  if (y < 1986) { t = y - 1975; return 45.45 + 1.067 * t - t * t / 260 - t * t * t / 718; }
  if (y < 2005) {
    t = y - 2000;
    return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t * t * t + 0.000651814 * Math.pow(t, 4) + 0.00002373599 * Math.pow(t, 5);
  }
  if (y < 2050) { t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t; }
  return -20 + 32 * Math.pow((y - 1820) / 100, 2) - 0.5628 * (2150 - y);
}

var SPY_RAD = Math.PI / 180;
function spySin(deg) { return Math.sin(deg * SPY_RAD); }

/* k번째 삭의 시각(ms, UTC 기준 타임스탬프) — k=0 은 2000-01-06의 삭 */
function spyNewMoonTs(k) {
  var T = k / 1236.85;
  var jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T
    - 0.000000150 * T * T * T + 0.00000000073 * T * T * T * T;
  var E = 1 - 0.002516 * T - 0.0000074 * T * T;
  var M = 2.5534 + 29.10535670 * k - 0.0000014 * T * T - 0.00000011 * T * T * T;
  var Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T * T * T - 0.000000058 * T * T * T * T;
  var F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T * T * T + 0.000000011 * T * T * T * T;
  var Om = 124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T * T * T;

  var c = -0.40720 * spySin(Mp)
    + 0.17241 * E * spySin(M)
    + 0.01608 * spySin(2 * Mp)
    + 0.01039 * spySin(2 * F)
    + 0.00739 * E * spySin(Mp - M)
    - 0.00514 * E * spySin(Mp + M)
    + 0.00208 * E * E * spySin(2 * M)
    - 0.00111 * spySin(Mp - 2 * F)
    - 0.00057 * spySin(Mp + 2 * F)
    + 0.00056 * E * spySin(2 * Mp + M)
    - 0.00042 * spySin(3 * Mp)
    + 0.00042 * E * spySin(M + 2 * F)
    + 0.00038 * E * spySin(M - 2 * F)
    - 0.00024 * E * spySin(2 * Mp - M)
    - 0.00017 * spySin(Om)
    - 0.00007 * spySin(Mp + 2 * M)
    + 0.00004 * spySin(2 * Mp - 2 * F)
    + 0.00004 * spySin(3 * M)
    + 0.00003 * spySin(Mp + M - 2 * F)
    + 0.00003 * spySin(2 * Mp + 2 * F)
    - 0.00003 * spySin(Mp + M + 2 * F)
    + 0.00003 * spySin(Mp - M + 2 * F)
    - 0.00002 * spySin(Mp - M - 2 * F)
    - 0.00002 * spySin(3 * Mp + M)
    + 0.00002 * spySin(4 * Mp);

  var jdeAdj = jde + c;
  var yr = 2000 + (jdeAdj - 2451545.0) / 365.25;
  var jdUt = jdeAdj - spyDeltaT(yr) / 86400;
  return Math.round((jdUt - 2440587.5) * 86400000);
}

/* k 근사값 */
function spyKof(ts) {
  var jd = ts / 86400000 + 2440587.5;
  return (jd - 2451550.09766) / 29.530588861;
}

/* [from, to) 사이의 삭 시각 목록 */
function spyNewMoonsBetween(from, to) {
  var k0 = Math.floor(spyKof(from)) - 2, k1 = Math.ceil(spyKof(to)) + 2;
  var out = [];
  for (var k = k0; k <= k1; k++) {
    var t = spyNewMoonTs(k);
    if (t >= from - 40 * DAY && t <= to + 40 * DAY) out.push(t);
  }
  out.sort(function (a, b) { return a - b; });
  return out;
}

/* 태양 겉보기 황경이 lon이 되는 순간(ms) — core의 sunLong을 그대로 쓴다 */
function spyLonTs(year, lon, guessMonth) {
  var doyGuess = guessMonth || 6;
  var ts = Date.UTC(year, 0, 1) + (doyGuess * 30.4 + 15) * DAY;
  for (var i = 0; i < 30; i++) {
    var cur = sunLong(ts);
    var diff = mod(lon - cur + 180, 360) - 180;
    ts += (diff / 0.985647) * DAY;
    if (Math.abs(diff) < 1e-6) break;
  }
  return ts;
}

/* 그 해 12월의 冬至(황경 270) */
function spyWinterSolstice(year) {
  var t = spyLonTs(year, 270, 11);
  var p = kstParts(t);
  /* 冬至는 12월 21~22일 — 1월로 넘어갔으면 그해 12월이 아니다 */
  if (p.m < 10) t = spyLonTs(year - 1, 270, 11);
  return t;
}

/* 시작 시각 이후 첫 중기(황경 30° 배수)의 순간 — 태양 속도가 계절마다 달라 반복해 푼다 */
function spyNextZhongqiTs(ts) {
  var lon = sunLong(ts);
  var frac = mod(lon, 30);
  if (frac < 1e-6) return ts;               /* 그 순간이 곧 중기 */
  var target = lon + (30 - frac);
  var t = ts + ((30 - frac) / 0.985647) * DAY;
  for (var i = 0; i < 25; i++) {
    var d = mod(target - sunLong(t) + 180, 360) - 180;
    t += (d / 0.985647) * DAY;
    if (Math.abs(d) < 1e-7) break;
  }
  return t;
}

/* 한 달 안에 중기(황경 30° 배수)가 드는가 */
function spyHasZhongqi(startTs, endTs) {
  return spyNextZhongqiTs(startTs) < endTs;
}

/* 그 날 자정(KST)으로 맞춘다 — 달은 삭이 든 날 0시에 시작한다 */
function spyDayStart(ts) {
  var p = kstParts(ts);
  return Date.UTC(p.y, p.m - 1, p.d) - KST;
}

/* 음력 연도의 달 목록: [{num, leap, start, end}] — 11월(지난해)부터 11월(그해)까지 */
function spyLunarYearSeq(year) {
  var ws0 = spyWinterSolstice(year - 1);
  var ws1 = spyWinterSolstice(year);
  var starts = null;
  /* 冬至가 든 달의 시작 = 그 직전의 삭 */
  var from = ws0 - 45 * DAY, to = ws1 + 45 * DAY;
  starts = spyNewMoonsBetween(from, to);
  /* 달은 삭이 든 '날' 0시에 시작한다 — 자정으로 맞춘 뒤에 冬至가 든 달을 찾는다 */
  for (var s = 0; s < starts.length; s++) starts[s] = spyDayStart(starts[s]);
  var i0 = -1, i1 = -1;
  for (var i = 0; i < starts.length - 1; i++) {
    if (starts[i] <= ws0 && ws0 < starts[i + 1]) i0 = i;
    if (starts[i] <= ws1 && ws1 < starts[i + 1]) i1 = i;
  }
  if (i0 < 0 || i1 < 0) return null;
  var out = [];
  var cnt = 0, leapUsed = false;
  for (var j = i0; j <= i1; j++) {
    var st = starts[j], en = starts[j + 1];
    var zq = spyHasZhongqi(st, en);
    var isLeap = false;
    if (!zq && j > i0 && j < i1 && !leapUsed) { isLeap = true; leapUsed = true; }
    var num;
    if (j === i0) num = 11;
    else if (!isLeap) { cnt++; num = ((11 + cnt - 1) % 12) + 1; }
    else num = ((11 + cnt - 1) % 12) + 1;   /* 윤달은 앞 달 번호를 되풀이 */
    out.push({ num: num, leap: isLeap, start: st, end: en, days: Math.round((en - st) / DAY) });
  }
  return { year: year, seq: out, month11Start: starts[i0], nextMonth11Start: starts[i1] };
}

/* 음력 → 양력. lunarMonth 1~12, leap=true면 윤달 */
function spyLunarToSolar(y, m, d, leap) {
  var info = spyLunarYearSeq(y);
  if (!info) return null;
  var hit = null;
  for (var i = 0; i < info.seq.length; i++) {
    var x = info.seq[i];
    if (x.num === m && !!x.leap === !!leap) { hit = x; break; }
  }
  if (!hit) return null;
  if (d < 1 || d > hit.days) return null;
  var ts = hit.start + (d - 1) * DAY;
  /* 정오 기준으로 날짜를 잡는다 — 시각은 따로 입력받는다 */
  var p = kstParts(ts);
  return { y: p.y, m: p.m, d: p.d, monthDays: hit.days, leap: !!hit.leap, ts: ts };
}

/* 양력 → 음력 */
function spySolarToLunar(ts) {
  var p = kstParts(ts);
  var cands = [p.y - 1, p.y, p.y + 1];
  for (var c = 0; c < cands.length; c++) {
    var info = spyLunarYearSeq(cands[c]);
    if (!info) continue;
    for (var i = 0; i < info.seq.length; i++) {
      var x = info.seq[i];
      if (ts >= x.start && ts < x.end) {
        var dayNo = Math.floor((ts - x.start) / DAY) + 1;
        /* 그 해의 1월 1일(설) 앞이면 지난 음력해, 뒤면 그 해다 */
        var m1 = null;
        for (var q = 0; q < info.seq.length; q++) if (info.seq[q].num === 1 && !info.seq[q].leap) { m1 = info.seq[q].start; break; }
        var lunarYear = (m1 !== null && ts < m1) ? cands[c] - 1 : cands[c];
        return { y: lunarYear, m: x.num, d: dayNo, leap: x.leap, monthDays: x.days };
      }
    }
  }
  return null;
}

/* 음력 월 이름 */
var SPY_LUNAR_MONTH_KO = ["", "정월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "동짓달(11월)", "섣달(12월)"];
function spyLunarText(l) {
  if (!l) return "";
  return "음력 " + l.y + "년 " + (l.leap ? "윤" : "") + (SPY_LUNAR_MONTH_KO[l.m] || l.m + "월") + " " + l.d + "일";
}

/* =====================================================================
   A. 확장 신살 체계 — 귀인(吉神) · 12신살 · 특수살 · 공망 · 삼재
   ---------------------------------------------------------------------
   · 한 신살마다 이름만 붙이지 않고
       발현 위치(년/월/일/시) · 길흉 성격 · 현대적 키워드 ·
       잘 풀렸을 때 / 막혔을 때의 발현 양상 / 한 줄 스토리
     를 함께 담는다.
   · 조견표는 한국 명리에서 널리 쓰는 표를 채택했고, 학파가 갈리는
     항목은 note 에 그 사실을 적어 두었다(값을 하나로 단정하지 않는다).
   ===================================================================== */

/* ---------- A-1. 일간 → 지지 조견표 ----------
   지지 index: 子0 丑1 寅2 卯3 辰4 巳5 午6 未7 申8 酉9 戌10 亥11 */
var SPY_BY_STEM = {
  /* 천을귀인 天乙貴人 — 甲戊庚 丑未 · 乙己 子申 · 丙丁 亥酉 · 辛 寅午 · 壬癸 卯巳 */
  cheoneul: [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [3, 5], [3, 5]],
  /* 태극귀인 太極貴人 — 甲乙 子午 · 丙丁 卯酉 · 戊己 辰戌丑未 · 庚辛 寅亥 · 壬癸 巳申 */
  taegeuk: [[0, 6], [0, 6], [3, 9], [3, 9], [4, 10, 1, 7], [4, 10, 1, 7], [2, 11], [2, 11], [5, 8], [5, 8]],
  /* 문창귀인 文昌貴人 — 일간의 식신 자리 */
  munchang: [[5], [6], [8], [9], [8], [9], [11], [0], [2], [3]],
  /* 문곡귀인 文曲貴人 — 문창과 짝을 이루는 말·재치·예술의 별 */
  mungok: [[11], [0], [2], [3], [2], [3], [5], [6], [8], [9]],
  /* 학당귀인 學堂貴人 — 일간별 장생 자리(亥午寅酉寅酉巳子申卯) */
  hakdang: [[11], [6], [2], [9], [2], [9], [5], [0], [8], [3]],
  /* 관귀학관 官貴學館 — 관성의 장생. 申·巳 두 글자를 함께 보는 표도 있다 */
  gwangwi: [[5], [5], [8], [8], [11], [11], [2], [2], [8], [8]],
  /* 천주귀인 天廚貴人 — 식신의 건록(먹을 복) */
  cheonju: [[5], [6], [5], [6], [8], [9], [11], [0], [2], [3]],
  /* 복성귀인 福星貴人 — 복록·평안 */
  bokseong: [[2], [1], [0], [9], [8], [7], [6], [5], [4], [3]],
  /* 암록 暗祿 — 건록과 육합하는 글자, 드러나지 않는 도움 */
  amrok: [[11], [10], [8], [7], [8], [7], [5], [4], [2], [1]],
  /* 금여록 金輿祿 — 건록에서 두 칸 뒤, 수레·품위·생활의 안정 */
  geumyeo: [[4], [5], [7], [8], [7], [8], [10], [11], [1], [2]],
  /* 건록 建祿 (십간록) — 12운성의 건록 자리 */
  geonnok: [[2], [3], [5], [6], [5], [6], [8], [9], [11], [0]],
  /* 양인살 羊刃殺 — 양간의 제왕지. 음간은 辰·未·戌·丑 설이 있어 함께 적는다 */
  yangin: [[3], [4], [6], [7], [6], [7], [9], [10], [0], [1]],
  /* 홍염살 紅艶殺 — 은근히 새어 나오는 매력 */
  hongyeom: [[6], [6], [2], [7], [4], [4], [10], [9], [0], [8]],
  /* 천복귀인 天福貴人 — 정관의 건록, 직책과 녹 */
  cheonbok: [[9], [8], [0], [11], [3], [2], [6], [5], [6], [5]]
};

/* ---------- A-2. 월지 → 글자 조견표 ---------- */
/* 천덕귀인: 월지 → 천간 또는 지지 (core의 CHEONDEOK와 같은 표) */
var SPY_CHEONDEOK = [
  { t: "b", v: 5 }, { t: "s", v: 6 }, { t: "s", v: 3 }, { t: "b", v: 8 },
  { t: "s", v: 8 }, { t: "s", v: 7 }, { t: "b", v: 11 }, { t: "s", v: 0 },
  { t: "s", v: 9 }, { t: "b", v: 2 }, { t: "s", v: 2 }, { t: "s", v: 1 }
];
/* 월덕귀인: 월지 → 천간 */
var SPY_WOLDDEOK = [8, 6, 2, 0, 8, 6, 2, 0, 8, 6, 2, 0];
/* 급각살: 월지 계절 → 지지 두 글자 */
var SPY_GEUPGAK = [
  [1, 4], [1, 4], [11, 0], [11, 0], [11, 0], [3, 7],
  [3, 7], [3, 7], [2, 10], [2, 10], [2, 10], [1, 4]
];
/* 단교관살: 월지 → 일지·시지에서 만나면 성립 */
var SPY_DANGYO = [11, 0, 2, 3, 8, 1, 10, 9, 4, 5, 6, 7];
/* 귀문관살·원진살: 지지 짝 */
var SPY_GWIMUN = [[0, 9], [1, 6], [2, 7], [3, 8], [4, 11], [5, 10]];
var SPY_WONJIN = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];
/* 고신·과숙: 년지 방합 → 지지 */
var SPY_GOSIN = [2, 2, 5, 5, 5, 8, 8, 8, 11, 11, 11, 2];
var SPY_GWASUK = [10, 10, 1, 1, 1, 4, 4, 4, 7, 7, 7, 10];
/* 삼재: 년지 삼합 → 들·눌·날 삼재의 지지 */
var SPY_SAMJAE = {
  8: [5, 6, 7], 0: [5, 6, 7], 4: [5, 6, 7],   /* 申子辰 → 巳午未 */
  2: [11, 0, 1], 6: [11, 0, 1], 10: [11, 0, 1], /* 寅午戌 → 亥子丑 */
  11: [8, 9, 10], 3: [8, 9, 10], 7: [8, 9, 10], /* 亥卯未 → 申酉戌 */
  5: [2, 3, 4], 9: [2, 3, 4], 1: [2, 3, 4]    /* 巳酉丑 → 寅卯辰 */
};

/* ---------- A-3. 일주 조견표 ---------- */
var SPY_BAEKHO = ["甲辰", "乙未", "丙戌", "丁丑", "戊辰", "壬戌", "癸丑"];
var SPY_GOEGANG = ["庚辰", "庚戌", "壬辰", "壬戌", "戊戌"];
var SPY_GOEGANG_VAR = ["戊辰"];             /* 일설(확장) */
var SPY_GORAN = ["甲寅", "乙巳", "丁巳", "戊申", "辛亥"];              /* 정격 5 */
var SPY_GORAN_WIDE = ["丙午", "壬子", "戊午", "壬寅"];                 /* 광의 4 */

/* ---------- A-4. 12신살 ---------- */
var SPY_S12 = [
  { n: "겁살", h: "劫煞", grade: "흉", g: false, key: ["빼앗김", "경쟁", "돌발 지출"],
    good: "빼앗길 자리를 미리 비워 두면 오히려 결단이 빨라진다 — 정리·손절에 강해진다.",
    bad: "애쓴 몫을 남이 가져가거나 예상 밖 지출이 생긴다. 보증·동업·충동 결제를 피한다." },
  { n: "재살", h: "災煞", grade: "흉", g: false, key: ["관재", "구설", "수재"],
    good: "위기 관리 능력으로 바뀐다 — 사고·분쟁을 미리 막는 자리에서 값이 오른다.",
    bad: "관재·구설·물 관련 사고가 따라온다. 계약서와 배관·누수 점검을 먼저 챙긴다." },
  { n: "천살", h: "天煞", grade: "흉", g: false, key: ["뜻밖", "하늘 일", "고립"],
    good: "내 힘으로 안 되는 일을 빨리 인정하는 지혜가 생긴다 — 무리한 확장을 멈추게 한다.",
    bad: "날씨·사고·질병처럼 통제 밖의 일로 계획이 흔들린다. 여유 시간과 예비비를 둔다." },
  { n: "지살", h: "地煞", grade: "중립", g: null, key: ["자리 옮김", "이사", "출장"],
    good: "발령·이사·개업처럼 자리를 옮기는 일이 기회가 된다. 새 판에서 사람이 붙는다.",
    bad: "잦은 이동으로 뿌리가 약해진다. 한 곳에 정착할 시기를 정해 두는 게 좋다." },
  { n: "도화살", h: "桃花(年殺)", grade: "중립", g: null, key: ["매력", "인기", "연애"],
    good: "영업·강의·상담·콘텐츠처럼 얼굴과 말로 하는 일에서 사람이 모인다.",
    bad: "이성 문제·소문·접대 지출로 새기 쉽다. 사람을 대하는 선을 분명히 긋는다." },
  { n: "월살", h: "月煞", grade: "흉", g: false, key: ["가림", "지연", "고독"],
    good: "혼자 정리하는 시간이 힘이 된다 — 연구·집필·마무리 작업에 적합하다.",
    bad: "달이 가려지듯 일이 더디고 손이 비어 보인다. 사람을 만나 조언을 구하는 편이 낫다." },
  { n: "망신살", h: "亡身(亡神)", grade: "흉", g: false, key: ["드러남", "구설", "체면"],
    good: "무대에 서는 일, 발표·중계처럼 드러나는 자리에서 이름을 얻는다.",
    bad: "말실수·소문으로 체면이 상한다. 술자리와 단체 대화방에서 말을 줄인다." },
  { n: "장성살", h: "將星", grade: "길", g: true, key: ["중심", "통솔", "책임"],
    good: "판의 중심을 잡는 힘이 있다 — 조직·팀·모임에서 책임자 자리가 어울린다.",
    bad: "책임을 혼자 떠안아 과로하기 쉽다. 권한을 나눠 주는 연습이 필요하다." },
  { n: "반안살", h: "攀鞍", grade: "길", g: true, key: ["승진", "출세", "안장"],
    good: "말에 안장을 얹듯 자리가 올라간다 — 승진·이직·직책 부여에 유리하다.",
    bad: "자리만 올라가고 실속이 없을 수 있다. 명함보다 조건을 먼저 확인한다." },
  { n: "역마살", h: "驛馬", grade: "중립", g: null, key: ["이동", "해외", "변화"],
    good: "출장·발령·무역·유학처럼 움직이는 일이 재산이 된다. 한곳에 묶이면 답답해진다.",
    bad: "정착이 늦고 몸이 지친다. 이동 뒤 회복 시간을 일정에 먼저 넣는다." },
  { n: "육해살", h: "六害", grade: "흉", g: false, key: ["얽힘", "방해", "육친 마찰"],
    good: "사람 사이의 결을 예민하게 읽는 힘 — 중재·조정 역할에 강하다.",
    bad: "가까운 사이에서 은근한 방해가 생긴다. 말을 전할 때 사실만 남긴다." },
  { n: "화개살", h: "華蓋", grade: "중립", g: null, key: ["몰입", "고독", "전문성"],
    good: "한 우물을 파서 전문성과 이름을 만든다 — 연구·기술·예술·종교에 강하다.",
    bad: "혼자만의 세계로 들어가 인연이 멀어진다. 문을 열어 두는 습관이 필요하다." }
];
var SPY_S12_BASE = ["겁살", "재살", "천살", "지살", "도화살", "월살", "망신살", "장성살", "반안살", "역마살", "육해살", "화개살"];

/* ---------- A-5. 신살 해설 데이터 ---------- */
/* pos 는 {pos}로 문장 안에서 치환된다. */
var SPY_SIN_DB = {
  천을귀인: {
    h: "天乙貴人", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["보호", "인복", "막힘 해소"],
    good: "막힌 일이 사람을 통해 풀린다. 결정적인 순간에 소개·추천·조언이 들어온다.",
    bad: "귀인을 기다리기만 하면 인연이 스쳐 간다. 먼저 손을 내밀어야 문이 열린다.",
    story: "{pos}에 천을귀인이 앉아, 일이 막힐 때 나를 끌어 줄 사람이 그 자리에서 나타난다."
  },
  천덕귀인: {
    h: "天德貴人", cat: "귀인", grade: "길", basis: "월지 기준",
    key: ["덕", "큰 화 면함", "관대함"],
    good: "큰 사고가 작은 일로 줄어든다. 어려울 때 주변의 도움과 관용을 받는다.",
    bad: "덕이 있어도 스스로 그르치면 소용이 없다. 사람을 함부로 대하지 않는 것이 조건이다.",
    story: "태어난 달의 덕이 {pos}에 내려앉아, 큰 고비를 한 단계 낮춰 넘기게 한다."
  },
  월덕귀인: {
    h: "月德貴人", cat: "귀인", grade: "길", basis: "월지 기준",
    key: ["온화", "원만", "보호"],
    good: "성품이 원만해져 다툼이 줄고, 여성 인연·가족의 도움이 두터워진다.",
    bad: "온화함이 우유부단으로 흐르면 기회를 놓친다. 결정할 때는 기한을 정한다.",
    story: "월의 덕이 {pos}에 있어 사람을 원만하게 다루는 힘이 생긴다."
  },
  태극귀인: {
    h: "太極貴人", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["시작과 끝", "끝맺음", "근본 탐구"],
    good: "일의 시작과 끝을 맺는 힘이 있다. 오래 파고들어 결실을 거두는 자리에 강하다.",
    bad: "끝맺음이 늦어 기회를 놓칠 수 있다. 마감을 스스로 정해 두는 것이 약이다.",
    story: "{pos}의 태극귀인은 한 일을 끝까지 물고 늘어져 결실까지 가져가는 힘이다."
  },
  문창귀인: {
    h: "文昌貴人", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["문서", "공부", "표현"],
    good: "글·문서·시험·강의로 이름을 남긴다. 정리하고 설명하는 일에 값이 붙는다.",
    bad: "머리로만 알고 손으로 남기지 않으면 평가받지 못한다. 기록으로 남기는 습관이 필요하다.",
    story: "{pos}의 문창귀인이 글과 문서의 재주를 받쳐 주어, 쓴 것이 곧 실적이 된다."
  },
  문곡귀인: {
    h: "文曲貴人", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["말재주", "감성", "예술"],
    good: "말과 감각으로 사람을 움직인다. 강의·방송·디자인·예술에서 빛난다.",
    bad: "감정이 앞서면 말이 사고를 친다. 중요한 말은 한 번 적어 보고 꺼낸다.",
    story: "{pos}의 문곡귀인은 말과 감각이 매력으로 바뀌는 자리다."
  },
  학당귀인: {
    h: "學堂貴人", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["배움", "자격", "교육"],
    good: "배우는 환경과 인연이 좋아 자격·학위·교육으로 자리를 잡는다.",
    bad: "배우기만 하고 써먹지 않으면 자격증만 쌓인다. 배운 것을 바로 한 번 써 본다.",
    story: "{pos}의 학당귀인은 배움을 직업으로 바꾸는 문이 열려 있음을 뜻한다."
  },
  관귀학관: {
    h: "官貴學館", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["배움이 직위로", "공직", "승진"],
    good: "배운 것이 직위와 명예로 이어진다. 공직·교육·관리 자리에서 승진이 빠르다.",
    bad: "실력은 있는데 자리를 얻지 못하면 불만이 쌓인다. 평가 기준을 먼저 확인한다.",
    story: "{pos}의 관귀학관은 공부가 직책으로 바뀌는 통로라, 시험·임용에 힘이 붙는다."
  },
  암록: {
    h: "暗祿", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["숨은 조력", "뒤에서 돕는 사람", "비밀 지원"],
    good: "드러나지 않게 도와주는 사람이 있다. 보이지 않는 곳에서 일이 풀린다.",
    bad: "도움을 당연하게 여기면 인연이 끊긴다. 받은 도움을 기록해 두고 갚는다.",
    story: "{pos}의 암록은 앞세우지 않는 후원자 — 말없이 뒤에서 밀어 주는 사람을 뜻한다."
  },
  금여록: {
    h: "金輿祿", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["품위", "생활 안정", "배우자 복"],
    good: "생활의 격이 유지되고 배우자·가족의 도움이 두텁다. 큰 차·집처럼 품위에 돈을 쓴다.",
    bad: "체면에 쓰는 돈이 새기 쉽다. 격보다 실속을 먼저 보면 오래간다.",
    story: "{pos}의 금여록은 타고 다니는 수레가 좋다는 뜻 — 생활의 바탕이 흔들리지 않는다."
  },
  천주귀인: {
    h: "天廚貴人", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["먹을 복", "의식주", "생활력"],
    good: "의식주가 마르지 않는다. 요식·식품·유통·외식처럼 먹고사는 일과 인연이 깊다.",
    bad: "먹는 것으로 스트레스를 풀면 몸이 먼저 망가진다. 식사 시간을 지킨다.",
    story: "{pos}의 천주귀인은 하늘의 부엌이 열려 있다는 뜻 — 굶는 일은 없게 되어 있다."
  },
  복성귀인: {
    h: "福星貴人", cat: "귀인", grade: "길", basis: "일간 기준",
    key: ["복록", "평안", "수명"],
    good: "큰 파란 없이 복이 따라 준다. 어려워도 마지막에 편안한 자리를 찾는다.",
    bad: "편안함에 기대면 성장이 멈춘다. 한 가지는 스스로 어렵게 잡아 둔다.",
    story: "{pos}의 복성귀인은 복이 담긴 자리 — 힘들어도 결국 편한 쪽으로 정리된다."
  },
  건록: {
    h: "建祿", cat: "귀인", grade: "길", basis: "일간 기준(12운성 건록 자리)",
    key: ["자립", "내 힘", "봉급"],
    good: "내 힘으로 먹고사는 자리가 확실하다. 봉급·기술·자격처럼 내 것으로 버는 구조가 맞는다.",
    bad: "혼자 벌어 혼자 쓰다 보면 나눌 줄 모르게 된다. 사람에게 쓰는 돈을 따로 둔다.",
    story: "{pos}의 건록은 내 발로 서는 자리 — 남에게 기대지 않고 버는 힘이 있다."
  },
  제왕: {
    h: "帝旺", cat: "귀인", grade: "길", basis: "일간 기준(12운성 제왕 자리)",
    key: ["전성", "기세", "주도권"],
    good: "기세가 정점이라 밀어붙이는 힘이 세다. 새 판을 여는 데 주도권을 쥔다.",
    bad: "정점은 내려갈 자리가 가깝다. 세게 나갈수록 다음을 준비해 둔다.",
    story: "{pos}의 제왕은 기운이 가장 센 자리 — 사람과 일을 끌고 가는 힘이 있다."
  },
  천복귀인: {
    h: "天福貴人", cat: "귀인", grade: "길", basis: "일간 기준(정관의 건록)",
    key: ["직책과 녹", "공적 신뢰"],
    good: "직책과 녹이 함께 온다. 공적인 자리에서 신뢰를 얻어 안정된다.",
    bad: "직책에 기대어 실력을 세우지 않으면 자리를 잃을 때 함께 무너진다.",
    story: "{pos}의 천복귀인은 벼슬과 녹을 같이 받는 자리 — 공적인 이름이 붙는다."
  },
  양인살: {
    h: "羊刃殺", cat: "특수살", grade: "흉", basis: "일간 기준(양간의 제왕지)",
    key: ["칼날", "승부", "결단"],
    good: "결단이 필요한 순간에 강하다. 의료·법조·군경·정밀기술처럼 칼을 다루는 자리에 맞는다.",
    bad: "기세가 세어 상사·동료와 정면으로 부딪히고, 수술·교통사고와 인연이 생긴다. 운전과 격한 운동에서 무리를 피한다.",
    story: "{pos}의 양인은 날이 선 칼 — 쓰는 사람에 따라 도구가 되고 상처가 된다.",
    note: "음간(乙丁己辛癸)의 양인은 辰未戌丑설과 寅巳申亥설이 갈려, 표 값을 그대로 적고 판정은 보류한다."
  },
  비인살: {
    h: "飛刃煞", cat: "특수살", grade: "흉", basis: "양인에서 6칸 건너",
    key: ["날아온 칼", "급한 사고"],
    good: "위험을 미리 감지하는 감각이 예민하다 — 안전·점검 업무에 강하다.",
    bad: "급한 사고·부상이 따라온다. 몸에 이상이 느껴지면 미루지 않는다.",
    story: "{pos}의 비인은 어디서 날아올지 모르는 칼 — 늘 한 걸음 물러서서 본다."
  },
  괴강살: {
    h: "魁罡殺", cat: "특수살", grade: "중립", basis: "일주 기준",
    key: ["자존심", "카리스마", "큰 기복"],
    good: "판을 뒤집는 힘이 있다. 큰 조직·큰 판에서 두각을 나타낸다.",
    bad: "자존심이 세고 남 밑에 있기 싫어해 조직생활이 길지 않다. 크게 흥하거나 크게 꺾인다.",
    story: "태어난 날이 괴강 — 우두머리의 별이라 스스로 판을 만들거나 크게 부딪친다.",
    note: "戊辰은 일설(확장)이다. 이 엔진은 庚辰·庚戌·壬辰·壬戌·戊戌을 정격으로 본다."
  },
  백호대살: {
    h: "白虎大殺", cat: "특수살", grade: "흉", basis: "일주 기준",
    key: ["피", "사고", "급한 기세"],
    good: "위기에서 앞장서는 힘 — 응급·안전·군경처럼 급한 자리에서 값이 오른다.",
    bad: "사고·수술·급작스러운 일과 인연이 있다. 보증과 충동 결제를 가장 조심한다.",
    story: "태어난 날이 백호 — 호랑이의 기세라 급하고 세다. 잘 쓰면 강한 추진력이 된다."
  },
  현침살: {
    h: "懸針殺", cat: "특수살", grade: "중립", basis: "일간·지지 기준",
    key: ["바늘", "정밀", "예민"],
    good: "손끝이 야무지고 디테일에 강하다. 설계·검수·의료·바느질처럼 정밀한 일에 맞는다.",
    bad: "신경이 예민해 잔병이 잦고 말이 뾰족해진다. 검진 주기를 지키고 말끝을 부드럽게 한다.",
    story: "{pos}의 현침은 바늘 — 정밀함과 예민함이 함께 있다."
  },
  홍염살: {
    h: "紅艶殺", cat: "특수살", grade: "중립", basis: "일간 기준",
    key: ["매력", "분위기", "이성 인연"],
    good: "가까이 지낼수록 끌리는 매력이 있다. 대화와 분위기로 사람을 움직인다.",
    bad: "이성 문제와 소문이 따라붙는다. 사적인 자리를 줄이고 경계를 분명히 한다.",
    story: "{pos}의 홍염은 은근히 스며드는 매력 — 도화보다 안쪽에서 작동한다."
  },
  귀문관살: {
    h: "鬼門關殺", cat: "특수살", grade: "중립", basis: "지지 짝",
    key: ["직관", "예민", "몰입"],
    good: "사람 마음을 읽고 남이 못 보는 결을 잡는다. 기획·분석·연구·상담에서 강하다.",
    bad: "생각이 많아 잠이 얕고 신경성 증상이 온다. 혼자 삭이지 말고 말로 꺼낸다.",
    story: "{pos}에 귀문이 걸려 남의 마음이 들여다보이는 대신, 내 마음이 쉽게 상한다."
  },
  원진살: {
    h: "怨嗔殺", cat: "특수살", grade: "흉", basis: "지지 짝",
    key: ["서운함", "애증", "오해"],
    good: "관계의 결을 예민하게 읽어 중재자 역할을 잘한다.",
    bad: "가까운 사이에서 이유 없는 서운함이 쌓인다. 구두 약속은 글로 남긴다.",
    story: "{pos}의 원진은 가까울수록 서운함이 쌓이는 자리 — 말보다 확인이 필요하다."
  },
  고란살: {
    h: "孤鸞殺", cat: "특수살", grade: "흉", basis: "일주 기준(정격 5)",
    key: ["외로움", "배우자 인연 지연", "독립"],
    good: "혼자서도 완결되는 힘이 있다. 전문직·1인 사업처럼 자기 이름으로 서는 일에 맞는다.",
    bad: "배우자 인연이 늦거나 곁이 비어 보인다. 관계를 '기다리지' 말고 먼저 만들지 않으면 오래 외롭다.",
    story: "태어난 날이 고란 — 거울 속 짝을 본 난새처럼, 곁이 비어 있는 자리가 배우자궁에 있다.",
    note: "정격 5개(甲寅·乙巳·丁巳·戊申·辛亥)를 기본으로 하고, 광의 4개(丙午·壬子·戊午·壬寅)는 확장 목록으로 함께 표시한다."
  },
  고신살: {
    h: "孤辰殺", cat: "특수살", grade: "흉", basis: "년지 방합 기준",
    key: ["고독", "거리", "혼자 감당"],
    good: "혼자 있는 시간을 견디는 힘이 있어 몰입이 필요한 일에 강하다.",
    bad: "가족·배우자와 심리적 거리가 생기기 쉽다. 안부를 먼저 묻는 습관이 약이 된다.",
    story: "{pos}에 고신이 있어 마음 한켠이 늘 혼자 — 말하지 않으면 아무도 모른다."
  },
  과숙살: {
    h: "寡宿殺", cat: "특수살", grade: "흉", basis: "년지 방합 기준",
    key: ["빈방", "정적", "거리감"],
    good: "조용한 자리에서 집중하는 힘 — 연구·집필·수행에 유리하다.",
    bad: "부부·가족 사이에 말이 줄고 방이 비어 보인다. 함께하는 시간을 일정에 넣어야 한다.",
    story: "{pos}의 과숙은 빈 방 — 곁에 있어도 서로의 시간이 어긋나기 쉽다."
  },
  급각살: {
    h: "急脚殺", cat: "특수살", grade: "흉", basis: "월지 계절 기준",
    key: ["다리·뼈", "낙상", "신경"],
    good: "몸의 신호를 일찍 알아채는 편이면 큰 사고를 피한다 — 미리 점검하는 습관이 값을 한다.",
    bad: "낙상·골절·신경통·관절 질환에 약하다. 계단·등산·겨울 길에서 특히 조심한다.",
    story: "{pos}의 급각은 다리의 살 — 서두르다 발을 헛디디는 자리다."
  },
  단교관살: {
    h: "單橋關殺", cat: "특수살", grade: "흉", basis: "월지 → 일지·시지",
    key: ["외나무다리", "단절", "관절"],
    good: "한 길로만 가야 하는 상황에서 집중력이 강해진다.",
    bad: "관계·일이 외나무다리처럼 좁아져 한 번 끊기면 돌아오기 어렵다. 대안 경로를 늘 준비한다.",
    story: "{pos}의 단교관은 외나무다리 — 길이 하나뿐이라 끊기면 건너지 못한다."
  },
  공망: {
    h: "空亡", cat: "공망", grade: "중립", basis: "일주·년주 순(旬) 기준",
    key: ["빈 자리", "허함", "뜻밖의 풀림"],
    good: "비어 있어 오히려 집착이 없다. 채우지 않아도 되는 자리를 알면 삶이 가벼워진다.",
    bad: "그 자리에 있는 것이 힘을 쓰지 못한다. 애써도 평가받지 못하거나 인연이 헛돈다.",
    story: "{pos}이 空亡에 들어 그 자리가 비어 있다 — 있어도 없는 듯 작동한다."
  },
  삼재: {
    h: "三災", cat: "삼재", grade: "흉", basis: "년지 삼합 기준",
    key: ["3년 고비", "들·눌·날", "정비"],
    good: "들어오는 해에 미리 정비하면 큰일을 작은 일로 넘긴다 — 준비한 사람에게는 해가 아니다.",
    bad: "들삼재는 일이 벌어지고, 눌삼재는 눌려 지나가고, 날삼재는 날아가듯 흩어진다. 큰 투자·이사·계약은 미룬다.",
    story: "올해는 삼재의 {phase} — 3년 고비의 {phaseIdx}번째 해다."
  }
};

/* ---------- A-6. 판정 도우미 ---------- */
function spyNatalList(c) {
  var out = [{ pos: "년지", b: c.year.branch }, { pos: "월지", b: c.month.branch }, { pos: "일지", b: c.day.branch }];
  if (c.hour) out.push({ pos: "시지", b: c.hour.branch });
  return out;
}
function spyStemList(c) {
  var out = [{ pos: "년간", s: c.year.stem }, { pos: "월간", s: c.month.stem }, { pos: "일간", s: c.day.stem }];
  if (c.hour) out.push({ pos: "시간", s: c.hour.stem });
  return out;
}
var SPY_POS_KO = {
  "년지": "년지(집안·사회적 배경)", "월지": "월지(직장·부모형제)", "일지": "일지(배우자·내 몸)",
  "시지": "시지(자녀·말년·현장)", "년간": "년간(집안의 모습)", "월간": "월간(직장·부모)",
  "시간": "시간(자녀·아랫사람)", "일간": "일간(나)", "일주": "태어난 날", "원국": "원국 전체"
};
function spyPosKo(p) { return SPY_POS_KO[p] || p; }

/* 신살 한 건을 만든다 — 문장의 {pos}를 실제 자리로 바꿔 둔다 */
function spySinHit(dbKey, pos, bi, extra) {
  var d = SPY_SIN_DB[dbKey];
  if (!d) return null;
  var posKo = spyPosKo(pos);
  var h = {
    name: dbKey, hanja: d.h, cat: d.cat, grade: d.grade, basis: d.basis,
    pos: pos, posKo: posKo,
    char: bi === null || bi === undefined ? null : BRANCHES[bi],
    branch: bi === null || bi === undefined ? null : bi,
    keys: d.key.slice(),
    good: d.good.replace(/\{pos\}/g, posKo),
    bad: d.bad.replace(/\{pos\}/g, posKo),
    story: d.story.replace(/\{pos\}/g, posKo)
  };
  if (d.note) h.note = d.note;
  if (extra) for (var k in extra) h[k] = extra[k];
  if (h.pair) h.story = h.story.replace(/\.$/, "") + " (" + h.pair + ")";
  return h;
}

/* ---------- A-7. 확장 신살 판정 ---------- */
function spySinsal(c) {
  var list = [];
  var ds = c.day.stem, ys = c.year.stem, mb = c.month.branch;
  var natal = spyNatalList(c), stems = spyStemList(c);
  var seen = {};
  function push(h) {
    if (!h) return;
    var k = h.name + "|" + h.pos;
    if (seen[k]) return;
    seen[k] = 1;
    list.push(h);
  }

  /* 1) 일간 기준 조견표 — 천을·태극·문창·문곡·학당·관귀학관·천주·복성·암록·금여·건록·양인·홍염·천복 */
  var byStem = [
    ["cheoneul", "천을귀인"], ["taegeuk", "태극귀인"], ["munchang", "문창귀인"], ["mungok", "문곡귀인"],
    ["hakdang", "학당귀인"], ["gwangwi", "관귀학관"], ["cheonju", "천주귀인"], ["bokseong", "복성귀인"],
    ["amrok", "암록"], ["geumyeo", "금여록"], ["geonnok", "건록"], ["yangin", "양인살"],
    ["hongyeom", "홍염살"], ["cheonbok", "천복귀인"]
  ];
  byStem.forEach(function (pair) {
    var tbl = SPY_BY_STEM[pair[0]][ds] || [];
    natal.forEach(function (n) {
      if (tbl.indexOf(n.b) >= 0) push(spySinHit(pair[1], n.pos, n.b, { by: "일간 " + STEMS[ds] }));
    });
  });

  /* 2) 월지 기준 — 천덕·월덕 */
  var cd = SPY_CHEONDEOK[mb];
  if (cd.t === "s") {
    stems.forEach(function (x) {
      if (x.s === cd.v) push(spySinHit("천덕귀인", x.pos, null, { by: "월지 " + BRANCHES[mb] + " → 천간 " + STEMS[cd.v] }));
    });
  } else {
    natal.forEach(function (n) {
      if (n.b === cd.v) push(spySinHit("천덕귀인", n.pos, n.b, { by: "월지 " + BRANCHES[mb] + " → 지지 " + BRANCHES[cd.v] }));
    });
  }
  stems.forEach(function (x) {
    if (x.s === SPY_WOLDDEOK[mb]) push(spySinHit("월덕귀인", x.pos, null, { by: "월지 " + BRANCHES[mb] + " → 천간 " + STEMS[x.s] }));
  });

  /* 3) 12운성 — 제왕 자리 */
  natal.forEach(function (n) {
    if (unseong(ds, n.b) === 4) push(spySinHit("제왕", n.pos, n.b, { by: "일간 " + STEMS[ds] + "의 제왕지" }));
  });

  /* 4) 12신살 — 년지 기준·일지 기준 모두 */
  var twelve = { year: null, day: null, list: [] };
  [["년지", c.year.branch, "년지"], ["일지", c.day.branch, "일지"]].forEach(function (base) {
    var ref = base[1];
    var start = mod(SAMHAP_LS[ref] - 3, 12);
    var row = [];
    natal.forEach(function (n) {
      var idx = mod(n.b - start, 12);
      var d = SPY_S12[idx];
      row.push({ pos: n.pos, b: n.b, char: BRANCHES[n.b], name: d.n, hanja: d.h, idx: idx });
      push({
        name: d.n, hanja: d.h, cat: "12신살", grade: d.grade, basis: base[2] + " " + BRANCHES[ref] + " 기준",
        pos: n.pos, posKo: spyPosKo(n.pos), char: BRANCHES[n.b], branch: n.b,
        keys: d.key.slice(), good: d.good, bad: d.bad,
        story: base[2] + " " + BRANCHES[ref] + "을 축으로 보아 " + spyPosKo(n.pos) + "이 " + d.n + "(" + d.h + ")에 놓였다."
      });
    });
    twelve[base[2] === "년지" ? "year" : "day"] = { ref: ref, refChar: BRANCHES[ref], row: row };
  });

  /* 5) 일주 기준 — 괴강·백호·고란 */
  var dayGz = STEMS[ds] + BRANCHES[c.day.branch];
  if (SPY_GOEGANG.indexOf(dayGz) >= 0) push(spySinHit("괴강살", "일주", c.day.branch, { by: dayGz }));
  else if (SPY_GOEGANG_VAR.indexOf(dayGz) >= 0) push(spySinHit("괴강살", "일주", c.day.branch, { by: dayGz, note: "일설(戊辰)에 해당" }));
  if (SPY_BAEKHO.indexOf(dayGz) >= 0) push(spySinHit("백호대살", "일주", c.day.branch, { by: dayGz }));
  if (SPY_GORAN.indexOf(dayGz) >= 0) push(spySinHit("고란살", "일주", c.day.branch, { by: dayGz + " (정격)" }));
  else if (SPY_GORAN_WIDE.indexOf(dayGz) >= 0) push(spySinHit("고란살", "일주", c.day.branch, { by: dayGz + " (광의)" }));

  /* 6) 현침 — 천간 甲辛壬 · 지지 卯午未 */
  if (HYEONCHIM_S.indexOf(ds) >= 0) push(spySinHit("현침살", "일간", null, { by: "일간 " + STEMS[ds] }));
  natal.forEach(function (n) {
    if (HYEONCHIM_B.indexOf(n.b) >= 0) push(spySinHit("현침살", n.pos, n.b, { by: "지지 " + BRANCHES[n.b] }));
  });

  /* 7) 귀문·원진 — 지지 '짝'마다 한 번만 (년지·월지·일지·시지 중 두 자리) */
  var nl = natal;
  for (var i1 = 0; i1 < nl.length; i1++) {
    for (var i2 = i1 + 1; i2 < nl.length; i2++) {
      var pairTxt = nl[i1].pos + " " + BRANCHES[nl[i1].b] + " ↔ " + nl[i2].pos + " " + BRANCHES[nl[i2].b];
      if (PAIR(SPY_GWIMUN, nl[i1].b, nl[i2].b)) {
        push(spySinHit("귀문관살", nl[i2].pos, nl[i2].b, { by: pairTxt, pair: pairTxt }));
      }
      if (PAIR(SPY_WONJIN, nl[i1].b, nl[i2].b)) {
        push(spySinHit("원진살", nl[i2].pos, nl[i2].b, { by: pairTxt, pair: pairTxt }));
      }
    }
  }

  /* 8) 고신·과숙 — 년지 방합 */
  natal.forEach(function (n) {
    if (n.pos === "년지") return;
    if (n.b === SPY_GOSIN[c.year.branch]) push(spySinHit("고신살", n.pos, n.b, { by: "년지 " + BRANCHES[c.year.branch] }));
    if (n.b === SPY_GWASUK[c.year.branch]) push(spySinHit("과숙살", n.pos, n.b, { by: "년지 " + BRANCHES[c.year.branch] }));
  });

  /* 9) 급각 — 월지 계절 */
  natal.forEach(function (n) {
    if (n.pos === "월지") return;
    if (SPY_GEUPGAK[mb].indexOf(n.b) >= 0) push(spySinHit("급각살", n.pos, n.b, { by: "월지 " + BRANCHES[mb] }));
  });

  /* 10) 단교관 — 월지 → 일지·시지 */
  natal.forEach(function (n) {
    if (n.pos !== "일지" && n.pos !== "시지") return;
    if (n.b === SPY_DANGYO[mb]) push(spySinHit("단교관살", n.pos, n.b, { by: "월지 " + BRANCHES[mb] + " → " + BRANCHES[n.b] }));
  });

  /* 11) 공망 — 일주·년주 순공망 + 오행공망 */
  var gm = c.gongmang;
  var gongmang = { day: { xun: gm.dayXun, branches: gm.day.map(function (b) { return BRANCHES[b]; }), hits: [] },
    year: { xun: gm.yearXun, branches: gm.year.map(function (b) { return BRANCHES[b]; }), hits: [] } };
  natal.forEach(function (n) {
    if (gm.day.indexOf(n.b) >= 0) {
      gongmang.day.hits.push(n.pos + " " + BRANCHES[n.b]);
      push(spySinHit("공망", n.pos, n.b, { by: "일주 순공망 " + gm.dayXun, gongType: "일주 공망" }));
    }
    if (gm.year.indexOf(n.b) >= 0 && gm.day.indexOf(n.b) < 0) {
      gongmang.year.hits.push(n.pos + " " + BRANCHES[n.b]);
      push(spySinHit("공망", n.pos, n.b, { by: "년주 순공망 " + gm.yearXun, gongType: "년주 공망" }));
    }
  });
  /* 오행공망 — 공망 지지의 오행이 용신·희신이면 그 기운이 비어 아쉽고, 기신이면 비어 다행 */
  var ohaeng = [];
  gm.day.forEach(function (b) {
    var el = BRANCH_EL[b];
    var role = (el === c.yong.yong) ? "용신" : (el === c.yong.hui) ? "희신" : (el === c.yong.gi) ? "기신" : (el === c.yong.gu) ? "구신" : "한신";
    ohaeng.push({
      branch: BRANCHES[b], el: el, elKo: EL_KO[el], role: role,
      read: role === "용신" || role === "희신"
        ? EL_HANJA[el] + "(" + EL_KO[el] + ") 기운이 공망 — 채우려는 기운이 비어 있어 대운·세운으로 들어올 때 실속이 생긴다. 비어 있다고 다 나쁜 것이 아니라, 그 자리를 억지로 밀어붙이면 힘이 새는 결이다."
        : role === "기신" || role === "구신"
          ? EL_HANJA[el] + "(" + EL_KO[el] + ") 기운이 공망 — 나를 누르던 기운이 비어 오히려 숨통이 트인다. 다만 그 기운에 기대어 하던 일은 오래가지 않는다."
          : EL_HANJA[el] + "(" + EL_KO[el] + ") 기운이 공망 — 크게 해도 되고 안 해도 되는 자리라, 집착하지 않는 편이 낫다."
    });
  });
  gongmang.ohaeng = { list: ohaeng, summary: ohaeng.length ? ohaeng.map(function (x) { return x.elKo + " 공망(" + x.role + ")"; }).join(" · ") : "공망된 오행 없음" };

  /* 12) 삼재 — 년지 삼합 기준, 올해(2026) 위치 */
  var sj = SPY_SAMJAE[c.year.branch] || [];
  var phaseNames = ["들삼재", "눌삼재", "날삼재"];
  var thisYear = 2026;
  var ybThis = mod(thisYear - 4, 12);
  var sjNow = sj.indexOf(ybThis);
  /* 세운 지지가 삼재 지지에 들면 그 해가 삼재. 3년 중 몇 번째인지로 들/눌/날을 가른다 */
  var samjae = {
    branches: sj.map(function (b) { return BRANCHES[b]; }),
    brIdx: sj,
    current: sjNow >= 0 ? { year: thisYear, phase: phaseNames[sjNow], phaseIdx: sjNow + 1, gz: STEMS[mod(thisYear - 4, 10)] + BRANCHES[ybThis] } : null,
    years: []
  };
  for (var yy = 2024; yy <= 2040; yy++) {
    var b = mod(yy - 4, 12), k = sj.indexOf(b);
    if (k >= 0) samjae.years.push({ year: yy, gz: STEMS[mod(yy - 4, 10)] + BRANCHES[b], phase: phaseNames[k] });
  }
  if (samjae.current) {
    push({
      name: "삼재", hanja: "三災", cat: "삼재", grade: "흉", basis: "년지 " + BRANCHES[c.year.branch] + " 삼합 기준",
      pos: "세운", posKo: thisYear + "년 세운", char: BRANCHES[ybThis], branch: ybThis,
      keys: SPY_SIN_DB.삼재.key.slice(),
      good: SPY_SIN_DB.삼재.good,
      bad: SPY_SIN_DB.삼재.bad,
      story: "올해는 삼재의 " + samjae.current.phase + " — 3년 고비의 " + samjae.current.phaseIdx + "번째 해다."
    });
  }

  /* ---------- 정리 ---------- */
  var byPos = { "년지": [], "월지": [], "일지": [], "시지": [], "년간": [], "월간": [], "시간": [], "일간": [], "일주": [], "세운": [] };
  list.forEach(function (h) { if (!byPos[h.pos]) byPos[h.pos] = []; byPos[h.pos].push(h.name); });
  var counts = { 길: 0, 흉: 0, 중립: 0 };
  list.forEach(function (h) { counts[h.grade] = (counts[h.grade] || 0) + 1; });
  var good = list.filter(function (h) { return h.grade === "길"; });
  var bad = list.filter(function (h) { return h.grade === "흉"; });

  return {
    list: list,
    byPos: byPos,
    counts: counts,
    good: good, bad: bad,
    twelve: { year: twelve.year, day: twelve.day },
    gongmang: gongmang,
    samjae: samjae,
    fingerprint: spySinFingerprint(good, bad, list)
  };
}

/* 신살 지문 — 한 줄 요약 + 세 갈래 해석 */
function spySinFingerprint(good, bad, list) {
  var g = {}, b = {};
  good.forEach(function (x) { g[x.name] = 1; });
  bad.forEach(function (x) { b[x.name] = 1; });
  var gK = Object.keys(g), bK = Object.keys(b);
  var line = [];
  line.push(gK.length ? "길신은 " + gK.slice(0, 5).join("·") + (gK.length > 5 ? " 외 " + (gK.length - 5) + "종" : "") : "뚜렷한 길신이 적다");
  line.push(bK.length ? "흉살은 " + bK.slice(0, 5).join("·") + (bK.length > 5 ? " 외 " + (bK.length - 5) + "종" : "") : "흉살이 거의 없다");
  return line.join(", ") + " — " + (good.length >= bad.length
    ? "막힐 때 받쳐 주는 힘이 흉살보다 많아, 크게 무너지기보다 사람을 통해 풀리는 결이다."
    : "누르는 힘이 받쳐 주는 힘보다 많아, 미리 피하고 비켜 가는 지혜가 값이 된다.");
}

/* =====================================================================
   B. 12신살 × 육친 — 대운·세운·월운의 지지에 얹힌 12신살이 어느 육친
   (십신 5대 그룹) 자리에 걸렸는지로 현실 사건을 가른다.
   ---------------------------------------------------------------------
   · 12신살 12종 × 육친 5그룹 = 60조합. 성별은 육친의 이름을 가른다
     (남: 재성=배우자 · 여: 관성=배우자).
   · 기준은 일지(日支)를 먼저 보고, 년지(年支) 기준이 다르면 함께 적는다.
   · 단독 사용: SpySaju.sinsal12Of(branch, baseBranch, tenGod, gender)
   ===================================================================== */

/* ---------- B-1. 십신 → 육친 5그룹 ---------- */
var SPY_TG_FAM = {
  "비견": "비겁", "겁재": "비겁", "식신": "식상", "상관": "식상",
  "정재": "재성", "편재": "재성", "정관": "관성", "편관": "관성",
  "정인": "인성", "편인": "인성"
};
var SPY_FAM_ORDER = ["비겁", "식상", "재성", "관성", "인성"];

/* ---------- B-2. 12신살 이름 — 표시용(짧은 이름)과 12신살 표의 정식 이름 ---------- */
/* SPY_S12 의 순서(겁·재·천·지·도화·월·망신·장성·반안·역마·육해·화개)와 1:1 */
var SPY_SIB_SHORT = ["겁살", "재살", "천살", "지살", "도화", "월살", "망신", "장성", "반안", "역마", "육해", "화개"];
/* 이름 → 12신살 index (정식 이름·짧은 이름·'년살'·'도화' 같은 이칭을 모두 받는다) */
var SPY_SIB_IDX = (function () {
  var m = {};
  SPY_SIB_SHORT.forEach(function (s, i) {
    m[s] = i;
    m[s + "살"] = i;
    m[S12_NAMES[i]] = i;
  });
  m["년살"] = 4;
  m["도화살"] = 4;
  m["망신살"] = 6;
  m["장성살"] = 7;
  m["반안살"] = 8;
  m["역마살"] = 9;
  m["육해살"] = 10;
  m["화개살"] = 11;
  return m;
})();

/* ---------- B-3. 12신살 × 육친 60조합 — 현실 사건 번역 ---------- */
var SPY_SIB_FAM = {
    '겁살': {
      '비겁': '동료·형제·지인과 돈이나 몫을 두고 다투고, 내 것을 남이 먼저 채 가는 일이 생긴다',
      '식상': '내 말과 재주가 남의 것으로 새어 나가고, 후배·자녀 일로 애쓴 값이 남에게 돌아간다',
      '재성': '예상 밖 지출과 미수금으로 돈이 새고, 거래처나 배우자 쪽에서 손실이 먼저 온다',
      '관성': '직장에서 공을 세워도 평가가 남에게 가고, 윗사람 변수로 내 자리가 흔들린다',
      '인성': '서류·계약의 헛점으로 손해를 보고, 집·보증금처럼 붙들어 둔 것이 줄어든다'
    },
    '재살': {
      '비겁': '동료·형제와의 일로 발목이 묶이고, 사람 문제가 서류로 번진다',
      '식상': '말실수나 계약 문구 하나가 문제로 묶여, 후배·자녀 일로 절차를 밟게 된다',
      '재성': '돈이 묶이거나 보증·대출·정산 문제로 꼼짝 못하는 일이 생긴다',
      '관성': '직장·관청 일로 다툼이나 시비가 붙고, 규정과 서류에 발이 잡힌다',
      '인성': '계약·등기·허가 서류로 시간이 묶이고, 집이나 문서 문제로 오래 매인다'
    },
    '천살': {
      '비겁': '형제·동료 사이에 내가 어찌할 수 없는 사정이 끼어들어 일이 틀어진다',
      '식상': '자녀·후배 일로 굴러온 변수를 받아들여야 하고, 내 뜻대로 되지 않는 일이 생긴다',
      '재성': '날씨·사고·제도 변화처럼 밖에서 온 일로 돈의 흐름이 꺾인다',
      '관성': '윗사람의 교체나 조직 개편처럼 내 권한 밖의 일로 자리가 바뀐다',
      '인성': '이사·학업·문서 절차에서 예정에 없던 변수를 만나 일정을 다시 짠다'
    },
    '지살': {
      '비겁': '동료·형제와 함께 새 판을 벌이거나, 같이 자리를 옮겨 터를 잡는다',
      '식상': '새 일을 벌여 이름을 걸고 나서고, 자녀·후배가 새 자리를 잡는다',
      '재성': '새 거래처·새 수입원을 열어 터를 잡고, 돈의 기반을 새로 깐다',
      '관성': '새 직장·새 직함으로 자리를 잡고, 조직 안에서 보금자리를 만든다',
      '인성': '새 집·새 공부·새 문서로 기반을 다지고, 살 곳을 새로 정한다'
    },
    '도화': {
      '비겁': '동료·지인 사이에서 눈에 띄어 인기가 붙고, 그만큼 시샘도 따라온다',
      '식상': '말과 재주로 사람을 끌어 강의·영업·방송 같은 자리에서 빛난다',
      '재성': '사람을 따라 돈이 붙고, 이성 문제로 지출이 늘어난다',
      '관성': '직장에서 얼굴이 알려져 승진·발령에 유리하고, 이성 인연도 붙는다',
      '인성': '모임·공부 자리에서 사람이 붙어 배움과 문서로 이어진다'
    },
    '월살': {
      '비겁': '동료·형제와의 일이 더디게 풀려 마음고생이 길어진다',
      '식상': '애써 한 말과 일이 쉽게 먹히지 않아 답답함이 오래간다',
      '재성': '돈이 들어오는 길이 막혀 애쓴 만큼 남지 않고 지출만 늘어난다',
      '관성': '직장 일이 제자리걸음이라 성과가 늦고, 윗사람 눈치를 오래 본다',
      '인성': '공부·서류가 진도가 나가지 않고, 집안 문제로 마음이 무겁다'
    },
    '망신': {
      '비겁': '동료·지인 사이에서 말이 커져 체면이 상하고, 사사건건 회자된다',
      '식상': '말실수·글 한 줄이 크게 드러나 이름이 오르내린다',
      '재성': '돈 문제가 밖으로 새어 나가 체면을 잃거나, 지출 내역이 드러난다',
      '관성': '직장에서 실수 하나가 크게 알려져 평가가 흔들린다',
      '인성': '서류·계약의 실수가 드러나 체면을 상하고, 집안 일이 밖에 알려진다'
    },
    '장성': {
      '비겁': '동료들 앞에서 내가 앞장서 판을 끌고 가는 자리를 맡는다',
      '식상': '말과 재주로 사람을 끌고 다니며 새 일의 주인이 된다',
      '재성': '돈을 쥐고 판단하는 자리에 서서, 거래와 계약을 내 손으로 끈다',
      '관성': '승진·발령·책임자 자리로 주도권이 붙고, 조직에서 이름이 앞선다',
      '인성': '공부·자격·문서로 사람을 이끄는 자리에 서고, 집안의 결정권을 쥔다'
    },
    '반안': {
      '비겁': '동료와 손잡고 자리를 잡아, 한동안 흔들리지 않는 기반을 만든다',
      '식상': '하던 일이 자리를 잡아 이름이 안정되고, 자녀·후배도 제자리를 찾는다',
      '재성': '집·차·계약처럼 값나가는 것을 장만해 생활 기반이 단단해진다',
      '관성': '직장에서 자리가 안착해 승진·보직이 굳고, 책임이 안정된다',
      '인성': '집을 사거나 이사해 뿌리를 내리고, 문서·자격이 자리를 잡는다'
    },
    '역마': {
      '비겁': '동료·형제와 함께 오가거나 같이 자리를 옮겨 발이 바쁘다',
      '식상': '말과 재주를 싣고 다니며 강의·영업·출장으로 오간다',
      '재성': '돈과 거래처를 따라 발이 바빠지고, 배우자·아버지 쪽 이동이 생긴다',
      '관성': '직장·부서 이동과 발령, 이직 면접으로 자리를 옮긴다',
      '인성': '집·계약·문서를 안고 옮기며, 이사·학업으로 거처가 바뀐다'
    },
    '육해': {
      '비겁': '형제·동료와 말이 어긋나 서먹해지고, 약속이 자꾸 틀어진다',
      '식상': '후배·자녀와 말이 안 통해 답답하고, 표현이 오해로 번진다',
      '재성': '배우자·거래처와 돈 이야기로 서먹해지고, 정산에서 엇박자가 난다',
      '관성': '직장에서 윗사람과 호흡이 안 맞아 일이 두 번 꺾인다',
      '인성': '집안 어른·형제와 서운함이 쌓이고, 문서 확인에서 말이 샌다'
    },
    '화개': {
      '비겁': '사람들 사이에 있어도 혼자인 때가 많아, 동료와 거리를 두고 제 안을 살핀다',
      '식상': '글·그림·말에 재주가 살아나 혼자 파고들어 결과를 남긴다',
      '재성': '돈보다 뜻을 좇아 혼자 정리하는 시간이 길어지고, 배우자와 조용한 시간이 필요하다',
      '관성': '직장 일에서 물러나 정리하고, 홀로 책임을 지고 공부하듯 파고든다',
      '인성': '공부·자격·명상으로 안을 채우고, 고요한 곳에서 답을 얻는다'
    }
  };

var SPY_SIB_PLAIN = {
    '겁살': '예기치 못한 손실과 경쟁으로 내 몫이 줄어드는 결',
    '재살': '관재·수옥처럼 몸과 일이 묶이고 막히는 결',
    '천살': '내 힘 밖의 변수가 끼어들어 판이 흔들리는 결',
    '지살': '새 터전을 잡고 자리를 새로 까는 결',
    '도화': '사람의 눈길과 인연이 붙는 결',
    '월살': '일이 더디고 고초가 길어지는 결',
    '망신': '구설과 체면 실수가 따르는 결',
    '장성': '주도권과 승진, 책임자 자리가 붙는 결',
    '반안': '자리가 안착하고 살림이 단단해지는 결',
    '역마': '이동·출장·변동으로 발이 바빠지는 결',
    '육해': '가까운 사이에서 엇박자가 나는 결',
    '화개': '예술·공부·고독·회복으로 안을 채우는 결'
  };

/* ---------- B-4. 계산 도우미 ---------- */
/* 지지 입력 — index(0~11) · 한자('子') · 한글('자') 모두 받는다 */
function spyBrIndex(x) {
  if (typeof x === "number") {
    var n = Math.floor(x);
    return (n >= 0 && n < 12) ? n : null;
  }
  var s = String(x === undefined || x === null ? "" : x).trim();
  if (!s) return null;
  var i = BRANCHES.indexOf(s);
  if (i >= 0) return i;
  i = BRANCH_KO.indexOf(s);
  return i >= 0 ? i : null;
}
/* 12신살 이름 → index (-1 이면 모르는 이름) */
function spySibIdxOfName(name) {
  var s = String(name === undefined || name === null ? "" : name).trim();
  if (!s) return -1;
  var i = SPY_SIB_IDX[s];
  return (i === undefined) ? -1 : i;
}
/* 지지 + 기준 지지 → 12신살 index (겁살이 앉는 지지에서 12칸을 센다) */
function spySib12Idx(branch, baseBranch) {
  var b = spyBrIndex(branch), base = spyBrIndex(baseBranch);
  if (b === null || base === null) return null;
  return mod(b - mod(SAMHAP_LS[base] - 3, 12), 12);
}
/* 지지 + 기준 지지 → 12신살 정식 이름 ('도화살') */
function spySib12Name(branch, baseBranch) {
  var i = spySib12Idx(branch, baseBranch);
  return (i === null) ? "" : S12_NAMES[i];
}
/* 십신 → 육친 그룹 */
function spyFamOf(tenGod) { return SPY_TG_FAM[String(tenGod || "").trim()] || ""; }
/* 육친 이름 — 성별에 따라 배우자·자녀 자리가 달라진다 */
function spyFamLabel(fam, gender) {
  if (fam === "비겁") return "비겁(동료·형제·경쟁)";
  if (fam === "식상") return "식상(표현·후배·자녀)";
  if (fam === "재성") return gender === "여" ? "재성(돈·거래·아버지)" : "재성(돈·거래·배우자·아버지)";
  if (fam === "관성") return gender === "여" ? "관성(직장·직함·배우자)" : "관성(직장·직함·자녀·규제)";
  if (fam === "인성") return "인성(문서·공부·집·어머니)";
  return fam || "";
}
/* 12신살 × 육친 한 문장 — 조합이 없으면 그 신살의 결만 돌려준다 */
function spySinsal12Text(name, tenGod, gender) {
  var i = spySibIdxOfName(name);
  if (i < 0) return "";
  var short = SPY_SIB_SHORT[i];
  var tg = String(tenGod || "").trim(), fam = spyFamOf(tg), g = (gender === "여") ? "여" : "남";
  var tbl = SPY_SIB_FAM[short] || {};
  if (fam && tbl[fam]) return tbl[fam];
  return SPY_SIB_PLAIN[short] || "";
}
/* 12신살 하나 × 십신 하나 — 단독 호출용. 잘못된 입력이면 null */
function spySinsal12Of(branch, baseBranch, tenGod, gender) {
  var b = spyBrIndex(branch), base = spyBrIndex(baseBranch);
  if (b === null || base === null) return null;
  var idx = spySib12Idx(b, base);
  var d = SPY_S12[idx], short = SPY_SIB_SHORT[idx];
  var tg = String(tenGod || "").trim(), fam = spyFamOf(tg);
  var g = (gender === "여") ? "여" : "남";
  var text = spySinsal12Text(short, tg, g);
  return {
    name: short, full: d.n, hanja: d.h, idx: idx,
    grade: d.grade, keys: d.key.slice(), good: d.good, bad: d.bad,
    branch: BRANCHES[b], branchIdx: b, base: BRANCHES[base], baseIdx: base,
    tenGod: tg, fam: fam, famKo: fam ? spyFamLabel(fam, g) : "", gender: g,
    text: text, plain: SPY_SIB_PLAIN[short] || "",
    oneLine: short + " × " + (fam || "육친 없음") + " — " + text
  };
}
/* 한 해·한 달의 지지 → 일지 기준·년지 기준 12신살 + 육친 결합 */
function spySinsal12For(branch, chart, tenGod, gender) {
  var b = spyBrIndex(branch);
  if (b === null || !chart || !chart.day || !chart.year) return null;
  var g = (gender === "여") ? "여" : (gender === "남" ? "남" : (chart.gender === "여" ? "여" : "남"));
  var dayBase = chart.day.branch, yearBase = chart.year.branch;
  var day = spySinsal12Of(b, dayBase, tenGod, g);
  var year = spySinsal12Of(b, yearBase, tenGod, g);
  if (!day && !year) return null;
  var main = day || year;
  var alt = (day && year && year.name !== day.name) ? year.name : "";
  return {
    name: main.name, alt: alt, full: main.full, hanja: main.hanja, idx: main.idx,
    tenGod: main.tenGod, fam: main.fam, famKo: main.famKo, gender: g,
    text: main.text, plain: main.plain,
    grade: main.grade, keys: main.keys, good: main.good, bad: main.bad,
    branch: BRANCHES[b], branchIdx: b,
    dayBase: BRANCHES[dayBase], yearBase: BRANCHES[yearBase],
    day: day, year: year,
    line: "일지 " + BRANCHES[dayBase] + " 기준 12신살 " + main.name +
      (alt ? "(년지 " + BRANCHES[yearBase] + " 기준 " + alt + ")" : "") +
      (main.tenGod ? " · 육친 " + main.tenGod + "(" + main.famKo + ")" : "") +
      (main.text ? " → " + main.text : "")
  };
}

/* =====================================================================
   B. 60갑자 일주 물상(物象) — 정밀 이미지 · 성정 · 강점 · 그림자
   ---------------------------------------------------------------------
   일주는 '나'와 '내 몸·배우자 자리'가 겹치는 기둥이라, 성격과 생활 방식이
   가장 직접 드러나는 자리다. 여기서는 일간(천간)의 자연물과 일지(지지)의
   계절·지형을 겹쳐 한 장면으로 읽고, 그 장면이 사람의 행동으로 어떻게
   나타나는지를 적었다.
   ===================================================================== */
var SPY_ILJU = {
  "甲子": {
    img: "물 위에 뜬 큰 나무 — 뿌리는 물을 타고 강을 건너는 돛대",
    persona: "생각이 깊고 물 흐르듯 유연하다. 말보다 판단이 앞서고, 큰 그림을 먼저 그린 뒤 움직인다.",
    strength: "지혜와 적응력. 처음 보는 판에서도 물길을 찾아낸다.",
    shadow: "생각이 많아 결정이 늦다. 물에 뜬 배처럼 뿌리가 얕아 보일 때가 있다.",
    key: ["지혜", "유연", "큰 그림"]
  },
  "乙丑": {
    img: "얼어붙은 논바닥에 뿌리 내린 새싹 — 겨울 흙 속에서 때를 기다리는 풀",
    persona: "겉은 부드럽고 속은 단단하다. 서두르지 않고 조건이 맞을 때까지 견딘다.",
    strength: "인내와 실무 감각. 남이 싫어하는 반복과 정리를 오래 해낸다.",
    shadow: "속마음을 잘 드러내지 않아 답답해 보인다. 참다가 한 번에 터진다.",
    key: ["인내", "실무", "때를 기다림"]
  },
  "丙寅": {
    img: "봄 숲 위로 솟는 아침 해 — 나무 끝을 붉게 물들이는 첫 빛",
    persona: "밝고 진취적이다. 앞에 있는 사람에게 먼저 말을 걸고 분위기를 끌어올린다.",
    strength: "추진력과 존재감. 사람을 모아 판을 여는 힘이 있다.",
    shadow: "속도를 못 견뎌 주변이 따라오지 못하면 혼자 앞서간다. 말이 앞서 실속을 놓친다.",
    key: ["추진", "열정", "존재감"]
  },
  "丁卯": {
    img: "봄밤의 등불 — 어린 풀잎 곁에서 조용히 타오르는 작은 불",
    persona: "섬세하고 정서적이다. 분위기를 읽는 감각이 좋고 사람 마음을 따뜻하게 데운다.",
    strength: "감성과 집중. 한 사람, 한 가지 일에 깊이 몰입한다.",
    shadow: "감정 기복이 있다. 상처를 오래 기억하고 혼자 앓는다.",
    key: ["섬세", "감성", "몰입"]
  },
  "戊辰": {
    img: "물을 머금은 큰 산 — 기슭에 둑을 이루어 강을 막아선 제방",
    persona: "든든하고 묵직하다. 말수는 적어도 맡은 자리를 끝까지 지킨다.",
    strength: "포용력과 신뢰. 큰 조직에서 중간을 단단히 받친다.",
    shadow: "고집이 세고 변화를 싫어한다. 속을 보여주지 않아 무뚝뚝해 보인다.",
    key: ["신뢰", "포용", "고집"]
  },
  "己巳": {
    img: "여름 들판의 기름진 흙 — 볕을 머금어 데워진 밭",
    persona: "현실감각이 밝고 실속을 챙긴다. 사람을 챙기고 뒷정리를 잘한다.",
    strength: "실무와 조율. 돈과 사람을 함께 굴리는 감각이 있다.",
    shadow: "손해를 보기 싫어 계산이 앞선다. 속이 뜨거워 화가 나면 오래 간다.",
    key: ["실속", "조율", "현실감"]
  },
  "庚午": {
    img: "뜨거운 불에 벼려진 칼 — 달구어진 쇠가 날을 세우는 순간",
    persona: "직선적이고 결단이 빠르다. 옳고 그름을 분명히 하고 돌려 말하지 않는다.",
    strength: "결단과 실행. 어려운 결정을 미루지 않고 끊는다.",
    shadow: "말이 날카로워 사람을 벤다. 급하게 끊고 나중에 후회한다.",
    key: ["결단", "직선", "실행"]
  },
  "辛未": {
    img: "더운 흙 속에 박힌 보석 — 흙을 털어야 빛이 나는 구슬",
    persona: "품위를 지키고 세련된 취향이 있다. 겉으로 드러내기보다 완성도를 높인다.",
    strength: "정밀함과 미적 감각. 세공하듯 일을 다듬는다.",
    shadow: "자존심이 세고 서운함을 오래 품는다. 인정받지 못하면 쉽게 지친다.",
    key: ["품위", "정밀", "자존"]
  },
  "壬申": {
    img: "바위 사이로 쏟아지는 큰 물 — 폭포 아래 깊은 못",
    persona: "머리가 빠르고 상황 판단이 정확하다. 물이 바위를 돌아가듯 우회로를 찾는다.",
    strength: "지략과 추진. 막힌 곳에서 새 길을 낸다.",
    shadow: "계산이 빠른 만큼 사람을 도구로 볼 수 있다. 쉬지 않아 몸이 먼저 지친다.",
    key: ["지략", "추진", "우회"]
  },
  "癸酉": {
    img: "가을 새벽, 서리 맺힌 칼날 — 이슬이 얇게 엉긴 날카로운 쇠",
    persona: "예민하고 정확하다. 디테일을 놓치지 않고 말과 글을 다듬는다.",
    strength: "정밀함과 통찰. 남이 못 보는 결함을 먼저 잡아낸다.",
    shadow: "예민함이 지나쳐 잔병이 잦고, 말이 차가워진다.",
    key: ["정밀", "통찰", "예민"]
  },
  "甲戌": {
    img: "가을 언덕 위의 고목 — 낙엽 진 산마루에 서 있는 큰 나무",
    persona: "중후하고 원칙이 있다. 늦게 피지만 한 번 뿌리내리면 쉽게 흔들리지 않는다.",
    strength: "원칙과 지구력. 오래 해서 이름을 만든다.",
    shadow: "융통성이 부족해 때를 놓친다. 고집이 사람을 멀어지게 한다.",
    key: ["원칙", "지구력", "중후"]
  },
  "乙亥": {
    img: "물가의 갈대 — 겨울 강에 뿌리 내린 채 바람을 견디는 풀",
    persona: "부드럽고 인내심이 강하다. 어떤 자리에 놓여도 자기 방식으로 적응한다.",
    strength: "적응과 생명력. 척박한 곳에서도 자란다.",
    shadow: "속으로만 참다가 방향을 잃는다. 결정을 미루는 사이 기회가 지나간다.",
    key: ["적응", "인내", "생명력"]
  },
  "丙子": {
    img: "물 위에 뜬 아침 해 — 겨울 강 위로 솟는 붉은 태양",
    persona: "명랑하고 활동적이다. 어두운 자리에서도 밝은 쪽으로 분위기를 돌린다.",
    strength: "활력과 친화. 사람을 끌어당기는 밝음이 있다.",
    shadow: "감정의 낙차가 크고 지출이 세다. 밤의 태양처럼 들뜨다 쉽게 지친다.",
    key: ["명랑", "활력", "기복"]
  },
  "丁丑": {
    img: "눈 속의 등불 — 얼음 밑에서 피어오르는 온기",
    persona: "조용하고 따뜻하다. 힘든 자리에서도 남에게 온기를 먼저 준다.",
    strength: "인내와 헌신. 어려운 시기를 조용히 버텨 낸다.",
    shadow: "자기 몫을 챙기지 못해 손해를 본다. 속앓이를 밖으로 내지 않는다.",
    key: ["온기", "인내", "헌신"]
  },
  "戊寅": {
    img: "봄 산의 흙 언덕 — 새순을 품은 채 솟아오른 자리",
    persona: "포부가 크고 성실하다. 큰일을 향해 묵묵히 쌓아 올린다.",
    strength: "기획과 실행의 균형. 산을 쌓듯 단계를 밟는다.",
    shadow: "욕심이 앞서 무리하게 벌이고, 속이 답답하면 크게 화를 낸다.",
    key: ["포부", "성실", "축조"]
  },
  "己卯": {
    img: "봄 밭두렁의 부드러운 흙 — 새순이 가장 먼저 돋는 자리",
    persona: "부드럽고 성실하다. 사람을 편하게 만들고 실무를 야무지게 챙긴다.",
    strength: "친화력과 실무. 조직의 살림을 맡으면 빈틈이 없다.",
    shadow: "우유부단해 결정을 남에게 미룬다. 속으로 삭이다 몸이 상한다.",
    key: ["친화", "실무", "성실"]
  },
  "庚辰": {
    img: "물속에 잠긴 칼 — 용이 깃든 못 바닥의 쇠",
    persona: "겉은 조용한데 속에 큰 힘을 감추고 있다. 때가 오면 한 번에 드러낸다.",
    strength: "잠재력과 결단. 오래 준비해 한 번에 승부를 건다.",
    shadow: "속을 감춰 사람이 부담스러워한다. 한 번 결심하면 물러서지 않는다.",
    key: ["잠재", "결단", "은밀"]
  },
  "辛巳": {
    img: "여름 햇빛 아래 빛나는 보석 — 불에 단련되어 광이 오른 옥",
    persona: "세련되고 예민하다. 자기 기준이 높아 대충 넘기지 않는다.",
    strength: "미적 감각과 완성도. 작은 것도 제대로 만든다.",
    shadow: "까다로워 사람을 피곤하게 한다. 완벽을 기다리다 때를 놓친다.",
    key: ["세련", "완성도", "까다로움"]
  },
  "壬午": {
    img: "끓어오르는 물기둥 — 더운 하늘 아래 솟구치는 물",
    persona: "열정적이고 말이 힘 있다. 판을 뜨겁게 달구는 추진력이 있다.",
    strength: "기세와 설득. 사람을 움직이는 말을 한다.",
    shadow: "기복이 크고 쉽게 흥분한다. 세게 밀다가 물러설 줄 모른다.",
    key: ["열정", "설득", "기복"]
  },
  "癸未": {
    img: "마르는 샘 — 더운 땅 밑으로 조용히 스며드는 물",
    persona: "조용하고 섬세하다. 겉으로 드러나지 않게 오래 돕고 챙긴다.",
    strength: "섬세함과 지구력. 보이지 않는 곳에서 일을 완성한다.",
    shadow: "기운이 마르면 의욕이 급히 떨어진다. 표현하지 않아 공을 빼앗긴다.",
    key: ["섬세", "지구력", "무명"]
  },
  "甲申": {
    img: "바위에 뿌리내린 소나무 — 절벽의 노송",
    persona: "강직하고 고집이 세다. 어려운 자리에서도 자기 자리를 지킨다.",
    strength: "원칙과 강인함. 압박 속에서도 흔들리지 않는다.",
    shadow: "융통성이 없어 부딪힌다. 옳아도 지는 싸움을 한다.",
    key: ["강직", "원칙", "고집"]
  },
  "乙酉": {
    img: "서리 내린 풀잎 — 가을 들의 국화",
    persona: "섬세하고 날카롭다. 말과 글에 재주가 있고 분위기를 정확히 읽는다.",
    strength: "재주와 감각. 디테일과 표현에서 빛난다.",
    shadow: "신경이 예민해 쉽게 상하고, 말이 비수가 된다.",
    key: ["재주", "감각", "예민"]
  },
  "丙戌": {
    img: "산등성이에 지는 해 — 온 세상을 붉게 물들이는 저녁 노을",
    persona: "원숙하고 포용력이 있다. 나이 들수록 사람을 품는 그릇이 커진다.",
    strength: "포용과 신뢰. 큰 판에서 중심을 잡는다.",
    shadow: "체면을 중시해 손해를 감수한다. 기세가 빠지면 의욕이 급히 준다.",
    key: ["원숙", "포용", "체면"]
  },
  "丁亥": {
    img: "안개 낀 강의 등불 — 물 위에 떠 있는 등명",
    persona: "직관이 밝고 감성이 깊다. 말없이 분위기를 읽고 사람을 이해한다.",
    strength: "직관과 공감. 남의 사정을 먼저 헤아린다.",
    shadow: "생각이 많아 밤에 잠이 얕다. 현실보다 마음속 풍경에 오래 머문다.",
    key: ["직관", "공감", "감성"]
  },
  "戊子": {
    img: "물을 품은 산 — 기슭에 고인 저수지",
    persona: "유연한 포용력이 있다. 사람을 받아들이면서도 자기 중심을 잃지 않는다.",
    strength: "중심과 수용. 여러 사람을 함께 묶어 간다.",
    shadow: "속마음을 감춰 계산이 깊어 보인다. 물이 고이면 썩듯 답답해진다.",
    key: ["포용", "중심", "은근"]
  },
  "己丑": {
    img: "얼어붙은 논바닥 — 겨울 논의 단단한 흙",
    persona: "인내심이 강하고 쌓는 힘이 있다. 묵묵히 오래 일해 결실을 만든다.",
    strength: "축적과 인내. 어려운 시기를 견디는 힘이 있다.",
    shadow: "변화를 싫어하고 고집이 세다. 속을 보여주지 않아 오해를 산다.",
    key: ["인내", "축적", "고집"]
  },
  "庚寅": {
    img: "봄 숲의 도끼날 — 새 나무를 베어 길을 내는 쇠",
    persona: "개척정신이 강하고 추진력이 있다. 처음 가는 길을 두려워하지 않는다.",
    strength: "개척과 실행. 새 판을 여는 힘이 있다.",
    shadow: "베면서 나아가 주변을 잃는다. 급하게 밀어붙여 반발을 산다.",
    key: ["개척", "추진", "강단"]
  },
  "辛卯": {
    img: "새벽 풀잎의 서리 — 반짝이는 가위날",
    persona: "섬세하고 영리하다. 손끝이 야무지고 눈썰미가 좋다.",
    strength: "재주와 정밀. 섬세한 작업에서 값을 낸다.",
    shadow: "예민함이 지나쳐 말이 각지고, 서운함을 오래 기억한다.",
    key: ["섬세", "재주", "야무짐"]
  },
  "壬辰": {
    img: "용이 오르는 큰 물 — 폭포가 하늘로 치솟는 자리",
    persona: "규모가 크고 야심이 있다. 큰물처럼 사람과 자금을 모아 판을 키운다.",
    strength: "규모와 추진. 큰일을 크게 벌이는 힘이 있다.",
    shadow: "기복이 크고 한 번에 무너질 위험이 있다. 물이 넘치면 자기도 휩쓸린다.",
    key: ["규모", "야심", "기복"]
  },
  "癸巳": {
    img: "더운 땅에 내리는 여름비 — 마른 흙을 적시고 스며드는 물",
    persona: "지혜롭고 적응이 빠르다. 사람 사이를 부드럽게 잇는다.",
    strength: "지혜와 중재. 갈등을 물처럼 눅여 준다.",
    shadow: "속으로 계산이 많고, 비 오듯 감정이 몰려왔다가 급히 빠진다.",
    key: ["지혜", "중재", "적응"]
  },
  "甲午": {
    img: "불타는 숲의 큰 나무 — 여름 산을 가득 채운 초록",
    persona: "열정적이고 표현이 강하다. 자기 뜻을 숨기지 않고 밀고 나간다.",
    strength: "표현과 추진. 사람을 설득하는 힘이 있다.",
    shadow: "감정이 앞서 불을 지른다. 세게 나가다 몸을 상하게 한다.",
    key: ["열정", "표현", "추진"]
  },
  "乙未": {
    img: "더운 흙에 뿌리내린 덩굴 — 여름 끝까지 버티는 풀",
    persona: "끈기 있고 현실적이다. 환경에 맞춰 자기 자리를 넓혀 간다.",
    strength: "끈기와 적응. 오래 버티어 결실을 챙긴다.",
    shadow: "욕심을 밖으로 드러내지 않고 속으로 쌓아 둔다. 마르면 의욕이 급히 꺾인다.",
    key: ["끈기", "적응", "실속"]
  },
  "丙申": {
    img: "저녁 햇빛에 빛나는 칼 — 노을 진 하늘 아래 세워 둔 쇠",
    persona: "명석하고 결단이 빠르다. 상황을 정확히 읽고 필요한 말만 한다.",
    strength: "판단과 결단. 복잡한 문제를 정리한다.",
    shadow: "차갑게 보이고, 세게 끊어 관계를 잃는다.",
    key: ["명석", "판단", "결단"]
  },
  "丁酉": {
    img: "가을밤의 등불 — 촛불 앞에서 빛나는 은장식",
    persona: "정밀하고 품위를 중시한다. 조용히 완성도를 높인다.",
    strength: "정밀함과 심미안. 귀한 것을 알아보는 눈이 있다.",
    shadow: "예민하고 까다로워 사람이 피로해진다. 인정에 목말라 있다.",
    key: ["정밀", "품위", "심미"]
  },
  "戊戌": {
    img: "겹겹이 쌓인 언덕 — 돌로 쌓아 올린 산성",
    persona: "신념이 단단하고 책임을 진다. 한 번 세운 계획을 끝까지 민다.",
    strength: "책임과 지구력. 어려운 판을 버텨 낸다.",
    shadow: "고집이 돌처럼 굳어 사람을 밀어낸다. 변화 앞에서 오래 머뭇거린다.",
    key: ["책임", "지구력", "고집"]
  },
  "己亥": {
    img: "물을 머금은 논흙 — 비 온 뒤 진흙탕",
    persona: "유연하고 풍요롭다. 사람을 품고 실속을 챙기는 감각이 있다.",
    strength: "수용과 실무. 무엇이든 자기 밭으로 만들어 낸다.",
    shadow: "경계가 흐려 남의 일을 떠안는다. 흐리멍덩해 보일 때가 있다.",
    key: ["수용", "실무", "풍요"]
  },
  "庚子": {
    img: "못에 가라앉은 쇠 — 물속에 담근 칼",
    persona: "냉정하고 예리하다. 감정을 앞세우지 않고 이익과 손실로 판단한다.",
    strength: "분석과 결단. 냉정하게 계산해 손실을 끊는다.",
    shadow: "차가워 보이고 사람을 믿지 않는다. 물이 차가우면 혼자만 남는다.",
    key: ["냉정", "분석", "예리"]
  },
  "辛丑": {
    img: "겨울 창고의 보석 — 얼음 속에 갈무리된 옥",
    persona: "인내심이 강하고 품위를 지킨다. 때가 오기 전까지 조용히 감춘다.",
    strength: "축적과 완성도. 오래 준비해 귀한 것을 만든다.",
    shadow: "속을 감추고 계산이 많다. 기회를 기다리다 놓친다.",
    key: ["축적", "품위", "인내"]
  },
  "壬寅": {
    img: "얼음 풀린 봄 강물 — 얼음을 밀고 흘러나오는 큰 물",
    persona: "활력이 넘치고 진취적이다. 막힌 것을 뚫고 나아가는 힘이 있다.",
    strength: "돌파와 추진. 정체된 판을 흔든다.",
    shadow: "물이 넘치듯 앞뒤를 가리지 않는다. 새 일에 쉽게 질린다.",
    key: ["돌파", "활력", "진취"]
  },
  "癸卯": {
    img: "새싹에 내리는 봄비 — 조용히 스며들어 싹을 틔우는 물",
    persona: "부드럽고 성장 지향적이다. 사람을 키우고 돕는 데 보람을 느낀다.",
    strength: "양육과 설득. 조용히 사람을 자라게 한다.",
    shadow: "자기 주장이 약해 남에게 휘둘린다. 감정이 오르내린다.",
    key: ["양육", "성장", "부드러움"]
  },
  "甲辰": {
    img: "물을 머금은 큰 나무 — 용이 사는 못가의 나무",
    persona: "포부가 크고 저력이 있다. 겉은 온순하나 속에 큰 뜻을 품고 있다.",
    strength: "포부와 저력. 큰 판에서 오래 힘을 쓴다.",
    shadow: "때를 기다리다 늦어진다. 속을 감춰 믿기 어렵다는 말을 듣는다.",
    key: ["포부", "저력", "잠재"]
  },
  "乙巳": {
    img: "뜨거운 들판의 덩굴 — 여름 볕 아래 뻗어 가는 풀",
    persona: "재주가 많고 적응이 빠르다. 좁은 틈에서도 길을 찾아 뻗는다.",
    strength: "재주와 적응. 여러 일을 동시에 해낸다.",
    shadow: "끈기가 약해 중간에 방향을 바꾼다. 화가 나면 말이 급해진다.",
    key: ["재주", "적응", "기민"]
  },
  "丙午": {
    img: "하늘 한가운데의 불 — 한낮의 태양",
    persona: "정열적이고 강렬하다. 숨기지 않고 정면으로 부딪친다.",
    strength: "기세와 리더십. 사람을 압도하는 힘이 있다.",
    shadow: "세게 타오른 만큼 빨리 탄다. 감정이 폭발하면 되돌리기 어렵다.",
    key: ["정열", "강렬", "리더십"]
  },
  "丁未": {
    img: "더운 흙 속의 잔불 — 모닥불이 남긴 붉은 재",
    persona: "꾸준하고 온기가 있다. 화려하지 않지만 오래 곁을 지킨다.",
    strength: "지속과 온기. 어려운 사람을 오래 돕는다.",
    shadow: "속으로 삭이고 표현이 적어 공을 놓친다. 의욕이 가라앉으면 회복이 늦다.",
    key: ["지속", "온기", "꾸준함"]
  },
  "戊申": {
    img: "쇠를 품은 흙산 — 바위 사이에 광맥을 감춘 산",
    persona: "실속이 있고 강건하다. 말보다 결과로 증명한다.",
    strength: "실행과 강건함. 어려운 현장에서 버틴다.",
    shadow: "무뚝뚝하고 표현이 적다. 속을 닫으면 사람이 떠난다.",
    key: ["실속", "강건", "묵묵"]
  },
  "己酉": {
    img: "서리 내린 마른 땅 — 가을 논의 단단한 흙",
    persona: "정밀하고 결실을 중시한다. 마무리가 깔끔하고 잔머리를 쓰지 않는다.",
    strength: "정밀과 결실. 일을 끝까지 마무리한다.",
    shadow: "냉정해 보이고 융통성이 적다. 말이 짧아 오해를 산다.",
    key: ["정밀", "결실", "마무리"]
  },
  "庚戌": {
    img: "산 속에 갈무리된 쇠 — 무기 창고에 세워 둔 칼",
    persona: "결단이 있고 때를 안다. 평소엔 조용하나 필요할 때 정확히 벤다.",
    strength: "결단과 절제. 결정적인 순간에 강하다.",
    shadow: "속을 감추고 계산이 깊다. 한 번 등을 돌리면 끝까지 돌아서지 않는다.",
    key: ["결단", "절제", "은밀"]
  },
  "辛亥": {
    img: "얼음장 밑의 칼 — 겨울 못가에 놓인 서늘한 쇠",
    persona: "총명하고 냉정하다. 감정에 휩쓸리지 않고 이치로 판단한다.",
    strength: "분석과 통찰. 복잡한 것을 꿰뚫는다.",
    shadow: "차갑고 예민해 사람이 상처를 입는다. 혼자 있는 시간이 길어진다.",
    key: ["총명", "냉정", "통찰"]
  },
  "壬子": {
    img: "밤의 깊은 물 — 달빛도 닿지 않는 큰 바다",
    persona: "지혜롭고 그릇이 크다. 속을 다 보이지 않으나 사람을 품는다.",
    strength: "지혜와 포용. 큰물처럼 사람과 일을 담는다.",
    shadow: "속을 알 수 없어 무섭다는 말을 듣는다. 감정이 깊어 혼자 앓는다.",
    key: ["지혜", "포용", "깊이"]
  },
  "癸丑": {
    img: "겨울 땅속의 물 — 얼음 밑에서 흐르는 샘",
    persona: "조용하고 내면이 깊다. 겉으로 드러내지 않으면서 꾸준히 나아간다.",
    strength: "인내와 내면의 힘. 보이지 않게 오래 간다.",
    shadow: "표현이 없어 존재감이 흐려진다. 속으로만 쌓아 두다 굳는다.",
    key: ["내면", "인내", "조용"]
  },
  "甲寅": {
    img: "숲의 우두머리 — 봄 산을 이끄는 큰 나무",
    persona: "추진력이 있고 리더십이 있다. 앞에 서서 길을 열고 사람을 끌고 간다.",
    strength: "리더십과 추진. 판을 만들어 사람을 모은다.",
    shadow: "자기 길만 봐 주변을 밟는다. 세게 밀어 반발을 산다.",
    key: ["리더십", "추진", "개척"]
  },
  "乙卯": {
    img: "파릇한 들판 — 봄 풀이 가득한 너른 벌",
    persona: "부드럽고 친화력이 좋다. 사람과 잘 어울리고 판을 유연하게 만든다.",
    strength: "친화와 적응. 사람을 편하게 만든다.",
    shadow: "결정이 늦고 남에게 맞추다 자기 몫을 잃는다.",
    key: ["친화", "유연", "성장"]
  },
  "丙辰": {
    img: "물 위에 뜬 아침 햇살 — 용의 못에 내려앉은 빛",
    persona: "밝고 포부가 있다. 사람을 끌어 모으고 판을 키운다.",
    strength: "활력과 포부. 큰 그림을 사람들에게 설득한다.",
    shadow: "기세에 기대다 실속을 놓친다. 감정이 오르면 멈추지 못한다.",
    key: ["활력", "포부", "확장"]
  },
  "丁巳": {
    img: "뜨거운 불꽃 — 여름 화로에 가득한 불",
    persona: "열정적이고 예민하다. 직관이 빠르고 감정이 강하게 움직인다.",
    strength: "열정과 직관. 사람의 마음을 단숨에 움직인다.",
    shadow: "감정이 급해 말로 사람을 태운다. 지치면 회복이 늦다.",
    key: ["열정", "직관", "예민"]
  },
  "戊午": {
    img: "불을 품은 산 — 속이 뜨거운 화산",
    persona: "포부가 크고 기세가 세다. 겉은 든든한데 속은 뜨겁게 타오른다.",
    strength: "기세와 추진. 큰일을 밀어붙인다.",
    shadow: "속이 뜨거워 화를 참기 어렵다. 무리하면 몸이 먼저 무너진다.",
    key: ["포부", "기세", "열화"]
  },
  "己未": {
    img: "여름 끝의 마른 언덕 — 볕에 바랜 흙더미",
    persona: "실속을 챙기고 인내한다. 화려하지 않지만 결국 자기 몫을 만든다.",
    strength: "인내와 실무. 오래 버티어 결실을 챙긴다.",
    shadow: "고집이 세고 표현이 적다. 마르면 의욕이 급히 꺾인다.",
    key: ["실속", "인내", "결실"]
  },
  "庚申": {
    img: "두 자루의 쇠 — 마주 세워 벼려진 칼",
    persona: "결단이 빠르고 정밀하다. 옳고 그름이 분명하고 실행이 곧다.",
    strength: "결단과 실행. 복잡한 일을 끊어 정리한다.",
    shadow: "날이 서서 사람을 벤다. 세게 밀어 관계가 끊긴다.",
    key: ["결단", "정밀", "강단"]
  },
  "辛酉": {
    img: "서늘한 보석 — 가을 달빛에 빛나는 바늘",
    persona: "섬세하고 품위가 있다. 정확하고 깔끔한 것을 좋아한다.",
    strength: "정밀과 심미. 귀하고 정확한 일에 강하다.",
    shadow: "예민하고 까다로워 사람이 지친다. 인정에 목말라 있다.",
    key: ["정밀", "품위", "섬세"]
  },
  "壬戌": {
    img: "산 아래 고인 큰 물 — 가을 호수",
    persona: "지혜롭고 포용력이 있다. 깊이 생각하고 넓게 담는다.",
    strength: "지혜와 포용. 큰 판에서 사람을 담아낸다.",
    shadow: "속을 감춰 계산이 깊어 보인다. 때를 놓칠 만큼 신중하다.",
    key: ["지혜", "포용", "신중"]
  },
  "癸亥": {
    img: "깊고 넓은 물 — 겨울 바다",
    persona: "지혜롭고 유연하다. 흐름을 읽고 자기 길을 조용히 낸다.",
    strength: "유연과 통찰. 어떤 판에도 스며들어 길을 만든다.",
    shadow: "속을 알 수 없고 감정이 물밑에서 소용돌이친다. 결정을 미룬다.",
    key: ["유연", "통찰", "깊이"]
  }
};

/* 일주 물상 한 건 — 없으면 일간 오행의 일반 물상으로 대체한다 */
function spyIljuMul(dayStem, dayBranch) {
  var gz = STEMS[dayStem] + BRANCHES[dayBranch];
  var d = SPY_ILJU[gz];
  if (!d) {
    return { gz: gz, img: STEMS[dayStem] + " " + EL_KO[STEM_EL[dayStem]] + " 위에 " + BRANCHES[dayBranch] + " " + EL_KO[BRANCH_EL[dayBranch]] + "가 놓인 자리", persona: "", strength: "", shadow: "", key: [] };
  }
  return { gz: gz, img: d.img, persona: d.persona, strength: d.strength, shadow: d.shadow, key: d.key.slice() };
}

/* =====================================================================
   C. 물상(物象) 장면 엔진
   ---------------------------------------------------------------------
   ① 일간(10천간) × 월지(12지지 계절) = 120가지 자연 풍경
   ② 원국의 합·충·형·조후·신살을 그 풍경 위에 얹어 '한 장면'을 만든다
   ③ 잘 풀릴 때의 모습 vs 막힐 때의 모습, 그리고 개운(開運) 포인트
   ===================================================================== */

/* ---------- C-1. 월지 계절 ---------- */
var SPY_SEASON = {
  2: { name: "정월(寅月)", short: "초봄", sky: "얼음이 풀리고 찬 기운이 아직 남은 아침", temp: "凉" },
  3: { name: "2월(卯月)", short: "한봄", sky: "꽃이 피고 바람이 부드러운 낮", temp: "溫" },
  4: { name: "3월(辰月)", short: "늦봄", sky: "봄비를 머금은 흙에서 김이 오르는 날", temp: "溫" },
  5: { name: "4월(巳月)", short: "초여름", sky: "볕이 세지고 그늘이 귀해지는 날", temp: "熱" },
  6: { name: "5월(午月)", short: "한여름", sky: "뙤약볕이 땅을 달구는 한낮", temp: "熱" },
  7: { name: "6월(未月)", short: "늦여름", sky: "무더위와 장맛비가 번갈아 오는 날", temp: "熱" },
  8: { name: "7월(申月)", short: "초가을", sky: "서늘한 바람이 처음 불어오는 저녁", temp: "凉" },
  9: { name: "8월(酉月)", short: "한가을", sky: "서리가 내리고 하늘이 높은 아침", temp: "凉" },
  10: { name: "9월(戌月)", short: "늦가을", sky: "낙엽이 지고 공기가 바싹 마른 날", temp: "凉" },
  11: { name: "10월(亥月)", short: "초겨울", sky: "첫얼음이 잡히고 물이 차가워진 날", temp: "寒" },
  0: { name: "11월(子月)", short: "한겨울", sky: "긴 밤, 얼어붙은 땅과 검은 물", temp: "寒" },
  1: { name: "12월(丑月)", short: "늦겨울", sky: "얼음 밑에서 봄을 준비하는 땅", temp: "寒" }
};

/* ---------- C-2. 일간 × 월지 장면 (지지 순서 子丑寅卯辰巳午未申酉戌亥) ---------- */
var SPY_SCENE12 = [
  /* 0 甲 — 큰 나무(교목) */
  [
    "한겨울 못가의 큰 나무 — 물은 차갑고 가지엔 눈이 얹혔다. 뿌리는 살아 있으나 잎이 없어 겉은 앙상하다.",
    "얼음 밑 땅에 뿌리 내린 고목 — 겨울 끝, 물기는 있으나 볕이 없어 아직 움직이지 못한다.",
    "정월의 갑목 — 얼음 풀린 산기슭에서 첫 물을 올린다. 아직 찬 기운이 남아 새순이 더디다.",
    "한봄의 갑목 — 잎이 무성해지고 꽃이 올랐다. 기세가 한창이라 가지가 하늘로 뻗는다.",
    "늦봄의 갑목 — 봄비를 머금은 흙 위에서 뿌리가 깊게 내려간다. 초목이 산을 덮는다.",
    "초여름의 갑목 — 볕이 세져 잎은 짙고 그늘이 깊다. 물이 모자라면 끝잎부터 마른다.",
    "한여름의 갑목 — 뙤약볕 아래 잎이 축 처진다. 그늘을 만들면 사람이 모이고, 물이 없으면 타들어간다.",
    "늦여름의 갑목 — 흙이 마르고 잎끝이 바랜다. 뿌리를 지키는 것이 급하다.",
    "초가을의 갑목 — 서늘한 바람에 잎이 단단해지고 열매가 맺힌다.",
    "한가을의 갑목 — 서리 맞은 잎이 붉게 물들고, 목재로 결이 잡힌다.",
    "늦가을의 갑목 — 낙엽이 지고 줄기만 남았다. 베어 쓸 때가 왔다는 뜻이다.",
    "초겨울의 갑목 — 찬물을 머금고 겨울을 나는 준비에 들어간다. 겉은 조용하고 속은 단단하다."
  ],
  /* 1 乙 — 풀·덩굴 */
  [
    "한겨울 물가의 갈대 — 얼음 가장자리에서 마른 줄기로 바람을 견딘다.",
    "늦겨울 얼어붙은 논의 풀 — 뿌리만 살아 봄을 기다린다.",
    "정월의 을목 — 얼음 밑에서 새싹이 돋아 아주 작게 고개를 내민다.",
    "한봄의 을목 — 들판을 덮은 새 풀, 바람에 물결처럼 흔들린다.",
    "늦봄의 을목 — 봄비 머금은 흙에서 덩굴이 담을 타고 오른다.",
    "초여름의 을목 — 볕을 타고 덩굴이 빠르게 뻗어 나간다. 물만 있으면 어디든 붙는다.",
    "한여름의 을목 — 뙤약볕에 풀잎이 말라 바스락거린다. 그늘로 옮겨야 산다.",
    "늦여름의 을목 — 마른 흙에 뿌리를 박고도 끝까지 버티는 잡초의 끈기.",
    "초가을의 을목 — 서늘한 바람에 풀이 씨를 맺어 다음 해를 준비한다.",
    "한가을의 을목 — 서리 맞은 국화가 그 자리에서 핀다.",
    "늦가을의 을목 — 줄기는 마르고 씨앗만 남아 땅에 떨어진다.",
    "초겨울의 을목 — 찬 물가에서 마른 풀로 겨울을 난다. 뿌리는 죽지 않았다."
  ],
  /* 2 丙 — 태양 */
  [
    "한겨울 밤이 지난 자리의 태양 — 해는 짧고 빛은 약하지만 물 위에 길게 비친다.",
    "늦겨울의 태양 — 얼음 위에 낮게 걸려 겨우 표면을 녹인다.",
    "정월의 병화 — 봄 햇살이 처음으로 따뜻해져 얼음을 녹이기 시작한다.",
    "한봄의 병화 — 꽃 위에 내리쬐는 볕, 세상이 한꺼번에 밝아진다.",
    "늦봄의 병화 — 봄비 갠 뒤의 볕, 흙에서 김이 오른다.",
    "초여름의 병화 — 볕이 세져 땅이 달아오르고 그늘이 귀해진다.",
    "한여름 정오의 태양 — 하늘 한가운데서 타오른다. 물이 없으면 모두가 타들어간다.",
    "늦여름의 병화 — 무더위 속 흐린 볕, 장맛비 사이로 잠깐 비친다.",
    "초가을의 병화 — 각도가 낮아져 빛이 길고 부드러워진다.",
    "한가을의 병화 — 결실 위에 내리쬐는 볕, 말리는 자리에서 필요한 빛이다.",
    "늦가을의 병화 — 해가 짧아지고 저녁 노을이 길게 남는다.",
    "초겨울의 병화 — 낮게 걸린 해가 찬 물 위에 붉게 반짝인다. 짧지만 선명하다."
  ],
  /* 3 丁 — 등불·별 */
  [
    "한겨울 밤의 등불 — 긴 어둠 속에 작은 불빛 하나가 방을 지킨다.",
    "늦겨울 눈 위의 등불 — 얼음 밑에서 피어오르는 온기.",
    "정월의 정화 — 봄밤 창가의 촛불, 아직 찬 기운 속에서 조용히 탄다.",
    "한봄의 정화 — 꽃잎 곁의 등불, 바람에 흔들려도 꺼지지 않는다.",
    "늦봄의 정화 — 봄비 내리는 밤의 등명, 물기 속에서도 온기를 잃지 않는다.",
    "초여름의 정화 — 해 질 무렵의 불꽃, 낮의 볕과 겨루어도 빛난다.",
    "한여름의 정화 — 한낮의 촛불은 잘 보이지 않는다. 빛을 내려면 밤까지 기다려야 한다.",
    "늦여름의 정화 — 더운 흙 속의 잔불, 모닥불이 남긴 붉은 재.",
    "초가을의 정화 — 서늘한 저녁의 등불, 빛이 맑고 또렷해진다.",
    "한가을의 정화 — 달빛과 겨루는 촛불, 은장식을 비추는 섬세한 빛.",
    "늦가을의 정화 — 제삿상의 촛불처럼 정중하고 따뜻한 불.",
    "초겨울 밤의 정화 — 안개 낀 강 위의 등명, 물 위에 길게 비친다."
  ],
  /* 4 戊 — 산·제방 */
  [
    "한겨울 물을 품은 산 — 기슭에 얼음이 얼고 속은 아직 눅눅하다.",
    "늦겨울 언 산등성이 — 겉은 얼었으나 속흙은 마르지 않았다.",
    "정월의 무토 — 봄볕에 산기슭이 데워지고 새순이 흙을 밀고 나온다.",
    "한봄의 무토 — 풀로 덮인 언덕, 부드러워지고 물을 머금었다.",
    "늦봄의 무토 — 봄비를 가득 머금은 제방, 넘칠 듯 넉넉하다.",
    "초여름의 무토 — 볕에 달아오른 흙 언덕, 겉은 마르고 속은 아직 촉촉하다.",
    "한여름의 무토 — 뙤약볕에 갈라진 마른 산, 물이 없으면 벌판이 탄다.",
    "늦여름의 무토 — 더위에 바랜 흙더미, 부스러지기 쉽다.",
    "초가을의 무토 — 서늘한 바람에 흙이 굳어 단단해진다.",
    "한가을의 무토 — 서리 맞은 마른 언덕, 수확을 기다리는 흙.",
    "늦가을의 무토 — 겹겹이 쌓인 마른 흙, 돌처럼 굳어 있다.",
    "초겨울의 무토 — 물기를 머금어 무거워진 산, 겨울을 버티는 두께가 있다."
  ],
  /* 5 己 — 밭흙·논흙 */
  [
    "한겨울 논바닥 — 얼음 아래 눅눅한 흙, 봄이 오면 가장 먼저 기운다.",
    "늦겨울 얼어붙은 밭 — 단단하게 굳었지만 속에 물기를 갈무리했다.",
    "정월의 기토 — 봄비 머금은 밭두렁, 새싹이 가장 먼저 돋는 자리.",
    "한봄의 기토 — 부드러워진 밭, 쟁기질하기 좋은 흙.",
    "늦봄의 기토 — 물을 가득 머금은 논흙, 진창이 될 만큼 넉넉하다.",
    "초여름의 기토 — 볕에 데워진 밭, 씨앗이 빨리 올라온다.",
    "한여름의 기토 — 갈라지는 마른 밭, 물길을 대야 한다.",
    "늦여름의 기토 — 더위에 마른 흙, 부스러지고 먼지가 인다.",
    "초가을의 기토 — 서늘해진 밭, 거둘 것을 기다린다.",
    "한가을의 기토 — 서리 내린 마른 땅, 마무리가 깔끔하다.",
    "늦가을의 기토 — 거둬들인 뒤의 빈 밭, 다음 해를 준비한다.",
    "초겨울의 기토 — 물을 머금은 논흙, 진흙이 되어 발이 빠진다."
  ],
  /* 6 庚 — 바위·칼 */
  [
    "한겨울 못에 가라앉은 쇠 — 물이 차가워 날이 서고 손이 붙는다.",
    "늦겨울 얼음 속의 쇠 — 굳게 갈무리된 칼, 때를 기다린다.",
    "정월의 경금 — 봄 숲에 든 도끼, 새 나무를 베어 길을 낸다.",
    "한봄의 경금 — 자라나는 풀을 베는 낫, 베어도 베어도 다시 자란다.",
    "늦봄의 경금 — 물속에 담근 칼, 녹슬지 않게 간직된 쇠.",
    "초여름의 경금 — 불에 달구어 벼려지는 쇠, 단단해지려면 뜨거워야 한다.",
    "한여름의 경금 — 녹아내릴 듯 뜨거운 쇠, 물을 대야 날이 산다.",
    "늦여름의 경금 — 더운 흙 속에 묻힌 쇠, 열기가 빠지면 다시 강해진다.",
    "초가을의 경금 — 본래의 자리로 돌아온 칼, 서늘한 공기에서 가장 예리하다.",
    "한가을의 경금 — 벼려진 칼날, 서리처럼 시리고 정확하다.",
    "늦가을의 경금 — 무기 창고에 세워 둔 칼, 쓰일 때를 기다린다.",
    "초겨울의 경금 — 얼음장 밑의 쇠, 차갑고 단단하다."
  ],
  /* 7 辛 — 보석·바늘 */
  [
    "한겨울 물속의 옥 — 차가운 물에 담겨 광이 죽은 듯 보인다.",
    "늦겨울 얼음 속의 보석 — 갈무리된 채 빛을 감추고 있다.",
    "정월의 신금 — 봄볕에 처음 빛을 드러내는 옥, 아직 서늘하다.",
    "한봄의 신금 — 꽃잎 위의 서리, 아침 햇살에 반짝이다 스러진다.",
    "늦봄의 신금 — 물기를 머금은 보석, 흙을 털어야 빛이 난다.",
    "초여름의 신금 — 볕에 달구어진 옥, 빛은 밝으나 열에 지친다.",
    "한여름의 신금 — 뜨거운 볕에 빛이 바랜 보석, 그늘에 두어야 광이 산다.",
    "늦여름의 신금 — 더운 흙에 박힌 구슬, 흙을 걷어내면 다시 빛난다.",
    "초가을의 신금 — 서늘한 공기 속의 은장식, 가장 맑게 빛난다.",
    "한가을의 신금 — 달빛 아래의 바늘, 서늘하고 정확하다.",
    "늦가을의 신금 — 마른 흙에 덮인 옥, 겉은 흐려도 속은 귀하다.",
    "초겨울의 신금 — 찬물에 씻긴 보석, 물이 맑을수록 광이 산다."
  ],
  /* 8 壬 — 큰 물 */
  [
    "한겨울 큰 바다 — 달빛도 닿지 않는 깊은 밤의 물.",
    "늦겨울 얼음 밑의 강 — 겉은 얼었으나 아래로는 계속 흐른다.",
    "정월의 임수 — 얼음 풀린 봄 강물이 얼음을 밀고 흘러나온다.",
    "한봄의 임수 — 봄비로 불어난 강, 둑을 넘을 듯 힘이 넘친다.",
    "늦봄의 임수 — 물을 가득 머금은 못, 용이 오를 자리가 만들어진다.",
    "초여름의 임수 — 볕에 데워진 강물, 흐름은 느려지고 물빛이 흐려진다.",
    "한여름의 임수 — 마르는 강, 물이 줄면 바닥의 돌이 드러난다.",
    "늦여름의 임수 — 더운 땅에 스며드는 물, 남은 물로 버텨야 한다.",
    "초가을의 임수 — 바위 사이로 쏟아지는 물, 가장 힘이 좋은 자리.",
    "한가을의 임수 — 맑게 갠 가을 강, 물이 차고 투명하다.",
    "늦가을의 임수 — 산 아래 고인 호수, 흐름이 멈추고 깊어진다.",
    "초겨울의 임수 — 넓고 깊은 바다, 모든 물을 받아들인다."
  ],
  /* 9 癸 — 이슬·비·샘 */
  [
    "한겨울 깊은 샘 — 얼음 밑에서도 마르지 않는 물.",
    "늦겨울 땅속의 물 — 얼음 아래 조용히 흐르는 샘.",
    "정월의 계수 — 얼음 끝에 맺힌 물방울, 봄비로 바뀔 준비를 한다.",
    "한봄의 계수 — 새싹에 내리는 봄비, 조용히 스며들어 싹을 틔운다.",
    "늦봄의 계수 — 흙에 스며드는 물, 논바닥을 적신다.",
    "초여름의 계수 — 더운 땅에 내리는 소나기, 금세 마르지만 반드시 온다.",
    "한여름의 계수 — 마른 땅에 떨어지는 빗방울, 적지만 목숨을 잇는다.",
    "늦여름의 계수 — 더위에 마르는 샘, 남은 물이 귀하다.",
    "초가을의 계수 — 서늘한 이슬, 풀잎에 맺혀 아침을 연다.",
    "한가을의 계수 — 서리로 엉기는 이슬, 차갑고 맑다.",
    "늦가을의 계수 — 마른 땅에 스미는 물, 겨울을 나기 위한 저수.",
    "초겨울의 계수 — 겨울비, 찬 물이 되어 땅속으로 스며든다."
  ]
];

/* ---------- C-3. 오행별 개운 자료 ---------- */
var SPY_GAEUN = [
  { el: "목", color: "청록·초록", dir: "동쪽", place: "숲·공원·도서관", act: "아침 산책, 나무 심기, 새로 배우기", food: "푸른 채소·신맛", who: "윗사람·스승 같은 사람" },
  { el: "화", color: "붉은색·주황", dir: "남쪽", place: "볕 드는 곳·강당·운동장", act: "햇볕 쬐기, 사람 앞에 서기, 발표", food: "따뜻한 음식·쓴맛", who: "열정을 나눠 주는 사람" },
  { el: "토", color: "노랑·황토", dir: "중앙·남서", place: "밭·텃밭·정리된 방", act: "집 정리, 기록하기, 꾸준한 반복", food: "곡물·단맛", who: "중재자·든든한 동료" },
  { el: "금", color: "흰색·금속빛", dir: "서쪽", place: "서재·작업실·정갈한 방", act: "도구 정비, 결산·정리, 정밀한 일", food: "매운맛·흰 음식", who: "원칙을 지키는 사람" },
  { el: "수", color: "검정·남색", dir: "북쪽", place: "물가·조용한 방·욕실", act: "물 마시기, 수영·반신욕, 깊은 잠, 사색", food: "국물·짠맛·검은 음식", who: "지혜로운 조언자" }
];

/* ---------- C-4. 한난조습 판정 ---------- */
function spyClimate(c) {
  var mb = c.month.branch;
  var els = c.elements;
  var fire = els[1], water = els[4];
  var cold = [10, 11, 0, 1].indexOf(mb) >= 0;
  var hot = [5, 6, 7].indexOf(mb) >= 0;
  var wet = cold || mb === 4 || mb === 7;   /* 辰·未는 濕土 */
  var score = fire - water;
  var label;
  if (hot && fire >= 2) label = "燥熱 — 뙤약볕에 물이 마른 땅";
  else if (hot) label = "熱 — 볕은 세나 물이 있어 견딜 만하다";
  else if (cold && water >= 2) label = "寒濕 — 얼음 밑의 땅, 볕이 급하다";
  else if (cold) label = "寒 — 찬 공기, 따뜻한 불이 필요하다";
  else if (wet && score <= -1) label = "濕 — 물기가 많아 무겁다";
  else if (score >= 2) label = "溫燥 — 마르고 따뜻하다";
  else label = "平和 — 한난조습이 크게 치우치지 않았다";
    return {
    label: label, cold: cold, hot: hot, wet: wet,
    fire: fire, water: water, balance: score,
    need: (cold || water >= 3) ? "火" : (hot || fire >= 3) ? "水" : "平",
    line: label + ". " + SPY_SEASON[mb].sky + "."
  };
}

/* ---------- C-5. 관계를 지형 변화로 옮기기 ---------- */
var SPY_REL_IMAGE = {
  "충": "둑이 터지고 물길이 바뀌는 변화",
  "합": "물길이 모여 못을 이루는 결",
  "형": "바위가 갈라지고 틈이 벌어지는 결",
  "해": "안개가 끼어 앞이 흐려지는 결",
  "파": "금이 가고 조각이 떨어지는 결",
  "자형": "안쪽에서 스스로 갈라지는 결",
  "반합": "물길이 절반쯤 모이는 결",
  "천간합": "두 줄기가 서로 묶여 한 몸이 되는 결",
  "천간충": "두 줄기가 정면으로 부러지는 결"
};
var SPY_KIND_HANJA = { "충": "沖", "합": "六合", "형": "刑", "해": "害", "파": "破", "자형": "自刑", "반합": "半合", "천간합": "合", "천간충": "沖" };
function spyRelScene(c) {
  var rels = c.relations || [];
  if (!rels.length) return { lines: ["원국 안에 뚜렷한 충·합이 없어 지형이 잔잔하다 — 흔들림은 대운·세운에서 온다."], kinds: [] };
  var lines = [], kinds = [];
  rels.forEach(function (r) {
    var k = (r.kinds || [])[0] || "";
    if (kinds.indexOf(k) < 0) kinds.push(k);
    var img = SPY_REL_IMAGE[k] || "자리가 흔들리는 결";
    var hanja = SPY_KIND_HANJA[k] || k;
    var where;
    if (r.a === "원국") where = "원국 " + r.sa + " " + k;
    else if (r.b) where = r.a + " " + r.sa + " · " + r.b + " " + r.sb;
    else where = r.a + " " + r.sa;
    lines.push(where + " — " + hanja + ": " + img + ".");
  });
  return { lines: lines.slice(0, 8), kinds: kinds };
}

/* ---------- C-6. 십성 배치를 지형에 얹기 ---------- */
function spyTgScene(c) {
  var g = elGroupCounts(c);
  var out = [];
  if (g.bi >= 2) out.push("비겁(같은 기운)이 " + g.bi + "개 — 같은 나무가 여러 그루 서 있어 서로 그늘을 만든다. 사람은 많으나 몫을 나눠야 한다.");
  if (g.sik >= 2) out.push("식상(표현)이 " + g.sik + "개 — 물길이 밖으로 흘러나가 꽃과 열매가 드러난다. 말과 결과물이 밖으로 나온다.");
  else if (g.sik === 0) out.push("식상이 원국에 없다 — 물이 밖으로 나갈 길이 없어 안에서 고인다. 말보다 속으로 삭이기 쉽다.");
  if (g.jae >= 2) out.push("재성(거둘 것)이 " + g.jae + "개 — 들에 곡식이 많다. 다만 거두려면 사람과 손이 필요하다.");
  if (g.gwan >= 2) out.push("관성(책임)이 " + g.gwan + "개 — 길에 표지판과 검문소가 많다. 질서는 잡히나 답답할 수 있다.");
  if (g.in >= 2) out.push("인성(배움·보호)이 " + g.in + "개 — 뿌리와 그늘이 두터워 혼자서도 견딘다. 대신 우물 안이 될 수 있다.");
  if (!out.length) out.push("오행과 십성이 고르게 퍼져 있다 — 지형이 평평하고 물길이 한쪽으로 쏠리지 않았다.");
  return out;
}

/* ---------- C-7. 신살을 장면 소품으로 ---------- */
var SPY_SIN_SCENE = {
  "역마살": "길이 사방으로 뻗어 있다 — 역마가 놓인 자리마다 문이 열려 있다",
  "도화살": "꽃이 피어 사람이 모인다 — 도화가 놓인 자리에 눈길이 붙는다",
  "화개살": "안개 낀 수도원 — 화개가 덮은 자리는 조용하고 깊다",
  "양인살": "칼을 세워 둔 자리 — 양인이 놓인 곳에 날이 서 있다",
  "백호대살": "호랑이가 지나간 길 — 백호의 기세가 남아 있다",
  "괴강살": "성문 앞에 세운 깃발 — 괴강의 자리에서 판이 뒤집힌다",
  "천을귀인": "다리가 놓여 있다 — 천을귀인이 놓인 자리로 사람이 건너온다",
  "문창귀인": "서재의 등불 — 문창이 놓인 자리에 책상이 있다",
  "문곡귀인": "노래하는 샘 — 문곡이 놓인 자리에서 말이 흐른다",
  "학당귀인": "배움의 마당 — 학당이 놓인 자리에 사람이 모여 배운다",
  "관귀학관": "관청의 문 — 관귀학관이 놓인 자리에 벼슬길이 열린다",
  "암록": "숨은 우물 — 암록이 놓인 자리에 보이지 않는 물이 있다",
  "금여록": "수레가 세워져 있다 — 금여록이 놓인 자리가 편안하다",
  "천주귀인": "부엌에 불이 켜져 있다 — 천주귀인이 놓인 자리에 먹을 것이 있다",
  "복성귀인": "복이 담긴 광 — 복성귀인이 놓인 자리가 넉넉하다",
  "천덕귀인": "큰 나무 그늘 — 천덕이 놓인 자리에서 볕이 가려진다",
  "월덕귀인": "달빛이 드는 마당 — 월덕이 놓인 자리가 부드럽다",
  "태극귀인": "시작과 끝의 문 — 태극이 놓인 자리에서 일이 매듭지어진다",
  "홍염살": "은은한 향 — 홍염이 놓인 자리에서 사람이 끌린다",
  "귀문관살": "반쯤 열린 문 — 귀문이 놓인 자리에서 낯선 기운이 새어 나온다",
  "원진살": "안개 낀 담장 — 원진이 놓인 자리에서 서운함이 쌓인다",
  "공망": "빈집 — 공망이 놓인 자리는 문이 열려 있어도 안이 비어 있다",
  "고신살": "홀로 선 정자 — 고신이 놓인 자리에 사람이 없다",
  "과숙살": "빈 방 — 과숙이 놓인 자리에 불이 꺼져 있다",
  "급각살": "구멍 난 다리 — 급각이 놓인 자리를 조심해 디딘다",
  "단교관살": "외나무다리 — 단교관이 놓인 자리는 폭이 좁다",
  "장성살": "높은 망루 — 장성이 놓인 자리에서 판을 내려다본다",
  "반안살": "말에 안장을 얹었다 — 반안이 놓인 자리에서 자리가 올라간다",
  "육해살": "엉킨 덩굴 — 육해가 놓인 자리에서 발이 걸린다",
  "겁살": "빼앗긴 밭 — 겁살이 놓인 자리에서 몫을 잃는다",
  "재살": "불 붙은 창고 — 재살이 놓인 자리에 조심할 일이 있다",
  "천살": "갑자기 몰아치는 비 — 천살이 놓인 자리에 하늘 일이 온다",
  "지살": "갈림길 — 지살이 놓인 자리에서 자리를 옮긴다",
  "월살": "구름 낀 달 — 월살이 놓인 자리에서 빛이 가려진다",
  "망신살": "무대 위의 조명 — 망신이 놓인 자리에서 드러난다",
  "현침살": "바늘과 실 — 현침이 놓인 자리가 정밀하다",
  "건록": "내 발로 선 땅 — 건록이 놓인 자리에서 스스로 번다",
  "제왕": "정상의 바위 — 제왕이 놓인 자리에서 기세가 가장 세다",
  "비인살": "날아오는 살 — 비인이 놓인 자리를 조심한다",
  "고란살": "거울 앞의 새 — 고란이 놓인 배우자 자리가 비어 있다",
  "천복귀인": "관청의 인장 — 천복이 놓인 자리에 직책이 있다"
};

/* ---------- C-8. 원국 한 장면 ---------- */
function spyScene(c, sinsal) {
  var ds = c.day.stem, mb = c.month.branch;
  var ilju = spyIljuMul(ds, c.day.branch);
  var season = SPY_SEASON[mb];
  var climate = spyClimate(c);
  var rel = spyRelScene(c);
  var tg = spyTgScene(c);
  var stemScene = (SPY_SCENE12[ds] || [])[mb] || "";

  var title = season.name + " " + STEMS[ds] + EL_HANJA[STEM_EL[ds]] + " — " + (ilju.img.split("—")[0] || ilju.img).trim();

  var lines = [];
  lines.push("계절 : " + season.name + ", " + season.sky + ".");
  lines.push("일간 : " + stemScene);
  lines.push("일주 : " + ilju.img + ".");
  lines.push("기후 : " + climate.line);
  rel.lines.forEach(function (l) { lines.push("지형 : " + l); });
  tg.forEach(function (l) { lines.push("배치 : " + l); });

  /* 신살 소품 — 원국에 실제로 걸린 것만 */
  var props = [];
  (sinsal.list || []).forEach(function (h) {
    var img = SPY_SIN_SCENE[h.name];
    if (img && h.pos !== "세운") props.push(spyPosKo(h.pos) + " — " + img);
  });
  var seenProp = {};
  props = props.filter(function (p) { var k = p.split(" — ")[1]; if (seenProp[k]) return false; seenProp[k] = 1; return true; });
  props.slice(0, 8).forEach(function (p) { lines.push("소품 : " + p); });

  return {
    title: title,
    season: season, climate: climate, ilju: ilju, stemScene: stemScene,
    lines: lines, props: props
  };
}

/* ---------- C-9. 잘 풀릴 때 / 막힐 때 ---------- */
function spyTwoSides(c, sinsal, climate) {
  var y = c.yong, g = elGroupCounts(c);
  var good = [], bad = [];

  /* 잘 풀릴 때 — 용신·희신이 살아 있고 합으로 묶여 있을 때 */
  if (c.elements[y.yong] >= 1) good.push(EL_HANJA[y.yong] + "(" + EL_KO[y.yong] + ") 기운이 원국에 있어, " + SPY_GAEUN[y.yong].place + " 같은 자리에서 힘이 살아난다.");
  else good.push(EL_HANJA[y.yong] + "(" + EL_KO[y.yong] + ") 기운이 원국에 없어 대운·세운으로 들어올 때 크게 열린다 — 기다릴 줄 알면 한 번에 뒤집힌다.");
  if (y.boWan !== null && y.boWan !== undefined && y.boWan !== y.yong) good.push("조후가 급해 " + EL_HANJA[y.boWan] + " 기운을 먼저 채우는 쪽이 실제로 잘 풀린다 — " + SPY_GAEUN[y.boWan].act + ".");
  var hapN = (c.relations || []).filter(function (r) { return (r.kinds || []).indexOf("합") >= 0; }).length;
  if (hapN) good.push("합이 " + hapN + "곳 있어 사람과 일이 묶이는 자리에서 성과가 난다 — 혼자보다 함께할 때 문이 열린다.");
  if (g.sik >= 1 && g.jae >= 1) good.push("표현(식상)과 거둘 것(재성)이 함께 있어, 만든 것이 값으로 바뀌는 구조가 살아 있다.");
  if ((sinsal.good || []).length >= 3) good.push("길신이 " + sinsal.good.length + "개 받쳐 주어 막힐 때 사람이 나타난다.");

  /* 막힐 때 — 충·형·공망·기신 */
  var chung = (c.relations || []).filter(function (r) { return (r.kinds || []).indexOf("충") >= 0; });
  if (chung.length) bad.push("충이 " + chung.length + "곳 — " + chung.map(function (r) { return r.sa + "·" + r.sb; }).join(", ") + " 자리가 부딪혀 판이 한 번 크게 흔들린다.");
  var hyeong = (c.relations || []).filter(function (r) { return (r.kinds || []).indexOf("형") >= 0; });
  if (hyeong.length) bad.push("형이 " + hyeong.length + "곳 — 얽혀 서로 찌르는 자리라, 계약·가족·건강에서 세부 조건이 문제가 된다.");
  if (c.elements[y.gi] >= 2) bad.push("기신 " + EL_HANJA[y.gi] + "(" + EL_KO[y.gi] + ")가 " + c.elements[y.gi] + "개로 두터워, 그 기운이 들어오는 해에 일이 무거워진다.");
  if (climate.need === "火" && climate.fire === 0) bad.push("불이 아예 없어 몸이 차고 의욕이 늦게 오른다 — 따뜻한 자리와 사람을 먼저 두어야 한다.");
  if (climate.need === "水" && climate.water === 0) bad.push("물이 아예 없어 마르기 쉽다 — 쉬는 시간과 수분, 조용한 자리가 약이 된다.");
  var gmHit = (sinsal.gongmang && sinsal.gongmang.day && sinsal.gongmang.day.hits.length) ? sinsal.gongmang.day.hits : null;
  if (gmHit) bad.push("공망이 " + gmHit.join(", ") + "에 걸려 그 자리는 애써도 평가가 붙지 않는다 — 비어 있는 자리에 기대지 않는 편이 낫다.");
  if (g.bi >= 3) bad.push("비겁이 " + g.bi + "개로 무거워 몫을 나누는 자리에서 손해를 본다 — 동업은 지분을 문서로 못 박아야 한다.");
  if (!good.length) good.push("눈에 띄는 강점이 적은 대신 치우침도 적다 — 크게 잃지 않고 오래 가는 결이다.");
  if (!bad.length) bad.push("큰 흉살이나 충이 없어 판이 크게 깨지지는 않는다 — 다만 잔잔한 만큼 스스로 움직여야 열린다.");

  return { well: good, blocked: bad };
}

/* ---------- C-10. 개운 포인트 ---------- */
function spyGaeun(c) {
  var y = c.yong;
  var main = (y.boWan === null || y.boWan === undefined) ? y.yong : y.boWan;
  var g1 = SPY_GAEUN[main], g2 = SPY_GAEUN[y.hui];
  var avoid = SPY_GAEUN[y.gi];
  return {
    mainEl: EL_KO[main], mainHanja: EL_HANJA[main],
    color: g1.color, direction: g1.dir, place: g1.place, act: g1.act, food: g1.food, people: g1.who,
    sub: { el: EL_KO[y.hui], color: g2.color, direction: g2.dir, act: g2.act },
    avoid: { el: EL_KO[y.gi], color: avoid.color, direction: avoid.dir },
    note: "채울 기운은 " + EL_HANJA[main] + "(" + EL_KO[main] + "), 보조는 " + EL_HANJA[y.hui] + "(" + EL_KO[y.hui] + "), 피할 기운은 " + EL_HANJA[y.gi] + "(" + EL_KO[y.gi] + ")이다. 색·방향·장소·사람을 이 순서로 맞추면 막힌 곳이 덜 막힌다."
  };
}

/* =====================================================================
   E. 공개 API — analyze · getMonthPillars · buildStoryPromptContext
   ---------------------------------------------------------------------
   기본값(한국 통일 기준)
     solarCorrection : true   진태양시 −30분
     nextDayAt23     : false  야자시(23시 이후에도 일주를 바꾸지 않음)
   ===================================================================== */

var SPY_DEFAULTS = { solarCorrection: true, nextDayAt23: false, gender: "남" };
var SPY_GAN = { "甲": 0, "乙": 1, "丙": 2, "丁": 3, "戊": 4, "己": 5, "庚": 6, "辛": 7, "壬": 8, "癸": 9 };
var SPY_GAN_KO = { "갑": 0, "을": 1, "병": 2, "정": 3, "무": 4, "기": 5, "경": 6, "신": 7, "임": 8, "계": 9 };

/* ---------- 기준 날짜(오늘) · 시제 판별 ----------
   HTML 쪽에서 연도를 넘기지 않아도, 어떤 HTML에서 부르든 엔진이 오늘(new Date())을 기준으로
   세운·월운이 지나간 과거(past)인지 이번 달/올해(current)인지 다가올 달/해(future)인지 스스로 가른다.
   opts.now · opts.today · opts.refDate 로 기준 날짜를 바꿀 수 있다(검증·재현용).
     Date · "YYYY-MM-DD" · "YYYY-MM-DDTHH:.." · {year,month,day} · {y,m,d} 모두 받는다. */
function spyDatePartsOf(v) {
  if (v === undefined || v === null || v === "") return null;
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return null;
    return { year: v.getFullYear(), month: v.getMonth() + 1, day: v.getDate() };
  }
  if (typeof v === "object") {
    var oy = v.year !== undefined ? v.year : v.y;
    var om = v.month !== undefined ? v.month : v.m;
    var od = v.day !== undefined ? v.day : v.d;
    if (oy !== undefined && om !== undefined && od !== undefined) {
      oy = +oy; om = +om; od = +od;
      if (oy >= 1900 && oy <= 2100 && om >= 1 && om <= 12 && od >= 1 && od <= 31) return { year: oy, month: om, day: od };
    }
    return null;
  }
  if (typeof v === "number") {
    var nd = new Date(v);
    if (isNaN(nd.getTime())) return null;
    return { year: nd.getFullYear(), month: nd.getMonth() + 1, day: nd.getDate() };
  }
  var p = spyParseDateStr(String(v));
  if (p && p.y >= 1900 && p.y <= 2100 && p.m >= 1 && p.m <= 12 && p.d >= 1 && p.d <= 31) return { year: p.y, month: p.m, day: p.d };
  return null;
}
function spyTodayOf(opts) {
  var o = opts || {};
  var p = spyDatePartsOf(spyPick(o, ["now", "today", "refDate"])) || spyDatePartsOf(new Date());
  return { year: p.year, month: p.month, day: p.day, ym: p.year + "-" + pad2(p.month), isYearEnd: p.month >= 11 };
}
/* 달 단위 시제 — 지나간 달(past) · 이번 달(current) · 다가올 달(future) */
function spyTenseOf(year, month, today) {
  var v = year * 12 + (month - 1), t = today.year * 12 + (today.month - 1);
  return v < t ? "past" : v === t ? "current" : "future";
}
function spyTenseOfYear(year, today) {
  return year < today.year ? "past" : year === today.year ? "current" : "future";
}
function spyTenseOfYm(ym, today) {
  var m = String(ym || "").match(/^(\d{4})[.\-\/]?(\d{1,2})/);
  return m ? spyTenseOf(+m[1], +m[2], today) : "future";
}
function spyTenseLabel(tense) {
  return tense === "past" ? "[지남(과거)]" : tense === "current" ? "[이번 달]" : "[다가올 달]";
}
function spyYearTenseLabel(tense, isYearEnd) {
  if (tense === "past") return "[지나간 해]";
  if (tense === "current") return isYearEnd ? "[올해 · 연말(마무리)]" : "[올해]";
  return "[다가올 해]";
}

/* ---------- E-1. 입력 정규화 ---------- */
function spyPick(o, keys) {
  for (var i = 0; i < keys.length; i++) if (o[keys[i]] !== undefined && o[keys[i]] !== null && o[keys[i]] !== "") return o[keys[i]];
  return undefined;
}
function spyParseDateStr(s) {
  if (!s) return null;
  s = String(s).trim();
  var m = s.match(/^(\d{4})[-.\/년\s]*(\d{1,2})[-.\/월\s]*(\d{1,2})/);
  if (m) return { y: +m[1], m: +m[2], d: +m[3] };
  m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return { y: +m[1], m: +m[2], d: +m[3] };
  return null;
}
function spyParseTimeStr(s) {
  if (s === null || s === undefined || s === "") return null;
  s = String(s).trim();
  if (/모름|미상|unknown|없/i.test(s)) return null;
  var m = s.match(/^(\d{1,2})[:시\s]*(\d{1,2})?/);
  if (!m) return null;
  var hh = +m[1], mm = m[2] ? +m[2] : 0;
  if (hh > 23 || mm > 59) return null;
  return { hh: hh, mm: mm };
}

/* 입력 한 덩이를 표준 형태로 바꾼다.
   받아 주는 모양:
     { y, m, d, hh, mm, timeKnown, gender, name }
     { date: "1969-10-16", time: "02:00" }   /  { birth: "1969-10-16 02:00" }
     { calendar: "lunar", lunarLeap: true }   (음력)
     { solarCorrection: false, nextDayAt23: true }  (옵션 덮어쓰기) */
function spyNormalize(input) {
  var inp = input || {};
  var notes = [];
  var dt = null;
  var tm = null;

  var dRaw = spyPick(inp, ["date", "birthDate", "birth", "solar", "solarDate", "생년월일"]);
  if (inp.y !== undefined && inp.m !== undefined && inp.d !== undefined) {
    dt = { y: +inp.y, m: +inp.m, d: +inp.d };
  } else if (dRaw) {
    if (typeof dRaw === "string" && /\s/.test(dRaw) && !spyPick(inp, ["time", "hh", "birthTime", "시각"])) {
      var parts = dRaw.trim().split(/\s+/);
      dt = spyParseDateStr(parts[0]);
      tm = spyParseTimeStr(parts[1]);
    } else {
      dt = spyParseDateStr(dRaw);
    }
  }
  if (!dt) throw new Error("생년월일을 읽지 못했습니다. date:'1969-10-16' 또는 y/m/d 로 넘겨 주세요.");

  if (tm === null) {
    var tRaw = spyPick(inp, ["time", "birthTime", "hhmm", "시각", "출생시각"]);
    if (tRaw !== undefined) tm = spyParseTimeStr(tRaw);
    else if (inp.hh !== undefined && inp.hh !== null) tm = { hh: +inp.hh, mm: +(inp.mm || 0) };
  }
  var timeKnown = (inp.timeKnown !== undefined) ? !!inp.timeKnown : !!tm;
  if (inp.noTime === true) timeKnown = false;
  if (!timeKnown) tm = null;

  var cal = String(spyPick(inp, ["calendar", "cal", "력", "lunar"]) || "").toLowerCase();
  var isLunar = inp.lunar === true || /lunar|음력|음/.test(cal) && !/양/.test(cal);
  var leap = !!spyPick(inp, ["lunarLeap", "leap", "윤달", "윤"]);
  var solarDate = { y: dt.y, m: dt.m, d: dt.d };
  var lunarInfo = null;
  if (isLunar) {
    var conv = spyLunarToSolar(dt.y, dt.m, dt.d, leap);
    if (!conv) throw new Error("음력 " + dt.y + "-" + dt.m + "-" + dt.d + (leap ? "(윤달)" : "") + " 을 양력으로 바꾸지 못했습니다. 날짜와 윤달 여부를 확인해 주세요.");
    solarDate = { y: conv.y, m: conv.m, d: conv.d };
    lunarInfo = { y: dt.y, m: dt.m, d: dt.d, leap: leap };
    notes.push("음력 " + dt.y + "." + dt.m + "." + dt.d + (leap ? "(윤달)" : "") + " → 양력 " + conv.y + "." + conv.m + "." + conv.d + " 으로 바꾸어 계산했습니다.");
  }

  var gender = spyPick(inp, ["gender", "sex", "성별"]) || SPY_DEFAULTS.gender;
  gender = /여|女|f|F|woman|female/.test(String(gender)) ? "여" : "남";

  var solarCorrection = (inp.solarCorrection !== undefined) ? !!inp.solarCorrection
    : (inp.trueSolar !== undefined) ? !!inp.trueSolar : SPY_DEFAULTS.solarCorrection;
  var nextDayAt23 = (inp.nextDayAt23 !== undefined) ? !!inp.nextDayAt23
    : (inp.nightJaja !== undefined) ? !inp.nextDayAt23 : SPY_DEFAULTS.nextDayAt23;

  return {
    name: inp.name || inp.이름 || "",
    gender: gender,
    y: solarDate.y, m: solarDate.m, d: solarDate.d,
    hh: tm ? tm.hh : 12, mm: tm ? tm.mm : 0,
    timeKnown: timeKnown,
    solarCorrection: solarCorrection,
    nextDayAt23: nextDayAt23,
    calendar: isLunar ? "lunar" : "solar",
    lunarInput: lunarInfo,
    input: { solarDate: solarDate, time: tm ? pad2(tm.hh) + ":" + pad2(tm.mm) : null },
    notes: notes
  };
}

/* ---------- E-2. 보조 계산 ---------- */
function spyPillars(c) {
  function one(p, pos) {
    return {
      pos: pos, stem: p.stem, branch: p.branch,
      gz: STEMS[p.stem] + BRANCHES[p.branch],
      gzKo: STEM_KO[p.stem] + BRANCH_KO[p.branch],
      stemHanja: STEMS[p.stem], branchHanja: BRANCHES[p.branch],
      stemKo: STEM_KO[p.stem], branchKo: BRANCH_KO[p.branch],
      stemEl: EL_KO[STEM_EL[p.stem]], branchEl: EL_KO[BRANCH_EL[p.branch]],
      tenGodStem: pos === "일주" ? "일간(나)" : tenGod(c.day.stem, p.stem),
      tenGodBranch: tenGod(c.day.stem, BRANCH_MAIN[p.branch]),
      hidden: HIDDEN_ROLE[p.branch].map(function (h) {
        return { stem: STEMS[h[0]], role: ROLE_KO[h[1]], tenGod: tenGod(c.day.stem, h[0]), el: EL_KO[STEM_EL[h[0]]] };
      }),
      unseong: SS_NAMES[unseong(c.day.stem, p.branch)],
      unseongHanja: SS_HANJA[unseong(c.day.stem, p.branch)],
      kong: { day: c.gongmang.day.indexOf(p.branch) >= 0, year: c.gongmang.year.indexOf(p.branch) >= 0 }
    };
  }
  var out = [one(c.year, "년주"), one(c.month, "월주"), one(c.day, "일주")];
  if (c.hour) out.push(one(c.hour, "시주"));
  return out;
}

function spyWeighted(c) {
  var w = [0, 0, 0, 0, 0];
  var sw = { "년주": 1.0, "월주": 1.2, "일주": 1.0, "시주": 0.8 };
  var bw = { "년주": 0.8, "월주": 1.4, "일주": 1.0, "시주": 0.7 };
  function addStem(pos, s) { w[STEM_EL[s]] += sw[pos]; }
  function addBranch(pos, b) {
    HIDDEN_ROLE[b].forEach(function (h) { w[STEM_EL[h[0]]] += bw[pos] * ROLE_SHARE[h[1]]; });
  }
  addStem("년주", c.year.stem); addStem("월주", c.month.stem); addStem("일주", c.day.stem);
  addBranch("년주", c.year.branch); addBranch("월주", c.month.branch); addBranch("일주", c.day.branch);
  if (c.hour) { addStem("시주", c.hour.stem); addBranch("시주", c.hour.branch); }
  var total = 0;
  for (var i = 0; i < 5; i++) total += w[i];
  var pct = w.map(function (v) { return Math.round((v / total) * 1000) / 10; });
  var order = [0, 1, 2, 3, 4].slice().sort(function (a, b) { return w[b] - w[a]; });
  return {
    weight: w.map(function (v) { return Math.round(v * 100) / 100; }),
    pct: pct,
    order: order,
    dominant: order[0], weakest: order[4],
    dominantEl: EL_KO[order[0]], weakestEl: EL_KO[order[4]],
    missing: [0, 1, 2, 3, 4].filter(function (i) { return c.elements[i] === 0; }).map(function (i) { return EL_KO[i]; }),
    line: EL_HANJA.map(function (h, i) { return h + "(" + EL_KO[i] + ") " + pct[i] + "%"; }).join(" · ")
  };
}

function spyDaeun(c, refYear) {
  var d = buildDaeun(c);
  var list = d.list.map(function (x) {
    var f = null;
    try { f = evalFlow(c, x.stem, x.branch, "대운", null); } catch (e) { f = null; }
    return {
      i: x.i, gz: x.gz, stem: x.stem, branch: x.branch,
      startAge: x.age, endAge: x.age + 9, startYear: x.year, endYear: x.year + 9,
      tenGodStem: x.tgS, tenGodBranch: x.tgB, unseong: SS_NAMES[x.us],
      grade: f ? f.grade : null, score: f ? f.score : null,
      tags: f ? f.tags.slice(0, 6) : [],
      /* 12신살(일지·년지 기준) × 육친 — 해석의 기본 근거 */
      sinsal12: spySinsal12For(x.branch, c, x.tgB, c.gender)
    };
  });
  var idx = currentDaeun(d, c.birth.y, refYear);
  return {
    forward: d.forward, num: d.num, days: Math.round(d.days * 100) / 100,
    refTerm: d.refTerm ? d.refTerm.n : null, refDir: d.refDir,
    totalText: d.totalText,
    list: list,
    currentIndex: idx,
    current: idx >= 0 ? list[idx] : null,
    next: idx + 1 < list.length ? list[idx + 1] : null,
    line: (d.forward ? "순행" : "역행") + " 대운, 대운수 " + d.num + " (" + d.totalText + ")"
  };
}

function spySeun(c, fromYear, count, du) {
  var rows = [], d = du || buildDaeun(c);
  var n = count || 10;
  for (var i = 0; i < n; i++) {
    var y = fromYear + i;
    var s = seunDeep(c, y, d);
    rows.push({
      year: y, age: s.age, gz: s.gz, stem: s.ys, branch: s.yb,
      tenGodStem: s.flow.sTG, tenGodBranch: s.flow.bTG,
      unseong: s.flow.usName, grade: s.flow.grade, score: s.flow.score,
      daeun: s.daeun ? s.daeun.gz : null, daeunAge: s.daeun ? s.daeun.age : null,
      gyoun: s.gyoun, tags: s.flow.tags.slice(0, 8),
      blocks: { job: s.blocks.job, health: s.blocks.health, spouse: s.blocks.spouse, child: s.blocks.child },
      keys: s.keys,
      /* 12신살(일지·년지 기준) × 육친 */
      sinsal12: spySinsal12For(s.yb, c, s.flow.bTG, c.gender)
    });
  }
  return rows;
}

/* ---------- E-3. 직업 · 이동 · 결혼 · 건강 ---------- */
function spyCareer(c, du, refYear) {
  var syn = careerSynth(c, du);
  var out = {
    kind: syn.kind, label: syn.label, head: syn.head, paras: syn.paras,
    fits: syn.fits, cautions: syn.cautions,
    industries: syn.concrete.industries, roles: syn.concrete.roles, forms: syn.concrete.forms,
    reason: syn.concrete.reason, top: syn.concrete.top,
    perspective: (syn.persp || []).map(function (x) { return { key: x.key, label: x.label, pct: x.pct }; })
  };
  /* 대운 흐름 위에서 다시 본 갈래 — 10년 뒤 방향 */
  var later = null;
  try {
    var d = buildDaeun(c);
    var nx = currentDaeun(d, c.birth.y, refYear) + 1;
    if (nx >= 0 && nx < d.list.length) {
      var s2 = careerSynth(c, d.list[nx]);
      later = { daeun: d.list[nx].gz, age: d.list[nx].age, kind: s2.kind, label: s2.label };
    }
  } catch (e) { later = null; }
  out.nextDaeun = later;
  return out;
}

function spyMove(c, fromYear, count, du) {
  var ma = chMaList(c);
  var rows = [];
  for (var i = 0; i < (count || 10); i++) {
    var y = fromYear + i;
    var s = seunDeep(c, y, du);
    var f = chMoveFacts(c, s, ma);
    var score = chMoveScore(f);
    var ab = chAbroadScore(c, s, f);
    rows.push({
      year: y, gz: s.gz, moveScore: score, abroadScore: Math.round(ab.s * 100) / 100,
      abroadWhy: ab.why, verdict: chMoveVerdict(score),
      maSeun: f.maSeun, maDaeun: f.maDaeun, chung: f.chung.map(function (r) { return r.pos + " " + r.sa + "·" + r.sb; }),
      water: f.water, pin: f.pin, inDoc: f.inN, sik: f.sik
    });
  }
  rows.sort(function (a, b) { return b.moveScore - a.moveScore; });
  var best = rows.slice(0, 3);
  return {
    maBranches: ma.map(function (b) { return BRANCHES[b]; }),
    natalMa: chMaPos(c, ma).map(function (x) { return x.pos + " " + BRANCHES[x.b]; }),
    best: best,
    line: best.length ? "이동이 가장 큰 해는 " + best[0].year + "년(" + best[0].gz + ") — " + best[0].verdict + "." : "",
    years: rows.slice().sort(function (a, b) { return a.year - b.year; })
  };
}

function spyMarriage(c, fromYear, count, du) {
  var rol = sexRole(c);
  var rows = [];
  for (var i = 0; i < (count || 10); i++) {
    var y = fromYear + i;
    var s = seunDeep(c, y, du);
    var f = s.flow;
    var spouseHit = (rol.spouseTG.indexOf(f.sTG) >= 0 ? 1 : 0) + (rol.spouseTG.indexOf(f.bTG) >= 0 ? 1 : 0);
    var dayRel = (s.links.natalRels || []).filter(function (x) { return x.pos === "일지"; })[0] || null;
    var kinds = dayRel ? dayRel.kinds : [];
    var score = spouseHit * 1.5 + (kinds.indexOf("합") >= 0 ? 1.5 : 0) + (kinds.indexOf("충") >= 0 ? 0.8 : 0)
      + (kinds.indexOf("형") >= 0 ? 0.4 : 0) + (s.gyoun ? 0.5 : 0) + (f.grade === "최적기" ? 0.6 : 0);
    rows.push({
      year: y, gz: s.gz, spouseStar: spouseHit, kinds: kinds,
      score: Math.round(score * 100) / 100,
      useong: f.usName, grade: f.grade,
      note: s.blocks.spouse.slice(0, 2)
    });
  }
  var ranked = rows.slice().sort(function (a, b) { return b.score - a.score; });
  var natal = [];
  natal.push(c.gender === "여" ? "여자 사주는 관살(정관·편관)이 배우자성 — 이 사주는 " + EL_HANJA[rol.spouseEl] + "(" + EL_KO[rol.spouseEl] + ") " + c.elements[rol.spouseEl] + "개." : "남자 사주는 재성(정재·편재)이 배우자성 — 이 사주는 " + EL_HANJA[rol.spouseEl] + "(" + EL_KO[rol.spouseEl] + ") " + c.elements[rol.spouseEl] + "개.");
  var ilji = c.day.branch;
  var sinSpouse = (c.sinsal && c.sinsal.list) ? c.sinsal.list.filter(function (h) { return h.pos === "일지"; }) : [];
  if (sinSpouse.length) natal.push("일지(배우자 자리) " + BRANCHES[ilji] + "에 " + sinSpouse.map(function (x) { return x.name; }).join("·") + "이(가) 앉아 있다.");
  return {
    spouseLabel: rol.spouseLabel, spouseEl: EL_KO[rol.spouseEl], spouseCount: c.elements[rol.spouseEl],
    natal: natal,
    best: ranked.slice(0, 3),
    years: rows,
    line: ranked.length ? "인연·결혼이 가장 크게 열리는 해는 " + ranked[0].year + "년(" + ranked[0].gz + ")." : ""
  };
}

function spyHealth(c, fromYear, count, du) {
  var rows = [];
  for (var i = 0; i < (count || 10); i++) {
    var y = fromYear + i;
    var s = seunDeep(c, y, du);
    var f = s.flow;
    var risk = 0;
    if (f.us === 7 || f.us === 9 || f.us === 8) risk += 1;
    if (f.grade === "주의") risk += 1.2;
    (f.rels || []).forEach(function (r) { if (r.pos === "일지" && r.kinds.indexOf("충") >= 0) risk += 1.2; });
    (s.links.samhyeong || []).forEach(function () { risk += 0.8; });
    rows.push({
      year: y, gz: s.gz, risk: Math.round(risk * 100) / 100,
      care: EL_CARE[BRANCH_EL[s.yb]], unseong: f.usName,
      note: s.blocks.health.slice(-2)
    });
  }
  var careList = (c.sinsal && c.sinsal.list ? c.sinsal.list : []).filter(function (h) {
    return ["양인살", "백호대살", "급각살", "단교관살", "비인살", "현침살"].indexOf(h.name) >= 0;
  }).map(function (h) { return h.name + "(" + h.posKo + ")"; });
  var cl = spyClimate(c);
  var risky = rows.slice().sort(function (a, b) { return b.risk - a.risk; });
  return {
    climate: cl,
    cautionSinsal: careList,
    weakestEl: EL_KO[(function () { var m = 0; for (var i = 1; i < 5; i++) if (c.elements[i] < c.elements[m]) m = i; return m; })()],
    weakestOrgan: (function () {
      var w = [0, 0, 0, 0, 0];
      for (var i = 0; i < 5; i++) w[i] = c.elements[i];
      var min = 0;
      for (var j = 1; j < 5; j++) if (w[j] < w[min]) min = j;
      return EL_CARE[min] + " (" + EL_HANJA[min] + " " + EL_KO[min] + " 부족)";
    })(),
    years: rows,
    top: risky.slice(0, 3),
    line: cl.label + " / 원국에서 가장 얇은 기운은 " + EL_KO[(function () { var m = 0; for (var i = 1; i < 5; i++) if (c.elements[i] < c.elements[m]) m = i; return m; })()] + " — " + EL_CARE[(function () { var m = 0; for (var i = 1; i < 5; i++) if (c.elements[i] < c.elements[m]) m = i; return m; })()] + " 쪽을 살핀다."
  };
}

/* 한 달 월운 객체 — analyze()의 months.list · months.next 가 같은 모양을 쓴다 */
function spyMonthOut(m, c, today) {
  return {
    id: m.id, ym: m.ym, mm: m.mm, gz: m.gz, stem: m.stem, branch: m.branch,
    tenGodStem: m.sTG, tenGodBranch: m.bTG, unseong: m.usName,
    grade: m.grade, score: m.score, tone: m.tone,
    term: m.termText, start: m.t0 ? fmtDateTime(m.t0.ts) : null, end: m.t1 ? fmtDateTime(m.t1.ts) : null,
    tags: (m.tags || []).slice(0, 6).map(function (t) { return t.t; }),
    realGrade: m.grade,
    /* 기준 날짜(meta.today) 대비 시제 — past · current · future */
    tense: spyTenseOf(m.yy, m.mm, today),
    /* 12신살(일지·년지 기준) × 육친 */
    sinsal12: spySinsal12For(m.branch, c, m.bTG, c.gender)
  };
}

/* ---------- E-4. analyze ---------- */
function spyAnalyze(input, options) {
  var opt = options || {};
  var norm = spyNormalize(input);
  /* 기준 날짜 — opts.now / opts.today 미지정이면 오늘(new Date()) */
  var today = spyTodayOf(opt);
  var refYear = parseInt(spyPick(opt, ["year", "refYear"]) || spyPick(input || {}, ["year", "refYear"]) || today.year, 10);
  var chartInput = {
    name: norm.name, gender: norm.gender,
    y: norm.y, m: norm.m, d: norm.d,
    hh: norm.hh, mm: norm.mm,
    timeKnown: norm.timeKnown,
    solarCorrection: norm.solarCorrection,
    nextDayAt23: norm.nextDayAt23
  };
  var c = computeChart(chartInput);
  var sinsal = spySinsal(c);
  c.sinsal = sinsal;

  var pillars = spyPillars(c);
  var weighted = spyWeighted(c);
  var climate = spyClimate(c);
  var daeun = spyDaeun(c, refYear);
  var duNow = (daeun.currentIndex >= 0) ? buildDaeun(c).list[daeun.currentIndex] : null;
  var seun = spySeun(c, refYear, opt.seunYears || 10);
  seun.forEach(function (s) {
    /* 세운 시제 — 지나간 해 · 올해 · 다가올 해 / 올해가 11~12월이면 isYearEnd */
    s.tense = spyTenseOfYear(s.year, today);
    s.isYearEnd = (s.year === today.year && today.month >= 11);
  });
  var months = buildMonths(c, refYear).map(function (m) { return spyMonthOut(m, c, today); });
  /* 내년(YEAR+1) 12개월 월운 — 연말에는 앞날 조언의 중심이 된다 */
  var nextMonths = buildMonths(c, refYear + 1).filter(function (m) { return m.yy === refYear + 1; })
    .map(function (m) { return spyMonthOut(m, c, today); });
  var scene = spyScene(c, sinsal);
  var sides = spyTwoSides(c, sinsal, climate);
  var gaeun = spyGaeun(c);
  var career = spyCareer(c, duNow, refYear);
  var move = spyMove(c, refYear, 10, null);
  var marriage = spyMarriage(c, refYear, 10, null);
  var health = spyHealth(c, refYear, 10, null);
  var lunar = null;
  try {
    lunar = spySolarToLunar(Date.UTC(norm.y, norm.m - 1, norm.d) - KST);
  } catch (e) { lunar = null; }

  var pillarsText = pillars.map(function (p) { return p.gz; }).join(" ");
  var headline = STEMS[c.day.stem] + "(" + EL_KO[STEM_EL[c.day.stem]] + ") 일간 · " + c.gyeok.name + " · " + c.strength.label +
    " · 용신 " + EL_HANJA[c.yong.yong] + "(" + EL_KO[c.yong.yong] + ")";

  var result = {
    engine: { name: "spysaju.js", version: SPY_VERSION },
    /* 기준 시점 — 오늘 날짜와 시제 판별의 기준. 어떤 HTML에서 이 값으로 과거/현재/미래를 가른다 */
    meta: {
      today: today,
      refYear: refYear,
      tenseRule: "past=지남(과거) · current=이번 달/올해 · future=다가올 달/해"
    },
    input: {
      name: norm.name, gender: norm.gender,
      solar: norm.input.solarDate, time: norm.input.time, timeKnown: norm.timeKnown,
      calendar: norm.calendar, lunarInput: norm.lunarInput,
      solarCorrection: norm.solarCorrection, nextDayAt23: norm.nextDayAt23,
      refYear: refYear
    },
    notes: norm.notes.concat(c.notes || []),
    lunar: lunar ? { y: lunar.y, m: lunar.m, d: lunar.d, leap: lunar.leap, text: spyLunarText(lunar) } : null,
    pillars: pillars,
    pillarsText: pillarsText,
    pillarsKo: pillars.map(function (p) { return p.stemKo + p.branchKo; }).join(" "),
    hidden: pillars.map(function (p) { return { pos: p.pos, branch: p.gz.charAt(1), holds: p.hidden }; }),
    tenGods: {
      stems: pillars.map(function (p) { return { pos: p.pos, stem: p.stemHanja, tenGod: p.tenGodStem }; }),
      branches: pillars.map(function (p) { return { pos: p.pos, branch: p.branchHanja, main: p.tenGodBranch, hidden: p.hidden.map(function (h) { return h.tenGod; }) }; }),
      groups: elGroupCounts(c)
    },
    unseong: pillars.map(function (p) { return { pos: p.pos, branch: p.branchHanja, name: p.unseong, hanja: p.unseongHanja }; }),
    elements: {
      counts: c.elements,
      ko: { 목: c.elements[0], 화: c.elements[1], 토: c.elements[2], 금: c.elements[3], 수: c.elements[4] },
      weighted: weighted
    },
    strength: {
      label: c.strength.label, grade: c.strength.grade, pct: c.strength.pct,
      details: c.strength.details, roots: c.strength.roots, allies: c.strength.allies
    },
    gyeok: { name: c.gyeok.name, main: mainGyeokName(c), flags: { wealth: !!c.gyeok.isWealth, officer: !!c.gyeok.isOfficer, output: !!c.gyeok.isOutput, resource: !!c.gyeok.isResource } },
    yong: {
      yong: c.yong.yong, hui: c.yong.hui, gi: c.yong.gi, gu: c.yong.gu, han: c.yong.han,
      yongKo: EL_KO[c.yong.yong], huiKo: EL_KO[c.yong.hui], giKo: EL_KO[c.yong.gi], guKo: EL_KO[c.yong.gu], hanKo: EL_KO[c.yong.han],
      ukgbu: EL_KO[c.yong.ukgbu], ukBuWhy: c.yong.ukBuWhy,
      johu: c.yong.johu === null ? null : EL_KO[c.yong.johu], johuWhy: c.yong.johuWhy, johuUrgent: c.yong.johuUrgent,
      tongGwan: c.yong.tongGwan === null ? null : EL_KO[c.yong.tongGwan], tongWhy: c.yong.tongWhy,
      boWan: c.yong.boWan === null ? null : EL_KO[c.yong.boWan], boWanWhy: c.yong.boWanWhy,
      score: c.yong.score, why: c.yong.why
    },
    relations: (c.relations || []).map(function (r) {
      return { a: r.a, b: r.b, sa: r.sa, sb: r.sb, kinds: r.kinds };
    }),
    gongmang: {
      day: { xun: c.gongmang.dayXun, branches: gongmangChars(c.gongmang.day) },
      year: { xun: c.gongmang.yearXun, branches: gongmangChars(c.gongmang.year) },
      detail: sinsal.gongmang
    },
    sinsal: sinsal,
    mulsang: {
      ilju: scene.ilju,
      season: scene.season,
      seasonScene: scene.stemScene,
      climate: climate,
      scene: { title: scene.title, lines: scene.lines, props: scene.props },
      well: sides.well,
      blocked: sides.blocked,
      gaeun: gaeun
    },
    daeun: daeun,
    seun: seun,
    months: { year: refYear, list: months, nextYear: refYear + 1, next: nextMonths },
    career: career,
    move: move,
    marriage: marriage,
    health: health,
    story: {
      headline: headline,
      oneLine: spyOneLine(c, sinsal, climate),
      threeLines: spyThreeLines(c, sinsal, climate, sides)
    }
  };
  return result;
}

function gongmangChars(arr) { return arr.map(function (b) { return BRANCHES[b]; }); }

function spyOneLine(c, sinsal, climate) {
  var d = SPY_ILJU[STEMS[c.day.stem] + BRANCHES[c.day.branch]];
  var img = d ? d.img.split("—")[0].trim() : STEMS[c.day.stem] + " 일간";
  return img + " — " + c.gyeok.name + "에 " + c.strength.label + ", " + climate.label.split(" — ")[0] + ". " + sinsal.fingerprint;
}
function spyThreeLines(c, sinsal, climate, sides) {
  var out = [];
  out.push("1. 겉모습 — " + (SPY_ILJU[STEMS[c.day.stem] + BRANCHES[c.day.branch]] || {}).persona);
  out.push("2. 흐름 — " + SPY_SEASON[c.month.branch].name + "에 태어나 " + climate.label.split(" — ")[0] + ", 필요한 기운은 " + EL_HANJA[c.yong.yong] + "(" + EL_KO[c.yong.yong] + ")이다. " + sides.well[0]);
  out.push("3. 조심 — " + sides.blocked[0]);
  return out;
}

/* ---------- E-5. 임의 연도 12개월 월간지 ---------- */
/* getMonthPillars(year, dayStem, opts)
   · year     : 양력 연도 (예: 2027)
   · dayStem  : 일간 — index(0~9) · 한자('己') · 한글('기') 모두 받는다
   · opts     : { natal:[지지 index 배열] 또는 chart:c, natalStems:[천간 index 배열],
                  dayBranch·yearBranch(원국 일지·년지 직접 지정), gender('남'/'여') }
   반환: 12개월 각각의 월간지 · 십신 · 절기 구간 · (원국이 주어지면) 합충형해 · 12신살×육친(sinsal12) */
function spyStemIndex(x) {
  if (typeof x === "number") return mod(Math.floor(x), 10);
  var s = String(x || "").trim();
  if (SPY_GAN[s] !== undefined) return SPY_GAN[s];
  if (SPY_GAN_KO[s] !== undefined) return SPY_GAN_KO[s];
  var i = STEM_KO.indexOf(s);
  if (i >= 0) return i;
  i = STEMS.indexOf(s);
  return i >= 0 ? i : null;
}

function spyGetMonthPillars(year, dayStem, opts) {
  var y = parseInt(year, 10);
  if (!(y >= 1900 && y <= 2100)) throw new Error("연도는 1900~2100 사이로 넣어 주세요.");
  var ds = spyStemIndex(dayStem);
  if (ds === null) throw new Error("일간을 읽지 못했습니다. index(0~9)·'己'·'기' 중 하나로 넣어 주세요.");
  var o = opts || {};
  var chart = o.chart || null;
  var natal = o.natal || (chart ? spyNatalList(chart).map(function (n) { return n.b; }) : null);
  /* 12신살 기준 지지 — 원국 일지·년지(차트나 natal 로 받는다) */
  var sibDay = (chart && chart.day) ? chart.day.branch
    : (o.dayBranch !== undefined ? spyBrIndex(o.dayBranch) : (natal && natal.length >= 3 ? natal[2] : null));
  var sibYear = (chart && chart.year) ? chart.year.branch
    : (o.yearBranch !== undefined ? spyBrIndex(o.yearBranch) : (natal && natal.length >= 1 ? natal[0] : null));
  var sibGender = o.gender || (chart && chart.gender) || "남";
  var sibChart = (sibDay === null || sibYear === null) ? null : { day: { branch: sibDay }, year: { branch: sibYear }, gender: sibGender };
  /* 기준 날짜 — opts.now / opts.today 미지정이면 오늘(new Date()) */
  var today = spyTodayOf(o);
  var table = termTable(y - 1, y + 1);
  var out = [];
  for (var mm = 1; mm <= 12; mm++) {
    /* 그 달에 드는 절기 */
    var t0 = null, t1 = null;
    for (var i = 0; i < table.length; i++) {
      var p = kstParts(table[i].ts);
      if (p.y === y && p.m === mm) { t0 = table[i]; t1 = table[i + 1]; break; }
    }
    if (!t0) continue;
    var b = mod(t0.idx + 2, 12);
    var sajuYear = (mm === 1) ? y - 1 : y;
    var ys = mod(sajuYear - 4, 10);
    var s = mod(2 + 2 * ys + mod(b - 2, 12), 10);
    var rels = [];
    if (natal) {
      natal.forEach(function (nb, idx) {
        var r = relations(nb, b);
        if (r.length) rels.push({ with: (["년지", "월지", "일지", "시지"][idx] || "원국") + " " + BRANCHES[nb], kinds: r });
      });
    }
    var stemRel = [];
    if (PAIR(CHEONGAN_HAP, ds, s)) stemRel.push("일간 " + STEMS[ds] + STEMS[s] + " 합");
    if (PAIR(CHEONGAN_CHUNG, ds, s)) stemRel.push("일간 " + STEMS[ds] + STEMS[s] + " 충");
    out.push({
      mm: mm, label: y + "년 " + mm + "월", ym: y + "-" + pad2(mm),
      gz: STEMS[s] + BRANCHES[b], stem: s, branch: b,
      sajuYear: sajuYear, sajuYearGz: STEMS[ys] + BRANCHES[mod(sajuYear - 4, 12)],
      tenGodStem: tenGod(ds, s), tenGodBranch: tenGod(ds, BRANCH_MAIN[b]),
      unseong: SS_NAMES[unseong(ds, b)],
      term: { name: t0.n, from: fmtDateTime(t0.ts), to: t1 ? fmtDateTime(t1.ts) : null, fromTs: t0.ts, toTs: t1 ? t1.ts : null },
      rels: rels, stemRels: stemRel,
      /* 기준 날짜 대비 시제 — past · current · future */
      tense: spyTenseOf(y, mm, today),
      /* 12신살(일지·년지 기준) × 육친 — 원국(dayBranch·yearBranch·chart·natal)이 있으면 채운다 */
      sinsal12: sibChart ? spySinsal12For(b, sibChart, tenGod(ds, BRANCH_MAIN[b]), sibGender) : null
    });
  }
  return out;
}

/* [기준 시점 — 반드시 지킬 것] 블록 — 오늘 날짜와 과거/현재/미래 시제 규칙을 프롬프트 맨 앞에 넣는다 */
function spyTenseBlockLines(today) {
  var y = today.year, m = today.month, d = today.day, ny = y + 1;
  var t = [];
  t.push("[기준 시점 — 반드시 지킬 것]");
  t.push("오늘은 " + y + "년 " + m + "월 " + d + "일입니다. " + y + "년이 \"올해\"이고 " + ny + "년이 \"내년\"입니다.");
  if (m >= 2) {
    t.push("- " + y + "년 1월~" + (m - 1) + "월은 이미 지나간 과거입니다. 이 달들을 \"앞으로 올 달 / 조심해야 할 달\"처럼 미래형으로 조언하지 말고, 언급할 때는 과거형으로만 회고하세요.");
  }
  if (m >= 11) {
    t.push("- " + y + "년은 " + m + "월 현재 거의 마무리되는 시점입니다. 올해(" + y + "년) 남은 기간은 정리·매듭으로만 짚고, 앞으로의 실행·이직·재물·인연 조언은 다가오는 내년(" + ny + "년) 세운·월운을 중심으로 답하세요. 올해 세운은 \"이제 마무리되는 해\"로 표현하세요.");
  } else {
    t.push("- 앞으로의 조언은 오늘 이후 남은 " + y + "년의 달과 다가오는 내년(" + ny + "년) 세운·월운을 중심으로 답하세요.");
  }
  t.push("- 아래 세운·월운 표의 시제 열을 반드시 지키세요: [지남(과거)]·[지나간 해] = 이미 지난 과거(과거형 회고만), [이번 달]·[올해] = 지금 지나고 있는 달·해, [다가올 달]·[다가올 해] = 앞으로 올 달·해(미래형 조언).");
  t.push("");
  return t;
}

/* ---------- E-6. 스토리 프롬프트 컨텍스트 ---------- */
/* AI(제미나이 등)에게 그대로 붙여 넣거나 HTML 템플릿에 꽂아 쓰는 마크다운.
   userSituation 은 "퇴직을 앞두고 재취업과 1인 사업 사이에서 고민" 같은 한 줄.
   buildStoryPromptContext(result, opts) 두 인자로 불러도 된다. */
function spyBuildStoryPromptContext(result, userSituation, opts) {
  if (!result || !result.pillars) throw new Error("analyze() 결과를 넣어 주세요.");
  if (userSituation && typeof userSituation === "object" && opts === undefined) { opts = userSituation; userSituation = ""; }
  var o = opts || {};
  /* 기준 날짜 — analyze()가 남긴 meta.today 를 먼저 쓰고, 없으면 opts.now/opts.today, 그것도 없으면 오늘 */
  var today = spyTodayOf(result.meta && result.meta.today ? { today: result.meta.today } : o);
  var L = [];
  var p = function (s) { L.push(s); };
  var sin = result.sinsal || { list: [] };
  var mul = result.mulsang || {};
  /* 12신살 × 육친 — 한 칸짜리 표기 */
  var sibCell = function (x) {
    var s = x && x.sinsal12;
    if (!s) return "-";
    return "12신살 " + s.name + (s.alt ? "(년지 " + s.alt + ")" : "") +
      (s.fam ? " · " + s.tenGod + "(" + s.fam + ")" : "");
  };
  var sibBullet = function (head, x) {
    var s = x && x.sinsal12;
    if (!s) return;
    p("- " + head + " " + (x.gz || "") + " : " + s.line);
  };
  var monthYm = function (m) { return String(m.ym || m.id || "").replace(/-/g, "."); };
  var monthTense = function (m) { return m.tense || spyTenseOfYm(m.ym || m.id, today); };

  p("# 사주 원국 데이터 (spysaju.js " + result.engine.version + ")");
  p("");
  /* 시제 블록 — AI가 올해·지난 달을 미래처럼 말하지 않도록 맨 앞에 자동 삽입 */
  spyTenseBlockLines(today).forEach(p);
  p("## 1. 기본");
  p("- 이름: " + (result.input.name || "이름 없음") + " / " + (result.input.gender === "여" ? "여" : "남"));
  p("- 양력: " + result.input.solar.y + "." + pad2(result.input.solar.m) + "." + pad2(result.input.solar.d) + " " + (result.input.time || "시각 모름")
    + (result.input.solarCorrection ? " (진태양시 −30분 적용)" : "") + (result.input.nextDayAt23 ? " / 23시 이후 일주 넘김(조자시)" : " / 야자시(23시 이후 일주 유지)"));
  if (result.lunar) p("- 음력: " + result.lunar.text);
  if (result.notes && result.notes.length) result.notes.forEach(function (n) { p("- 참고: " + n); });
  p("- 사주: " + result.pillarsText + "  (" + result.pillarsKo + ")");
  p("");

  p("## 2. 원국 · 지장간 · 십신 · 12운성");
  p("| 자리 | 간지 | 천간 십신 | 지지 십신 | 지장간(본·중·여) | 12운성 |");
  p("|---|---|---|---|---|---|");
  result.pillars.forEach(function (x) {
    p("| " + x.pos + " | " + x.gz + " | " + x.tenGodStem + " | " + x.tenGodBranch + " | " +
      x.hidden.map(function (h) { return h.stem + "(" + h.role + "·" + h.tenGod + ")"; }).join(" ") + " | " + x.unseong + " |");
  });
  p("");

  p("## 3. 오행 분포");
  p("- 개수: " + result.elements.weighted.line);
  p("- 가장 강한 기운: " + result.elements.weighted.dominantEl + " / 가장 얇은 기운: " + result.elements.weighted.weakestEl
    + (result.elements.weighted.missing.length ? " / 완전히 없는 기운: " + result.elements.weighted.missing.join("·") : ""));
  p("");

  p("## 4. 강약 · 격국 · 용신");
  p("- 강약: " + result.strength.label + " (" + result.strength.pct + "%)");
  p("- 격국: " + result.gyeok.name + " (자평진전)");
  p("- 억부: " + result.yong.ukgbu + " — " + result.yong.ukBuWhy);
  p("- 조후: " + (result.yong.johu ? result.yong.johu + " — " + result.yong.johuWhy : result.yong.johuWhy));
  if (result.yong.tongGwan) p("- 통관: " + result.yong.tongGwan + " — " + result.yong.tongWhy);
  p("- 용신 " + result.yong.yongKo + " / 희신 " + result.yong.huiKo + " / 기신 " + result.yong.giKo + " / 구신 " + result.yong.guKo + " / 한신 " + result.yong.hanKo);
  if (result.yong.boWan) p("- 실제 보완: " + result.yong.boWan + " — " + result.yong.boWanWhy);
  p("");

  p("## 5. 합충형해파 · 공망 · 삼재");
  if (result.relations.length) {
    result.relations.forEach(function (r) {
      p("- " + r.a + (r.b ? "·" + r.b : "") + " : " + r.sa + (r.sb ? "·" + r.sb : "") + " → " + r.kinds.join("·"));
    });
  } else p("- 원국 안에 뚜렷한 합충이 없다.");
  p("- 공망(일주): " + result.gongmang.day.branches.join("·") + " (" + result.gongmang.day.xun + ") / 공망(년주): " + result.gongmang.year.branches.join("·") + " (" + result.gongmang.year.xun + ")");
  if (result.gongmang.detail && result.gongmang.detail.ohaeng) p("- 오행공망: " + result.gongmang.detail.ohaeng.summary);
  if (result.sinsal.samjae) {
    p("- 삼재: " + result.sinsal.samjae.branches.join("·") + " 해가 삼재" + (result.sinsal.samjae.current ? " — " + result.sinsal.samjae.current.year + "년은 " + result.sinsal.samjae.current.phase : ""));
  }
  p("");

  p("## 6. 신살 (" + sin.list.length + "건 · 길 " + sin.counts["길"] + " / 흉 " + sin.counts["흉"] + " / 중립 " + sin.counts["중립"] + ")");
  sin.list.forEach(function (h) {
    p("- **" + h.name + "(" + h.hanja + ")** · " + h.posKo + (h.char ? " " + h.char : "") + " · " + h.grade + " · [" + (h.keys || []).join(", ") + "]");
    p("  - 풀리면: " + h.good);
    p("  - 막히면: " + h.bad);
  });
  p("");

  p("## 7. 물상 장면");
  p("- 일주: " + (mul.ilju ? mul.ilju.gz + " — " + mul.ilju.img : ""));
  if (mul.ilju && mul.ilju.persona) p("- 성정: " + mul.ilju.persona);
  if (mul.ilju && mul.ilju.strength) p("- 강점: " + mul.ilju.strength + " / 그림자: " + mul.ilju.shadow);
  p("- 계절: " + (mul.season ? mul.season.name + " · " + mul.season.sky : ""));
  p("- 일간×월지: " + mul.seasonScene);
  p("- 기후: " + (mul.climate ? mul.climate.label : ""));
  if (mul.scene) mul.scene.lines.forEach(function (l) { p("  - " + l); });
  p("");
  p("### 잘 풀릴 때");
  (mul.well || []).forEach(function (x) { p("- " + x); });
  p("### 막힐 때");
  (mul.blocked || []).forEach(function (x) { p("- " + x); });
  if (mul.gaeun) {
    p("### 개운 포인트");
    p("- 채울 기운: " + mul.gaeun.mainHanja + "(" + mul.gaeun.mainEl + ") · 색 " + mul.gaeun.color + " · 방향 " + mul.gaeun.direction);
    p("- 장소 " + mul.gaeun.place + " / 행동 " + mul.gaeun.act + " / 음식 " + mul.gaeun.food + " / 사람 " + mul.gaeun.people);
    p("- 피할 기운: " + mul.gaeun.avoid.el + " (색 " + mul.gaeun.avoid.color + ", 방향 " + mul.gaeun.avoid.direction + ")");
  }
  p("");

  p("## 8. 운의 흐름");
  p("- 대운: " + result.daeun.line + (result.daeun.current ? " / 지금 " + result.daeun.current.gz + " 대운(" + result.daeun.current.startAge + "~" + result.daeun.current.endAge + "세)" : ""));
  p("");
  p("| 대운 | 나이 | 연도 | 십신 | 12운성 | 12신살 × 육친 | 흐름 |");
  p("|---|---|---|---|---|---|---|");
  result.daeun.list.forEach(function (x) {
    p("| " + x.gz + " | " + x.startAge + "~" + x.endAge + " | " + x.startYear + "~" + x.endYear + " | " + x.tenGodStem + "·" + x.tenGodBranch + " | " + x.unseong + " | " + sibCell(x) + " | " + (x.grade || "-") + " |");
  });
  p("");
  p("| 세운 | 나이 | 간지 | 십신 | 12신살 × 육친 | 등급 | 주요 작용 | 시제 |");
  p("|---|---|---|---|---|---|---|---|");
  result.seun.forEach(function (x) {
    var sy = x.tense || spyTenseOfYear(x.year, today);
    var ey = (x.isYearEnd !== undefined) ? x.isYearEnd : (x.year === today.year && today.month >= 11);
    p("| " + x.year + " | " + x.age + " | " + x.gz + " | " + x.tenGodStem + "·" + x.tenGodBranch + " | " + sibCell(x) + " | " + x.grade + " | " + (x.tags || []).slice(0, 3).map(function (t) { return t.t; }).join(", ") + " | " + spyYearTenseLabel(sy, ey) + " |");
  });
  p("");
  /* 내년(YEAR+1) 월운 — analyze()의 months.next, 없으면 getMonthPillars 로 그 자리에서 계산 */
  var nextYear = (result.months && result.months.nextYear) || (result.months && result.months.year ? result.months.year + 1 : null);
  var nextList = (result.months && result.months.next) || null;
  if (!nextList && result.months && result.months.year) {
    try {
      var dayP = result.pillars[2] || {};
      nextList = spyGetMonthPillars(nextYear, dayP.stem, {
        natal: result.pillars.map(function (x) { return x.branch; }),
        gender: result.input && result.input.gender
      });
    } catch (e) { nextList = null; }
  }
  if (result.months && result.months.list) {
    p("### " + result.months.year + "년 월운");
    p("| 월 | 간지 | 십신 | 12신살 × 육친 | 등급 | 시제 |");
    p("|---|---|---|---|---|---|");
    result.months.list.forEach(function (m) { p("| " + monthYm(m) + " | " + m.gz + " | " + m.tenGodStem + "·" + m.tenGodBranch + " | " + sibCell(m) + " | " + m.grade + " | " + spyTenseLabel(monthTense(m)) + " |"); });
    p("");
  }
  if (nextList && nextList.length) {
    p("### " + nextYear + "년 월운 (내년)");
    p("| 월 | 간지 | 십신 | 12신살 × 육친 | 등급 | 시제 |");
    p("|---|---|---|---|---|---|");
    nextList.forEach(function (m) { p("| " + monthYm(m) + " | " + m.gz + " | " + m.tenGodStem + "·" + m.tenGodBranch + " | " + sibCell(m) + " | " + (m.grade || "-") + " | " + spyTenseLabel(monthTense(m)) + " |"); });
    p("");
  }
  p("### 12신살 × 육친 — 현실 사건으로 옮긴 문장");
  p("- 기준: 일지(" + (result.pillars[2] ? result.pillars[2].gz.charAt(1) : "") + ")를 먼저 보고, 년지 기준이 다르면 괄호 안에 함께 적었다.");
  if (result.daeun.current) sibBullet("지금 대운", result.daeun.current);
  if (result.daeun.next) sibBullet("다음 대운", result.daeun.next);
  var seenYm = {};
  result.months.list.forEach(function (m) { var k = monthYm(m); seenYm[k] = 1; if (!m.sinsal12) return; sibBullet(k, m); });
  if (nextList) nextList.forEach(function (m) { var k = monthYm(m); if (seenYm[k]) return; seenYm[k] = 1; if (!m.sinsal12) return; sibBullet(k, m); });
  p("");

  p("## 9. 갈래별 판정");
  p("### 직업");
  p("- " + result.career.label + " — " + result.career.reason);
  result.career.paras.forEach(function (x) { p("- " + x); });
  p("- 산업: " + result.career.industries.slice(0, 6).join(" / "));
  p("- 직무: " + result.career.roles.join(" / "));
  p("- 형태: " + result.career.forms.join(" / "));
  p("- 지금 대운 기준 " + (result.career.perspective || []).map(function (x) { return x.label + " " + x.pct + "%"; }).join(" · "));
  if (result.career.nextDaeun) p("- 다음 대운(" + result.career.nextDaeun.daeun + ", " + result.career.nextDaeun.age + "세~) 에서는 " + result.career.nextDaeun.label);
  p("");
  p("### 이동수 · 해외운");
  p("- 원국 역마: " + (result.move.natalMa.length ? result.move.natalMa.join(", ") : "원국에 역마 자리가 없다") + " / 역마 지지 " + result.move.maBranches.join("·"));
  p("- " + result.move.line);
  result.move.best.slice(0, 3).forEach(function (x) {
    p("- " + x.year + "년 " + x.gz + " : 이동 " + x.moveScore + " · 해외 " + x.abroadScore + (x.abroadWhy.length ? " (" + x.abroadWhy.join(", ") + ")" : "") + " — " + x.verdict);
  });
  p("");
  p("### 이성 · 결혼");
  result.marriage.natal.forEach(function (x) { p("- " + x); });
  p("- " + result.marriage.line);
  result.marriage.best.slice(0, 3).forEach(function (x) {
    p("- " + x.year + "년 " + x.gz + " : 배우자성 " + x.spouseStar + " · " + (x.kinds.length ? x.kinds.join("·") : "일지 관계 없음") + " · 점수 " + x.score);
  });
  p("");
  p("### 건강 · 사고 주의");
  p("- " + result.health.line);
  if (result.health.cautionSinsal.length) p("- 주의 신살: " + result.health.cautionSinsal.join(", "));
  result.health.top.slice(0, 3).forEach(function (x) {
    p("- " + x.year + "년 " + x.gz + " : 위험도 " + x.risk + " · 살필 곳 " + x.care + " · " + x.unseong);
  });
  p("");

  p("## 10. 한 줄 · 세 줄 요약");
  p("- " + result.story.oneLine);
  result.story.threeLines.forEach(function (x) { p("- " + x); });
  p("");

  if (userSituation) {
    p("## 11. 지금 물어본 상황");
    p(userSituation);
    p("");
  }

  p("## 12. 해석 지침 (AI에게)");
  p("- 위 데이터만 근거로 쓴다. 없는 신살·격국·간지를 만들어내지 않는다.");
  p("- 전문용어는 처음 한 번만 괄호로 풀어 쓰고, 이후에는 일상어로 말한다.");
  p("- 결론 → 근거(어느 기둥·어느 글자·어느 운) → 지금 할 일 순서로 쓴다.");
  p("- 좋다·나쁘다로 단정하지 않고 '잘 풀릴 때 / 막힐 때' 두 갈래로 나눠 말한다.");
  p("- 시기(연·월)를 말할 때는 세운·월운 표의 실제 간지를 인용한다.");
  p("- 시제: 오늘(" + today.year + "년 " + today.month + "월 " + today.day + "일) 기준이다. 세운·월운 표의 시제 열을 그대로 따르고, [지남(과거)]·[지나간 해]는 이미 지난 과거이므로 앞으로 올 좋은 달·조심할 달처럼 쓰지 않는다(과거형 회고만). 앞으로의 조언은 [이번 달]·[올해]·[다가올 달]·[다가올 해], 특히 내년(" + (today.year + 1) + "년) 세운·월운으로 한다.");
  if (today.month >= 11) p("- 연말(" + today.year + "년 " + today.month + "월): 올해 세운은 마무리·매듭으로 짚고, 실행·이직·재물·인연 조언은 내년(" + (today.year + 1) + "년) 세운·월운을 중심으로 쓴다.");
  p("- 대운·세운·월운의 12신살은 일지 기준을 먼저 말하고, 년지 기준이 다르면 괄호 안 값을 덧붙인다. 그 신살이 걸린 육친(비겁·식상·재성·관성·인성)의 자리에서 실제 사건을 골라 말한다.");
  p("- 의료·법률·투자 판단은 참고로만 말하고 전문가 확인을 권한다.");
  p("");
  return L.join("\n");
}

/* ---------- E-7. 내보내기 ---------- */
var SPY_API = {
  version: SPY_VERSION,
  defaults: SPY_DEFAULTS,
  analyze: spyAnalyze,
  getMonthPillars: spyGetMonthPillars,
  buildStoryPromptContext: spyBuildStoryPromptContext,
  /* 기준 날짜·시제 — 다른 HTML 에서도 같은 규칙을 쓰고 싶을 때 */
  tense: {
    today: spyTodayOf,
    of: spyTenseOf,
    ofYear: spyTenseOfYear,
    ofYm: spyTenseOfYm,
    label: spyTenseLabel,
    yearLabel: spyYearTenseLabel
  },
  /* 개별 계산을 직접 쓰고 싶을 때 */
  computeChart: computeChart,
  buildDaeun: buildDaeun,
  buildMonths: buildMonths,
  evalFlow: evalFlow,
  yearSummary: yearSummary,
  seunDeep: seunDeep,
  seunFiveYear: seunFiveYear,
  sinsal: spySinsal,
  /* 12신살 × 육친 — 단독 호출용 */
  sinsal12Of: spySinsal12Of,
  sinsal12For: spySinsal12For,
  sinsal12Text: spySinsal12Text,
  sinsal12Name: spySib12Name,
  famOf: spyFamOf,
  famLabel: spyFamLabel,
  iljuMulsang: spyIljuMul,
  scene: spyScene,
  lunarToSolar: spyLunarToSolar,
  solarToLunar: spySolarToLunar,
  lunarText: spyLunarText,
  constants: {
    STEMS: STEMS, STEM_KO: STEM_KO, BRANCHES: BRANCHES, BRANCH_KO: BRANCH_KO,
    EL_KO: EL_KO, EL_HANJA: EL_HANJA, TG: TG, SS_NAMES: SS_NAMES,
    tenGod: tenGod, unseong: unseong, relations: relations
  },
  data: {
    ilju60: SPY_ILJU,
    scene12: SPY_SCENE12,
    season: SPY_SEASON,
    sinDb: SPY_SIN_DB,
    s12: SPY_S12,
    sinsal12: { short: SPY_SIB_SHORT, famOrder: SPY_FAM_ORDER, fam: SPY_SIB_FAM, plain: SPY_SIB_PLAIN, tgFam: SPY_TG_FAM },
    gaeun: SPY_GAEUN
  }
};
if (typeof module !== "undefined" && module.exports) module.exports = SPY_API;
return SPY_API;

});
