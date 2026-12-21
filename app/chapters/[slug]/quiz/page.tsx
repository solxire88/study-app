// Thin route file: all logic lives in /engine. Do not edit when filling a module.
import { chapterRoute } from "@/engine/routes";

const route = chapterRoute("quiz");
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
