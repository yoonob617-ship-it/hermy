import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { encryptSlackToken, verifySlackState } from "@/lib/slack/oauth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  const state = url.searchParams.get("state") ?? "";
  const stateData = verifySlackState(state);
  const origin = url.origin;
  if (!stateData) return NextResponse.redirect(`${origin}/?slack=error&reason=invalid_state`);
  if (error) return NextResponse.redirect(`${origin}/?slack=cancelled`);
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.redirect(`${origin}/?slack=error&reason=missing_code`);
  const redirectUri = process.env.SLACK_REDIRECT_URI ?? `${origin}/api/integrations/slack/callback`;
  const body = new URLSearchParams({ client_id: process.env.SLACK_CLIENT_ID!, client_secret: process.env.SLACK_CLIENT_SECRET!, code, redirect_uri: redirectUri });
  const response = await fetch("https://slack.com/api/oauth.v2.access", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const result = await response.json() as { ok: boolean; error?: string; access_token?: string; team?: { id?: string; name?: string }; authed_user?: { id?: string }; incoming_webhook?: { url?: string; channel?: string; channel_id?: string } };
  if (!response.ok || !result.ok || !result.access_token || !result.team?.id) return NextResponse.redirect(`${origin}/?slack=error&reason=${encodeURIComponent(result.error ?? "oauth_failed")}`);
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error: saveError } = await admin.from("slack_connections").upsert({ user_id: stateData.userId, team_id: result.team.id, team_name: result.team.name ?? "Slack 워크스페이스", bot_user_id: result.authed_user?.id ?? null, channel_id: result.incoming_webhook?.channel_id ?? null, channel_name: result.incoming_webhook?.channel ?? null, access_token_encrypted: encryptSlackToken(result.access_token), webhook_url_encrypted: result.incoming_webhook?.url ? encryptSlackToken(result.incoming_webhook.url) : null, connected_at: new Date().toISOString() }, { onConflict: "user_id,team_id" });
  if (saveError) return NextResponse.redirect(`${origin}/?slack=error&reason=save_failed`);
  return NextResponse.redirect(`${origin}/?slack=connected`);
}
