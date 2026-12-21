import { useCallback, useEffect, useState } from 'react';
import { Navbar, type AppRoute } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { ThoughtMapPage } from './pages/ThoughtMapPage';
import { LabPage } from './pages/LabPage';
import { AuditPage } from './pages/AuditPage';
import { ProgressProvider } from './store/progressStore';

function parseLocation(): AppRoute {
  const path = window.location.pathname;
  if (path.startsWith('/thought-map')) {
    const course = new URLSearchParams(window.location.search).get('course');
    return {
      view: 'thought-map',
      filterCourse: course === 'ap1' || course === 'ap2' ? course : 'all',
    };
  }
  if (path.startsWith('/lab/')) {
    const labId = path.replace('/lab/', '').split('/')[0];
    return { view: 'lab', labId: labId || 'lab-3-1' };
  }
  if (path.startsWith('/audit')) {
    return { view: 'audit' };
  }
  return { view: 'home' };
}

function routeToUrl(route: AppRoute): string {
  if (route.view === 'home') return '/';
  if (route.view === 'thought-map') {
    return route.filterCourse && route.filterCourse !== 'all'
      ? `/thought-map?course=${route.filterCourse}`
      : '/thought-map';
  }
  if (route.view === 'lab') return `/lab/${route.labId}`;
  return '/audit';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseLocation());

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const url = routeToUrl(next);
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState({}, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <ProgressProvider>
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <Navbar route={route} onNavigate={navigate} />
        <main>
          {route.view === 'home' && (
            <HomePage
              onOpenCourseMap={(course) => navigate({ view: 'thought-map', filterCourse: course })}
              onOpenThoughtMap={() => navigate({ view: 'thought-map', filterCourse: 'all' })}
              onOpenLab={(labId) => navigate({ view: 'lab', labId })}
            />
          )}
          {route.view === 'thought-map' && (
            <ThoughtMapPage
              initialCourseFilter={route.filterCourse}
              onOpenLab={(labId) => navigate({ view: 'lab', labId })}
            />
          )}
          {route.view === 'lab' && (
            <LabPage
              labId={route.labId}
              onOpenLab={(labId) => navigate({ view: 'lab', labId })}
              onOpenThoughtMap={() => navigate({ view: 'thought-map', filterCourse: 'all' })}
            />
          )}
          {route.view === 'audit' && (
            <AuditPage onOpenLab={(labId) => navigate({ view: 'lab', labId })} />
          )}
        </main>
      </div>
    </ProgressProvider>
  );
}

export default App;
