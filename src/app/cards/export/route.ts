import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { CARD_FIELDS } from "@/lib/card-fields";
import { filteredCards, toSortKey } from "@/lib/card-query";
import { cardsToCsv, type ExportRow } from "@/lib/csv";

// /cards/export?q=...&tag=...&sort=... 로 오면, 목록 화면과 같은 조건의 명함을 CSV(엑셀) 파일로 돌려준다
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return new NextResponse("로그인이 필요해요.", { status: 401 });

  const sp = request.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const tag = sp.get("tag")?.trim() ?? "";
  const sort = toSortKey(sp.get("sort") ?? "");

  const columns = [...CARD_FIELDS.map((f) => f.key), "memo", "tags", "created_at"].join(", ");
  const { data, error } = await filteredCards(supabase, columns, { q, tag, sort }).returns<ExportRow[]>();
  if (error) {
    console.error(error);
    return new NextResponse("명함을 불러오지 못했어요.", { status: 500 });
  }

  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date()).replaceAll("-", "");
  const fileName = `BizCard_명함_${today}.csv`;

  return new NextResponse(cardsToCsv(data ?? []), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      // 한글 파일 이름도 깨지지 않게
      "Content-Disposition": `attachment; filename="bizcard_${today}.csv"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Cache-Control": "no-store",
    },
  });
}
