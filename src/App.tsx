import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AddProfessorPage } from './pages/AddProfessorPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminPage } from './pages/AdminPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfessorPage } from './pages/ProfessorPage';
import { ProfessorsPage } from './pages/ProfessorsPage';
import { ReviewFeedPage } from './pages/ReviewFeedPage';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="professors" element={<ProfessorsPage />} />
          <Route path="reviews" element={<ReviewFeedPage />} />
          <Route path="add-professor" element={<AddProfessorPage />} />
          <Route path="professor/:id" element={<ProfessorPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="admin/login" element={<AdminLoginPage />} />
        <Route path="admin" element={<AdminPage />} />
      </Routes>
    </>
  );
}
