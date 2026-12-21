// LOCKED (engine zone). Route template: remounts on every navigation, so each page fades in.
// Opacity only: a transform here would break the sticky TOC and solution panels.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-fade-in">{children}</div>;
}
