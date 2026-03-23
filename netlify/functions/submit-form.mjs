export default async (req) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (req.method === "OPTIONS") {
    return new Response("", { status: 204, headers });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers });
  }

  try {
    const body = await req.formData();
    const name = body.get("name");
    const org = body.get("org") || "";
    const email = body.get("email");
    const track = body.get("track");
    const desc = body.get("desc") || "";
    const powSolution = body.get("pow-solution") || "";
    const botField = body.get("bot-field") || "";

    // Reject if honeypot is filled
    if (botField) {
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }

    // Reject if no PoW solution
    if (!powSolution) {
      return new Response(JSON.stringify({ error: "Verification failed" }), { status: 400, headers });
    }

    // Validate required fields
    if (!name || !email || !track) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400, headers });
    }

    const BASEROW_TOKEN = process.env.BASEROW_API_TOKEN;
    const TABLE_ID = process.env.BASEROW_TABLE_ID;

    if (!BASEROW_TOKEN || !TABLE_ID) {
      console.error("Missing env vars:", { token: !!BASEROW_TOKEN, tableId: !!TABLE_ID });
      return new Response(JSON.stringify({ error: "Server configuration error" }), { status: 500, headers });
    }

    const trackLabel = track.charAt(0).toUpperCase() + track.slice(1);
    const now = new Date().toISOString().split("T")[0];

    const payload = {
      Name: name,
      Organization: org,
      Email: email,
      Track: trackLabel,
      Description: desc,
      "Submitted At": now,
    };

    const res = await fetch(
      `https://api.baserow.io/api/database/rows/table/${TABLE_ID}/?user_field_names=true`,
      {
        method: "POST",
        headers: {
          Authorization: `Token ${BASEROW_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      console.error("Baserow error:", res.status, err);
      return new Response(JSON.stringify({ error: "Submission failed" }), { status: 500, headers });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Function error:", err.message, err.stack);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500, headers });
  }
};

export const config = {
  path: "/.netlify/functions/submit-form",
};
