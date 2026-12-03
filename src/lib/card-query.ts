// 명함 목록 화면과 엑셀 내보내기가 "같은 조건"으로 명함을 고르도록 함께 쓰는 도우미
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const SORTS = {
  recent: { label: "최근 등록순", column: "created_at", ascending: false },
  name: { label: "이름순", column: "name", ascending: true },
  company: { label: "회사순", column: "company", ascending: true },
} as const;
export type SortKey = keyof typeof SORTS;

export const toSortKey = (v: string): SortKey => (v in SORTS ? (v as SortKey) : "recent");

// 검색어·태그·정렬에 맞는 명함 고르기 (RLS 덕분에 항상 내 명함만)
export function filteredCards(
  supabase: Supabase,
  columns: string,
  { q, tag, sort }: { q: string; tag: string; sort: SortKey },
) {
  let query = supabase.from("cards").select(columns);
  if (q) {
    // 검색 문법을 깨뜨릴 수 있는 기호는 빼고, 여러 칸에서 한꺼번에 찾는다
    const safe = q.replace(/[,()%*\\]/g, " ").trim();
    if (safe) {
      const like = `%${safe}%`;
      query = query.or(
        ["name", "company", "department", "title", "email", "mobile", "phone", "memo"]
          .map((col) => `${col}.ilike.${like}`)
          .join(","),
      );
    }
  }
  if (tag) query = query.contains("tags", [tag]);
  const s = SORTS[sort];
  return query.order(s.column, { ascending: s.ascending, nullsFirst: false });
}
