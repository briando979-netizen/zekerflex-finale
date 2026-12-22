import { SnelAanvraag } from "@/components/marketing/SnelAanvraag";
import { SiteZinnen } from "@/components/marketing/SiteZinnen";
import { SNEL_AANVRAAG_ZINNEN } from "@/lib/marketing/snel-aanvraag-teksten";
import { SITE } from "@/lib/seo";

/**
 * De snelle aanvraag ("Personeel nodig? Laat je nummer achter") voor een openbare pagina: de vertaalde zinnen (<SiteZinnen>, zoals
 * bij het blok "Liever zonder account?" op /klus-plaatsen) en het telefoonnummer uit SITE, zodat geen pagina het nummer overtypt.
 * `bron` is het pad van de pagina; `plaats` en `functie` (of een branche) alleen als de pagina erover gaat. Servercomponent.
 */
export function SnelAanvraagBlok({ bron, plaats, functie }: { bron: string; plaats?: string | undefined; functie?: string | undefined }) {
  return (
    <SiteZinnen zinnen={SNEL_AANVRAAG_ZINNEN}>
      <SnelAanvraag bron={bron} plaats={plaats} functie={functie} nummer={SITE.phone} nummerHref={SITE.phoneHref} />
    </SiteZinnen>
  );
}
