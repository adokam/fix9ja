export const isValidNigerianPhone = (p) => { if(!p) return false; return /^(070|080|081|090|091)\d{8}$/.test(p.replace(/\D/g,'')) }
export const isValidEmail = (e) => { if(!e) return false; return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim()) }
export const isValidBVN  = (b) => { if(!b) return false; return /^\d{11}$/.test(b.replace(/\s/g,'')) }
export const isValidNIN  = (n) => isValidBVN(n)
export const isValidPassword = (p) => { if(!p) return false; return p.length>=8 && /[a-zA-Z]/.test(p) && /\d/.test(p) }
export const passwordsMatch = (a,b) => a===b
export const isValidFullName = (n) => { if(!n) return false; return n.trim().length>=3 && n.trim().split(' ').filter(Boolean).length>=2 }
export const isValidAccountNumber = (a) => { if(!a) return false; return /^\d{10}$/.test(a.replace(/\s/g,'')) }
export const isValidWithdrawalAmount = (amount, balance) => {
  const n = parseFloat(amount); if(isNaN(n)) return {valid:false,error:'Enter a valid amount'}
  if(n<2000) return {valid:false,error:'Minimum withdrawal is N2,000'}
  if(n>200000) return {valid:false,error:'Maximum withdrawal per day is N200,000'}
  if(n>balance) return {valid:false,error:'Insufficient wallet balance'}
  return {valid:true,error:null}
}
export const isValidFundingAmount = (amount) => {
  const n = parseFloat(amount); if(isNaN(n)) return {valid:false,error:'Enter a valid amount'}
  if(n<100) return {valid:false,error:'Minimum funding amount is N100'}
  return {valid:true,error:null}
}
export const validateSignUpForm = ({fullName,phone,email,password,confirmPassword}) => {
  const errors = {}
  if(!isValidFullName(fullName)) errors.fullName = 'Enter your full name (first and last name)'
  if(!isValidNigerianPhone(phone)) errors.phone = 'Enter a valid Nigerian phone number'
  if(!isValidEmail(email)) errors.email = 'Enter a valid email address'
  if(!isValidPassword(password)) errors.password = 'Password must be at least 8 characters with a letter and number'
  if(!passwordsMatch(password,confirmPassword)) errors.confirmPassword = 'Passwords do not match'
  return errors
}
export const isValidQuoteAmount = (a) => { const n=parseFloat(a); if(isNaN(n)||n<=0) return {valid:false,error:'Enter a valid amount'}; if(n<500) return {valid:false,error:'Minimum job amount is N500'}; return {valid:true,error:null} }
