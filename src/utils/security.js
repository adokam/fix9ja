export const escHtml = (s) => { if(!s) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;').replace(/\//g,'&#x2F;') }
export const sanitizeInput = (s,max=500) => { if(!s) return ''; return String(s).replace(/<[^>]*>/g,'').replace(/[<>]/g,'').trim().slice(0,max) }
export const sanitizeName  = (s) => { if(!s) return ''; return String(s).replace(/[^a-zA-Z\s'-]/g,'').trim().slice(0,100) }
export const sanitizePhone = (s) => { if(!s) return ''; return String(s).replace(/\D/g,'').slice(0,11) }
export const sanitizeMessage = (s) => { if(!s) return ''; return String(s).replace(/<[^>]*>/g,'').trim().slice(0,1000) }
export const generateReferralCode = (fullName) => {
  const prefix = fullName.trim().replace(/[^a-zA-Z]/g,'').slice(0,3).toUpperCase().padEnd(3,'X')
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; let suffix = ''
  for(let i=0;i<4;i++) suffix+=chars.charAt(Math.floor(Math.random()*chars.length))
  return 'FIX-'+prefix+suffix
}
export const maskBVN = (b) => { if(!b) return ''; return b.slice(0,-4).replace(/\d/g,'*')+b.slice(-4) }
export const maskAccountNumber = (a) => { if(!a||a.length<6) return a; return a.slice(0,4)+'**'+a.slice(-4) }
export const generatePaymentRef = () => { return 'FIX-'+Date.now()+'-'+Math.random().toString(36).substring(2,8).toUpperCase() }
