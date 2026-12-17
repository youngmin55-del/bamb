# ⚾ 뱀브야구단 출석 앱 — 설치 안내서

아이폰·안드로이드 모두 홈 화면에 설치되는 앱입니다. 투표를 안 한 사람에게만 각자 폰으로 알림이 갑니다.
비용은 0원이고, 쓰는 서비스는 Supabase(무료 DB)와 GitHub(무료 호스팅·자동 실행) 두 가지입니다.
PC에서 한 번 30분 정도 설정하면 됩니다.

## 어떻게 동작하나요
- **투표**: 참석 / 늦참 / 불참 / 미정. 명단과 인원 게이지를 실시간으로 보여 줍니다.
- **자동 알림** (30분마다 확인, 밤 11시~아침 8시는 보내지 않음)
  - 마감 7일 전: 새 투표 알림
  - 마감 48·24·3시간 전: **미투표자와 미정인 사람에게만** 다시 알림
  - 안드로이드는 알림에서 바로 [참석]/[불참]을 누를 수 있음. 아이폰은 알림을 누르면 앱이 열림
  - 마지막 알림 때 인원이 부족하면 총무에게 ⚠️ 경보
  - 마감 후: 총무에게 결과 요약(미응답자 이름 포함), 참석자에게 "경기 확정" 알림
  - 마감 뒤에 누가 응답을 바꾸면 총무에게 🔄 알림
- **관리 탭(총무만 보임)**: 경기 만들기(매주 반복 가능), 회원 일괄 추가, 카톡으로 답한 사람 대리 입력, 알림 안 켠 회원 확인, 단톡방 안내문 공유
- **출석 순위**: 시즌 출석률

---

## 1단계. Supabase(데이터베이스) 만들기
1. https://supabase.com 에서 GitHub 계정으로 가입 → **New project**
   - Name: `bamb` / Region: **Northeast Asia (Seoul)** / 비밀번호는 아무거나(따로 보관)
2. 프로젝트가 만들어지면 왼쪽 **SQL Editor** → `supabase/schema.sql` 파일 내용을 전부 붙여넣기 → **Run**
   - 맨 아래 결과에 나오는 **총무 개인코드**와 **팀 가입코드**를 메모해 두세요.
   - 총무 이름은 파일 맨 아래 `'이영민'`에서 바꿀 수 있습니다.
3. 왼쪽 아래 ⚙️ **Project Settings → API Keys**에서 세 값을 메모합니다.
   - **Project URL**: `https://xxxx.supabase.co` (Data API 메뉴에도 있음)
   - **Publishable key**: `sb_publishable_...` (예전 화면에서는 anon public)
   - **Secret key**: `sb_secret_...` (예전 화면에서는 service_role) — **절대 공개 금지**

## 2단계. GitHub에 올리기
1. GitHub → **New repository** → 이름 `bamb`, **Public** → Create
2. **uploading an existing file** 클릭 → 압축 푼 폴더 **안의 내용 전부**를 끌어다 놓기 → **Commit changes**
   - ⚠️ `.github` 폴더가 꼭 같이 올라가야 자동 알림이 돕니다.
     맥은 Finder에서 `Cmd + Shift + .`을 누르면 숨은 폴더가 보입니다.
   - 빠졌다면 **Add file → Create new file**에서 이름을 `.github/workflows/notify.yml`로 쓰고 내용을 붙여넣으세요. `keepalive.yml`도 같은 방법으로 만듭니다.
3. 저장소 **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, 폴더: **/docs** → Save
   - 1~2분 뒤 앱 주소가 생깁니다: `https://아이디.github.io/bamb/`

## 3단계. 알림 키 만들기
1. 브라우저에서 `https://아이디.github.io/bamb/keys.html`을 열고 **키 만들기**
2. 나온 **공개키**와 **비밀키**를 메모합니다. (한 번 만든 키는 계속 씁니다)

## 4단계. 앱 설정 파일 고치기
GitHub 저장소에서 `docs/config.js` → ✏️(연필) → 세 값을 바꾸고 **Commit changes**를 누릅니다.
```js
SUPABASE_URL: 'https://xxxx.supabase.co',
SUPABASE_KEY: 'sb_publishable_...',
VAPID_PUBLIC_KEY: '3단계 공개키',
```

## 5단계. 자동 알림 비밀값 넣기
저장소 **Settings → Secrets and variables → Actions → New repository secret**에서 아래 값을 하나씩 추가합니다.

| Name | 값 |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SECRET_KEY` | Secret key (`sb_secret_...`) |
| `VAPID_PUBLIC_KEY` | 3단계 공개키 |
| `VAPID_PRIVATE_KEY` | 3단계 비밀키 |
| `APP_URL` | `https://아이디.github.io/bamb/` |
| `VAPID_SUBJECT` (선택) | `mailto:본인이메일` |

그다음 **Actions** 탭 → (처음이면 *I understand… enable* 클릭) → **출석 알림 발송** → **Run workflow**를 누릅니다.
초록 체크가 뜨면 성공입니다. 이후에는 30분마다 알아서 실행됩니다.

## 6단계. 총무 폰 설정과 팀원 초대
1. 총무 폰에서 `https://아이디.github.io/bamb/?t=총무개인코드`를 엽니다. 아이폰은 **Safari**로 열어야 합니다.
2. 앱으로 설치합니다.
   - 아이폰: 공유 버튼 □↑ → **홈 화면에 추가** → 홈 화면의 **뱀브출석** 아이콘으로 실행
   - 안드로이드: Chrome에서 **앱 설치**
3. 앱에서 **알림 켜기**를 누르면 테스트 알림이 옵니다.
4. **관리** 탭에서 다음을 합니다.
   - 회원 추가: 35명 이름을 줄바꿈으로 붙여넣기
   - 경기 만들기: 반복을 "매주 4경기"로 하면 한 달치가 한 번에 만들어집니다.
   - **단톡방 안내 → 안내문 공유**로 카톡 단톡방에 올리면, 팀원이 링크를 열고 본인 이름만 고르면 끝입니다.
5. 회원 목록에 **알림✗**로 표시된 사람은 [독려 메시지 복사]로 따로 연락하세요.

---

## 자주 묻는 것
- **아이폰인데 알림 켜기 버튼이 없어요** → Safari에서 홈 화면에 추가한 **아이콘으로 열어야** 알림을 켤 수 있습니다. iOS 16.4 이상이 필요합니다.
- **카톡에서 링크를 열면 설치가 안 돼요** → 카톡 안의 브라우저에서는 설치가 안 됩니다. 앱에 뜨는 [Safari/Chrome로 열기]를 누르거나, ⋯ → 다른 브라우저로 열기를 쓰세요.
- **홈 화면 앱에서 다시 로그인하래요** → 앱의 **내 정보**에 있는 개인코드 6자리를 입력하세요.
- **폰을 바꿨어요** → 같은 개인코드로 로그인하면 됩니다. 코드를 잃어버렸으면 총무가 관리 탭에서 **기기 초기화(새 코드)**를 하면 됩니다.
- **알림이 몇 분 늦게 와요** → GitHub 자동 실행은 수 분~수십 분 지연될 수 있습니다. 리마인드 용도로는 충분합니다.
- **알림 시점이나 방해금지 시간을 바꾸고 싶어요** → 관리 탭 → 설정에서 바꿀 수 있습니다.
- **카톡으로만 답한 사람은요?** → 경기 카드의 **대리 응답**에서 총무가 입력하면 됩니다.

## 파일 구성
```
docs/                 앱 화면 (GitHub Pages)
  config.js           ← 4단계에서 수정
  keys.html           알림 키 생성 도구
supabase/schema.sql   데이터베이스 설정 (1단계)
scripts/send-push.mjs 자동 알림 발송기
.github/workflows/    30분마다 발송 + 월 1회 자동 실행 유지
```

## 배포할 때
화면을 바꾸면 `docs/version.json`의 v와 `app.js`의 APP_V를 같이 올리세요. 열려 있는 앱이 자동으로 새 버전을 받습니다.
