const training = {
  baseHours: 8,
  firstHourRate: 400,
  additionalHourRate: 340,
  groupSize: 25,
};

function trainingPrice(hours: number): number {
  const baseHours = Math.min(hours, training.baseHours);
  return baseHours * training.firstHourRate + (hours - baseHours) * training.additionalHourRate;
}

const formatAmount = new Intl.NumberFormat("ru-BY");

export const consultationKnowledge = [
  "«ВайбМайнд» помогает компаниям, командам и специалистам применять ИИ в рабочих задачах.",
  "Если клиенту нужно разобраться, предложи короткую бесплатную беседу до 20 минут. Для анализа процесса и рекомендаций есть отдельная экспертная диагностика от 1 500 BYN. Если команда уже использует ИИ и хочет понять, что развивать, предложи обсудить процессы и дорожную карту.",
  `Корпоративное обучение проходит очно или онлайн. Базовый курс включает ${training.baseHours} академических часов, четыре темы и практику на задачах заказчика. Для бухгалтеров, экономистов и снабженцев можно использовать задачи с документами, таблицами и сравнением предложений поставщиков. Цена базового курса за одну группу до ${training.groupSize} человек составляет ${formatAmount.format(trainingPrice(training.baseHours))} BYN. Для большей группы нужно несколько проведений.`,
  "Если клиент хочет сделать решение вместе с командой «ВайбМайнд», обсуди формат совместной лаборатории. Если клиент хочет поручить работу, уточни конкретный процесс и предложи оценить, достаточно ли адаптации готового решения или нужна новая разработка. Сложные задачи можно начать с пилота и при необходимости привлечь партнеров.",
  "Стоимость лаборатории, разработки, адаптации, интеграций и сопровождения рассчитывается отдельно после оценки задачи. При необходимости уточни, какие данные уже есть и какой результат нужен.",
].join("\n");

export function answerTrainingPrice(question: string): string | undefined {
  const isPriceQuestion = /сто(?:ит|ить|имост)|цен[ауеы]|рассчита|посчита|бюджет/iu.test(question);
  const isAboutTraining = /обуч|курс|семинар|учебн/iu.test(question);
  const durationPattern = /(?<![\d.,−–-])(\d+)\s*(?:(?:академических|академический|академического|ак\.?)\s*)?(?:час(?:ов|а)?|ч\.?)(?!\p{L})/giu;
  const durations = [...question.matchAll(durationPattern)];
  if (!isPriceQuestion || durations.length !== 1) return;

  const duration = durations[0];
  const isSimpleQuote = /^(?:а\s+)?сколько\s+(?:будет\s+)?сто(?:ит|ить)\s*$/iu.test(question.slice(0, duration.index).trim())
    && /^[?!.\s]*$/u.test(question.slice(duration.index + duration[0].length));
  const hasRange = /\d\s*(?:или|до|[-–—])\s*\d/iu.test(question);
  if ((!isAboutTraining && !isSimpleQuote) || hasRange) return;

  const hours = Number(duration[1]);
  const price = trainingPrice(hours);
  if (!Number.isSafeInteger(price) || hours < 1) return;

  return `За ${hours} ак. ч. корпоративного обучения стоимость составит ${formatAmount.format(price)} BYN за одну группу до ${training.groupSize} человек. Практические задания подбираем под рабочие задачи вашей команды.`;
}
