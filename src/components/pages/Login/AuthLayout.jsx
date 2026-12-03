import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import Hero from '../../layouts/Hero'

export const cardClass = 'flex flex-col gap-5 rounded-2xl border border-emerald-900/10 bg-white p-6 sm:p-8 shadow-xl shadow-emerald-950/10'
export const buttonClass = 'btn mt-2 h-11 w-full rounded-full bg-emerald-900 text-sm font-bold text-white shadow-md shadow-emerald-950/20 transition-colors hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 cursor-pointer disabled:cursor-wait disabled:opacity-60'
export const linkClass = 'btn self-center text-sm font-semibold text-emerald-900 hover:underline'

/** Encabezado y contenedor comunes de las pantallas de acceso. */
export function AuthLayout({ title, children }) {
  return (
    <div className='bg-linear-to-b from-emerald-50 to-cyan-50'>
      <Hero title={title} />
      <section className='w-full max-w-md mx-auto px-5 py-10 md:py-14'>
        {children}
      </section>
    </div>
  )
}

export function AuthField({ id, label, icon, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className='text-sm font-semibold text-emerald-950'>{label}</label>
      <div className='mt-1 flex items-center gap-3 rounded-lg border border-emerald-900/20 bg-white px-3 focus-within:border-emerald-700 focus-within:ring-2 focus-within:ring-emerald-700/30'>
        <FontAwesomeIcon className='w-4 text-emerald-800' icon={icon} />
        <input
          id={id}
          className='h-11 w-full border-0 bg-transparent p-0 text-sm text-gray-900 placeholder:text-gray-400 focus:ring-0 focus:outline-none'
          required
          {...inputProps}
        />
      </div>
    </div>
  )
}
