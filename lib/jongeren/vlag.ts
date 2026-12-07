// Namen die zowel de server als de schermen nodig hebben; puur, zonder prisma of kv (7 dec 2026).

/** De schakelaar voor werk door jongeren van 13 tot en met 17 jaar (lib/flags). Standaard uit. */
export const JONGEREN_VLAG = "jongeren-werk";

/** KV-voorvoegsel van de toestemming van een ouder; staat in ERASABLE_KV_PREFIXES (lib/privacy/user-kv.ts). */
export const OUDER_KV_PREFIX = "jongeren-ouder:";
export const ouderSleutel = (userId: string) => `${OUDER_KV_PREFIX}${userId}`;
