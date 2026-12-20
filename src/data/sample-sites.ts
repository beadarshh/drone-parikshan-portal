// Sample sites shown on the landing page until the portal reads live sites from the database.

export type SampleSite = {
  slug: string;
  name: string;
  state: string;
  features: string[];
  gradient: string;
};

export const sampleSites: SampleSite[] = [
  {
    slug: "himalayan-foothills-test-range",
    name: "Himalayan Foothills Test Range",
    state: "Uttarakhand",
    features: ["2 pads", "Runway", "Lodging"],
    gradient: "from-[#0b3b5e] to-[#2b8bb8]",
  },
  {
    slug: "karnataka-testing-site",
    name: "Karnataka Testing Site",
    state: "Karnataka",
    features: ["4 pads", "Genset", "Charging"],
    gradient: "from-[#3d2a63] to-[#6e56b8]",
  },
  {
    slug: "coastal-corridor-test-site",
    name: "Coastal Corridor Test Site",
    state: "Gujarat",
    features: ["1 runway", "Fuel bay", "Meals"],
    gradient: "from-[#0a4a47] to-[#1f9d8f]",
  },
  {
    slug: "thar-desert-test-range",
    name: "Thar Desert Test Range",
    state: "Rajasthan",
    features: ["3 pads", "Genset", "First aid"],
    gradient: "from-[#6a3a10] to-[#c98a2b]",
  },
];
