import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import TreePage from './pages/TreePage';
import HomePage from './pages/HomePage';
import ExperiencePage from './pages/ExperiencePage';
import ViewToggle from '../components/ViewToggle';

export default function App() {
  return (
    <BrowserRouter>
      <ViewToggle />
      <Routes>
        <Route path="/" element={<TreePage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/experience" element={<ExperiencePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
