import { NextResponse, type NextRequest } from "next/server";

// Demo tanpa login: semua halaman terbuka; getSession() default ke koordinator.
// Kunjungan pertama ke "/" (tanpa query, tanpa cookie) → landing /beranda. CTA beranda memasang cookie.
const BERANDA = "tabat_beranda";

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/masuk" && req.nextUrl.searchParams.get("pilih") !== "1") {
    const res = NextResponse.redirect(new URL("/", req.url));
    res.cookies.set(BERANDA, "1", { path: "/", maxAge: 31_536_000, sameSite: "lax" });
    return res;
  }
  if (pathname === "/" && !search && !req.cookies.has(BERANDA)) {
    return NextResponse.redirect(new URL("/beranda", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|geo/|favicon|icon|apple-|manifest|sw\\.js|.*\\.(?:png|svg|jpg|jpeg|webp|ico|json|webmanifest|woff2?)$).*)"],
};
