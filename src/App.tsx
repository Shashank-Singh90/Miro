import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import BoardPage from './pages/BoardPage';
import DashboardPage from './pages/DashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardPage />} path="/" />
        <Route element={<BoardPage />} path="/board/:boardId" />
        <Route element={<Navigate replace to="/" />} path="*" />
      </Routes>
    </BrowserRouter>
  );
}
