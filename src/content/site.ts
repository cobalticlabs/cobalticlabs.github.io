export const site = {
  name: "Cobaltic Labs",
  url: (
    process.env.NEXT_PUBLIC_SITE_URL || "https://cobalticlabs.github.io"
  ).replace(/\/$/, ""),
  title: "Cobaltic Labs · Websites, mobile apps and AI automations",
  description:
    "Cobaltic Labs is a software studio in Lahore, Pakistan. We design and build websites, mobile apps and AI automations for startups and growing businesses.",
  shortDescription:
    "Websites, mobile apps and AI automations, built in Lahore.",
  email: "hello@cobalticlabs.com",
  callUrl: "https://cal.com/abdul-basit-jcbhuk/30min",
  city: "Lahore",
  country: "Pakistan",
  coordinates: "31.52° N, 74.36° E",
  locale: "en_US",
} as const;

export const element = {
  symbol: "Co",
  number: 27,
  mass: "58.933 u",
} as const;

export const brandStory = {
  short: "Named after cobalt",
  long: "Cobaltic is named after cobalt (Co, element 27), the metal that quietly powers the batteries in phones and laptops.",
};

export const nav = [
  { href: "/#services", label: "Services" },
  { href: "/#work", label: "Work" },
  { href: "/#process", label: "Process" },
  { href: "/#faq", label: "FAQ" },
  { href: "/blog", label: "Blog" },
  { href: "/#contact", label: "Contact" },
] as const;

/**
 * WhatsApp number in international format, digits only (e.g. "923001234567").
 * The floating WhatsApp button stays hidden while this is null.
 */
export const whatsapp: { number: string | null; message: string } = {
  number: "923316372922",
  message: "Hi Cobaltic Labs, I'd like to talk about a project.",
};

/** GoatCounter site code (the part before .goatcounter.com). Analytics stay off while null. */
export const analytics: { goatCounter: string | null } = {
  goatCounter: null,
};

export const contactForm: { web3formsKey: string | null } = {
  web3formsKey: null,
};

export function absoluteUrl(path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${site.url}${clean}`;
}
