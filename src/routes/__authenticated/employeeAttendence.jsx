import { createFileRoute } from '@tanstack/react-router'
import EmployeeAttendence from '../../components/pages/HumanResources/Employee/EmployeeAttendence'

export const Route = createFileRoute('/__authenticated/employeeAttendence')({
  component: EmployeeAttendence,
})
