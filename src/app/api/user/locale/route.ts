import { withRequestLogging } from "@/lib/logging/request";
import { localizedJson } from "@/lib/localized-json";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { saveUserConfigs } from "@/lib/user-data";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n";
import { secureCookiesEnabled } from "@/lib/env";
import { readJsonBody, SMALL_JSON_BODY_LIMIT } from "@/lib/request-body";

/** Also supports anonymous viewers; the API proxy enforces CSRF for both. */
async function POSTHandler(request: NextRequest) {
  const parsed = await readJsonBody(request, SMALL_JSON_BODY_LIMIT);
  if (!parsed.ok) {
    return localizedJson(
      { error: parsed.error.message, code: parsed.error.status === 413 ? "REQUEST_BODY_TOO_LARGE" : "INVALID_JSON" },
      { status: parsed.error.status },
    );
  }
  const body = parsed.value;
  const language = body && typeof body === "object" && "language" in body ? body.language : undefined;
  if (!isLocale(language)) return localizedJson({ error: "Unsupported language", code: "INVALID_LOCALE" }, { status: 400 });
  const user = await getSessionUser();
  if (user) saveUserConfigs(user.id, { language });
  const response = NextResponse.json({ language });
  response.cookies.set(LOCALE_COOKIE, language, { path: "/", maxAge: 31536000, sameSite: "lax", httpOnly: true, secure: secureCookiesEnabled() });
  return response;
}

export const POST = withRequestLogging("/api/user/locale", POSTHandler);
