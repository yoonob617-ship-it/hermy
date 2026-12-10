import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.SEED_PASSWORD;
if (!url || !anonKey || !serviceKey || !password) throw new Error("Supabase variables and SEED_PASSWORD are required");

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
const friendClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
const seedPassword = password ?? "";

async function main() {
  const { data: listed, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw listError;
  const obi = listed.users.find((user) => user.email === "obi@hermy.demo");
  const friend = listed.users.find((user) => user.email === "friend@hermy.demo");
  if (!obi || !friend) throw new Error("Run npm run seed before the RLS test");
  const { error: loginError } = await friendClient.auth.signInWithPassword({ email: "friend@hermy.demo", password: seedPassword });
  if (loginError) throw loginError;
  const { data: privateRows, error: queryError } = await friendClient.from("goals").select("id, title, visibility").eq("user_id", obi.id).eq("visibility", "private");
  if (queryError) throw queryError;
  if ((privateRows ?? []).length !== 0) throw new Error(`RLS FAILED: friend saw ${(privateRows ?? []).length} private goal(s)`);
  console.log("RLS PASS: @friend cannot read @obi private goals");
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
