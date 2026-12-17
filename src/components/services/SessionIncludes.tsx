import { getContent } from "@/lib/content";

export default async function SessionIncludes() {
  const content = await getContent();
  const { session } = content.services;

  return (
    <section
      className="bg-void px-4 py-20 md:px-6 md:py-28"
      data-section="04"
      data-section-label="THE SESSION"
      aria-labelledby="session-title"
    >
      <div className="mx-auto max-w-[1600px]">
        <h2
          id="session-title"
          className="t-display max-w-4xl text-paper"
          style={{ fontSize: "clamp(2.2rem, 6vw, 5rem)" }}
        >
          {session.title}
        </h2>
        <p className="t-body mt-5 max-w-lg text-paper/55">{session.line}</p>

        <ul className="mt-14 grid gap-px border-[3px] border-paper bg-paper md:grid-cols-2 xl:grid-cols-4">
          {session.items.map((item) => (
            <li key={item.code} className="group flex min-h-[15rem] flex-col justify-between bg-void p-6 transition-colors hover:bg-signal-red">
              <span className="t-display block text-paper/15 transition-colors group-hover:text-void/40" style={{ fontSize: "3rem" }}>
                {item.code}
              </span>
              <div>
                <h3 className="t-sub text-xl text-paper">{item.title}</h3>
                <p className="t-body mt-3 text-sm text-paper/50 transition-colors group-hover:text-paper/85">
                  {item.line}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
