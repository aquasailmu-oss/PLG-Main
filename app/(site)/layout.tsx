import { Footer } from "@/components/layout/Footer";
import { DoorZoom } from "@/components/design/DoorZoom";
import { Motion } from "@/components/design/Motion";
import { Sun, Symbols } from "@/components/design/Symbols";
import { Header } from "@/components/layout/Header";
import { plannerLink } from "@/lib/env";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Symbols />
      <Sun />
      <Motion />
      <DoorZoom />
      <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-paper">
        Skip to content
      </a>
      <Header plannerHref={plannerLink("Hello, I would like to speak to a planner.")} />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
