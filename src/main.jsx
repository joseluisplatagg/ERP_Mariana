import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'devicon/devicon.min.css';
import { 
  createRouter, 
  RouterProvider,
} from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import { SESSION_EXPIRED } from './api/apiClient'
// Importa el árbol de rutas generado automáticamente
import { routeTree } from './routeTree.gen'

const queryClient = new QueryClient()

// Crea la instancia del router
const router = createRouter({ routeTree, context: { queryClient } })

// Al vencer la sesión se descartan los datos y la ruta layout privada envía a /login.
window.addEventListener(SESSION_EXPIRED, () => {
  queryClient.removeQueries()
  router.invalidate()
})


createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* El QueryClientProvider debe envolver al RouterProvider */}
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
