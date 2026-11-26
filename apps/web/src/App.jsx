import { Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PlayPage from './pages/PlayPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import FairnessPage from './pages/FairnessPage.jsx'
import WalletPage from './pages/WalletPage.jsx'
import AdminPage from './pages/AdminPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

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
