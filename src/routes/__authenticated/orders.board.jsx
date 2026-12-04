import { createFileRoute } from '@tanstack/react-router'
import Board from '../../components/pages/Orders/Board'

export const Route = createFileRoute('/__authenticated/orders/board')({
  component: Board,
})
