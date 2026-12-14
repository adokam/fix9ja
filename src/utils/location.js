// Location based artisan discovery.
// Near me means same state. Far artisans never mix into the near list.
// All Nigeria is a clear choice the user makes.

export const sameState = (a, b) =>
  Boolean(a && b && String(a).trim().toLowerCase() === String(b).trim().toLowerCase())

// Sort same state first. Then service area text match.
// Then newest approved first.
export const sortProvidersByLocation = (providers, { state = null, areaText = '' } = {}) => {
  const area = String(areaText || '').trim().toLowerCase()
  return [...providers].sort((a, b) => {
    const aState = state && sameState(a.state, state) ? 0 : 1
    const bState = state && sameState(b.state, state) ? 0 : 1
    if (aState !== bState) return aState - bState
    if (area) {
      const aArea = (a.serviceArea || '').toLowerCase().includes(area) ? 0 : 1
      const bArea = (b.serviceArea || '').toLowerCase().includes(area) ? 0 : 1
      if (aArea !== bArea) return aArea - bArea
    }
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0
    return bTime - aTime
  })
}

export const filterProvidersByState = (providers, state) => {
  if (!state) return providers
  return providers.filter((p) => sameState(p.state, state))
}
