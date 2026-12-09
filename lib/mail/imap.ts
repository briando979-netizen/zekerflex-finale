import tls from "node:tls";
import net from "node:net";
import { geldigeVlag } from "./postvak-kern";

// ---------------------------------------------------------------------------
// Minimal read-only IMAP client — zero dependencies, same spirit as the
// from-scratch SMTP client in lib/mail/smtp.ts. Just enough IMAP4rev1 to list
// recent messages (UID/FLAGS/ENVELOPE) and fetch one message's text body, for
// the admin "Postvak in" view. Not a general-purpose IMAP library: no IDLE.
// Schrijven doet alleen openWerkSessie (onderaan): een mail naar een map verplaatsen en op gelezen/beantwoord zetten.
// Er wordt nooit iets verwijderd.
// ---------------------------------------------------------------------------

export interface ImapConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  timeout?: number;
  /** Connect to this (pre-vetted) IP instead of resolving `host`; `host` still names the TLS certificate. */
  address?: string;
  /** Reject an invalid/self-signed certificate. Required for user-supplied servers. */
  verifyTls?: boolean;
}

export interface ImapEnvelope {
  uid: number;
  seq: number;
  date: string | null;
  subject: string | null;
  fromName: string | null;
  fromAddress: string | null;
  /** Reply-To when the sender set one that differs from From */
  replyToAddress: string | null;
  /** RFC 5322 Message-ID without angle brackets, for In-Reply-To on answers */
  messageId: string | null;
  seen: boolean;
  /** \Answered: er is al op geantwoord (alleen aanwezig als dat zo is) */
  answered?: boolean;
  /** \Flagged: een ster in het postvak van Beheer (alleen aanwezig als dat zo is) */
  flagged?: boolean;
}

class ImapError extends Error {}

/** Buffers arbitrary socket chunks into line- and byte-addressable reads. */
class ByteStream {
  private chunks: Buffer[] = [];
  private waiting: (() => void)[] = [];
  private ended = false;
  private err: Error | null = null;

  constructor(sock: net.Socket | tls.TLSSocket) {
    sock.on("data", (d: Buffer) => {
      this.chunks.push(d);
      this.wake();
    });
    sock.on("end", () => {
      this.ended = true;
      this.wake();
    });
    sock.on("close", () => {
      this.ended = true;
      this.wake();
    });
    sock.on("error", (e) => {
      this.err = e;
      this.ended = true;
      this.wake();
    });
  }

  private wake() {
    const w = this.waiting.splice(0);
    w.forEach((fn) => fn());
  }

  private buffered(): Buffer {
    if (this.chunks.length > 1) this.chunks = [Buffer.concat(this.chunks)];
    return this.chunks[0] ?? Buffer.alloc(0);
  }

  private async waitForMore(): Promise<void> {
    if (this.err) throw this.err;
    if (this.ended) throw new ImapError("IMAP connection closed unexpectedly");
    await new Promise<void>((resolve) => this.waiting.push(resolve));
  }

  async readBytes(n: number): Promise<Buffer> {
    for (;;) {
      const buf = this.buffered();
      if (buf.length >= n) {
        this.chunks = [buf.subarray(n)];
        return buf.subarray(0, n);
      }
      await this.waitForMore();
    }
  }

  async readLine(): Promise<string> {
    for (;;) {
      const buf = this.buffered();
      const idx = buf.indexOf("\r\n");
      if (idx !== -1) {
        this.chunks = [buf.subarray(idx + 2)];
        return buf.subarray(0, idx).toString("utf8");
      }
      await this.waitForMore();
    }
  }

  /** One logical IMAP response line, inlining any {n}-byte literals as quoted strings. */
  async readResponseLine(): Promise<string> {
    let line = await this.readLine();
    for (;;) {
      const m = /\{(\d+)\}$/.exec(line);
      if (!m) return line;
      const n = Number(m[1]);
      const literal = await this.readBytes(n);
      // Keep CRLFs intact — MIME body parsing depends on the literal \r\n\r\n
      // header/body separator surviving the round trip through this string.
      const escaped = literal.toString("utf8").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      line = `${line.slice(0, m.index)}"${escaped}"`;
      line += await this.readLine();
    }
  }
}

// ---- tiny IMAP s-expression parser (atoms / quoted strings / NIL / lists) ----
function parseSexp(s: string, pos: { i: number }): unknown {
  while (s[pos.i] === " ") pos.i++;
  if (s[pos.i] === "(") {
    pos.i++;
    const out: unknown[] = [];
    while (s[pos.i] === " ") pos.i++;
    while (pos.i < s.length && s[pos.i] !== ")") {
      out.push(parseSexp(s, pos));
      while (s[pos.i] === " ") pos.i++;
    }
    pos.i++; // skip ')'
    return out;
  }
  if (s[pos.i] === '"') {
    pos.i++;
    let out = "";
    while (pos.i < s.length && s[pos.i] !== '"') {
      if (s[pos.i] === "\\") {
        out += s[pos.i + 1];
        pos.i += 2;
      } else {
        out += s[pos.i];
        pos.i++;
      }
    }
    pos.i++; // skip closing quote
    return out;
  }
  const start = pos.i;
  while (pos.i < s.length && !/[\s()]/.test(s[pos.i]!)) pos.i++;
  const atom = s.slice(start, pos.i);
  if (atom === "NIL") return null;
  return atom;
}

function parseParenListAfter(line: string, keyword: string): unknown[] | null {
  const idx = line.indexOf(keyword);
  if (idx === -1) return null;
  const pos = { i: idx + keyword.length };
  const value = parseSexp(line, pos);
  return Array.isArray(value) ? value : null;
}

function decodeQ(text: string): Buffer {
  const bytes: number[] = [];
  const raw = text.replace(/_/g, " ");
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === "=" && i + 2 < raw.length && /[0-9A-Fa-f]{2}/.test(raw.slice(i + 1, i + 3))) {
      bytes.push(parseInt(raw.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(raw.charCodeAt(i));
    }
  }
  return Buffer.from(bytes);
}

/** Decodes RFC 2047 encoded-words (=?UTF-8?B?...?= / =?UTF-8?Q?...?=) in headers like Subject/From. */
export function decodeMimeWords(s: string): string {
  return s.replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (_m, charset: string, enc: string, text: string) => {
    try {
      const cs: BufferEncoding = /utf-?8/i.test(charset) ? "utf8" : "latin1";
      if (enc.toUpperCase() === "B") return Buffer.from(text, "base64").toString(cs);
      return decodeQ(text).toString(cs);
    } catch {
      return text;
    }
  });
}

function addressFromList(list: unknown): { name: string | null; address: string | null } {
  if (!Array.isArray(list) || list.length === 0) return { name: null, address: null };
  const first = list[0];
  if (!Array.isArray(first)) return { name: null, address: null };
  const [name, , mailbox, host] = first as unknown[];
  const n = typeof name === "string" ? decodeMimeWords(name) : null;
  const addr = typeof mailbox === "string" && typeof host === "string" ? `${mailbox}@${host}` : null;
  return { name: n, address: addr };
}

async function connect(cfg: ImapConfig): Promise<{ sock: net.Socket | tls.TLSSocket; bs: ByteStream }> {
  const timeoutMs = (cfg.timeout ?? 20) * 1000;
  const sock = await new Promise<net.Socket | tls.TLSSocket>((resolve, reject) => {
    const target = cfg.address ?? cfg.host;
    const s = cfg.secure
      ? tls.connect({ host: target, port: cfg.port, servername: cfg.host, rejectUnauthorized: cfg.verifyTls ?? false })
      : net.connect({ host: target, port: cfg.port });
    const t = setTimeout(() => {
      s.destroy();
      reject(new ImapError(`IMAP connect timeout (${cfg.host}:${cfg.port})`));
    }, timeoutMs);
    s.once(cfg.secure ? "secureConnect" : "connect", () => {
      clearTimeout(t);
      resolve(s);
    });
    s.once("error", (e) => {
      clearTimeout(t);
      reject(e);
    });
  });
  const bs = new ByteStream(sock);
  await bs.readResponseLine(); // server greeting ("* OK ...")
  return { sock, bs };
}

let tagCounter = 0;
function nextTag(): string {
  tagCounter = (tagCounter + 1) % 10000;
  return `z${tagCounter}`;
}

/**
 * Het commando zoals het in een foutmelding mag staan. LOGIN (en AUTHENTICATE) draagt de gebruikersnaam en het
 * wachtwoord: die melding komt in logs en API-antwoorden (Admin → Mailbox, agenda-scan, offerte-sweep), dus daarvan
 * alleen het woord zelf.
 */
export function imapCommandoInMelding(line: string): string {
  const woord = line.trim().split(/\s+/)[0] ?? "";
  return /^(LOGIN|AUTHENTICATE)$/i.test(woord) ? woord.toUpperCase() : line;
}

/** Sends a tagged command and returns every response line up to (and including) the tagged completion. */
async function command(sock: net.Socket | tls.TLSSocket, bs: ByteStream, line: string, timeoutMs: number): Promise<string[]> {
  const tag = nextTag();
  sock.write(`${tag} ${line}\r\n`);
  const lines: string[] = [];
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    if (Date.now() > deadline) throw new ImapError(`IMAP command timed out: ${imapCommandoInMelding(line)}`);
    const resp = await bs.readResponseLine();
    lines.push(resp);
    if (resp.startsWith(`${tag} `)) {
      if (!/^\S+ OK/i.test(resp)) throw new ImapError(`IMAP command failed: ${imapCommandoInMelding(line)} -> ${resp}`);
      return lines;
    }
  }
}

function quote(s: string): string {
  return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/**
 * Kiest INBOX, of een eigen map (zoals Afgehandeld) in de eigen naamruimte, voor de mailbox in Beheer. Geeft het aantal
 * berichten in die map; null als de eigen map niet bestaat (of geen veilige naam heeft).
 */
async function kiesMap(sock: net.Socket | tls.TLSSocket, bs: ByteStream, map: string | undefined, timeoutMs: number): Promise<number | null> {
  let doel = "INBOX";
  if (map) {
    const naam = veiligeMapNaam(map);
    if (!naam) return null;
    const kan = (await command(sock, bs, "CAPABILITY", timeoutMs)).join(" ").toUpperCase();
    const ruimte = /\bNAMESPACE\b/.test(kan) ? eigenNaamruimte(await command(sock, bs, "NAMESPACE", timeoutMs).catch(() => [])) : { voorvoegsel: "", scheiding: "/" };
    doel = quote(`${ruimte.voorvoegsel}${naam}`);
  }
  let regels: string[];
  try {
    regels = await command(sock, bs, `SELECT ${doel}`, timeoutMs);
  } catch (err) {
    if (map) return null;
    throw err;
  }
  let exists = 0;
  for (const l of regels) {
    const m = /^\* (\d+) EXISTS/i.exec(l);
    if (m) exists = Number(m[1]);
  }
  return exists;
}

/** Recent messages in INBOX (of in een eigen map), newest first — UID, FLAGS and ENVELOPE only (no bodies, for a fast list view). */
export async function fetchInboxList(cfg: ImapConfig, limit = 50, map?: string): Promise<ImapEnvelope[]> {
  const timeoutMs = (cfg.timeout ?? 20) * 1000;
  const { sock, bs } = await connect(cfg);
  try {
    await command(sock, bs, `LOGIN ${quote(cfg.user)} ${quote(cfg.pass)}`, timeoutMs);
    const exists = (await kiesMap(sock, bs, map, timeoutMs)) ?? 0;
    if (exists === 0) return [];

    const start = Math.max(1, exists - limit + 1);
    const fetchLines = await command(sock, bs, `FETCH ${start}:${exists} (UID FLAGS ENVELOPE)`, timeoutMs);
    const out = envelopesUitFetch(fetchLines);
    await command(sock, bs, "LOGOUT", 5000).catch(() => undefined);
    return out.sort((a, b) => b.uid - a.uid);
  } finally {
    sock.destroy();
  }
}

/**
 * Zet of haalt een vlag (gelezen, ster, beantwoord) op één bericht in INBOX, voor de mailbox in Beheer. Alleen deze
 * drie vlaggen: \Deleted wordt nooit gezet, dus er verdwijnt niets.
 */
export async function zetVlag(cfg: ImapConfig, uid: number, opdracht: string, map?: string): Promise<void> {
  if (!Number.isInteger(uid) || uid <= 0) throw new ImapError("Ongeldig bericht");
  if (!geldigeVlag(opdracht)) throw new ImapError("Ongeldige vlag");
  const timeoutMs = (cfg.timeout ?? 20) * 1000;
  const { sock, bs } = await connect(cfg);
  try {
    await command(sock, bs, `LOGIN ${quote(cfg.user)} ${quote(cfg.pass)}`, timeoutMs);
    if ((await kiesMap(sock, bs, map, timeoutMs)) === null) throw new ImapError("Deze map bestaat niet");
    await command(sock, bs, `UID STORE ${uid} ${opdracht}`, timeoutMs);
    await command(sock, bs, "LOGOUT", 5000).catch(() => undefined);
  } finally {
    sock.destroy();
  }
}

/** Zet een bericht uit een eigen map (zoals Afgehandeld) terug in INBOX (UID MOVE). false als dat niet kan of niet lukt. */
export async function terugNaarPostvak(cfg: ImapConfig, uid: number, map: string): Promise<boolean> {
  if (!Number.isInteger(uid) || uid <= 0) return false;
  const timeoutMs = (cfg.timeout ?? 20) * 1000;
  const { sock, bs } = await connect(cfg);
  try {
    await command(sock, bs, `LOGIN ${quote(cfg.user)} ${quote(cfg.pass)}`, timeoutMs);
    if ((await kiesMap(sock, bs, map, timeoutMs)) === null) return false;
    try {
      await command(sock, bs, `UID MOVE ${uid} INBOX`, timeoutMs);
    } catch {
      return false;
    }
    await command(sock, bs, "LOGOUT", 5000).catch(() => undefined);
    return true;
  } finally {
    sock.destroy();
  }
}

/** De enveloppen uit de regels van `FETCH … (UID FLAGS ENVELOPE)`. */
function envelopesUitFetch(fetchLines: string[]): ImapEnvelope[] {
  const out: ImapEnvelope[] = [];
  for (const l of fetchLines) {
    const m = /^\* (\d+) FETCH/i.exec(l);
    if (!m) continue;
    const seq = Number(m[1]);
    // UID is a bare number in the response ("UID 123"), not a parenthesized list.
    const uidMatch = /UID (\d+)/i.exec(l);
    const flagsList = parseParenListAfter(l, "FLAGS ") ?? [];
    const seen = flagsList.some((f) => typeof f === "string" && f.toUpperCase() === "\\SEEN");
    const answered = flagsList.some((f) => typeof f === "string" && f.toUpperCase() === "\\ANSWERED");
    const flagged = flagsList.some((f) => typeof f === "string" && f.toUpperCase() === "\\FLAGGED");
    const envList = parseParenListAfter(l, "ENVELOPE ");
    // ENVELOPE: date, subject, from, sender, reply-to, to, cc, bcc, in-reply-to, message-id
    const env = (envList ?? []) as unknown[];
    const [date, subject, from] = env;
    const { name: fromName, address: fromAddress } = addressFromList(from);
    const replyTo = addressFromList(env[4]).address;
    const messageId = typeof env[9] === "string" ? env[9].replace(/^<|>$/g, "").trim() || null : null;
    if (!uidMatch) continue;
    out.push({
      uid: Number(uidMatch[1]),
      seq,
      date: typeof date === "string" ? date : null,
      subject: typeof subject === "string" ? decodeMimeWords(subject) : null,
      fromName,
      fromAddress,
      replyToAddress: replyTo && replyTo !== fromAddress ? replyTo : null,
      messageId,
      seen,
      ...(answered ? { answered: true } : {}),
      ...(flagged ? { flagged: true } : {}),
    });
  }
  return out;
}

interface MimePart {
  contentType: string;
  encoding: string;
  body: Buffer;
  filename: string | null;
  disposition: string | null;
}

export interface MessageAttachment {
  index: number;
  filename: string;
  contentType: string;
  size: number;
}

export interface MessageContent {
  text: string;
  attachments: MessageAttachment[];
  /** de opgemaakte versie (text/html) als de mail die heeft, ingekort; het scherm toont hem in een afgesloten kader */
  html?: string;
}

function splitHeadersBody(raw: Buffer): { headers: string; body: Buffer } {
  const sep = raw.indexOf("\r\n\r\n");
  if (sep === -1) return { headers: raw.toString("utf8"), body: Buffer.alloc(0) };
  return { headers: raw.subarray(0, sep).toString("utf8"), body: raw.subarray(sep + 4) };
}

function headerValue(headers: string, name: string): string | null {
  // Unfold continuation lines (header values can wrap onto lines starting with whitespace).
  const unfolded = headers.replace(/\r\n[ \t]+/g, " ");
  const m = new RegExp(`^${name}:\\s*(.*)$`, "im").exec(unfolded);
  return m ? m[1]!.trim() : null;
}

/** Pulls a `name="..."` / `filename="..."` style parameter out of a header value. */
function headerParam(headerValue: string | null, param: string): string | null {
  if (!headerValue) return null;
  const m = new RegExp(`${param}\\*?=\\s*"?([^";]+)"?`, "i").exec(headerValue);
  return m ? decodeMimeWords(m[1]!.trim()) : null;
}

/** A part counts as a downloadable attachment when it's explicitly marked so, or carries a filename and isn't the message's own text body. */
function isAttachment(p: MimePart): boolean {
  if (p.disposition === "attachment") return true;
  return Boolean(p.filename) && p.contentType !== "text/plain" && p.contentType !== "text/html";
}

function decodeBody(body: Buffer, encoding: string | null): Buffer {
  const enc = (encoding ?? "7bit").toLowerCase();
  if (enc === "base64") {
    try {
      return Buffer.from(body.toString("utf8").replace(/\s+/g, ""), "base64");
    } catch {
      return body;
    }
  }
  if (enc === "quoted-printable") {
    return decodeQ(body.toString("binary").replace(/=\r\n/g, ""));
  }
  return body;
}

function stripTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Walks a (possibly multipart) MIME message and returns the first matching part, preferring text/plain. */
function walkMime(raw: Buffer): MimePart[] {
  const { headers, body } = splitHeadersBody(raw);
  const contentType = headerValue(headers, "Content-Type") ?? "text/plain";
  const boundaryMatch = /boundary="?([^";]+)"?/i.exec(contentType);

  if (!/^multipart\//i.test(contentType) || !boundaryMatch) {
    const encoding = headerValue(headers, "Content-Transfer-Encoding");
    const disposition = headerValue(headers, "Content-Disposition");
    const filename = headerParam(disposition, "filename") ?? headerParam(contentType, "name");
    return [{
      contentType: contentType.split(";")[0]!.trim().toLowerCase(),
      encoding: encoding ?? "7bit",
      body,
      filename,
      disposition: disposition ? disposition.split(";")[0]!.trim().toLowerCase() : null,
    }];
  }

  const boundary = boundaryMatch[1]!;
  const delimiter = `--${boundary}`;
  const text = body.toString("binary");
  const segments = text.split(delimiter).slice(1, -1); // drop preamble and trailing "--" epilogue
  const parts: MimePart[] = [];
  for (const seg of segments) {
    const partBuf = Buffer.from(seg.replace(/^\r\n/, ""), "binary");
    parts.push(...walkMime(partBuf));
  }
  return parts;
}

/** Fetches one message's full raw RFC822 bytes and marks it \Seen (BODY.PEEK[] itself doesn't). */
export interface FetchOptions {
  /** false when software reads the mail (agenda scan) rather than the person — it stays unread */
  markSeen?: boolean;
  /** alleen de kopregels (BODY.PEEK[HEADER]): goedkoop om te zien aan wie een mail oorspronkelijk gericht was */
  alleenKop?: boolean;
  /** een eigen map (zoals Afgehandeld) in plaats van INBOX */
  map?: string;
}

async function fetchRawMessage(cfg: ImapConfig, uid: number, opts: FetchOptions = {}): Promise<Buffer | null> {
  const timeoutMs = (cfg.timeout ?? 20) * 1000;
  const { sock, bs } = await connect(cfg);
  try {
    await command(sock, bs, `LOGIN ${quote(cfg.user)} ${quote(cfg.pass)}`, timeoutMs);
    if ((await kiesMap(sock, bs, opts.map, timeoutMs)) === null) return null;
    const sectie = opts.alleenKop ? "HEADER" : "";
    const lines = await command(sock, bs, `UID FETCH ${uid} (BODY.PEEK[${sectie}])`, timeoutMs);
    // .PEEK means the FETCH itself didn't mark \Seen — opening a message in
    // the admin UI should still mark it read, like any real mail client.
    if (opts.markSeen !== false) {
      await command(sock, bs, `UID STORE ${uid} +FLAGS (\\Seen)`, timeoutMs).catch(() => undefined);
    }
    await command(sock, bs, "LOGOUT", 5000).catch(() => undefined);
    return bodyUitFetch(lines, sectie);
  } finally {
    sock.destroy();
  }
}

/** De body uit de regels van `UID FETCH n (BODY.PEEK[sectie])`; null als hij er niet in staat. */
function bodyUitFetch(lines: string[], sectie: string): Buffer | null {
  // The literal was inlined as a quoted string by readResponseLine() — pull
  // it back out of the one `* n FETCH (... BODY[] "...")` line.
  const sleutel = `BODY[${sectie}]`;
  const fetchLine = lines.find((l) => /FETCH/i.test(l) && l.toUpperCase().includes(sleutel));
  if (!fetchLine) return null;
  const pos = { i: fetchLine.toUpperCase().indexOf(sleutel) + sleutel.length };
  while (fetchLine[pos.i] === " ") pos.i++;
  const value = parseSexp(fetchLine, pos);
  return typeof value === "string" ? Buffer.from(value, "utf8") : null;
}

/** Plain-text rendering of one message's body (prefers text/plain, falls back to stripped text/html) plus its attachments' metadata. */
function bodyText(bodyParts: ReturnType<typeof walkMime>): string {
  const plain = bodyParts.find((p) => p.contentType === "text/plain");
  const html = bodyParts.find((p) => p.contentType === "text/html");
  return plain
    ? decodeBody(plain.body, plain.encoding).toString("utf8").trim()
    : html
      ? stripTags(decodeBody(html.body, html.encoding).toString("utf8"))
      : (bodyParts[0] ? decodeBody(bodyParts[0].body, bodyParts[0].encoding).toString("utf8").trim() : "(leeg bericht)");
}

/** Body text plus any calendar invites (text/calendar parts or .ics files), read without marking the message seen. */
export async function fetchForScan(cfg: ImapConfig, uid: number): Promise<{ text: string; calendars: string[] } | null> {
  const raw = await fetchRawMessage(cfg, uid, { markSeen: false });
  if (!raw) return null;
  const parts = walkMime(raw);
  const isCalendar = (p: (typeof parts)[number]) => p.contentType === "text/calendar" || /\.ics$/i.test(p.filename ?? "");
  return {
    text: bodyText(parts.filter((p) => !isAttachment(p) && !isCalendar(p))),
    calendars: parts.filter(isCalendar).map((p) => decodeBody(p.body, p.encoding).toString("utf8")),
  };
}

/**
 * Eén leessessie op INBOX voor een ronde die meerdere berichten nodig heeft (de bounce-ronde, lib/mail/bounce-ronde.ts,
 * en de offerte-AI, lib/sales/offers.ts):
 * één login in plaats van één per bericht. Die postbus is ook die van SMTP en de offerte-AI; een reeks logins elk uur
 * kan TransIP laten afknijpen ("451 4.3.2"), en dan stokt de echte mail. EXAMINE (alleen lezen) en BODY.PEEK: er gaat
 * niets op gelezen. Hooguit `maxBerichten` berichten per sessie; daarna geeft ruw() null. Sluit altijd met sluit()
 * (in een finally): LOGOUT en de verbinding dicht, ook na een fout.
 */
export interface ImapLeesSessie {
  /** de nieuwste `limit` berichten (alleen de envelop), nieuwste eerst */
  lijst(limit: number): Promise<ImapEnvelope[]>;
  /** het hele ruwe bericht, ongelezen; null als het er niet (meer) is of de grens bereikt is */
  ruw(uid: number): Promise<string | null>;
  /** tekst en bijlagen (zoals fetchMessageContent), ongelezen; null als het er niet (meer) is of de grens bereikt is */
  inhoud(uid: number): Promise<MessageContent | null>;
  sluit(): Promise<void>;
}

export async function openLeesSessie(cfg: ImapConfig, maxBerichten = 25): Promise<ImapLeesSessie> {
  const timeoutMs = (cfg.timeout ?? 20) * 1000;
  const { sock, bs } = await connect(cfg);
  let exists = 0;
  try {
    await command(sock, bs, `LOGIN ${quote(cfg.user)} ${quote(cfg.pass)}`, timeoutMs);
    for (const l of await command(sock, bs, "EXAMINE INBOX", timeoutMs)) {
      const m = /^\* (\d+) EXISTS/i.exec(l);
      if (m) exists = Number(m[1]);
    }
  } catch (err) {
    sock.destroy();
    throw err;
  }
  let open = true;
  let opgehaald = 0;
  const ruwBuffer = async (uid: number): Promise<Buffer | null> => {
    if (!open || opgehaald >= maxBerichten || !Number.isInteger(uid) || uid <= 0) return null;
    opgehaald += 1;
    const lines = await command(sock, bs, `UID FETCH ${uid} (BODY.PEEK[])`, timeoutMs);
    return bodyUitFetch(lines, "");
  };
  return {
    async lijst(limit) {
      if (!open || exists === 0) return [];
      const start = Math.max(1, exists - limit + 1);
      const fetchLines = await command(sock, bs, `FETCH ${start}:${exists} (UID FLAGS ENVELOPE)`, timeoutMs);
      return envelopesUitFetch(fetchLines).sort((a, b) => b.uid - a.uid);
    },
    async ruw(uid) {
      const body = await ruwBuffer(uid);
      return body ? body.toString("utf8") : null;
    },
    async inhoud(uid) {
      const body = await ruwBuffer(uid);
      return body ? inhoudUitRuw(body) : null;
    },
    async sluit() {
      if (!open) return;
      open = false;
      try {
        await command(sock, bs, "LOGOUT", 5000);
      } catch {
        /* de verbinding was al weg: niets aan de hand */
      } finally {
        sock.destroy();
      }
    },
  };
}

/**
 * Het voorvoegsel en scheidingsteken van de eigen mappen uit het antwoord op NAMESPACE, bijv.
 * `* NAMESPACE (("INBOX." ".")) NIL NIL` → { voorvoegsel: "INBOX.", scheiding: "." }. Zonder (bruikbaar) antwoord: geen voorvoegsel.
 */
export function eigenNaamruimte(regels: string[]): { voorvoegsel: string; scheiding: string } {
  for (const l of regels) {
    const m = /^\* NAMESPACE \(\("((?:[^"\\]|\\.)*)" (?:"((?:[^"\\]|\\.)*)"|NIL)\)/i.exec(l);
    if (m) return { voorvoegsel: (m[1] ?? "").replace(/\\(.)/g, "$1"), scheiding: (m[2] ?? "/").replace(/\\(.)/g, "$1") };
  }
  return { voorvoegsel: "", scheiding: "/" };
}

/** Een mapnaam die we zelf aanmaken: alleen letters, cijfers, spatie, streepje (geen scheidingstekens of jokers). */
export function veiligeMapNaam(naam: string): string | null {
  const n = naam.trim();
  return /^[A-Za-z0-9][A-Za-z0-9 _-]{0,40}$/.test(n) ? n : null;
}

/**
 * Eén sessie op INBOX voor de info-ronde (lib/mail/info-ronde.ts): lezen zoals openLeesSessie (BODY.PEEK, niets op
 * gelezen), en daarnaast een mail naar een eigen map verplaatsen (UID MOVE, RFC 6851) of op gelezen en beantwoord
 * zetten. Kan de server geen MOVE, dan verplaatst hij niets: we doen geen COPY met wissen, er wordt nooit iets
 * verwijderd. Sluit altijd met sluit() (in een finally).
 */
export interface ImapWerkSessie {
  lijst(limit: number): Promise<ImapEnvelope[]>;
  /** alleen de kopregels; null als het bericht er niet (meer) is of de grens bereikt is */
  kop(uid: number): Promise<string | null>;
  /** de tekst van het bericht; null als het er niet (meer) is of de grens bereikt is */
  tekst(uid: number): Promise<string | null>;
  /** verplaatst naar een eigen map (maakt hem aan als hij ontbreekt); false als dat niet kan of niet lukt */
  verplaats(uid: number, map: string): Promise<boolean>;
  markeerBeantwoord(uid: number): Promise<void>;
  sluit(): Promise<void>;
}

export async function openWerkSessie(cfg: ImapConfig, maxBerichten = 25): Promise<ImapWerkSessie> {
  const timeoutMs = (cfg.timeout ?? 20) * 1000;
  const { sock, bs } = await connect(cfg);
  let exists = 0;
  let kanVerplaatsen = false;
  let ruimte = { voorvoegsel: "", scheiding: "/" };
  try {
    await command(sock, bs, `LOGIN ${quote(cfg.user)} ${quote(cfg.pass)}`, timeoutMs);
    const kan = (await command(sock, bs, "CAPABILITY", timeoutMs)).join(" ").toUpperCase();
    kanVerplaatsen = /\bMOVE\b/.test(kan);
    if (/\bNAMESPACE\b/.test(kan)) ruimte = eigenNaamruimte(await command(sock, bs, "NAMESPACE", timeoutMs).catch(() => []));
    for (const l of await command(sock, bs, "SELECT INBOX", timeoutMs)) {
      const m = /^\* (\d+) EXISTS/i.exec(l);
      if (m) exists = Number(m[1]);
    }
  } catch (err) {
    sock.destroy();
    throw err;
  }
  let open = true;
  let opgehaald = 0;
  const gemaakt = new Set<string>();
  const magOphalen = (uid: number) => open && opgehaald < maxBerichten * 2 && Number.isInteger(uid) && uid > 0;
  return {
    async lijst(limit) {
      if (!open || exists === 0) return [];
      const start = Math.max(1, exists - limit + 1);
      const fetchLines = await command(sock, bs, `FETCH ${start}:${exists} (UID FLAGS ENVELOPE)`, timeoutMs);
      return envelopesUitFetch(fetchLines).sort((a, b) => b.uid - a.uid);
    },
    async kop(uid) {
      if (!magOphalen(uid)) return null;
      opgehaald += 1;
      const body = bodyUitFetch(await command(sock, bs, `UID FETCH ${uid} (BODY.PEEK[HEADER])`, timeoutMs), "HEADER");
      return body ? body.toString("utf8") : null;
    },
    async tekst(uid) {
      if (!magOphalen(uid)) return null;
      opgehaald += 1;
      const body = bodyUitFetch(await command(sock, bs, `UID FETCH ${uid} (BODY.PEEK[])`, timeoutMs), "");
      return body ? inhoudUitRuw(body).text : null;
    },
    async verplaats(uid, map) {
      const naam = veiligeMapNaam(map);
      if (!open || !kanVerplaatsen || !naam || !Number.isInteger(uid) || uid <= 0) return false;
      const doel = `${ruimte.voorvoegsel}${naam}`;
      if (!gemaakt.has(doel)) {
        // bestaat de map al, dan zegt de server NO: dat is goed. Abonneren zodat hij in elk mailprogramma te zien is.
        await command(sock, bs, `CREATE ${quote(doel)}`, timeoutMs).catch(() => undefined);
        await command(sock, bs, `SUBSCRIBE ${quote(doel)}`, timeoutMs).catch(() => undefined);
        gemaakt.add(doel);
      }
      try {
        await command(sock, bs, `UID MOVE ${uid} ${quote(doel)}`, timeoutMs);
        return true;
      } catch {
        return false;
      }
    },
    async markeerBeantwoord(uid) {
      if (!open || !Number.isInteger(uid) || uid <= 0) return;
      await command(sock, bs, `UID STORE ${uid} +FLAGS (\\Seen \\Answered)`, timeoutMs).catch(() => undefined);
    },
    async sluit() {
      if (!open) return;
      open = false;
      try {
        await command(sock, bs, "LOGOUT", 5000);
      } catch {
        /* de verbinding was al weg: niets aan de hand */
      } finally {
        sock.destroy();
      }
    },
  };
}

/** Alleen de kopregels van een mail (ongelezen blijft ongelezen), voor de bonnetjes-herkenning. */
export async function fetchKop(cfg: ImapConfig, uid: number): Promise<string | null> {
  const raw = await fetchRawMessage(cfg, uid, { markSeen: false, alleenKop: true });
  return raw ? raw.toString("utf8") : null;
}

export interface MailBijlage {
  filename: string;
  contentType: string;
  bytes: Buffer;
}

/** De kop, de bijlagen (gedecodeerd) en of er een html-deel was; de mail blijft ongelezen. Voor de bonnetjes-verwerking. */
export async function fetchBijlagen(
  cfg: ImapConfig,
  uid: number,
): Promise<{ kop: string; bijlagen: MailBijlage[]; heeftHtml: boolean } | null> {
  const raw = await fetchRawMessage(cfg, uid, { markSeen: false });
  if (!raw) return null;
  const parts = walkMime(raw);
  return {
    kop: splitHeadersBody(raw).headers,
    heeftHtml: parts.some((p) => p.contentType === "text/html"),
    bijlagen: parts
      .map((p, index) => ({ p, index }))
      .filter(({ p }) => isAttachment(p))
      .map(({ p, index }) => ({
        filename: p.filename ?? `bijlage-${index + 1}`,
        contentType: p.contentType || "application/octet-stream",
        bytes: decodeBody(p.body, p.encoding),
      })),
  };
}

export async function fetchMessageContent(cfg: ImapConfig, uid: number, map?: string): Promise<MessageContent> {
  const raw = await fetchRawMessage(cfg, uid, map ? { map } : {});
  if (!raw) return { text: "(kon bericht niet laden)", attachments: [] };
  return inhoudUitRuw(raw);
}

/** Zoveel tekens van de opgemaakte versie gaan mee naar het scherm. */
const HTML_MAX = 400_000;

/** Tekst en bijlagen (alleen de gegevens) van een ruw bericht. */
function inhoudUitRuw(raw: Buffer): MessageContent {
  const parts = walkMime(raw);
  const text = bodyText(parts.filter((p) => !isAttachment(p)));

  const attachments: MessageAttachment[] = parts
    .map((p, index) => ({ p, index }))
    .filter(({ p }) => isAttachment(p))
    .map(({ p, index }) => ({
      index,
      filename: p.filename ?? `bijlage-${index + 1}`,
      contentType: p.contentType,
      size: decodeBody(p.body, p.encoding).length,
    }));

  const htmlDeel = parts.find((p) => !isAttachment(p) && p.contentType === "text/html");
  const html = htmlDeel ? decodeBody(htmlDeel.body, htmlDeel.encoding).toString("utf8").slice(0, HTML_MAX) : "";
  return { text, attachments, ...(html.trim() ? { html } : {}) };
}

/** One attachment's raw, decoded bytes — fetched on demand so the list/body view stays cheap. */
export async function fetchAttachment(cfg: ImapConfig, uid: number, index: number, map?: string): Promise<{ filename: string; contentType: string; bytes: Buffer } | null> {
  const raw = await fetchRawMessage(cfg, uid, map ? { map } : {});
  if (!raw) return null;
  const part = walkMime(raw)[index];
  if (!part) return null;
  return {
    filename: part.filename ?? `bijlage-${index + 1}`,
    contentType: part.contentType || "application/octet-stream",
    bytes: decodeBody(part.body, part.encoding),
  };
}

/** True when IMAP_HOST/USER/PASS (or their SMTP fallbacks) resolve to something usable. */
export function imapConfigured(cfg: Partial<ImapConfig>): cfg is ImapConfig {
  return Boolean(cfg.host && cfg.user && cfg.pass);
}
