import React, { useEffect, useState } from 'react'
import { fetchJobPhotoUrls } from '../../supabase/jobs'

// Private job photos load through signed URLs.
// Only job participants plus admin can read them in the database.
const JobPhotos = ({ photoPaths = [] }) => {
  const [urls, setUrls] = useState([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    if (!photoPaths || photoPaths.length === 0) {
      setUrls([])
      return undefined
    }
    fetchJobPhotoUrls(photoPaths)
      .then((rows) => { if (alive) setUrls(rows) })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [photoPaths])

  if (!photoPaths || photoPaths.length === 0) return null
  if (failed) {
    return <p className="text-xs text-ink-4">Job photos could not load. Please try again later.</p>
  }
  if (urls.length === 0) {
    return <p className="text-xs text-ink-4">Loading job photos...</p>
  }

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {urls.map((url, index) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="flex-shrink-0 w-20 h-20 rounded-md overflow-hidden border border-border"
          aria-label={`Open job photo ${index + 1}`}
        >
          <img src={url} alt={`Job photo ${index + 1}`} className="w-full h-full object-cover" />
        </a>
      ))}
    </div>
  )
}

export default JobPhotos
