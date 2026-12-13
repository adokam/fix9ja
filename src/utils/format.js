export const formatNaira = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) return "₦0"
  const value = Number(amount)
  const grouped = new Intl.NumberFormat('en-NG',{minimumFractionDigits:0,maximumFractionDigits:0}).format(Math.abs(value))
  return (value < 0 ? '-' : '') + "₦" + grouped
}
export const formatDate = (ts) => { if(!ts) return ''; const d = ts?.toDate ? ts.toDate() : new Date(ts); return new Intl.DateTimeFormat('en-NG',{day:'numeric',month:'short',year:'numeric'}).format(d) }
export const formatTime = (ts) => { if(!ts) return ''; const d = ts?.toDate ? ts.toDate() : new Date(ts); return new Intl.DateTimeFormat('en-NG',{hour:'numeric',minute:'2-digit',hour12:true}).format(d) }
export const formatRelativeTime = (ts) => {
  if(!ts) return ''; const d = ts?.toDate ? ts.toDate() : new Date(ts); const now = new Date(); const diff = now - d
  const sec=Math.floor(diff/1000), min=Math.floor(sec/60), hr=Math.floor(min/60), day=Math.floor(hr/24)
  if(sec<60) return 'just now'; if(min<60) return min+'m ago'; if(hr<24) return hr+'h ago'; if(day===1) return 'yesterday'; if(day<7) return day+'d ago'; return formatDate(ts)
}
export const getGreeting = () => { const h = new Date().getHours(); if(h<12) return 'Good morning'; if(h<17) return 'Good afternoon'; return 'Good evening' }
export const getFirstName = (name) => { if(!name) return ''; return name.trim().split(' ')[0] }
export const formatPhone = (p) => { if(!p) return ''; const d=p.replace(/\D/g,''); if(d.length===11) return d.slice(0,4)+' '+d.slice(4,7)+' '+d.slice(7); return p }
export const formatDuration = (s) => { if(!s||isNaN(s)) return '0:00'; const m=Math.floor(s/60), sec=Math.floor(s%60); return m+':'+sec.toString().padStart(2,'0') }
export const getInitials = (name) => { if(!name) return '?'; const parts=name.trim().split(' ').filter(Boolean); if(parts.length===1) return parts[0][0].toUpperCase(); return (parts[0][0]+parts[parts.length-1][0]).toUpperCase() }
