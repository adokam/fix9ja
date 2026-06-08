import React from 'react'
const sizes  = { sm:'w-4 h-4 border-2', md:'w-6 h-6 border-2', lg:'w-10 h-10 border-[3px]', xl:'w-14 h-14 border-4' }
const colors = { brand:'border-brand/20 border-t-brand', white:'border-white/20 border-t-white', navy:'border-navy/20 border-t-navy' }
const Spinner = ({ size='md', color='brand', className='' }) => (
  <div role="status" aria-label="Loading" className={'inline-block rounded-full animate-spin '+(sizes[size]||sizes.md)+' '+(colors[color]||colors.brand)+' '+className} />
)
export default Spinner
