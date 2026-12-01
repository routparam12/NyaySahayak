import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { DisclaimerBanner } from './components/DisclaimerBanner.tsx';
import { DocumentEditor } from './components/DocumentEditor.tsx';
import { EntryScreen } from './components/EntryScreen.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { HelpScreen } from './components/HelpScreen.tsx';
import { NoticeExplainer } from './components/NoticeExplainer.tsx';
import { PrivacyTermsScreen } from './components/PrivacyTermsScreen.tsx';
import { QuestionFlow } from './components/QuestionFlow.tsx';
import { ResultScreen } from './components/ResultScreen.tsx';
import { SomethingElseScreen } from './components/SomethingElseScreen.tsx';
import { useAppStore } from './store/useAppStore.ts';

export default function App() {
  const [path, setPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const { startModule } = useAppStore();

  useEffect(() => {
    registerSW({ immediate: true });
  }, []);

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Optional ?autostart=1 shortcut for direct flow testing
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && path === '/') {
      startModule('traffic-challan');
      window.history.replaceState({}, '', '/flow/traffic-challan');
      setPath('/flow/traffic-challan');
    }
  }, [path, startModule]);

  const navigate = (nextPath: string) => {
    if (nextPath !== path) {
      window.history.pushState({}, '', nextPath);
      setPath(nextPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderPage = () => {
    if (path === '/' || path === '') {
      return <EntryScreen navigate={navigate} />;
    }
    if (path.startsWith('/flow/')) {
      const moduleId = path.replace('/flow/', '').split('/')[0];
      return <QuestionFlow moduleId={moduleId} navigate={navigate} />;
    }
    if (path === '/result') {
      return <ResultScreen navigate={navigate} />;
    }
    if (path.startsWith('/documents/')) {
      const templateId = path.replace('/documents/', '').split('/')[0];
      return <DocumentEditor templateId={templateId} navigate={navigate} />;
    }
    if (path === '/notice') {
      return <NoticeExplainer navigate={navigate} />;
    }
    if (path === '/something-else') {
      return <SomethingElseScreen navigate={navigate} />;
    }
    if (path === '/help') {
      return <HelpScreen />;
    }
    if (path === '/privacy') {
      return <PrivacyTermsScreen mode="privacy" />;
    }
    if (path === '/terms') {
      return <PrivacyTermsScreen mode="terms" />;
    }
    return <EntryScreen navigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F9FB] text-[#1F2937]">
      <Header currentPath={path} navigate={navigate} />
      <DisclaimerBanner />
      <div className="flex-1">{renderPage()}</div>
      <Footer navigate={navigate} />
    </div>
  );
}
