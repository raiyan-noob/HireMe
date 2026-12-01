import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const apiKey = process.env.IMGBB_API_KEY || process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Image upload service is not configured (missing IMGBB_API_KEY)." },
        { status: 500 }
      );
    }

    const incomingFormData = await req.formData();
    const file = incomingFormData.get("image");
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const forwardFormData = new FormData();
    forwardFormData.append("image", file);

    const imgbbRes = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: forwardFormData,
      }
    );

    const data = await imgbbRes.json().catch(() => null);
    const imageUrl = data?.data?.display_url || data?.data?.url;

    if (!imgbbRes.ok || !imageUrl) {
      return NextResponse.json(
        { error: data?.error?.message || "Failed to upload image to ImgBB." },
        { status: imgbbRes.status || 502 }
      );
    }

    return NextResponse.json({ url: imageUrl });
  } catch (err) {
    console.error("Image upload route error:", err);
    return NextResponse.json(
      { error: "Failed to upload image." },
      { status: 500 }
    );
  }
}
