import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "음성 파일이 없어요." }, { status: 400 });
    if (file.size > 25 * 1024 * 1024) return NextResponse.json({ error: "음성 파일은 25MB 이하만 가능해요." }, { status: 413 });
    const upstream = new FormData(); upstream.append("file", file, file.name || "recording.webm"); upstream.append("model", process.env.AI_STT_MODEL || "gpt-transcribe");
    const response = await fetch(`${(process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "")}/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${process.env.AI_API_KEY}` }, body: upstream });
    const payload = await response.json() as { text?: string; error?: { message?: string } };
    if (!response.ok || !payload.text) return NextResponse.json({ error: payload.error?.message || "음성을 텍스트로 바꾸지 못했어요." }, { status: 502 });
    return NextResponse.json({ text: payload.text });
  } catch { return NextResponse.json({ error: "음성 변환에 실패했어요." }, { status: 500 }); }
}
