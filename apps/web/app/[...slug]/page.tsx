import { RuntimePage } from "../../components/runtime-page";

export default function CatchAllPage({ params }: { params: { slug?: string[] } }) {
  const path = `/${(params.slug ?? []).join("/")}`;
  return <RuntimePage path={path === "/" ? "/" : path} />;
}
