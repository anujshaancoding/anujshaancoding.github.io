// Portfolio copy is based on the frontend and forward deployed engineer CVs.
export type SkillGroup = {
  group: string;
  items: { name: string; level: number }[];
};

export type VisualKind = "matrix" | "network" | "sankey" | "gauge";

export const profile = {
  name: "Anuj Kumar",
  title: "Frontend Developer",
  tagline:
    "Frontend developer with five years of experience building production React and TypeScript interfaces, reusable components, and interactive data tools.",
  location: "Daltonganj, Jharkhand, India",
  email: "anujshaan261@gmail.com",
  contactFormId: "mwlbavzg",
  photo: "/avatar-hero.jpg",
  links: {
    github: "https://github.com/anujshaancoding",
    linkedin: "https://www.linkedin.com/in/anujshaan/",
    resume: "/resume.pdf",
  },
  experience: [
    {
      company: "Truviz Pvt. Ltd.",
      role: "Frontend Developer",
      period: "Feb 2023 – Jun 2026",
      start: "2023-02",
      end: "2026-06",
      summary: "Built production React and TypeScript interfaces for enterprise reporting.",
      points: [
        "Owned component architecture, state, rendering, and cross-browser behavior for configurable Power BI visuals. Several received Editor’s Choice recognition.",
        "Optimized SVG and Canvas rendering for large datasets and designed configurable in-cell charts.",
        "Independently led frontend delivery in my final year, working with clients to translate reporting requirements into shipped features.",
      ],
    },
    {
      company: "Pinchforth",
      role: "Frontend Developer",
      period: "Jun 2021 – Jan 2023",
      start: "2021-06",
      end: "2023-01",
      summary: "Built responsive web interfaces and dashboards for client projects.",
      points: [
        "Developed React and Sass interfaces and interactive D3.js dashboards.",
        "Customized Shopify themes, built WordPress pages and forms, and implemented analytics tracking with Google Tag Manager and GA4.",
      ],
    },
    {
      company: "Zentrix Studio",
      role: "Founder & Full-Stack / AI Engineer",
      period: "Jun 2026 – Present",
      start: "2026-06",
      summary: "I run an independent studio building custom Power BI visuals, dashboards and embedded reports.",
      points: [
        "I work directly with clients from discovery and prototyping through deployment, demos and iteration.",
      ],
    },
  ],
  skills: [
    { group: "Interface engineering", items: ["React", "TypeScript", "JavaScript", "Next.js", "HTML", "CSS / Sass", "REST APIs"] },
    { group: "Data visualization", items: ["D3.js", "SVG", "Canvas", "Power BI Visuals API"] },
    { group: "Testing & delivery", items: ["Vitest", "Storybook", "Vite", "GitHub Actions", "Docker"] },
  ],
  education: [
    { degree: "MCA, Computer Science", school: "NIT Raipur", dates: "2018–2021" },
    { degree: "BCA, Computer Science", school: "BIT Mesra, Noida", dates: "2015–2018" },
  ],
};
