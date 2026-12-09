import { Route, Routes } from 'react-router-dom';

import { Layout } from './components/Layout.js';
import { RequireSession } from './components/RequireSession.js';
import { CommoditiesPage } from './pages/CommoditiesPage.js';
import { CommodityFormPage } from './pages/CommodityFormPage.js';
import { HomePage } from './pages/HomePage.js';
import { LoginPage } from './pages/LoginPage.js';
import { NotFoundPage } from './pages/NotFoundPage.js';
import { RegisterPage } from './pages/RegisterPage.js';
import { UserDetailPage } from './pages/UserDetailPage.js';
import { UsersPage } from './pages/UsersPage.js';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<RequireSession />}>
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/:id" element={<UserDetailPage />} />
          <Route path="/commodities" element={<CommoditiesPage />} />
          <Route path="/commodities/new" element={<CommodityFormPage />} />
          <Route path="/commodities/:id" element={<CommodityFormPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
