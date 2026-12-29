// Schone line-iconen in WhatsApp-stijl (geen WhatsApp-merk-artwork). Erven de
// kleur via currentColor; grootte via de className (bijv. "h-5 w-5").
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const stroke = (p: P) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  width: "1.25em",
  height: "1.25em",
  "aria-hidden": true,
  ...p,
});
const fill = (p: P) => ({ viewBox: "0 0 24 24", fill: "currentColor", width: "1.25em", height: "1.25em", "aria-hidden": true, ...p });

export const IconBack = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

export const IconSearch = (p: P) => (
  <svg {...stroke(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3" />
  </svg>
);

export const IconDots = (p: P) => (
  <svg {...fill(p)}>
    <circle cx="12" cy="5" r="1.7" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="12" cy="19" r="1.7" />
  </svg>
);

export const IconPhone = (p: P) => (
  <svg {...fill(p)}>
    <path d="M6.6 10.8c1.4 2.8 3.8 5.2 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.4.6 3.6.6.6 0 1 .5 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.4 0 .8-.2 1l-2.2 2.2z" />
  </svg>
);

export const IconVideo = (p: P) => (
  <svg {...fill(p)}>
    <path d="M4 6h10a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2zM17 10.2l4.2-2.6c.4-.2.8 0 .8.4v8c0 .4-.4.6-.8.4L17 13.8v-3.6z" />
  </svg>
);

export const IconScreenShare = (p: P) => (
  <svg {...stroke(p)}>
    <rect x="3" y="4" width="18" height="12" rx="1.5" />
    <path d="M8 20h8M12 16v4M12 13V7.5M9.5 10l2.5-2.5 2.5 2.5" />
  </svg>
);

export const IconPaperclip = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M21 11.5l-8.6 8.6a5 5 0 01-7-7l8.6-8.6a3.3 3.3 0 014.7 4.7l-8.7 8.6a1.6 1.6 0 01-2.3-2.3l8-8" />
  </svg>
);

export const IconMic = (p: P) => (
  <svg {...stroke(p)}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0014 0M12 18v3M8 21h8" />
  </svg>
);

export const IconSend = (p: P) => (
  <svg {...fill(p)}>
    <path d="M2.5 21l19-9-19-9 4 9-4 9zM6.5 12l-.6-4.3L15 12l-9.1 4.3.6-4.3z" />
  </svg>
);

export const IconSmiley = (p: P) => (
  <svg {...stroke(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 14a4.5 4.5 0 007 0" />
    <path d="M9 9.5h.01M15 9.5h.01" />
  </svg>
);

export const IconReply = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h11a5 5 0 015 5v3" />
  </svg>
);

export const IconCamera = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" />
    <circle cx="12" cy="13" r="3.2" />
  </svg>
);

export const IconChatBubble = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M4 5h16a1 1 0 011 1v9a1 1 0 01-1 1H9l-4 4v-4H4a1 1 0 01-1-1V6a1 1 0 011-1z" />
  </svg>
);

export const IconBell = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M6 9a6 6 0 1112 0c0 5 2 6 2 6H4s2-1 2-6z" />
    <path d="M10 20a2 2 0 004 0" />
  </svg>
);

export const IconBriefcase = (p: P) => (
  <svg {...stroke(p)}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 12h18" />
  </svg>
);

export const IconGear = (p: P) => (
  <svg {...stroke(p)}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8l1.8-1.8M18 6l1.8-1.8" />
  </svg>
);

export const IconPencil = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
  </svg>
);

export const IconBolt = (p: P) => (
  <svg {...fill(p)}>
    <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
  </svg>
);

export const IconSparkle = (p: P) => (
  <svg {...fill(p)}>
    <path d="M12 3l1.7 5.1L19 10l-5.3 1.9L12 17l-1.7-5.1L5 10l5.3-1.9L12 3z" />
  </svg>
);

/** Klein venster (beeld-in-beeld) tijdens videobellen. */
export const IconPip = (p: P) => (
  <svg {...stroke(p)}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor" stroke="none" />
  </svg>
);

export const IconChevronDown = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const IconCopy = (p: P) => (
  <svg {...stroke(p)}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a2 2 0 0 1 2-2h8" />
  </svg>
);

export const IconForward = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M15 5l6 6-6 6" />
    <path d="M21 11H10a6 6 0 0 0-6 6v2" />
  </svg>
);

export const IconPin = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M9 4h6l-1 6 3 3H7l3-3-1-6z" />
    <path d="M12 16v5" />
  </svg>
);

export const IconStar = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z" />
  </svg>
);

export const IconTrash = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M4 7h16" />
    <path d="M10 11v6M14 11v6" />
    <path d="M6 7l1 13h10l1-13" />
    <path d="M9 7V4h6v3" />
  </svg>
);

export const IconClose = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const IconDownload = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M12 4v11" />
    <path d="M7 10l5 5 5-5" />
    <path d="M5 20h14" />
  </svg>
);

// Belscherm (15 nov 2026): microfoon uit, video uit, camera wisselen en ophangen.
export const IconMicOff = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M15 9.3V6a3 3 0 00-5.7-1.3M9 9v2a3 3 0 004.6 2.5M5 11a7 7 0 0011 5.7M19 11a7 7 0 01-.6 2.8M12 18v3M8 21h8M3 3l18 18" />
  </svg>
);

export const IconVideoOff = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M10 6h4a2 2 0 012 2v4M16 16a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2M17 10.5l4-2.5v8l-1.6-1M3 3l18 18" />
  </svg>
);

export const IconCameraFlip = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M4 8h2.5l1.5-2h8l1.5 2H20a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" />
    <path d="M9 13.5a3 3 0 015-2.2M15 13.5a3 3 0 01-5 2.2M14 9.6v1.8h-1.8M10 17.4v-1.8h1.8" />
  </svg>
);

/** De hoorn gekanteld: ophangen of weigeren. */
export const IconPhoneDown = (p: P) => (
  <svg {...fill(p)}>
    <path transform="rotate(135 12 12)" d="M6.6 10.8c1.4 2.8 3.8 5.2 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.4.6 3.6.6.6 0 1 .5 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.4 0 .8-.2 1l-2.2 2.2z" />
  </svg>
);

// Spraakbericht opnemen en afspelen (15 nov 2026): afspelen, pauze en het slotje om de opname vast te zetten.
export const IconPlay = (p: P) => (
  <svg {...fill(p)}>
    <path d="M8 5.5v13a1 1 0 001.5.9l10.4-6.5a1 1 0 000-1.7L9.5 4.6A1 1 0 008 5.5z" />
  </svg>
);

export const IconPause = (p: P) => (
  <svg {...fill(p)}>
    <rect x="6" y="5" width="4" height="14" rx="1.2" />
    <rect x="14" y="5" width="4" height="14" rx="1.2" />
  </svg>
);

export const IconLock = (p: P) => (
  <svg {...stroke(p)}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 018 0v3" />
  </svg>
);
