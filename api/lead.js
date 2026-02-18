export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "https://advancedabatementsolutionsllc.com");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).send("Method Not Allowed");
  }

  try {
    const { name, email, phone, service, message } = req.body;

    if (!email || !name) {
      return res.status(400).send("Missing name or email");
    }

    const API_KEY = process.env.SYSTEME_API_KEY;
    const TAG_ID = process.env.SYSTEME_TAG_ID;

    if (!API_KEY || !TAG_ID) {
      return res.status(500).send("Missing env vars");
    }

    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    };

    // 1. Buscar contacto
    let contactId = null;

    const searchRes = await fetch(
      `https://api.systeme.io/api/contacts?email=${encodeURIComponent(email)}`,
      { headers }
    );

    const searchData = await searchRes.json();

    if (searchData?.items?.length > 0) {
      contactId = searchData.items[0].id;

      // Update
      await fetch(`https://api.systeme.io/api/contacts/${contactId}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          first_name: name,
        }),
      });
    } else {
      // Create
      const createRes = await fetch(
        "https://api.systeme.io/api/contacts",
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            email,
            first_name: name,
          }),
        }
      );

      const createData = await createRes.json();
      contactId = createData.id;
    }

    // 2. Tag
    await fetch(
      `https://api.systeme.io/api/contacts/${contactId}/tags`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          tagId: TAG_ID,
        }),
      }
    );

    return res.status(200).json({ success: true });

  } catch (err) {
    console.error(err);
    return res.status(500).send("Server error");
  }
}

