---
name: botones-ui
description: Estándar de botones del ERP (icono obligatorio y hover visible). Úsala SIEMPRE que se cree o modifique un botón, un enlace con aspecto de botón, un formulario, una tabla con acciones, un modal o una pantalla nueva en este proyecto.
---

# Botones del ERP

Todo botón, nuevo o modificado, cumple estas reglas.

## 1. Icono obligatorio

Usa Font Awesome (`@fortawesome/free-solid-svg-icons`), no emojis ni caracteres como `+`, `✕`, `‹`, `←`.

```jsx
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFloppyDisk } from '@fortawesome/free-solid-svg-icons'

<button type='submit'>
  <FontAwesomeIcon className='mr-1.5' icon={faFloppyDisk} />
  {saving ? 'Guardando…' : 'Guardar'}
</button>
```

- El icono va antes del texto (`mr-1.5`). Solo las acciones de avanzar ("Siguiente", "Continuar") lo llevan después (`ml-1.5`).
- Un botón de solo icono lleva `aria-label`.
- Si el botón muestra un spinner mientras carga, el spinner sustituye al icono.

Usa el mismo icono para la misma acción:

| Acción | Icono |
| --- | --- |
| Guardar | `faFloppyDisk` |
| Cancelar / cerrar ventana | `faXmark` |
| Confirmar / aceptar / aprobar / activar | `faCheck` (reactivar: `faRotateLeft`) |
| Agregar / nuevo | `faPlus` (usuario o empleado: `faUserPlus`) |
| Editar / corregir | `faPenToSquare` |
| Eliminar / quitar | `faTrash` |
| Inactivar | `faBan` |
| Cerrar periodo o jornada | `faLock` |
| Anterior / Siguiente | `faChevronLeft` / `faChevronRight` |
| Regresar | `faArrowLeft` |
| Continuar | `faArrowRight` |
| Reintentar / pedir otra vez | `faRotateRight` |
| Enviar | `faPaperPlane` |
| Iniciar / cerrar sesión | `faRightToBracket` / `faRightFromBracket` |
| Filtrar / limpiar filtro | `faFilter` / `faEraser` |
| Exportar CSV / PDF | `faFileCsv` / `faFilePdf` |

## 2. Hover visible

El hover, el estado presionado, el foco y el cursor ya son globales (`src/index.css`): oscurece, eleva 1px y añade sombra.

- En un `<button>` no hay que añadir nada.
- Un `<Link>` o `<a>` con aspecto de botón o de acción lleva la clase `btn`.
- No anules el efecto con `hover:brightness-100`, `hover:filter-none` ni `cursor-default`.
- Evita hovers que inviertan colores a blanco (`hover:bg-white` sobre un botón verde); usa un tono vecino (`hover:bg-emerald-800`).
- Un botón deshabilitado usa `disabled`, para que no reaccione al hover.

## 3. Color

Paleta verde del sistema: principal `bg-emerald-900 text-white`, secundario borde o fondo `emerald-50`, destructivo `rose-600`. En las pantallas de acceso reutiliza `buttonClass` y `linkClass` de `src/components/pages/Login/AuthLayout.jsx`.

## Verificación

Antes de terminar: `npm run lint`, y revisa en el navegador que cada botón tocado muestra icono y reacciona al pasar el cursor.
