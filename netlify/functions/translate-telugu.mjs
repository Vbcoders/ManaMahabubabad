export default async (request) => {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const body = await request.json();
    const text = String(body?.text || "").trim();

    if (!text) {
      return new Response(JSON.stringify({ error: "Please provide text to translate." }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    if (text.length > 1800) {
      return new Response(JSON.stringify({ error: "Text is too long for one translation request." }), {
        status: 413,
        headers: { "Content-Type": "application/json" }
      });
    }

    const params = new URLSearchParams({
      client: "gtx",
      sl: "auto",
      tl: "te",
      dt: "t",
      q: text
    });

    const upstream = await fetch("https://translate.googleapis.com/translate_a/single?" + params.toString(), {
      headers: { "User-Agent": "Mozilla/5.0 ManaMahabubabad/1.0" }
    });

    if (!upstream.ok) {
      throw new Error("Google translation service returned " + upstream.status);
    }

    const result = await upstream.json();
    const translated = Array.isArray(result?.[0])
      ? result[0].map(part => part?.[0] || "").join("")
      : "";

    if (!translated) throw new Error("No translated text was returned.");

    return new Response(JSON.stringify({ translated }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    console.error("Telugu translation error:", error);
    return new Response(JSON.stringify({
      error: "Translation failed. Please try again in a moment."
    }), {
      status: 502,
      headers: { "Content-Type": "application/json" }
    });
  }
};
