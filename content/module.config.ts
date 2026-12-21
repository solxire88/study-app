// FILLED PER CLONE. The module title and the chapter order.
// `npm run new-chapter <slug>` adds entries above the marker line.
const config = {
  title: "Deep Learning",
  // accent: "#3D5AF1", // optional: one colour recolours the whole app (light and dark)
  // lang: "fr", // optional: language of the course content (default "en"); UI labels stay English
  chapters: [
    { slug: "nn-basics", title: "Neural Network Basics", examEligible: true },
    { slug: "training-backprop", title: "Training & Backpropagation" },
    // new-chapter:insert
  ],
};

export default config;
