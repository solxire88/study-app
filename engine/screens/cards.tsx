// LOCKED (engine zone). Cards screen: renders every chapter's cards.json as MDX on the server, runs the deck on the client.
import path from "node:path";
import { getCards, getModule } from "@/engine/content/loader";
import { Mdx } from "@/engine/mdx/render";
import { CardsApp, type DeckChapter } from "@/engine/components/cards/cards-app";
import { PageHeader } from "@/engine/components/page-header";

export function CardsScreen() {
  const chapters: DeckChapter[] = getModule().chapters.map((ch, i) => {
    const file = path.join("content", "chapters", ch.slug, "cards.json");
    const cards = getCards(ch.slug)?.cards ?? [];
    return {
      slug: ch.slug,
      title: ch.title,
      number: i + 1,
      cards: cards.map((c, j) => ({
        id: c.id,
        front: <Mdx source={c.front} file={`${file} (cards[${j}].front)`} tight />,
        back: <Mdx source={c.back} file={`${file} (cards[${j}].back)`} tight />,
      })),
    };
  });

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-6 sm:px-8 lg:px-11 lg:py-[34px]">
      <PageHeader eyebrow="Module · Cards" title="Cards" meta="One deck for the whole module. Choose the chapters, add or remove cards, and revise." />
      <CardsApp chapters={chapters} />
    </div>
  );
}
