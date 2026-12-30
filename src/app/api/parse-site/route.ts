import { NextRequest, NextResponse } from "next/server";
import { parse, type DefaultTreeAdapterTypes } from "parse5";
import { safeFetchHtml } from "@/lib/safeFetch";

export const runtime = "nodejs";

const MAX_TEXT_LENGTH = 6000;
const OMITTED_ELEMENTS = new Set(["script", "style", "noscript", "svg", "iframe", "nav", "footer"]);

function extractBodyText(html: string): string {
  const document = parse(html);
  const root = document.childNodes.find(
    (node): node is DefaultTreeAdapterTypes.Element => "tagName" in node && node.tagName === "html",
  );
  const body = root?.childNodes.find((node) => "tagName" in node && node.tagName === "body");
  if (!body) return "";

  const stack: DefaultTreeAdapterTypes.Node[] = [body];
  const parts: string[] = [];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if ("tagName" in node && OMITTED_ELEMENTS.has(node.tagName)) continue;
    if ("value" in node) parts.push(node.value);
    if ("childNodes" in node) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) stack.push(node.childNodes[i]);
    }
  }

  return parts.join("").replace(/\s+/g, " ").trim();
}

/**
 * POST /api/parse-site { url }
 * Пытается скачать сайт компании и извлечь текст без служебных элементов.
 * При любой ошибке возвращает мягкий фолбэк (ok: false) — процесс продолжается.
 *
 * Адрес приходит от пользователя, поэтому запрос идет через safeFetchHtml:
 * схема, приватные диапазоны, редиректы и размер ответа проверяются там.
 */
export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json({ ok: false, text: "" });
    }

    const normalized = url.startsWith("http") ? url : `https://${url}`;
    const html = await safeFetchHtml(normalized);

    const text = extractBodyText(html);

    if (text.length < 100) {
      // SPA или пустая страница — считаем, что анализ не удался
      return NextResponse.json({ ok: false, text: "" });
    }

    return NextResponse.json({ ok: true, text: text.slice(0, MAX_TEXT_LENGTH) });
  } catch {
    return NextResponse.json({ ok: false, text: "" });
  }
}
