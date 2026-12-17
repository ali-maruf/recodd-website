import Image from "next/image";

/**
 * A pixel browser window. Shows a real screenshot once one is uploaded
 * (Admin → Site copy → Web design → Mock → Screenshot), and a clean
 * skeleton of a site until then — never a "coming soon" apology.
 */
export default function BrowserMock({
  url,
  image,
  label,
  className = "",
}: {
  url: string;
  image?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div className={`border-[3px] border-paper bg-void ${className}`}>
      {/* chrome */}
      <div className="flex items-center gap-3 border-b-[3px] border-paper px-3 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <i className="block h-3 w-3 bg-signal-red" />
          <i className="block h-3 w-3 bg-voltage-yellow" />
          <i className="block h-3 w-3 bg-paper/40" />
        </span>
        <span className="t-label flex flex-1 items-center gap-2 border-[2px] border-paper/25 px-2 py-1 text-paper/60">
          <span className="text-paper/30">HTTPS://</span>
          {url}
          <span className="block-cursor ml-auto block h-3 w-[7px] bg-voltage-yellow" aria-hidden="true" />
        </span>
      </div>

      {/* viewport */}
      <div className="relative" style={{ minHeight: "20rem" }}>
        {image ? (
          <Image
            src={image}
            alt={label || "A website we built"}
            width={1200}
            height={900}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="p-4 md:p-6">
            <div className="grid gap-4 sm:grid-cols-[9rem_1fr]">
              <div
                className="relative border-[3px] border-voltage-yellow bg-carbon"
                style={{ aspectRatio: "9 / 16" }}
              >
                <span className="t-label absolute left-2 top-2 text-voltage-yellow">PHOTO</span>
                <span className="absolute inset-x-3 bottom-3 top-10 block border-[2px] border-paper/15" aria-hidden="true" />
              </div>

              <div className="flex flex-col justify-center gap-3">
                <span className="block h-6 w-4/5 bg-paper/85" />
                <span className="block h-6 w-3/5 bg-paper/85" />
                <span className="mt-2 block h-2.5 w-full bg-paper/18" />
                <span className="block h-2.5 w-11/12 bg-paper/18" />
                <span className="block h-2.5 w-9/12 bg-paper/18" />
                <span className="t-label mt-4 inline-block w-fit bg-voltage-yellow px-4 py-3 text-void">
                  BOOK A TABLE
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t-[3px] border-paper/15 pt-4">
              {["MENU", "HOURS", "FIND US"].map((l) => (
                <span
                  key={l}
                  className="t-label border-[2px] border-paper/20 px-2 py-3 text-center text-paper/45"
                >
                  {l}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="fx-scanlines pointer-events-none opacity-25" aria-hidden="true" />
      </div>
    </div>
  );
}
