export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (req.method === "OPTIONS") {
    return new Response("", { status: 204, headers });
  }

  try {
    const body = await req.formData();
    const name = body.get("name");
    const org = body.get("org") || "";
    const email = body.get("email");
    const track = body.get("track");
    const desc = body.get("desc") || "";
    const powSolution = body.get("pow-solution") || "";
    const formLoaded = body.get("form-loaded") || "";
    const botField = body.get("bot-field") || "";

    // Reject if honeypot is filled
    if (botField) {
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }

    // Reject if no PoW solution
    if (!powSolution) {
      return new Response("Verification failed", { status: 400, headers });
    }

    // Validate required fields
    if (!name || !email || !track) {
      return new Response("Missing required fields", { status: 400, headers });
    }

    // Submit to Baserow
    const BASEROW_TOKEN = process.env.BASEROW_API_TOKEN;
    const TABLE_ID = process.env.BASEROW_TABLE_ID;

    const res = await fetch(
      `https://api.baserow.io/api/database/rows/table/${TABLE_ID}/?user_field_names=true`,
      {
        method: "POST",
        headers: {
          Authorization: `Token ${BASEROW_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          Name: name,
          Organization: org,
          Email: email,
          Track: track.charAt(0).toUpperCase() + track.slice(1),
          Description: desc,
          "Submitted At": new Date().toISOString(),
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      console.error("Baserow error:", err);
      return new Response("Submission failed", { status: 500, headers });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Function error:", err);
    return new Response("Server error", { status: 500, headers });
  }
};

export const config = {
  path: "/.netlify/functions/submit-form",
};
