import { createFileRoute } from '@tanstack/react-router'
import EmployeeFiles from '../../components/pages/HumanResources/Employee/EmployeeFiles'

export const Route = createFileRoute('/__authenticated/employeeFiles')({
  component: EmployeeFiles,
})
