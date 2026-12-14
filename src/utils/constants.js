export const COMMISSION_RATE     = parseFloat(import.meta.env.VITE_COMMISSION_RATE || '0.10')
export const MIN_WALLET_FUND     = 100
export const MIN_WITHDRAWAL      = 2000
export const MAX_WITHDRAWAL_DAY  = 200000
export const KYC_WITHDRAWAL_THRESHOLD = 5000
export const REFERRAL_BONUS      = 500
export const SUPPORT_WHATSAPP    = import.meta.env.VITE_SUPPORT_WHATSAPP || '2349161366544'
export const SUPPORT_EMAIL       = 'info@fix9ja.com'
export const SUPPORT_HOURS       = 'Mon to Sat, 8am to 8pm'

export const NIGERIAN_STATES = ['FCT - Abuja','Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara']
export const ARTISAN_SKILLS  = ['Electrician','Plumber','House Cleaner','Carpenter','Painter','Tiler / Floor Layer','AC Technician','Generator Repair','Welder / Fabricator','Mason / Bricklayer','Fumigator','Security Guard','Cook / Chef','Phone Repair','Other']
export const SERVICE_CATEGORIES = [{label:'All',value:null},{label:'Electrician',value:'Electrician'},{label:'Plumber',value:'Plumber'},{label:'Cleaner',value:'House Cleaner'},{label:'Carpenter',value:'Carpenter'},{label:'AC Tech',value:'AC Technician'},{label:'Painter',value:'Painter'}]
export const ELECTRICITY_DISCOS = [{label:'Ikeja Electric (IKEDC)',value:'ikeja-electric'},{label:'Eko Electric (EKEDC)',value:'eko-electric'},{label:'Abuja Electric (AEDC)',value:'abuja-electric'},{label:'Kano Electric (KEDCO)',value:'kano-electric'},{label:'Port Harcourt Electric (PHED)',value:'phed'},{label:'Enugu Electric (EEDC)',value:'enugu-electric'},{label:'Ibadan Electric (IBEDC)',value:'ibadan-electric'},{label:'Jos Electric (JEDC)',value:'jos-electric'},{label:'Kaduna Electric (KAEDCO)',value:'kaduna-electric'},{label:'Benin Electric (BEDC)',value:'benin-electric'}]
export const NETWORKS         = [{label:'MTN',value:'mtn'},{label:'Airtel',value:'airtel'},{label:'Glo',value:'glo'},{label:'9mobile',value:'9mobile'}]
export const CABLE_PROVIDERS  = [{label:'DSTV',value:'dstv'},{label:'GOtv',value:'gotv'},{label:'Startimes',value:'startimes'}]
export const BETTING_PLATFORMS= [{label:'Bet9ja',value:'bet9ja'},{label:'Sportybet',value:'sportybet'},{label:'1xBet',value:'1xbet'},{label:'Betway',value:'betway'},{label:'BangBet',value:'bangbet'}]

export const JOB_STATUS = {
  PENDING_QUOTE:'pending_quote', QUOTED:'quoted',
  ACCEPTED_AWAITING_PAYMENT:'accepted_awaiting_payment',
  REJECTED_BY_ARTISAN:'rejected_by_artisan', CANCELLED:'cancelled',
  IN_PROGRESS:'in_progress', DONE_REQUESTED:'done_requested',
  COMPLETED:'completed', DISPUTED:'disputed', RESOLVED:'resolved'
}
export const JOB_STATUS_LABELS = {
  pending_quote:'Awaiting Quote', quoted:'Quote Sent',
  accepted_awaiting_payment:'Awaiting Escrow Payment',
  rejected_by_artisan:'Rejected by Artisan', cancelled:'Cancelled',
  in_progress:'In Progress', done_requested:'Awaiting Confirmation',
  completed:'Completed', disputed:'Disputed', resolved:'Resolved'
}
export const ACTIVE_JOB_STATUSES = [
  JOB_STATUS.PENDING_QUOTE, JOB_STATUS.QUOTED,
  JOB_STATUS.ACCEPTED_AWAITING_PAYMENT, JOB_STATUS.IN_PROGRESS,
  JOB_STATUS.DONE_REQUESTED, JOB_STATUS.DISPUTED,
]
export const TRANSACTION_CATEGORIES = {
  WALLET_FUND:'wallet_fund', JOB_PAYMENT:'job_payment', JOB_EARNINGS:'job_earnings',
  COMMISSION:'commission', AIRTIME:'airtime', DATA:'data', ELECTRICITY:'electricity',
  CABLE:'cable', BETTING:'betting', WITHDRAWAL:'withdrawal', REFUND:'refund', REFERRAL_BONUS:'referral_bonus'
}
export const KYC_STATUS  = { NONE:'none', PENDING:'pending', VERIFIED:'verified', REJECTED:'rejected' }
export const USER_ROLES  = { USER:'user', PROVIDER_PENDING:'provider_pending', PROVIDER:'provider', ARTISAN:'artisan', ADMIN:'admin' }
export const DISPUTE_REASONS = ['Job not completed as agreed','Artisan did not show up','Work quality is poor','Artisan is asking for extra payment','Property was damaged','Other']
