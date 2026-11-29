// "Is aan het typen…" in de chat (app/api/inbox/[threadId]/typing): een sleutel per gesprek en persoon die na een paar
// seconden verloopt. Ook de assistent van de supportchat zet hem terwijl hij een antwoord schrijft (lib/messaging/support-ai.ts).
export const typenKey = (threadId: string, userId: string) => `chat:typing:${threadId}:${userId}`;
