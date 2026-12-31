import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CryptoSplash } from './components/CryptoLoader';
import { Footer } from './components/Footer';
import { NamitraChatbot } from './components/NamitraChatbot';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AboutPage } from './pages/AboutPage';
import { AlumniPage } from './pages/AlumniPage';
import { ArchivePage } from './pages/ArchivePage';
import { BatchesPage } from './pages/BatchesPage';
import { ClassroomsPage } from './pages/ClassroomsPage';
import { ConnectPage } from './pages/ConnectPage';
import { CoursesPage } from './pages/CoursesPage';
import { HomePage } from './pages/HomePage';
import { ImpactPage } from './pages/ImpactPage';
import { InitiativesPage } from './pages/InitiativesPage';
import { LecturesPage } from './pages/LecturesPage';
import { MentorshipPage } from './pages/MentorshipPage';
import { PortalPage } from './pages/PortalPage';
import { PresentationsPage } from './pages/PresentationsPage';
import { ResearchPage } from './pages/ResearchPage';
import { TestimonialsPage } from './pages/TestimonialsPage';

function AppShell() {
  const { user } = useAuth();
  const location = useLocation();
  const isDashboardView = location.pathname === '/portal' && Boolean(user);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] text-[#14213D]">
      <CryptoSplash />
      {!isDashboardView && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/research" element={<ResearchPage />} />
          <Route path="/initiatives" element={<InitiativesPage />} />
          <Route path="/classrooms" element={<ClassroomsPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/lectures" element={<LecturesPage />} />
          <Route path="/archive" element={<ArchivePage />} />
          <Route path="/presentations" element={<PresentationsPage />} />
          <Route path="/batches" element={<BatchesPage />} />
          <Route path="/alumni" element={<AlumniPage />} />
          <Route path="/connect" element={<ConnectPage />} />
          <Route path="/mentorship" element={<MentorshipPage />} />
          <Route path="/testimonials" element={<TestimonialsPage />} />
          <Route path="/impact" element={<ImpactPage />} />
          <Route path="/portal" element={<PortalPage />} />
        </Routes>
      </main>
      {!isDashboardView && <Footer />}
      <NamitraChatbot />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
