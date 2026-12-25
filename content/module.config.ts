// FILLED PER CLONE. The module title and the chapter order.
// `npm run new-chapter <slug>` adds entries above the marker line.
const config = {
  title: "Sílabo tour",
  // accent: "#3D5AF1", // optional: one colour recolours the whole app (light and dark)
  // lang: "fr", // optional: language of the course content (default "en"); UI labels stay English
  chapters: [
    { slug: "linear-algebra", title: "Linear algebra: matrices as maps", examEligible: true },
    { slug: "algorithms", title: "Algorithms and complexity", examEligible: true },
    { slug: "software-design", title: "Software design: SOLID and patterns", examEligible: true },
    // new-chapter:insert
  ],
};

export default config;
