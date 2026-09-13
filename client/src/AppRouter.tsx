import { Route, Routes } from 'react-router-dom'
import App from './App'
import { CustomerForm } from './components/CustomerForm'
import { LoanForm } from './components/LoanForm'
import { ProtectedRoute } from './components/ProtectedRoute'
import { useAuth } from './hooks/useAuth'
import { CustomerDetailsPage } from './pages/CustomerDetailsPage'
import { CustomersPage } from './pages/CustomersPage'
import { DashboardPage } from './pages/DashboardPage'
import { LoanDetailsPage } from './pages/LoanDetailsPage'
import { LoansPage } from './pages/LoansPage'
import { LoginPage } from './pages/LoginPage'

export function ApplicationRoutes() {
  const { error } = useAuth()
  return <>
    {error && <div className="global-auth-error" role="alert">{error}</div>}
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/customers/new" element={<CustomerForm />} />
        <Route path="/customers/:id" element={<CustomerDetailsPage />} />
        <Route path="/customers/:id/edit" element={<CustomerForm />} />
        <Route path="/loans" element={<LoansPage />} />
        <Route path="/loans/new" element={<LoanForm />} />
        <Route path="/loans/:id" element={<LoanDetailsPage />} />
      </Route>
    </Routes>
  </>
}
