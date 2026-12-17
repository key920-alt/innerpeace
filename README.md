# InnerPeace (이너피스)

- 루트의 `index.html`, `a.js`~`i.js`, `version.json` = Vercel에 배포되는 파일 (압축 빌드)
- `src/` = 원본 소스 (배포 제외, `.vercelignore`)
- 배포: main 브랜치에 push → Vercel 자동 배포
- 새 버전 배포 시 `i.js`의 `VER`와 `version.json`의 `v`를 같은 값으로 올릴 것 (클라이언트 자동 새로고침)

## 설정값 바꾸기 (config.json)
- 경험치 곡선, 바다 지역 보상·드랍률, 직업별 옵션 풀, 신화 무기, 슬롯머신, 관리자 검사 주기 등은 `config.json`에 있음
- 숫자만 고쳐서 push → 배포 → 접속 중인 유저에게 1분 안에 반영 (새로고침 필요 없음)
- 없는 칸 / 타입이 다른 값은 무시되고 기본값 사용 (브라우저 콘솔에 `[config] 무시한 값` 표시)
- 새 버전 코드 배포 때만 `i.js`의 `VER`와 `version.json`을 올림 (config.json만 바꿀 땐 안 올려도 됨)
