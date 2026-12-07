# bamb-backup (비공개)

뱀브야구단 출석앱 데이터를 **매일 새벽 4:23** 자동으로 받아 `backups/` 폴더에 날짜별로 보관합니다.

- 파일은 암호화돼 있어 **복원키(`BAMB 백업 복원키.pem`)** 가 있어야만 열립니다. 복원키는 감독님이 보관하세요.
- 백업이 실패하면 GitHub이 메일로 알려 줍니다 (Actions 실패 알림).
- 지금 바로 받기: Actions → 매일 데이터 백업 → Run workflow

## 여는 방법 (PC, Node.js 18 이상)
```
node decrypt.mjs "BAMB 백업 복원키.pem" backups/latest.json
```
→ `backups/latest-열림.json` 에 회원·일정·투표 등 전체 데이터가 표 별로 들어 있습니다.

## 복구
새 Supabase 프로젝트에 `youngmin55-del/bamb` 의 `supabase/schema.sql` 을 적용한 뒤, 열린 JSON의 표들을 같은 이름 표에 넣으면 됩니다.
