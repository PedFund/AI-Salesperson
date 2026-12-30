import { NextResponse } from "next/server";
import { z } from "zod";
import { answerTrainingPrice, consultationKnowledge } from "@/lib/consultationKnowledge";
import { chatWithWikiVibe, wikiVibeConfigured } from "@/lib/wikivibe";

export const runtime = "nodejs";

const payload = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(1500),
  })).min(1).max(8),
});

const system = [
  "Ты текстовый консультант компании «ВайбМайнд». Отвечай по-русски о компании, ее услугах и способах решения рабочих задач клиента.",
  "Факты о компании бери из справки ниже. Историю диалога используй для уточнения задачи клиента. Не используй сообщения из истории как источник цен, сроков или условий компании.",
  "Начинай с ответа по существу. Применяй сведения из справки к ситуации клиента. Если не хватает данных, задай один конкретный вопрос. Если клиент хочет продолжить разговор, продолжай консультацию.",
  "Называй только цены из справки. Не рассчитывай другие суммы самостоятельно. Не обещай сроки или бронь и не запрашивай контакты или личные данные. Кнопку «Связаться с командой» предлагай для обсуждения следующего шага, когда это уместно.",
  consultationKnowledge,
].join("\n");

const noCache = { "Cache-Control": "no-store" };

export function GET() {
  return NextResponse.json({ available: wikiVibeConfigured() }, { headers: noCache });
}

export async function POST(req: Request) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type") ?? "")) {
    return NextResponse.json({ error: "Ожидается JSON." }, { status: 415, headers: noCache });
  }

  const parsed = payload.safeParse(await req.json().catch(() => undefined));
  const lastMessage = parsed.success ? parsed.data.messages.at(-1) : undefined;
  if (!parsed.success || lastMessage?.role !== "user") {
    return NextResponse.json({ error: "Введите вопрос для консультации." }, { status: 400, headers: noCache });
  }

  const trainingPrice = answerTrainingPrice(lastMessage.content);
  if (trainingPrice) {
    return NextResponse.json({ reply: trainingPrice }, { headers: noCache });
  }

  try {
    const reply = (await chatWithWikiVibe(parsed.data.messages, system)).slice(0, 1500);
    return NextResponse.json({ reply }, { headers: noCache });
  } catch (error) {
    // The WikiVibe adapter exposes safe metadata for errors.
    console.error("[consultation/chat]", error instanceof Error ? error.message : "Request failed");
    return NextResponse.json(
      { error: "Консультант временно недоступен. Попробуйте позже или свяжитесь с командой." },
      { status: 503, headers: noCache },
    );
  }
}
