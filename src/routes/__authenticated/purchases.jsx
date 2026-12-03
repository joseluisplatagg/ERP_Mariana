import { createFileRoute } from '@tanstack/react-router'
import Purchases from '../../components/pages/Purchases/Purchases'

export const Route = createFileRoute('/__authenticated/purchases')({
  component: Purchases,
})
