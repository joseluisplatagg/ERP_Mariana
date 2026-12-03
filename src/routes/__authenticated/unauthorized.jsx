import { createFileRoute } from '@tanstack/react-router'
import UnauthorizedMessage from '../../components/pages/GlobalViews/UnauthorizedMessage'

export const Route = createFileRoute('/__authenticated/unauthorized')({
  component: UnauthorizedMessage,
})
