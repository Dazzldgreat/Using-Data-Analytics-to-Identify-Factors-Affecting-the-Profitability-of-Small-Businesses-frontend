import { createContext, useContext, useEffect, useState } from "react";

export const WorkspaceContext = createContext(null);

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

export const PAGES = {
  assess: "Analyse my business",
  overview: "Overview",
  factors: "Profit factors",
  industries: "Industry view",
  businesses: "Business data",
  settings: "Settings",
  help: "Help & support",
};

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [pagePart, query = ""] = raw.split("?");
  const page = PAGES[pagePart] ? pagePart : "assess";
  return { page, params: Object.fromEntries(new URLSearchParams(query)) };
}

export function useHashRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const update = () => {
      setRoute(parseHash());
      document.querySelector(".main-content")?.scrollTo?.({ top: 0 });
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return route;
}

export function navigate(page, params) {
  const query = params ? `?${new URLSearchParams(params)}` : "";
  window.location.hash = `#/${page}${query}`;
}
