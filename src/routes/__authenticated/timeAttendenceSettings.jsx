import { createFileRoute } from '@tanstack/react-router'
import TimeAttendenceSettings from '../../components/pages/Settings/TimeAttendenceSettings'

export const Route = createFileRoute('/__authenticated/timeAttendenceSettings')({
  component: TimeAttendenceSettings,
})
