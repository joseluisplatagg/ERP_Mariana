import { createFileRoute } from '@tanstack/react-router'
import Register from '../../components/pages/Login/Register'

export const Route = createFileRoute('/__public/register')({
  component: Register,
})
