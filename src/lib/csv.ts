// 명함 목록 → 엑셀에서 바로 열리는 CSV 파일 내용
import { CARD_FIELDS, type CardRow } from "@/lib/card-fields";

// 한 칸 값을 CSV 규칙에 맞게 감싼다
function cell(value: string): string {
  let v = value;
  // 보안: =, +, -, @ 로 시작하면 엑셀이 "수식"으로 실행할 수 있다 (CSV 인젝션).
  // 앞에 ' 를 붙여서 그냥 글자로 보이게 한다.
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  // 쉼표·따옴표·줄바꿈이 있으면 큰따옴표로 감싸고, 안의 따옴표는 두 번 쓴다
  if (/[",\r\n]/.test(v)) v = `"${v.replace(/"/g, '""')}"`;
  return v;
}

// 등록일을 한국 시간 날짜로 (예: 2026-12-03)
const koreanDate = (iso: string) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date(iso));

export type ExportRow = Omit<CardRow, "id" | "image_path" | "image_back_path">;

export function cardsToCsv(cards: ExportRow[]): string {
  const header = [...CARD_FIELDS.map((f) => f.label), "메모", "태그", "등록일"];
  const rows = cards.map((c) => [
    ...CARD_FIELDS.map((f) => c[f.key] ?? ""),
    c.memo ?? "",
    (c.tags ?? []).join(", "),
    c.created_at ? koreanDate(c.created_at) : "",
  ]);
  // 맨 앞의 BOM(﻿)이 있어야 엑셀이 한글을 깨뜨리지 않고 UTF-8로 읽는다
  return "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
