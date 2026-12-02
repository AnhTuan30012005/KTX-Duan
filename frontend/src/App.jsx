import { Navigate, Route, Routes } from 'react-router-dom'
import AdminBqlPricingMaintenancePage from './componets/admin/AdminBqlPricingMaintenancePage.jsx'
import AdminBqlStaffPage from './componets/admin/AdminBqlStaffPage.jsx'
import AdminBqlStatsPage from './componets/admin/AdminBqlStatsPage.jsx'
import AdminContractsPage from './componets/admin/AdminContractsPage.jsx'
import AdminInvoicesPage from './componets/admin/AdminInvoicesPage.jsx'
import AdminLoginPage from './componets/admin/AdminLoginPage.jsx'
import AdminNotificationsPage from './componets/admin/AdminNotificationsPage.jsx'
import AdminOverduePage from './componets/admin/AdminOverduePage.jsx'
import AdminProfilePage from './componets/admin/AdminProfilePage.jsx'
import AdminRegistrationsPage from './componets/admin/AdminRegistrationsPage.jsx'
import AdminStudentsPage from './componets/admin/AdminStudentsPage.jsx'
import AdminLayout from './componets/layout/AdminLayout.jsx'
import StudentLayout from './componets/layout/StudentLayout.jsx'
import HomePage from './componets/public/HomePage.jsx'
import StudentDepositPaymentPage from './componets/student/StudentDepositPaymentPage.jsx'
import StudentOverview from './componets/student/StudentOverview.jsx'
import StudentRegistrationPage from './componets/student/StudentRegistrationPage.jsx'
import StudentRoomPaymentPage from './componets/student/StudentRoomPaymentPage.jsx'
import StudentUtilityPaymentPage from './componets/student/StudentUtilityPaymentPage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/" element={<StudentLayout />}>
        <Route path="tong-quan" element={<StudentOverview />} />
        <Route path="dang-ky-phong" element={<StudentRegistrationPage />} />
        <Route path="thanh-toan-tien-phong" element={<StudentRoomPaymentPage />} />
        <Route path="thanh-toan-dien-nuoc" element={<StudentUtilityPaymentPage />} />
        <Route path="thanh-toan-coc-noi-tru" element={<StudentDepositPaymentPage />} />
      </Route>

      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="/admin/ho-so-dang-ky" replace />} />
        <Route path="ho-so-dang-ky" element={<AdminRegistrationsPage />} />
        <Route path="sinh-vien" element={<AdminStudentsPage />} />
        <Route path="phong-hop-dong" element={<AdminContractsPage />} />
        <Route path="hoa-don" element={<AdminInvoicesPage />} />
        <Route path="qua-han" element={<AdminOverduePage />} />
        <Route path="thong-bao" element={<AdminNotificationsPage />} />
        <Route path="tai-khoan" element={<AdminProfilePage />} />
        <Route path="bql/thong-ke" element={<AdminBqlStatsPage />} />
        <Route path="bql/gia-bao-tri" element={<AdminBqlPricingMaintenancePage />} />
        <Route path="bql/nhan-vien" element={<AdminBqlStaffPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
