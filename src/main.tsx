import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/room.css';
import App from './App';

const MemoriesStudio = lazy(() => import('./features/memories/MemoriesStudio'));

function Entry() {
  const [path, setPath] = useState(window.location.hash);
  useEffect(() => {
    const update = () => setPath(window.location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return path === '#/studio' ? <Suspense fallback={<p role="status">Opening Content Studio…</p>}><MemoriesStudio /></Suspense> : <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Entry />
  </StrictMode>
);
