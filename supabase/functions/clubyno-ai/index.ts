import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return json({ error: "برای استفاده از CLUB AI وارد حساب شو." }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!url || !anonKey || !serviceKey) return json({ error: "تنظیمات سرور کامل نیست." }, 500);
    if (!openaiKey) return json({ error: "کلید هوش مصنوعی هنوز در تنظیمات امن سرور ثبت نشده است. مدیر باید OPENAI_API_KEY را در Supabase تنظیم کند." }, 503);

    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "نشست ورود معتبر نیست؛ دوباره وارد شو." }, 401);
    const user = authData.user;

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: profile, error: profileError } = await admin
      .from("profiles").select("id,username,display_name,status")
      .eq("id", user.id).maybeSingle();
    if (profileError) throw profileError;
    if (!profile || profile.status !== "active") return json({ error: "حساب کاربری فعال نیست." }, 403);

    const body = await req.json();
    const conversationId = String(body.conversation_id || "");
    const message = String(body.message || "").trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(conversationId))
      return json({ error: "گفتگوی انتخاب‌شده معتبر نیست." }, 400);
    if (!message || message.length > 4000) return json({ error: "پیام باید بین ۱ تا ۴۰۰۰ نویسه باشد." }, 400);

    const since = new Date(Date.now() - 60_000).toISOString();
    const { count, error: rateError } = await admin.from("club_ai_messages")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id).eq("role", "user").gte("created_at", since);
    if (rateError) throw rateError;
    if ((count || 0) >= 8) return json({ error: "برای جلوگیری از مصرف ناخواسته، کمی صبر کن و بعد دوباره پیام بده." }, 429);

    const { data: conversation, error: conversationError } = await admin
      .from("club_ai_conversations").select("id,user_id")
      .eq("id", conversationId).eq("user_id", user.id).maybeSingle();
    if (conversationError) throw conversationError;
    if (!conversation) return json({ error: "این گفتگو پیدا نشد یا متعلق به حساب شما نیست." }, 404);

    const { error: insertError } = await admin.from("club_ai_messages").insert({
      conversation_id: conversationId, user_id: user.id, role: "user", content: message,
    });
    if (insertError) throw insertError;

    const { data: history, error: historyError } = await admin.from("club_ai_messages")
      .select("role,content").eq("conversation_id", conversationId)
      .order("created_at", { ascending: false }).limit(20);
    if (historyError) throw historyError;

    const instructions = [
      "تو CLUB AI، دستیار هوشمند فارسی‌زبان داخل پیام‌رسان CLUBYNO هستی.",
      "به‌صورت طبیعی، دقیق، دوستانه و روشن به فارسی پاسخ بده؛ اگر کاربر زبان دیگری خواست همان زبان را به‌کار ببر.",
      "در موضوعات نامطمئن حدس قطعی نزن؛ محدودیت‌ها را شفاف بگو.",
      "اطلاعات خصوصی کاربران، پیام‌های دیگران یا داده‌های حساب‌ها را افشا نکن.",
      "تو به امکانات داخل برنامه دسترسی اجرایی نداری مگر صریحاً ابزار متصل شده باشد؛ وانمود نکن پیامی فرستاده‌ای یا تنظیمی تغییر داده‌ای.",
      "پاسخ‌ها را متناسب با موبایل و خوانا نگه دار."
    ].join("\n");

    const input = (history || []).reverse().map((m) => ({
      role: m.role,
      content: [{ type: "input_text", text: m.content }],
    }));
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": "Bearer " + openaiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") || "gpt-6-luna",
        instructions,
        input,
        max_output_tokens: 900,
        store: false,
      }),
      signal: AbortSignal.timeout(45_000),
    });
    const result = await response.json();
    if (!response.ok) {
      console.error("OpenAI response error", response.status, result?.error?.code || result?.error?.type || "unknown");
      const status = response.status === 429 ? 429 : 502;
      return json({ error: response.status === 429
        ? "سرویس هوش مصنوعی فعلاً شلوغ است یا اعتبار API کافی نیست؛ کمی بعد دوباره تلاش کن."
        : "اتصال به سرویس هوش مصنوعی ناموفق بود. تنظیمات کلید و مدل باید بررسی شود." }, status);
    }
    let answer = String(result.output_text || "");
    if (!answer && Array.isArray(result.output)) {
      answer = result.output.flatMap((item: any) => item.content || [])
        .filter((part: any) => part.type === "output_text")
        .map((part: any) => part.text || "").join("\n");
    }
    answer = answer.trim();
    if (!answer) return json({ error: "پاسخ خالی از هوش مصنوعی دریافت شد؛ دوباره تلاش کن." }, 502);

    const { error: saveError } = await admin.from("club_ai_messages").insert({
      conversation_id: conversationId, user_id: user.id, role: "assistant", content: answer.slice(0, 8000),
    });
    if (saveError) throw saveError;
    await admin.from("club_ai_conversations").update({
      updated_at: new Date().toISOString(),
    }).eq("id", conversationId).eq("user_id", user.id);

    return json({ answer, conversation_id: conversationId, model: Deno.env.get("OPENAI_MODEL") || "gpt-6-luna" });
  } catch (error) {
    console.error("clubyno-ai error", error);
    return json({ error: "خطای موقت سرور رخ داد. کمی بعد دوباره تلاش کن." }, 500);
  }
});