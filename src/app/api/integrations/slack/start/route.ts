import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { signSlackState } from "@/lib/slack/oauth";

export async function GET(request: Request) {
  const clientId = process.env.SLACK_CLIENT_ID;
  if (!clientId || !process.env.SLACK_CLIENT_SECRET || !process.env.SLACK_TOKEN_ENCRYPTION_KEY) return NextResponse.json({ error: "Slack 연결 설정이 아직 준비되지 않았어요." }, { status: 503 });
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: user } = await auth.auth.getUser(token);
  if (!user.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
  const origin = new URL(request.url).origin;
  const redirectUri = process.env.SLACK_REDIRECT_URI ?? `${origin}/api/integrations/slack/callback`;
  const state = signSlackState(user.user.id);
  const params = new URLSearchParams({ client_id: clientId, scope: "chat:write,incoming-webhook", redirect_uri: redirectUri, state });
  return NextResponse.json({ url: `https://slack.com/oauth/v2/authorize?${params.toString()}` });
}
