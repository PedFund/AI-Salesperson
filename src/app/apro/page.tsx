import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Апробация — вход в кабинет",
  robots: { index: false, follow: false },
};

// Set only to verified login pages on the separate Apro deployment, never to
// invitation URLs or to the current MetTest instance.
function cabinetUrl(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return null;
    return url.href;
  } catch {
    return null;
  }
}

export default function AproPage() {
  const cabinets = [
    { title: "Кабинет участника", href: cabinetUrl(process.env.APRO_PARTICIPANT_URL) },
    { title: "Кабинет исследователя", href: cabinetUrl(process.env.APRO_RESEARCHER_URL) },
    { title: "Кабинет владельца", href: cabinetUrl(process.env.APRO_OWNER_URL) },
  ];
  const card = "flex min-h-14 items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900 sm:py-20">
      <div className="mx-auto max-w-lg">
        <h1 className="text-3xl font-bold sm:text-4xl">Апробация</h1>
        <p className="mt-3 text-slate-600">Выберите кабинет.</p>
        <nav className="mt-6" aria-label="Кабинеты Апробации">
          <ul className="space-y-3">
            {cabinets.map(({ title, href }) => (
              <li key={title}>
                {href ? (
                  <a className={`${card} text-teal-800 hover:border-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700`} href={href}>
                    {title}<span aria-hidden="true">→</span>
                  </a>
                ) : (
                  <div className={`${card} flex-wrap`}>
                    {title}<span className="text-sm font-normal text-slate-600">Скоро откроется</span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
