import './styles.css';
import { useEffect, useRef } from "react";
import {BrowserRouter as Router, Routes, Route, matchPath, useLocation, useNavigate} from "react-router-dom"

import Home from "./pages/Home";
import About from "./pages/About";
import Work from "./pages/Work";
import Project from "./pages/Project";
import ProjectModal from "./components/ProjectModal";
import { getProject } from "./data/projects";
import { PreviewPlayerProvider } from "./components/PreviewPlayer";

export const AppRoutes = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // A card sets this when it opens a project, so the work grid keeps rendering
  // underneath and the write-up arrives as a popup. A direct visit to
  // /work/:slug has no background and gets the standalone page instead.
  const background = location.state && location.state.backgroundLocation;
  const match = background && matchPath("/work/:slug", location.pathname);
  // An unrecognised slug falls through to the page, which explains itself.
  const popup = match ? getProject(match.params.slug) : null;

  // GoatCounter counts the first page itself; later pages change without a
  // reload, so each route change is reported here.
  const firstPage = useRef(true);
  useEffect(() => {
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    window.goatcounter?.count?.({ path: location.pathname });
  }, [location.pathname]);

  return (
    <>
      <Routes location={popup ? background : location}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path='/work' element={<Work />} />
        <Route path='/work/:slug' element={<Project />} />
      </Routes>
      {/* Mounted unconditionally: closing navigates away, and the popup has to
          outlive that long enough to play its exit animation. */}
      <ProjectModal
        project={popup}
        open={Boolean(popup)}
        onClose={() => navigate(-1)}
      />
    </>
  );
};

function App() {
  return (
    <PreviewPlayerProvider>
    <Router>
      <AppRoutes />
    </Router>
    </PreviewPlayerProvider>
  );
}

export default App;