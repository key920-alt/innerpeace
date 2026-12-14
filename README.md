# InnerPeace (이너피스)

- 루트의 `index.html`, `a.js`~`i.js`, `version.json` = Vercel에 배포되는 파일 (압축 빌드)
- `src/` = 원본 소스 (배포 제외, `.vercelignore`)
- 배포: main 브랜치에 push → Vercel 자동 배포
- 새 버전 배포 시 `i.js`의 `VER`와 `version.json`의 `v`를 같은 값으로 올릴 것 (클라이언트 자동 새로고침)
