import { NextResponse } from "next/server";
import { safeNext } from "@/lib/safe-next";
import { createSupabaseServer } from "@/lib/supabase/server";
import { trackStep } from "@/lib/funnel";

// email confirmation, password reset and invite links all land here
export async function GET(request) {
  const url = new URL(request.url);
  const nextParam = url.searchParams.get("next") || "/app";
  const next = safeNext(nextParam);
  // Google (or another provider) sent the person back without signing in:
  // they cancelled, or the provider refused
  if (url.searchParams.get("error")) {
    const cancelled = url.searchParams.get("error") === "access_denied";
    return NextResponse.redirect(new URL(`/login?oauth=${cancelled ? "cancelled" : "failed"}`, url.origin));
  }
  const supabase = await createSupabaseServer();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  let error = null;
  if (code) ({ error } = await supabase.auth.exchangeCodeForSession(code));
  else if (tokenHash && type) ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }));
  else error = new Error("missing code");
  if (error) return NextResponse.redirect(new URL("/login?link=expired", url.origin));
  // sign-up funnel: a brand-new account (Google or an emailed link), or a log-in
  if (type !== "recovery" && !next.startsWith("/reset")) {
    const { data: me } = await supabase.auth.getUser();
    const fresh = me?.user && Date.now() - Date.parse(me.user.created_at) < 30 * 60_000;
    if (me?.user) await trackStep(fresh ? "account_created" : "logged_in", { user: me.user.id });
  }
  // confirmed by the email's link: the "enter your code" screen isn't needed any more
  const res = NextResponse.redirect(new URL(next, url.origin));
  res.cookies.delete("ut_verify");
  return res;
}
