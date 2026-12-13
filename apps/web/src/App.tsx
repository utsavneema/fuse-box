import { Route, Routes } from 'react-router'
import Layout from './components/Layout.tsx'
import RequireAuth from './components/RequireAuth.tsx'
import LoginPage from './pages/LoginPage.tsx'
import PlayPage from './pages/PlayPage.tsx'
import HistoryPage from './pages/HistoryPage.tsx'
import FairnessPage from './pages/FairnessPage.tsx'
import WalletPage from './pages/WalletPage.tsx'
import AdminPage from './pages/AdminPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'

export default function App () {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<PlayPage />} />
        <Route path='login' element={<LoginPage />} />
        <Route path='fairness' element={<FairnessPage />} />
        <Route path='history' element={<RequireAuth><HistoryPage /></RequireAuth>} />
        <Route path='wallet' element={<RequireAuth><WalletPage /></RequireAuth>} />
        <Route path='admin' element={<RequireAuth admin><AdminPage /></RequireAuth>} />
        <Route path='*' element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
