import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { readMemory, writeMemory, safePage } from "@/components/navigation/pageMemory";

const KEY = "browc-last-page";
export default function useRememberedPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const firstLoad = useRef(true);
  useEffect(() => {
    const initial = firstLoad.current;
    firstLoad.current = false;
    const path = safePage(location.pathname + location.search + location.hash);
    if (!path) return;
    // Only a fresh visit to the bare home URL resumes the previous page.
    // Explicit links, reloads of other routes and in-app Home clicks win.
    if (initial && path === "/") {
      const previous = safePage(readMemory("sessionStorage", KEY) || readMemory("localStorage", KEY));
      if (previous && previous !== "/") {
        navigate(previous, { replace: true });
        return;
      }
    }
    writeMemory("sessionStorage", KEY, path);
    writeMemory("localStorage", KEY, path);
  }, [location.pathname, location.search, location.hash, navigate]);
}