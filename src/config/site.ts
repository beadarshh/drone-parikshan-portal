// Central settings for the portal's name, header text and navigation.

export const site = {
  name: "Drone Parikshan Portal",
  nameHi: "ड्रोन परीक्षण पोर्टल",
  tagline: "Book drone test sites and airspace in one place",
  // Department line shown in the top bar and the header. Leave both empty to hide it.
  department: { en: "", hi: "" },
  // Emblem shown at the left of the header. A path under /public, or a remote image on an allowed host
  // (see images.remotePatterns in next.config.ts). Set to null to show the portal mark instead.
  emblemSrc:
    "https://upload.wikimedia.org/wikipedia/commons/5/55/Emblem_of_India.svg" as string | null,
};

export type NavLink = { label: string; href: string };
export type NavItem = NavLink & { children?: NavLink[] };

export const mainNav: NavItem[] = [
  {
    label: "About",
    href: "/about",
    children: [
      { label: "Overview", href: "/about" },
      { label: "How it works", href: "/how-it-works" },
    ],
  },
  { label: "Find Sites", href: "/sites" },
  { label: "Airspace Map", href: "/airspace" },
  {
    label: "Help Desk",
    href: "/help",
    children: [{ label: "FAQs", href: "/help#faqs" }],
  },
];

export const authNav: NavLink[] = [
  { label: "Login", href: "/login" },
  { label: "Register", href: "/register" },
];

export const footerLinks: NavLink[] = [
  { label: "About Us", href: "/about" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Find Sites", href: "/sites" },
  { label: "Airspace Map", href: "/airspace" },
  { label: "Help", href: "/help" },
  { label: "FAQs", href: "/help#faqs" },
];
