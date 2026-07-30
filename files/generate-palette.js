const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// 프로젝트에서 실제로 로드하고 있는 Google Fonts 목록과 반드시 일치해야 함
const ALLOWED_FONTS = [
  'Pretendard',
  'Noto Sans KR',
  'Noto Serif KR',
  'Gowun Batang',
  'Black Han Sans',
  'Montserrat',
  'Outfit',
];

function hexToCmyk(hex) {
  hex = (hex || '#000000').replace('#', '');
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');

  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  let k = 1 - Math.max(r, g, b);
  let c = 0;
  let m = 0;
  let y = 0;

  if (k < 1) {
    c = (1 - r - k) / (1 - k);
    m = (1 - g - k) / (1 - k);
    y = (1 - b - k) / (1 - k);
  } else {
    k = 1;
  }

  const cP = Math.round(c * 100);
  const mP = Math.round(m * 100);
  const yP = Math.round(y * 100);
  const kP = Math.round(k * 100);

  return `C:${cP}% M:${mP}% Y:${yP}% K:${kP}%`;
}

function buildPrompt(topic, vibe, hasImage) {
  return `당신은 인쇄물(자료집, 리플릿, 보고서) 전문 그래픽 디자이너입니다.

주제: "${topic || '업로드된 이미지 참고'}"
희망 무드: "${vibe || '지정 없음'}"
${hasImage ? '함께 첨부된 이미지의 색감, 분위기, 소재감을 반드시 분석해서 배색에 반영하세요.' : ''}

이 주제${hasImage ? '와 이미지' : ''}에 가장 어울리는 인쇄용 배색(5가지 역할: Primary, Secondary, Accent, Background, Text)과 제목/본문 서체를 추천하세요.

서체는 반드시 다음 목록 중에서만 골라야 합니다: ${ALLOWED_FONTS.join(', ')}

오직 아래 JSON 형식으로만 답하세요. 설명 문장이나 코드블록 표시(백틱) 없이 순수 JSON 하나만 출력하세요:

{
  "title": "자료집 타이틀 (입력한 주제를 다듬어서)",
  "badge": "짧은 태그 단어 1개",
  "description": "이 배색을 추천하는 이유 (2문장 이내)",
  "colors": [
    {"role": "Primary", "hex": "#RRGGBB", "name": "역할에 맞는 색상 별칭", "desc": "이 색이 쓰이는 용도"},
    {"role": "Secondary", "hex": "#RRGGBB", "name": "...", "desc": "..."},
    {"role": "Accent", "hex": "#RRGGBB", "name": "...", "desc": "..."},
    {"role": "Background", "hex": "#RRGGBB", "name": "...", "desc": "..."},
    {"role": "Text", "hex": "#RRGGBB", "name": "...", "desc": "..."}
  ],
  "typography": {
    "titleFont": "허용목록 중 1개",
    "titleWeight": "700 (Bold)",
    "bodyFont": "허용목록 중 1개",
    "bodyWeight": "400 (Regular)",
    "advice": "이 서체 조합을 추천하는 이유 (1~2문장)"
  }
}`;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST 요청만 허용됩니다.' });
    return;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(500).json({
      error: 'ANTHROPIC_API_KEY가 서버에 설정되어 있지 않습니다. Vercel 프로젝트의 Environment Variables를 확인해주세요.',
    });
    return;
  }

  try {
    const { topic, vibe, imageBase64, imageMediaType } = req.body || {};

    if (!topic && !imageBase64) {
      res.status(400).json({ error: '주제 또는 이미지를 입력해주세요.' });
      return;
    }

    const userContent = [];

    if (imageBase64) {
      userContent.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: imageMediaType || 'image/jpeg',
          data: imageBase64,
        },
      });
    }

    userContent.push({
      type: 'text',
      text: buildPrompt(topic, vibe, Boolean(imageBase64)),
    });

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: 1500,
      messages: [{ role: 'user', content: userContent }],
    });

    const rawText = message.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      res.status(502).json({ error: 'AI 응답을 해석하지 못했습니다. 다시 시도해주세요.', raw: rawText });
      return;
    }

    parsed.colors = (parsed.colors || []).map((c) => ({
      ...c,
      cmyk: hexToCmyk(c.hex),
    }));

    res.status(200).json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '서버 오류가 발생했습니다.', detail: err.message });
  }
};
