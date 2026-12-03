import { createFileRoute /*, redirect */ } from '@tanstack/react-router'
// import { session } from '../api/apiClient'
import UserLayout from '../components/layouts/UserLayout'
import EmployeeAttendence from '../components/pages/HumanResources/Employee/EmployeeAttendence'

export const Route = createFileRoute('/employeeAttendence')({
  // La jornada se registra en la API: requiere sesión.
  beforeLoad: () => {
    // TEMPORAL-SIN-BACKEND
    // if (!session.get()) throw redirect({ to: '/login' })
  },
  component: EmployeeAttendenceRoute,
})

function EmployeeAttendenceRoute() {
  return (
    <UserLayout>
      <EmployeeAttendence />
    </UserLayout>
  )
}
