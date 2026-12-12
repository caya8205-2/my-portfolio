import { lazy, Suspense, useEffect, useState } from "react";
import Hero from "./sections/Hero";
import About from "./sections/About";
import Skills from "./sections/Skills";
import Approach from "./sections/Approach";
import Projects from "./sections/Projects";
import ProjectCaseStudy from "./sections/ProjectCaseStudy";
import BlogList from "./sections/BlogList";
import BlogPost from "./sections/BlogPost";
import GitActivity from "./sections/GitActivity";
import Contact from "./sections/Contact";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import BackToTop from "./components/BackToTop";
import Cursor from "./components/Cursor";
import Preloader from "./components/Preloader";
import { PortfolioDataProvider } from "./context/PortfolioDataContext";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

const AdminPage = lazy(() => import("./admin/AdminPage"));

function currentPathname(): string {
  return window.location.pathname || "/";
}

function RouterView() {
  const [pathname, setPathname] = useState(currentPathname);
  const [showPreloader] = useState(() => {
    const seenKey = "portfolio-preloader-seen";
    const hasSeenPreloader = sessionStorage.getItem(seenKey) === "true";
    sessionStorage.setItem(seenKey, "true");
    const path = currentPathname();
    return !hasSeenPreloader && (path === "/" || path === "");
  });

  useEffect(() => {
    const onPopState = () => setPathname(currentPathname());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = (target: string) => {
    if (target.startsWith("/#")) {
      const hashId = target.slice(2);
      window.history.pushState({}, "", target);
      setPathname("/");
      requestAnimationFrame(() => document.getElementById(hashId)?.scrollIntoView());
      return;
    }
    if (target.startsWith("#")) {
      const hashId = target.slice(1);
      window.history.pushState({}, "", `/${target}`);
      setPathname("/");
      requestAnimationFrame(() => document.getElementById(hashId)?.scrollIntoView());
      return;
    }
    window.history.pushState({}, "", target);
    setPathname(currentPathname());
    window.scrollTo({ top: 0 });
  };

  const caseStudySlug = pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1];
  const blogSlug = pathname.match(/^\/blog\/([^/]+)\/?$/)?.[1];
  const isBlogIndex = pathname === "/blog" || pathname === "/blog/";
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  const returnToProjects = () => navigate("/#projects");

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <main id="main" className="container" aria-busy="true">
            <p>Loading CMS…</p>
          </main>
        }
      >
        <AdminPage onNavigate={navigate} />
      </Suspense>
    );
  }

  if (caseStudySlug) {
    return (
      <>
        <a className="skip" href="#main">Skip to content</a>
        <Cursor />
        <Navbar currentPath={pathname} onNavigate={navigate} />
        <ProjectCaseStudy slug={caseStudySlug} onBack={returnToProjects} />
        <Footer currentPath={pathname} onNavigate={navigate} />
        <BackToTop />
      </>
    );
  }

  if (isBlogIndex) {
    return (
      <>
        <a className="skip" href="#main">Skip to content</a>
        <Cursor />
        <Navbar currentPath={pathname} onNavigate={navigate} />
        <BlogList onNavigate={navigate} />
        <Footer currentPath={pathname} onNavigate={navigate} />
        <BackToTop />
      </>
    );
  }

  if (blogSlug) {
    return (
      <>
        <a className="skip" href="#main">Skip to content</a>
        <Cursor />
        <Navbar currentPath={pathname} onNavigate={navigate} />
        <BlogPost slug={blogSlug} onNavigate={navigate} />
        <Footer currentPath={pathname} onNavigate={navigate} />
        <BackToTop />
      </>
    );
  }

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      {showPreloader && <Preloader />}
      <Analytics />
      <SpeedInsights />
      <Cursor />
      <Navbar currentPath={pathname} onNavigate={navigate} />
      <main id="main">
        <Hero onCaseStudy={navigate} />
        <Projects onCaseStudy={navigate} />
        <Skills />
        <About />
        <Approach />
        <GitActivity />
        <Contact />
      </main>
      <Footer currentPath={pathname} onNavigate={navigate} />
      <BackToTop />
    </>
  );
}

export default function App() {
  return (
    <PortfolioDataProvider>
      <RouterView />
    </PortfolioDataProvider>
  );
}
