import { Navigate, Route, Routes } from 'react-router-dom'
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
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
