# PaletteVibe Studio (AI 연동 버전)

주제 또는 이미지를 Claude AI가 분석해서 인쇄용 CMYK 배색과 서체를 추천해주는 웹앱입니다.

## 배포 전 꼭 필요한 것: Anthropic API 키

1. https://console.anthropic.com 에 가입/로그인
2. 왼쪽 메뉴에서 **API Keys** 이동 → **Create Key**
3. 생성된 키(`sk-ant-...`로 시작)를 복사해두기 (다시 볼 수 없으니 안전한 곳에 저장)
4. 이 API는 사용한 만큼 비용이 청구되는 유료 서비스입니다. 콘솔에서 소액 크레딧을 충전해야 정상 호출됩니다.

## Vercel 배포 방법

### 1) 이 프로젝트 폴더를 GitHub 저장소에 올리기
Vercel Drop(파일 끌어다 놓기) 방식은 API 폴더가 제대로 서버리스 함수로 인식되지 않을 수 있어서,
**GitHub 저장소 + Vercel Git 연동** 방식을 권장합니다.

### 2) Vercel에서 새 프로젝트로 Import
1. https://vercel.com/new 접속
2. 방금 만든 GitHub 저장소 선택 → Import
3. Framework Preset은 "Other"로 두면 됩니다 (자동 감지됨)

### 3) 환경변수 등록 (가장 중요!)
1. 프로젝트 생성 화면 또는 배포 후 **Settings → Environment Variables**
2. Key: `ANTHROPIC_API_KEY`
3. Value: 위에서 복사한 API 키(`sk-ant-...`)
4. Save 후 **Deployments → 우측 ... → Redeploy** 로 다시 배포 (환경변수는 재배포해야 반영돼요)

### 4) 접속해서 테스트
배포된 URL로 접속 → 주제 입력(또는 이미지 업로드) → "주제 맞춤 배색 & 서체 추천받기" 클릭
→ 실제 Claude AI가 분석한 배색이 나오면 성공입니다.

## 로컬에서 미리 테스트하고 싶다면

```bash
npm install -g vercel
cd palettevibe-ai
npm install
vercel dev
```

실행 후 `.env` 파일을 만들어 `ANTHROPIC_API_KEY=sk-ant-...` 한 줄을 추가하면 로컬에서도 AI 연동이 작동합니다.

## 파일 구성

- `index.html` — 프론트엔드 (화면, 디자인, 사용자 입력)
- `api/generate-palette.js` — 백엔드 서버리스 함수 (API 키를 안전하게 보관하고 Claude API를 대신 호출)
- `package.json` — 필요한 패키지(@anthropic-ai/sdk) 정의

## 참고
- API 키는 절대 `index.html`(프론트엔드) 코드에 직접 넣지 마세요. 누구나 브라우저 개발자도구로 볼 수 있어 위험합니다.
- 최신 모델/요금 정보는 https://docs.claude.com 에서 확인할 수 있습니다.
