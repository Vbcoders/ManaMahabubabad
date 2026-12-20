export default async (request) => {
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });

  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await request.json();
    const text = String(body?.text || "").trim();

    if (!text) return json({ error: "Please enter text to translate." }, 400);
    if (text.length > 1800) return json({ error: "Text is too long for one request." }, 413);

    // First try Google Translate's public translation endpoint.
    try {
      const params = new URLSearchParams({
        client: "gtx", sl: "auto", tl: "te", dt: "t", q: text
      });
      const response = await fetch(
        "https://translate.googleapis.com/translate_a/single?" + params.toString(),
        { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(12000) }
      );
      if (response.ok) {
        const result = await response.json();
        const translated = Array.isArray(result?.[0])
          ? result[0].map(part => part?.[0] || "").join("")
          : "";
        if (translated) return json({ translated, provider: "google" });
      }
    } catch (googleError) {
      console.error("Google translation unavailable:", googleError);
    }

    // Backup provider. Split into short pieces to stay within its free request limit.
    const pieces = [];
    let remaining = text;
    while (remaining.length) {
      if (remaining.length <= 450) {
        pieces.push(remaining);
        break;
      }
      let cut = remaining.lastIndexOf(" ", 450);
      if (cut < 200) cut = 450;
      pieces.push(remaining.slice(0, cut));
      remaining = remaining.slice(cut).trim();
    }

    const translatedPieces = [];
    for (const piece of pieces) {
      const params = new URLSearchParams({ q: piece, langpair: "en|te" });
      const response = await fetch(
        "https://api.mymemory.translated.net/get?" + params.toString(),
        { headers: { "User-Agent": "ManaMahabubabad/1.0" }, signal: AbortSignal.timeout(12000) }
      );
      if (!response.ok) throw new Error("Backup translation HTTP " + response.status);
      const result = await response.json();
      const translated = result?.responseData?.translatedText;
      if (result?.responseStatus !== 200 || !translated ||
          translated.toLowerCase().includes("mymemory warning")) {
        throw new Error(result?.responseDetails || "Backup provider returned no translation");
      }
      translatedPieces.push(translated);
    }

    return json({ translated: translatedPieces.join(" "), provider: "mymemory" });
  } catch (error) {
    console.error("Telugu translation failed:", error);
    return json({
      error: "Translation service is unavailable right now. Please try again later."
    }, 502);
  }
};
