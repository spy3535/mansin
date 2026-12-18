# spysaju.js 가이드 — 통합 정통명리 · 물상 · 신살 엔진

`spysaju.js` 하나로 사주 원국 계산부터 격국·억부·조후·용신, 확장 신살, 60갑자 물상,
대운·세운·월운(12신살 × 육친 포함), 직업·이동·결혼·건강 판정, 그리고 AI에 그대로 넣을 스토리
프롬프트까지 나옵니다.
**외부 의존성 0건 · 단일 파일(UMD)** 이라 인터넷 없이도 폰 브라우저에서 바로 돕니다.

| 항목 | 값 |
|---|---|
| 파일 | `downloads/spysaju.js` (= `work/saju/spysaju.js`, 바이트 완전 일치) |
| 크기 | 668,056 바이트 (약 652KB) |
| 버전 | 1.0.0 |
| 의존성 | 없음 (외부 URL 0건, 라이브러리 0개) |
| 기본 기준 | 진태양시 −30분 적용 · 야자시(23시 이후에도 일주 유지) |
| 검증 | V8(Node 경로) 201/201 · Chromium(브라우저 경로) 10/10 통과 |

---

## 1. 30초 시작

### 브라우저 (HTML 한 장)

```html
<script src="spysaju.js"></script>
<script>
  const r = SpySaju.analyze({ name: "홍길동", gender: "남", date: "1969-10-16", time: "02:00" });
  console.log(r.pillarsText);           // 己酉 甲戌 甲子 乙丑
  console.log(r.sinsal.list.length);    // 15  (신살 건수)
  console.log(r.mulsang.scene.lines);   // 원국 물상 장면(문단 배열)

  // AI에게 그대로 붙여 넣을 마크다운
  const ctx = SpySaju.buildStoryPromptContext(r, "퇴직을 앞두고 재취업과 1인 사업 사이에서 고민");
  document.body.innerText = ctx;
</script>
```

### Node.js

```js
const SpySaju = require("./spysaju.js");
const r = SpySaju.analyze({ date: "1993-07-17", time: "23:00", gender: "여" });
console.log(r.pillarsText);                        // 癸酉 己未 己亥 乙亥
console.log(SpySaju.getMonthPillars(2027, "己").map(m => m.mm + "월 " + m.gz).join(", "));
// 1월 辛丑, 2월 壬寅, 3월 癸卯, 4월 甲辰, … 11월 辛亥, 12월 壬子
```

---

## 2. `analyze(input, options)` — 전체 분석

### 2-1. 입력 형식 (여러 모양을 받습니다)

```js
// ① 낱개로
{ name: "홍길동", gender: "남", y: 1969, m: 10, d: 16, hh: 2, mm: 0, timeKnown: true }

// ② 문자열로 (편함)
{ name: "홍길동", gender: "남", date: "1969-10-16", time: "02:00" }
{ date: "1969-10-16" }                     // 시각 모름 → 시주 없이 계산
{ birth: "1969-10-16 02:00" }              // 한 덩이로
{ date: "19691016", time: "0200" }         // 붙여 써도 됨

// ③ 음력으로 (윤달은 lunarLeap:true)
{ calendar: "lunar", y: 1993, m: 5, d: 28, time: "23:00", gender: "여" }
{ calendar: "음력", y: 2026, m: 1, d: 1, lunarLeap: false }
```

| 필드 | 뜻 | 기본 |
|---|---|---|
| `name` | 이름(표시용, 계산과 무관) | `""` |
| `gender` | `"남"`/`"여"` (`male`·`female`·`M`·`F`·`女` 인식) | `"남"` |
| `date` / `y,m,d` | 양력 생년월일 | 필수 |
| `time` / `hh,mm` | 출생시각 `"02:00"`, `"0200"`, `"2시"`, `"모름"` | 모름 |
| `timeKnown` | `false`면 시주를 만들지 않음 | `time` 입력 여부 |
| `calendar` | `"solar"`(기본) / `"lunar"`(음력) | solar |
| `lunarLeap` | 윤달 여부 | `false` |
| `solarCorrection` | 진태양시 −30분 보정 (`trueSolar`로도) | **true** |
| `nextDayAt23` | 23시 이후 일주를 다음 날로 넘김(조자시) | **false**(야자시) |

> **기본값이 곧 한국 통일 기준입니다.** 진태양시 −30분을 적용하고, 23시대 출생은
> 야자시로 보아 일주를 바꾸지 않습니다. 두 값은 호출할 때마다 바꿀 수 있습니다.
> 예: `analyze({..., solarCorrection: false, nextDayAt23: true })`

### 2-2. options

| 키 | 뜻 | 기본 |
|---|---|---|
| `year` | 기준 연도 — 대운 위치, 세운 시작, 월운 연도 | 오늘 날짜의 해 (`meta.today.year`) |
| `seunYears` | 세운을 몇 해 뽑을지 | `10` |
| `now` / `today` | **기준 날짜** — 시제(과거·현재·미래) 판별의 기준. `Date` · `"2026-12-18"` · `{year,month,day}` 모두 받는다 | 오늘(`new Date()`) |

### 2-3. 반환 최상위 키

```
engine, meta, input, notes, lunar, pillars, pillarsText, pillarsKo, hidden, tenGods, unseong,
elements, strength, gyeok, yong, relations, gongmang, sinsal, mulsang,
daeun, seun, months, career, move, marriage, health, story
```

### 2-3-1. `meta.today` · `tense` — 엔진이 스스로 가르는 과거·현재·미래

어떤 HTML에서 부르든 엔진이 **오늘 날짜**(`opts.now`/`opts.today` 미지정 시 `new Date()`)를 기준으로 시제를 판별해 결과에 실어 준다. HTML이 따로 날짜를 계산하지 않아도 된다.

| 위치 | 필드 | 값 |
|---|---|---|
| `result.meta.today` | `{year, month, day, ym, isYearEnd}` | `ym`은 `"2026-12"`, `isYearEnd`는 `month >= 11` |
| `result.seun[]` | `tense`, `isYearEnd` | 연 비교 — `'past'` · `'current'` · `'future'`. `isYearEnd`는 올해이면서 11~12월일 때만 `true` |
| `result.months.list[]` | `tense` | 달 비교 — 2026-12-18 기준 2026.01~2026.11 `'past'`, 2026.12 `'current'`, 2027.01 `'future'` |
| `result.months.next[]` | `tense` | 내년(YYYY+1) 12개월 (`months.nextYear`). 기본 `'future'` |
| `getMonthPillars()` 각 월 | `tense` | `opts.now`/`opts.today`로 기준일을 바꿀 수 있다 |
| `SpySaju.tense` | `today` · `of` · `ofYear` · `ofYm` · `label` · `yearLabel` | 다른 HTML에서도 같은 규칙을 쓸 때: `SpySaju.tense.label(m.tense)` → `"[지남(과거)]"` · `"[이번 달]"` · `"[다가올 달]"` |

```js
const r = SpySaju.analyze({ date: "1969-10-16" }, { now: "2026-12-18" });
r.meta.today;                      // {year:2026, month:12, day:18, ym:"2026-12", isYearEnd:true}
r.seun[0].tense;                   // "current"  (2026)
r.seun[1].tense;                   // "future"   (2027)
r.months.list[0].tense;            // "past"     (2026.01)
r.months.list[11].tense;           // "current"  (2026.12)
r.months.list[12].tense;           // "future"   (2027.01)
r.months.next.length;              // 12         (2027.01~2027.12)
```

| 키 | 내용 |
|---|---|
| `pillars[]` | 년·월·일·시주. `gz`·`tenGodStem`·`tenGodBranch`·`hidden`(지장간 본·중·여)·`unseong`·`kong` |
| `meta` | `today`(오늘 날짜·`isYearEnd`) · `refYear` · `tenseRule` — 시제 판별 기준 |
| `pillarsText` | `"己酉 甲戌 甲子 乙丑"` (한자) |
| `pillarsKo` | `"기유 갑술 갑자 을축"` (한글) |
| `lunar` | 음력 생일 `{y,m,d,leap,text:"음력 1969년 9월 6일"}` |
| `elements.counts` | 오행 개수 `[목,화,토,금,수]` |
| `elements.weighted` | 가중치 분포 — 천간 1.0/1.2/1.0/0.8, 지지 0.8/1.4/1.0/0.7 × 지장간 비중(0.7·0.2·0.1) |
| `strength` | `label`(신강~신약)·`pct`·`details`(득령·득지·득생·득세) |
| `gyeok` | 자평진전 격국 `name`, `main`, `flags` |
| `yong` | 억부·조후·통관 + 용신/희신/기신/구신/한신, `boWan`(실제 보완 오행) |
| `relations[]` | 원국 합·충·형·해·파·자형·삼합·삼형·천간합·천간충 |
| `gongmang` | 일주·년주 순공망과 **오행공망**(그 오행이 용신인지 기신인지까지) |
| `sinsal` | 확장 신살 전체(아래 5장) |
| `mulsang` | 60갑자 일주 물상 + 일간×월지 장면 + 기후 + 장면 문단 + 잘 풀릴 때/막힐 때 + 개운 포인트 |
| `daeun` | 순역행, 대운수, 10개 대운(십신·12운성·**12신살×육친**·등급·태그), `current`, `next` |
| `seun[]` | 향후 10년 — 간지·십신·12운성·**12신살×육친**·등급·태그 + 직업/건강/배우자/자녀 문단(`blocks`) + **`tense`·`isYearEnd`** |
| `months` | `year`·`list`(기준 연도 13개월: 절기 구간·십신·**12신살×육친**·등급·태그·**`tense`**)·`nextYear`·`next`(내년 12개월, 같은 모양) |
| `career` | 직업 4갈래 판정 + 산업·직무·사업형태 + 다음 대운 갈래 |
| `move` | 이동수·해외운 — 역마 자리, 연도별 점수·판정, 상위 3해 |
| `marriage` | 이성·결혼운 — 배우자성·일지 신살, 연도별 점수, 상위 3해 |
| `health` | 건강·사고 — 한난조습, 주의 신살, 연도별 위험도·살필 부위 |
| `story` | `oneLine`(한 줄), `threeLines`(겉모습·흐름·조심) |

### 2-4. 실제 출력 발췌 (1969-10-16 02:00 남)

```json
{
  "pillarsText": "己酉 甲戌 甲子 乙丑",
  "lunar": { "y": 1969, "m": 9, "d": 6, "text": "음력 1969년 9월 6일" },
  "daeun": { "forward": false, "num": 2, "current": { "gz": "戊辰", "startAge": 52, "endAge": 61, "startYear": 2020 } },
  "sinsal": {
    "list": [
      { "name": "천을귀인", "hanja": "天乙貴人", "pos": "시지", "grade": "길",
        "keys": ["보호","인복","막힘 해소"],
        "good": "막힌 일이 사람을 통해 풀린다. 결정적인 순간에 소개·추천·조언이 들어온다.",
        "bad": "귀인을 기다리기만 하면 인연이 스쳐 간다. 먼저 손을 내밀어야 문이 열린다.",
        "story": "시지(자녀·말년·현장)에 천을귀인이 앉아, 일이 막힐 때 나를 끌어 줄 사람이 그 자리에서 나타난다." }
    ],
    "counts": { "길": 7, "흉": 3, "중립": 5 }
  },
  "mulsang": {
    "scene": { "title": "9월(戌月) 甲木 — 물 위에 뜬 큰 나무",
      "lines": [
        "계절 : 9월(戌月), 낙엽이 지고 공기가 바싹 마른 날.",
        "일간 : 늦가을의 갑목 — 낙엽이 지고 줄기만 남았다. 베어 쓸 때가 왔다는 뜻이다.",
        "일주 : 물 위에 뜬 큰 나무 — 뿌리는 물을 타고 강을 건너는 돛대.",
        "기후 : 寒 — 찬 공기, 따뜻한 불이 필요하다. 낙엽이 지고 공기가 바싹 마른 날.",
        "지형 : 년지 酉 · 월지 戌 — 害: 안개가 끼어 앞이 흐려지는 결."
      ] }
  }
}
```

---

## 3. `getMonthPillars(year, dayStem, opts)` — 임의 연도 12개월

```js
SpySaju.getMonthPillars(2027, "己");
// 또는 index: getMonthPillars(2027, 5) / 한글: getMonthPillars(2027, "기")
```

* `dayStem`은 십신을 붙이는 기준(일간)입니다. index(0~9)·한자·한글 모두 받습니다.
* 달의 경계는 **절기**입니다. 1월은 소한(丑月), 2월은 입춘(寅月) … 12월은 대설(子月).
* `opts.natal`(지지 index 배열) 또는 `opts.chart`(computeChart 결과)를 주면 그 달 지지와
  원국 지지의 **합·충·형·해**까지 붙습니다.

| 필드 | 내용 |
|---|---|
| `mm`, `label`, `gz` | 3 / `"2027년 3월"` / `"癸卯"` |
| `sajuYear`, `sajuYearGz` | 1월은 전년(입춘 전)으로 잡힘 — 2027년 1월은 `丙午`년 辛丑월 |
| `tenGodStem`, `tenGodBranch`, `unseong` | 십신·12운성 |
| `term` | `{name:"경칩", from:"2027.03.06 11:04", to:"2027.04.05 15:20"}` |
| `rels[]`, `stemRels[]` | (원국을 주면) 지지 합충, 일간과의 천간합/충 |
| `tense` | **기준 날짜 대비 시제** — `'past'` · `'current'` · `'future'` (`opts.now`/`opts.today` 미지정 시 오늘) |
| `sinsal12` | **12신살 × 육친** — 일지 기준·년지 기준 이름, 십신, 육친 그룹, 현실 사건 문장 (아래 5-1장) |

`sinsal12`는 원국의 일지·년지가 필요합니다. `opts.chart`(computeChart 결과), `opts.natal`
(`[년,월,일,시]` 지지 index) 중 하나를 주거나 `opts.dayBranch`·`opts.yearBranch`를 직접 넘기세요.
`opts.now` · `opts.today`(또는 `opts.refDate`)로 기준 날짜를 바꾸면 그 월의 `tense`가 달라집니다(고정 검증용).
원국이 없으면 `sinsal12: null` 입니다. `opts.gender`(`"남"`/`"여"`)는 육친 이름을 가릅니다.

2027년 실제 출력:

```
1월 辛丑(축월)  2월 壬寅  3월 癸卯  4월 甲辰  5월 乙巳  6월 丙午
7월 丁未  8월 戊申  9월 己酉  10월 庚戌  11월 辛亥  12월 壬子
```

---

## 4. `buildStoryPromptContext(result, userSituation, opts)` — AI·HTML 연동

`analyze()` 결과를 **마크다운 텍스트**로 정리합니다. 제미나이·GPT 같은 AI에 그대로 붙이거나,
HTML 템플릿 변수에 꽂으면 됩니다. 약 9,000~12,000자.

```js
const ctx = SpySaju.buildStoryPromptContext(r, "2027년 3월 퇴직 예정, 재취업과 1인 사업 사이에서 고민");
// ctx 를 프롬프트에 넣고 "위 데이터만 근거로 상담해 줘" 라고 지시
```

들어 있는 절(節):

0. **`[기준 시점 — 반드시 지킬 것]`** — 맨 앞에 자동 삽입. 오늘 날짜(`YYYY년 M월 D일`), `1월~M-1월`은 지난 과거(미래형 조언 금지), `M >= 11`이면 올해는 정리·매듭·내년(YYYY+1) 세운·월운 중심
1. 기본(양·음력, 진태양시/야자시 적용 여부, 사주 여덟 글자)
2. 원국 · 지장간 · 십신 · 12운성 (표)
3. 오행 분포(가중치)
4. 강약 · 격국 · 억부/조후/통관 · 용신·희신·기신·구신·한신
5. 합충형해파 · 공망(오행공망 포함) · 삼재
6. 신살 — 이름·한자·자리·길흉·키워드·풀릴 때/막힐 때
7. 물상 장면 — 일주·계절·일간×월지·기후·장면 문단·잘 풀릴 때/막힐 때·개운 포인트
8. 운의 흐름 — 대운 표, 세운 10년 표, 월운 표 (**모두 `12신살 × 육친` 열**, 세운·월운은 **`시제` 열**)
   + `### YYYY+1년 월운 (내년)` 12개월 표(기본 포함)
   + `### 12신살 × 육친 — 현실 사건으로 옮긴 문장`(지금·다음 대운 + 올해·내년 월운)
9. 갈래별 판정 — 직업/이동·해외/결혼/건강
10. 한 줄·세 줄 요약
11. (넘기면) 지금 물어본 상황
12. **해석 지침** — 없는 신살을 만들지 말 것, 결론→근거→할 일 순서, 단정 대신 두 갈래로 말할 것, **시제 열 준수(지남(과거)는 회고만)** 등

시제 열의 값: `[지남(과거)]` · `[이번 달]` · `[다가올 달]` (세운은 `[지나간 해]` · `[올해 · 연말(마무리)]` · `[다가올 해]`).
`buildStoryPromptContext(result, opts)` 두 인자로 불러도 되며, 기준 날짜는 `result.meta.today`를 먼저 쓰고 없으면 `opts.now`/`opts.today`, 그것도 없으면 오늘을 씁니다. `opts`로 `opts.now`를 줘도 `result.meta.today`가 있으면 그 값이 기준입니다.

---

## 5. 확장 신살 — 42종 + 12신살×육친

`result.sinsal.list[]` 한 건의 모양:

```js
{ name, hanja, cat, grade, basis, pos, posKo, char, branch,
  keys: [...], good: "풀릴 때", bad: "막힐 때", story: "한 줄", by: "찾은 근거", note: "학파 차이(있으면)" }
```

| 갈래 | 신살 | 기준 |
|---|---|---|
| 귀인·길신 | 천을귀인 · 천덕귀인 · 월덕귀인 · 태극귀인 · 문창귀인 · 문곡귀인 · 학당귀인 · 관귀학관 · 암록 · 금여록 · 천주귀인 · 복성귀인 · 천복귀인 · 건록 · 제왕 | 일간(천덕·월덕은 월지) |
| 12신살 | 겁살 · 재살 · 천살 · 지살 · 도화살(연살) · 월살 · 망신살 · 장성살 · 반안살 · 역마살 · 육해살 · 화개살 | 년지·일지 **양쪽 모두** |
| 특수살 | 양인살 · 비인살 · 괴강살 · 백호대살 · 현침살 · 홍염살 · 귀문관살 · 원진살 · 고란살 · 고신살 · 과숙살 · 급각살 · 단교관살 | 일주·지지 짝·월지·년지 |
| 공망·삼재 | 공망(순공망 + **오행공망**) · 삼재(들/눌/날) | 일주·년주 순, 년지 삼합 |

추가로 `sinsal.twelve`에 년지 기준·일지 기준 12신살 표가 따로 담깁니다.

```js
r.sinsal.twelve.year.row  // [{pos:"년지", char:"酉", name:"장성살", hanja:"將星"}, …]
r.sinsal.gongmang.ohaeng  // { list:[{branch:"戌", elKo:"토", role:"기신", read:"…"}], summary:"토 공망(기신) · 수 공망(용신)" }
r.sinsal.samjae           // { branches:["寅","卯","辰"], current:{year, phase:"들삼재"}, years:[…] }
```

**학파 차이는 숨기지 않고 `note`에 적었습니다.**

* 양인살 — 음간은 辰未戌丑설과 寅巳申亥설이 갈림(표 값은 辰未戌丑)
* 괴강살 — 戊辰은 일설(정격 5개 + 일설 1개)
* 고란살 — 정격 5개(甲寅·乙巳·丁巳·戊申·辛亥)와 광의 4개(丙午·壬子·戊午·壬寅)를 구분
* 복성귀인 — 한 글자 표와 두 글자 표가 있음(한 글자 표 채택)
* 관귀학관 — 申·巳를 함께 보는 표가 있음(한 글자 표 채택)

---

## 5-1. 12신살 × 육친 — `sinsal12Of` · `sinsal12For` · `sinsal12Text`

12신살(삼합국 기준 12종)이 **어느 육친 자리(십신 5대 그룹)에 걸렸는지**로 현실 사건을 가릅니다.
12종 × 5그룹 = **60조합**이고, 성별이 육친의 이름을 가릅니다(남: 재성=배우자 / 여: 관성=배우자).

```js
// 1) 지지 하나 + 기준 지지 하나 → 12신살 × 십신 한 건
const s = SpySaju.sinsal12Of(7, 0, "정재", "남");   // 未 · 일지 子 · 정재 · 남
s.name;    // "천살"          (표시용 이름 — 도화·망신·장성처럼 짧은 이름)
s.full;    // "천살"          (12신살 표의 정식 이름 — "도화살" 등)
s.alt / s.hanja / s.grade / s.keys / s.good / s.bad;
s.tenGod;  // "정재"   s.fam;  // "재성"   s.famKo; // "재성(돈·거래·배우자·아버지)"
s.text;    // "날씨·사고·제도 변화처럼 밖에서 온 일로 돈의 흐름이 꺾인다"  ← 60조합 문장

// 2) 한 해·한 달의 지지 → 일지 기준 + 년지 기준을 한 덩어리로
const e = SpySaju.sinsal12For(7, chart, "정재", "남");
e.name; e.alt;      // "천살" / "월살"(년지 기준이 다를 때만)
e.day; e.year;      // 기준별 상세 (일지 子 기준 / 년지 酉 기준)
e.line;             // "일지 子 기준 12신살 천살(년지 酉 기준 월살) · 육친 정재(재성(...)) → …"

// 3) 이름·십신만으로 문장 하나 (이름은 '도화'·'도화살'·'년살' 모두 받습니다)
SpySaju.sinsal12Text("도화살", "편재", "여");

// 4) 이름·십신 도우미
SpySaju.sinsal12Name(7, 0);   // "천살"   SpySaju.famOf("편관");  // "관성"
SpySaju.famLabel("관성", "여"); // "관성(직장·직함·배우자)"
```

* 지지는 index(0~11)·한자(`"未"`)·한글(`"미"`) 모두 받습니다. 잘못된 입력이면 `null`(또는 `""`).
* 지지 인자는 일지→년지 순서입니다: `sinsal12Of(그 지지, 기준 지지, 십신, 성별)`.
* `analyze()` 결과의 `daeun.list[]`·`seun[]`·`months.list[]`, `getMonthPillars()`의 각 월 객체에
  `sinsal12`가 기본으로 실려 나옵니다. 표는 `SpySaju.data.sinsal12`(`short`·`fam`·`plain`·`famOrder`·`tgFam`).
* 기준은 **일지(日支)를 먼저** 보고, 년지 기준이 다르면 `alt`에 함께 담습니다.

### 12신살 12종 × 육친 5그룹

| 신살 | 결 | 신살 | 결 |
|---|---|---|---|
| 겁살 | 빼앗김·경쟁·돌발 지출 | 월살 | 가림·지연·고독 |
| 재살 | 관재·구설·수재 | 망신 | 드러남·구설·체면 |
| 천살 | 뜻밖·하늘 일·고립 | 장성 | 중심·통솔·책임 |
| 지살 | 자리 옮김·이사·출장 | 반안 | 승진·출세·안장 |
| 도화(년살) | 매력·인기·연애 | 역마 | 이동·해외·변화 |
| 육해 | 얽힘·방해·육친 마찰 | 화개 | 몰입·고독·전문성 |

육친 5그룹은 `비겁`(동료·형제·경쟁) · `식상`(표현·후배·자녀) · `재성`(돈·거래·배우자·아버지) ·
`관성`(직장·직함·자녀·규제) · `인성`(문서·공부·집·어머니) 입니다.

---

## 6. 물상 엔진

### 6-1. 60갑자 일주 (`SpySaju.data.ilju60`)

일주마다 다섯 가지가 들어 있습니다.

```js
SpySaju.data.ilju60["甲子"];
// { img: "물 위에 뜬 큰 나무 — 뿌리는 물을 타고 강을 건너는 돛대",
//   persona: "생각이 깊고 물 흐르듯 유연하다…",
//   strength: "지혜와 적응력…",
//   shadow: "생각이 많아 결정이 늦다…",
//   key: ["지혜","유연","큰 그림"] }
```

### 6-2. 일간 × 월지 120칸 (`SpySaju.data.scene12`)

`scene12[일간index][지지index]` — 예: `scene12[0][2]` = 정월의 갑목.

```
"정월의 갑목 — 얼음 풀린 산기슭에서 첫 물을 올린다. 아직 찬 기운이 남아 새순이 더디다."
"한여름의 임수 — 마르는 강, 물이 줄면 바닥의 돌이 드러난다."
```

### 6-3. 장면 합성 (`result.mulsang`)

① 계절·기후(한난조습) → ② 일간×월지 장면 → ③ 일주 물상 → ④ 합충형해를 **지형 변화**로
(합=물길이 모여 못, 충=둑이 터짐, 형=바위가 갈라짐, 해=안개, 파=금) → ⑤ 십성 배치를
지형으로(재성 많으면 들에 곡식, 관성 많으면 검문소) → ⑥ 신살을 **소품**으로
(역마=사방으로 뻗은 길, 화개=안개 낀 수도원, 공망=빈집) → ⑦ 잘 풀릴 때 / 막힐 때 →
⑧ 개운 포인트(색·방향·장소·행동·음식·사람).

---

## 7. 저수준 API

| 함수 | 용도 |
|---|---|
| `computeChart(inp)` | 원국·오행·지장간·강약·격국·용신·신살(기존)·관계까지 계산한 chart 객체 |
| `buildDaeun(chart)` | 대운 10개(순역행·대운수·시작 나이) |
| `buildMonths(chart, year)` | 그 해 13개월 월운(절기 구간·평가·태그) |
| `yearSummary(chart, year)` | 한 해 세운 요약(문장 배열) |
| `seunDeep(chart, year)` / `seunFiveYear(chart, year)` | 세운 상세 / 5년 요약 |
| `evalFlow(chart, stem, branch, label, daeun)` | 임의 간지의 흐름 평가(점수·등급·태그) |
| `sinsal(chart)` | 확장 신살 전체 |
| `sinsal12Of(branch, baseBranch, tenGod, gender)` | 12신살 하나 × 십신 하나(단독 호출) |
| `sinsal12For(branch, chart, tenGod, gender)` | 지지 하나 → 일지·년지 기준 12신살 + 육친 결합 |
| `sinsal12Text(name, tenGod, gender)` / `sinsal12Name(b, base)` | 60조합 문장 / 12신살 이름 |
| `famOf(tenGod)` / `famLabel(fam, gender)` | 십신 → 육친 그룹 / 육친 이름 |
| `iljuMulsang(dayStem, dayBranch)` | 일주 물상 한 건 |
| `scene(chart, sinsal)` | 원국 장면 |
| `lunarToSolar(y, m, d, leap)` / `solarToLunar(ts)` | 음양력 변환 |
| `constants` | `STEMS`·`BRANCHES`·`tenGod`·`unseong`·`relations` 등 |
| `data` | `ilju60`·`scene12`·`season`·`sinDb`·`s12`·`sinsal12`(12신살×육친 60조합)·`gaeun` |

---

## 8. 검증

```bash
# ① Node 경로 (CommonJS require) — 이 작업 환경에는 node 바이너리가 없어
#    Node와 같은 V8 엔진(py_mini_racer)으로 module/require 를 그대로 흉내 내 실행
python3 work/saju/verify_spysaju_node.py

# ② 브라우저 경로 — 실제 Chromium이 <script src="./spysaju.js"> 로 로드해 실행
LD_LIBRARY_PATH=/workspace/.cache/pwlibs/root/usr/lib/x86_64-linux-gnu \
  python3 work/saju/verify_spysaju_dom.py

# ③ 엔진 재빌드 (core.js + 확장 모듈 → spysaju.js, downloads 복사·바이트 대조)
python3 work/saju/build_spysaju.py
```

결과: **① 201/201 통과 · ② 10/10 통과(콘솔 에러 0건, 외부 요청 0건)**

고정 검증값:

| 검증 | 기대값 | 결과 |
|---|---|---|
| 1969-10-16 02:00 남 | 己酉·甲戌·甲子·乙丑, 대운수 2, 역행, 6위 戊辰(52세) | 일치 |
| 1993-07-17 23:00 여 | 癸酉·己未·己亥·乙亥 | 일치 |
| 2027년 3·4·11월 | 癸卯 · 甲辰 · 辛亥 | 일치 |
| 2027년 1월 | 辛丑 (丙午년 축월) | 일치 |
| 음력 변환 | 2026 설날 = 2026-02-17, 2028 윤5/1 = 2028-06-23, 1969-10-16 = 음 9/6 | 일치 |
| 설날 표본 30개 해(1930~2030) | 한국천문연구원 음양력과 대조 | 30/30 일치 |
| 다중 샘플 8건 | 에러 0, 신살 다수, 물상·스토리 비어 있지 않음, 대운·세운·월운 모두 `sinsal12` | 통과 |
| 12신살×육친 60조합 | 12신살 × 5그룹 모두 문장이 채워짐 | 60/60 |
| 지지×기준지지 | 144칸이 12종을 정확히 한 번씩(순환) | 일치 |
| 사주 A 검산 | 未·일지 子 = 천살(년지 酉 = 월살), 戊辰 대운 = 화개(년지 = 천살), 2027.01 = 반안 | 일치 |
| 시제(기준일 2026-12-18) | 세운 2026 current·isYearEnd, 2027 future / 월운 2026.01~11 past, 2026.12 current, 2027.01 future / 내년 월운 12개 future | 일치 |
| 시제(기준일 2026-06-15) | 월운 2026.05 past · 2026.06 current · 2026.07 future / isYearEnd false | 일치 |

---

## 9. 알려진 한계 · 주의

1. **음력 1961년 이전** — 한국 표준시가 여러 번 바뀌었습니다(1908~1911 UTC+8:30 등).
   이 엔진은 전 구간을 KST(UTC+9)로 계산하므로 1961년 이전 음력은 하루 어긋날 수 있습니다.
   (설날 표본 30개 해 대조에서는 모두 일치했습니다.)
2. **신살은 학파가 갈립니다.** 이 엔진이 채택한 표는 가이드 5장에 적었고, 갈리는 항목은
   결과의 `note`에 남깁니다. 다른 만세력과 다르면 대개 계산 오류가 아니라 채택 표의 차이입니다.
3. **절기 계산** — 저정밀 태양 황경식(오차 약 0.01°, 시각 기준 ±15분)을 씁니다. 절입일
   자정 무렵 출생은 만세력과 하루 다를 수 있습니다.
4. **미래 연도** — 2100년까지 계산되지만, 먼 미래일수록 절기·삭 계산 오차가 커집니다.
5. **해석의 책임** — 이 엔진은 전통 명리의 계산·해석 도구입니다. 의료·법률·투자 판단의
   근거로 쓰지 말고 참고로만 쓰세요.

---

## 10. 파일 구조 · 재빌드

```
work/saju/
  core.js                 # 기존 정통명리 엔진(자평진전·적천수·궁통보감·대운·직업·이동·결혼·건강)
  spy/00_head.js          # UMD 래퍼 시작
  spy/40_lunar.js         # 음양력 변환(삭·중기 천문 계산)
  spy/50_sinsal.js        # 확장 신살 42종 + 해설 + 12신살×육친 60조합(sinsal12)
  spy/60_ilju.js          # 60갑자 일주 물상
  spy/70_scene.js         # 일간×월지 120칸 + 장면·개운
  spy/80_api.js           # analyze · getMonthPillars · buildStoryPromptContext
  spy/99_tail.js          # UMD 종료
  build_spysaju.py        # 위를 합쳐 spysaju.js 생성 + downloads 복사(바이트 대조)
  spysaju.js              # 산출물
  verify_spysaju.js       # 검증(Node·브라우저 공용)
  verify_spysaju_node.py  # ① Node 경로 실행기
  verify_spysaju_dom.py   # ② Chromium 실행기
  spysaju_verify.html     # ② 브라우저 검증 페이지
downloads/
  spysaju.js              # 배포본 (work/saju/spysaju.js 와 바이트 일치)
  spysaju_가이드.md        # 이 문서
```

신살 표나 물상 문장을 고칠 때는 `work/saju/spy/*.js` 를 고치고 `build_spysaju.py` 를 다시
돌린 뒤, 두 검증 스크립트를 실행하면 됩니다.
