import Image from "next/image";
import { getSiteT } from "@/lib/i18n/server";

// Naast "Personeel nodig? Laat je nummer achter" op /bedrijven en /klus-plaatsen (29 dec 2026, eigenaar: op een groot scherm stond
// het formulier alleen links en was de rechterhelft leeg). De restauranteigenaar uit de kop van /bedrijven geeft een nieuwe kok een
// hand, met eronder wat er na het formulier gebeurt (dezelfde belofte als in het formulier: binnen één werkdag contact).
// Alleen vanaf lg; op de telefoon en de tablet blijft het formulier alleen. Servercomponent.
export async function BedrijfWelkomFoto() {
  const tx = await getSiteT();
  const stappen = [tx("Wij bellen je binnen één werkdag."), tx("Samen zetten we je klus klaar."), tx("Jij kiest wie er komt werken.")];
  return (
    <figure className="relative hidden min-h-[28rem] overflow-hidden rounded-3xl bg-[#0C0E12] lg:block">
      <Image
        src="/werk/bedrijven-welkom.jpg"
        alt={tx("Een restauranteigenaar geeft een nieuwe kok een hand in haar keuken")}
        fill
        sizes="(min-width: 1024px) 45vw, 100vw"
        className="object-cover object-[50%_30%]"
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0C0E12] via-[#0C0E12]/45 via-35% to-transparent" />
      <figcaption className="absolute inset-x-0 bottom-0 p-6 text-white xl:p-8">
        <p className="eyebrow text-brand-mint">{tx("Zo gaat het verder")}</p>
        <ol className="mt-3 space-y-2.5">
          {stappen.map((s, i) => (
            <li key={s} className="flex items-start gap-3 text-base font-medium">
              <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-brand-mint text-sm font-bold text-[#0C0E12]">{i + 1}</span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
