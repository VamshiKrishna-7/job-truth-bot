const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface VerifyResult {
  valid: boolean;
  linkedin: boolean;
  domain: string;
  status?: number;
  title?: string;
  error?: string;
}

function extractDomain(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const target = url.searchParams.get("url");

    if (!target || target.trim().length === 0) {
      return new Response(
        JSON.stringify({ valid: false, linkedin: false, domain: "", error: "Missing url parameter" } satisfies VerifyResult),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const normalized = target.startsWith("http") ? target : `https://${target}`;
    const domain = extractDomain(normalized);
    const isLinkedIn = /(^|\.)linkedin\.com$/i.test(domain);

    let valid = false;
    let status: number | undefined;
    let title: string | undefined;

    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 6000);

      // Try HEAD first (fast), fall back to GET
      let res = await fetch(normalized, {
        method: "HEAD",
        redirect: "follow",
        signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; LovableVerifier/1.0)" },
      }).catch(() => null);

      if (!res || res.status >= 400) {
        res = await fetch(normalized, {
          method: "GET",
          redirect: "follow",
          signal: controller.signal,
          headers: { "User-Agent": "Mozilla/5.0 (compatible; LovableVerifier/1.0)" },
        });
        if (res.ok) {
          const text = await res.text();
          const m = text.match(/<title[^>]*>([^<]+)<\/title>/i);
          if (m) title = m[1].trim().slice(0, 200);
        }
      }
      clearTimeout(t);
      status = res.status;
      valid = res.status >= 200 && res.status < 400;
    } catch (e) {
      valid = false;
    }

    const body: VerifyResult = { valid, linkedin: isLinkedIn, domain, status, title };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return new Response(
      JSON.stringify({ valid: false, linkedin: false, domain: "", error: message } satisfies VerifyResult),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
