---
name: dahoe
description: 차 계정 인스타그램의 새 게시물을 읽어 앱의 「다회 일정」 탭 데이터(src/data/dahoe.ts)를 갱신하고 main 에 푸시한다. 계정 목록은 웹 화면(관리자)이나 npm run dahoe:accounts 로 관리한다. "다회 일정 정리", "다회 업데이트", "/dahoe", "/dahoe add 계정", "/dahoe remove 계정" 처럼 요청할 때 쓴다.
---

# 다회 일정 갱신

- **살펴볼 계정 목록은 저장소(Supabase `dahoe_accounts` 테이블, 로컬이면 `.data/dahoe-accounts.json`)에 있다.** 관리자는 웹의 「다회 일정」 탭 → 「계정 관리」에서 계정을 더하거나 뺀다. 스킬은 `npm run -s dahoe:accounts` 로 목록(JSON)을 읽는다. 테이블이 아직 없으면 처음 계정들(`DAHOE_ACCOUNTS`)이 나오고, 이때는 사용자에게 `supabase/migrations/20261214000000_dahoe_accounts.sql` 을 실행해 달라고 알린다.
- `src/data/dahoe.ts`: 앱 「다회 일정」 탭이 그리는 다회 데이터이고, 이 스킬이 고치는 유일한 앱 파일이다.
  - `DAHOE_ACCOUNTS`: 처음 계정들. 테이블이 없을 때만 쓰는 기본값이라 갱신할 때 고치지 않는다.
  - `DAHOE_EVENTS`: 다회 하나에 항목 하나. 지난 다회는 화면이 알아서 「지난 다회」로 내린다.
  - `DAHOE_REGULARS`: 매주·매달 열리는 모임
  - `DAHOE_TRIPS`: 차산지 여행
  - `DAHOE_CHECKED_AT`: 마지막으로 확인한 날
- `.claude/skills/dahoe/state.json`: 계정마다 `checkedAt`(마지막 확인 날짜)과 `newestSeen`(그때 본 가장 새 게시물, 고정 게시물 제외)

## 자동 갱신

- 맥의 launchd(`scripts/dahoe-launchd.sh install`)가 10분마다 `npm run dahoe:run`(scripts/dahoe-runner.mts)을 부른다. 월·수·금 오전 9시 이후 첫 확인 때, 또는 관리자가 웹에서 「지금 갱신」을 눌렀을 때 `claude -p /dahoe --chrome` 으로 이 스킬을 돌리고 결과를 `dahoe_runs` 에 남긴다. 기록은 `.cache/dahoe/`.
- 자동 실행일 때는 물어볼 사람이 없다. 로그인 화면 등으로 막히면 멈추고, 마지막 답에 이유를 한 줄로 적는다. 마지막 답이 웹 화면의 갱신 결과로 보이니 짧게 쓴다.

## 인자

- `add <계정>`: 프로필을 열어 소개 글을 보고 이름(가게·팽주)과 메모(위치·주력 차 한 줄)를 정한다. 그다음 `npm run -s dahoe:accounts -- add <계정> "<이름>" "<메모>"` 로 더하고, 그 계정만 최근 30일치를 확인한다.
- `remove <계정>`: `npm run -s dahoe:accounts -- remove <계정>` 으로 빼고 state.json 에서도 지운다. 그 계정의 `DAHOE_EVENTS`·`DAHOE_REGULARS`·`DAHOE_TRIPS` 항목도 지운다. 다만 다른 계정이 함께 올린 공지(`with`)는 남긴다.
- 인자가 없으면 모든 계정을 갱신한다.

## 진행 순서

1. Claude in Chrome 을 쓴다. 사용자 Chrome 에 인스타그램이 로그인되어 있어야 한다. 로그인 화면이 뜨면 멈추고 사용자에게 로그인해 달라고 한다. 로그인을 대신 하지는 않는다. 새 탭을 하나 열어 쓴다.
2. **인스타그램 내부 API(`/api/v1/...`, graphql)는 fetch 하지 않는다.** 권한 검사에서 막혔다. 평범하게 페이지를 열고, 열린 페이지의 DOM 만 읽는다.
3. `npm run -s dahoe:accounts` 로 계정 목록을 읽는다. 웹에서 새로 더한 계정은 state.json 에 없으니 최근 30일치를 본다. 웹에서 뺀 계정은 state.json 에서 지운다. 그 계정의 지난 공지는 그대로 두어도 된다.
   계정마다 `https://www.instagram.com/<계정>/` 을 열고 그리드의 게시물 링크를 모은다.
   ```js
   await new Promise(r=>setTimeout(r,1500)); [...new Set([...document.querySelectorAll('main a[href*="/p/"], main a[href*="/reel/"]')].map(a=>a.getAttribute('href')))].slice(0,15).join(' ')
   ```
   - 처음 1~3개는 고정 게시물일 수 있다. 오래됐어도 매번 본다. 순샘은 그달 일정표를 고정해 둔다.
   - 다른 계정 이름이 붙은 링크는 공동 게시물이다. 남의 다회를 소개하는 경우가 많으니 같이 본다.
   - 나머지 게시물은 `newestSeen` 이 나올 때까지만 본다. 다만 `checkedAt` 일주일 전 이후에 올라온 공지는 다시 열어 마감 여부를 확인한다. state 에 없는 계정은 최근 30일치를 본다.
4. 게시물마다 페이지를 열고 `og:description` 메타에서 작성자, 날짜, 캡션을 읽는다. 다회와 관련된 캡션만 길게 가져온다. browser_batch 로 navigate 와 javascript_tool 을 번갈아 여러 개씩 묶는다.
   ```js
   (()=>{const c=document.querySelector('meta[property="og:description"]')?.content||'';const m=c.match(/ - ([\w.]+) - (\w+ \d+, \d{4}): "([\s\S]*)/);const b=(m?m[3]:c);const hit=/다회|차회|티코스|티 코스|모집|신청|클래스|강좌|일정|시음회|참가비|회비|정원|마감/.test(b);return location.pathname+' '+(m?m[1]+' @'+m[2]:'?')+(hit?' [HIT] ':' ')+':: '+b.slice(0,hit?1800:120).replace(/\n+/g,' / ')})()
   ```
   - 캡션이 길어 잘리면 `.slice(-600)` 으로 끝부분(회비, 신청 방법)을 따로 읽는다. 페이지가 덜 뜬 것 같으면 1초쯤 기다린 뒤 다시 읽는다.
   - 캡션이 비었거나 "일정표 참고"처럼 일정이 이미지에 있으면 `computer` screenshot(scale 0.6)으로 이미지를 본다.
5. 다회 공지만 고른다. 날짜와 시간이 정해진 찻자리, 다회, 티코스, 시음회, 클래스, 차산지 여행만 넣는다. 다회 후기나 차·기물 소개, 판매·이벤트 공지는 넣지 않는다.
6. `src/data/dahoe.ts` 를 고친다.
   - 새 다회는 `DAHOE_EVENTS` 에 추가한다. `id` 는 `계정약칭-내용-날짜` 형태로 짓는다(예: `lao-wed-1223`). `source` 에는 게시물 주소를 `https://www.instagram.com/p/<shortcode>/` 형식으로 적는다.
   - 날짜는 `dates` 에 모두 적는다. 회차가 여럿이어도, 1박 2일이어도 날마다 넣는다. 날짜를 정하지 않은 공지("12월 중 네이버 예약")는 `dates: []` 로 두고 `until`(그달 말일)과 `dateNote` 를 적는다.
   - 같은 다회가 여러 게시물에 나오면 하나로 합치고 최신 정보를 따른다. 마감이면 `status: "closed"`, 대기 신청을 받으면 `"waitlist"` 로 둔다.
   - `with` 에는 공동 게시물을 함께 올린 계정이나 장소 계정을 적는다.
   - 공지에 개인 전화번호가 있어도 적지 않는다. "DM 또는 전화"처럼만 쓴다.
   - 마지막 날짜가 오늘보다 2주 넘게 지난 항목은 지운다.
   - 정기 모임에 새 회차가 공지되면 `DAHOE_EVENTS` 에 그 회차를 넣는다. `DAHOE_REGULARS` 는 모임이 새로 생기거나 없어질 때만 고친다. 차산지 여행은 `DAHOE_TRIPS` 에 넣는다.
   - `DAHOE_CHECKED_AT` 을 오늘 날짜로 바꾼다.
7. state.json 의 `lastRun`, 그리고 계정마다 `checkedAt`·`newestSeen` 을 갱신한다.
8. `npx tsc --noEmit` 과 `npx eslint src/data/dahoe.ts` 로 확인한다.
9. 확인이 통과하면 브랜치를 만들지 않고 main 에 커밋하고 푸시한다. 커밋 메시지는 `다회 일정 갱신 (YYYY-MM-DD): 새 다회 N개 …` 처럼 짧게 쓴다. 이 갱신은 데이터만 바꾸므로 `src/data/changelog.ts` 에는 적지 않는다. 화면이나 기능을 고쳤을 때만 적는다.
10. 연 탭을 닫는다. 사용자에게는 **새로 찾은 다회와 바뀐 점(마감 등)만** 짧게 알린다.

## 하지 않는 것

- DM 보내기, 예약하기, 좋아요·팔로우·댓글 누르기. 읽기만 한다.
