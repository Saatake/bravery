import { NextResponse } from "next/server";
import { isAuthenticated } from "@/shared/lib/auth";

export async function GET() {
  const authenticated = await isAuthenticated();
  return NextResponse.json({ authenticated });
}
