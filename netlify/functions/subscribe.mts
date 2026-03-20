import type { Context } from "@netlify/functions";

const LISTMONK_API_URL = process.env.LISTMONK_API_URL;
const API_USERNAME = process.env.LISTMONK_API_USERNAME;
const ACCESS_TOKEN = process.env.LISTMONK_API_ACCESS_TOKEN;
const LIST_ID = Number(process.env.LISTMONK_LIST_ID);

const headers = {
  "Content-Type": "application/json",
  Authorization: `token ${API_USERNAME}:${ACCESS_TOKEN}`,
};

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export default async function handler(req: Request, _context: Context) {
  if (req.method !== "POST") {
    return jsonResponse(405, { success: false, error: "Method not allowed" });
  }

  if (!LISTMONK_API_URL || !API_USERNAME || !ACCESS_TOKEN || !LIST_ID) {
    console.error("Missing listmonk environment variables");
    return jsonResponse(500, { success: false, error: "Server configuration error" });
  }

  let body: Record<string, string>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse(400, { success: false, error: "Invalid JSON" });
  }

  const email = body.email?.trim().toLowerCase();
  const name = body.name?.trim() || "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse(400, { success: false, error: "Valid email is required" });
  }

  // Everything except email and name goes into attribs
  const attribs: Record<string, string> = {};
  for (const [key, value] of Object.entries(body)) {
    if (key !== "email" && key !== "name" && value) {
      attribs[key] = value;
    }
  }

  try {
    // Try creating the subscriber
    const createRes = await fetch(`${LISTMONK_API_URL}/api/subscribers`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email,
        name,
        status: "enabled",
        lists: [LIST_ID],
        attribs,
      }),
    });

    if (createRes.ok) {
      return jsonResponse(200, { success: true, message: "Registered successfully" });
    }

    // If subscriber already exists, update their attributes and ensure list membership
    if (createRes.status === 409) {
      const searchRes = await fetch(
        `${LISTMONK_API_URL}/api/subscribers?query=email='${encodeURIComponent(email)}'`,
        { headers }
      );
      const searchData = await searchRes.json();
      const subscriber = searchData.data?.results?.[0];

      if (!subscriber) {
        return jsonResponse(500, { success: false, error: "Could not find existing subscriber" });
      }

      // Update subscriber attributes and name
      await fetch(`${LISTMONK_API_URL}/api/subscribers/${subscriber.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          email,
          name: name || subscriber.name,
          attribs: { ...subscriber.attribs, ...attribs },
        }),
      });

      // Ensure they're on the list
      await fetch(`${LISTMONK_API_URL}/api/subscribers/lists`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          ids: [subscriber.id],
          action: "add",
          target_list_ids: [LIST_ID],
          status: "confirmed",
        }),
      });

      return jsonResponse(200, { success: true, message: "Registration updated" });
    }

    const errorData = await createRes.json().catch(() => ({}));
    console.error("Listmonk API error:", createRes.status, errorData);
    return jsonResponse(502, { success: false, error: "Subscription service error" });
  } catch (err) {
    console.error("Subscribe function error:", err);
    return jsonResponse(500, { success: false, error: "Internal error" });
  }
}
