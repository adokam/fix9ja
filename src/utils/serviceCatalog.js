/**
 * Long, grouped catalog of services the platform supports.
 * Each service has: label (display), value (canonical skill key), category, aliases (extra search terms).
 * Used by the searchable service combobox on Home and Services pages.
 */
export const SERVICE_CATALOG = [
  // Electrical
  { label: 'Electrician',           value: 'Electrician',            category: 'Electrical',  aliases: ['wiring','power','socket','light'] },
  { label: 'Inverter Installation', value: 'Inverter Installation',  category: 'Electrical',  aliases: ['solar','battery','ups'] },
  { label: 'Solar Panel Installer', value: 'Solar Installer',        category: 'Electrical',  aliases: ['solar','panel','renewable'] },
  { label: 'Generator Repair',      value: 'Generator Repair',       category: 'Electrical',  aliases: ['gen','genset'] },
  { label: 'CCTV Installer',        value: 'CCTV Installer',         category: 'Electrical',  aliases: ['camera','security','surveillance'] },

  // Plumbing & Water
  { label: 'Plumber',               value: 'Plumber',                category: 'Plumbing',    aliases: ['pipe','tap','leak','toilet'] },
  { label: 'Borehole Driller',      value: 'Borehole Driller',       category: 'Plumbing',    aliases: ['water','well'] },
  { label: 'Water Tank Cleaner',    value: 'Water Tank Cleaner',     category: 'Plumbing',    aliases: ['tank','reservoir'] },

  // HVAC / Appliances
  { label: 'AC Technician',         value: 'AC Technician',          category: 'Appliances',  aliases: ['air condition','cooling','hvac'] },
  { label: 'Refrigerator Repair',   value: 'Refrigerator Repair',    category: 'Appliances',  aliases: ['fridge','freezer'] },
  { label: 'Washing Machine Repair',value: 'Washing Machine Repair', category: 'Appliances',  aliases: ['laundry'] },
  { label: 'Microwave Repair',      value: 'Microwave Repair',       category: 'Appliances',  aliases: ['oven'] },

  // Cleaning
  { label: 'House Cleaner',         value: 'House Cleaner',          category: 'Cleaning',    aliases: ['cleaning','maid','housekeeping'] },
  { label: 'Deep Cleaning',         value: 'Deep Cleaning',          category: 'Cleaning',    aliases: ['post construction'] },
  { label: 'Office Cleaning',       value: 'Office Cleaning',        category: 'Cleaning',    aliases: ['commercial'] },
  { label: 'Fumigator / Pest Control', value: 'Fumigator',           category: 'Cleaning',    aliases: ['pest','rat','insect','termite'] },
  { label: 'Laundry Service',       value: 'Laundry Service',        category: 'Cleaning',    aliases: ['washing','ironing'] },

  // Construction & Repairs
  { label: 'Carpenter',             value: 'Carpenter',              category: 'Construction',aliases: ['wood','furniture','door'] },
  { label: 'Mason / Bricklayer',    value: 'Mason / Bricklayer',     category: 'Construction',aliases: ['block','cement','build'] },
  { label: 'Painter',               value: 'Painter',                category: 'Construction',aliases: ['paint','wall'] },
  { label: 'Tiler / Floor Layer',   value: 'Tiler / Floor Layer',    category: 'Construction',aliases: ['tiles','flooring','marble'] },
  { label: 'POP / Ceiling Installer', value: 'POP Installer',        category: 'Construction',aliases: ['ceiling','pop','plaster'] },
  { label: 'Welder / Fabricator',   value: 'Welder / Fabricator',    category: 'Construction',aliases: ['iron','metal','gate'] },
  { label: 'Aluminium Worker',      value: 'Aluminium Worker',       category: 'Construction',aliases: ['window','sliding'] },
  { label: 'Roofer',                value: 'Roofer',                 category: 'Construction',aliases: ['roof','leak'] },
  { label: 'Interior Designer',     value: 'Interior Designer',      category: 'Construction',aliases: ['decor','design'] },

  // Auto
  { label: 'Auto Mechanic',         value: 'Auto Mechanic',          category: 'Automotive',  aliases: ['car','vehicle','engine'] },
  { label: 'Auto Electrician',      value: 'Auto Electrician',       category: 'Automotive',  aliases: ['car wiring'] },
  { label: 'Vulcanizer',            value: 'Vulcanizer',             category: 'Automotive',  aliases: ['tyre','tire','wheel'] },
  { label: 'Car Wash',              value: 'Car Wash',               category: 'Automotive',  aliases: ['detailing','wash'] },
  { label: 'Towing Service',        value: 'Towing Service',         category: 'Automotive',  aliases: ['tow','breakdown'] },

  // Tech
  { label: 'Phone Repair',          value: 'Phone Repair',           category: 'Tech',        aliases: ['mobile','screen','iphone'] },
  { label: 'Laptop / Computer Repair', value: 'Computer Repair',     category: 'Tech',        aliases: ['pc','laptop','desktop'] },
  { label: 'Network / WiFi Installer', value: 'Network Installer',   category: 'Tech',        aliases: ['internet','router','wifi'] },
  { label: 'TV Mounting & Setup',   value: 'TV Installer',           category: 'Tech',        aliases: ['television','dstv','antenna'] },

  // Beauty & Personal Care
  { label: 'Barber',                value: 'Barber',                 category: 'Beauty',      aliases: ['haircut','shave'] },
  { label: 'Hair Stylist',          value: 'Hair Stylist',           category: 'Beauty',      aliases: ['braids','weaving','salon'] },
  { label: 'Makeup Artist',         value: 'Makeup Artist',          category: 'Beauty',      aliases: ['mua','bridal'] },
  { label: 'Nail Technician',       value: 'Nail Technician',        category: 'Beauty',      aliases: ['manicure','pedicure'] },
  { label: 'Massage Therapist',     value: 'Massage Therapist',      category: 'Beauty',      aliases: ['spa','therapy'] },

  // Events & Catering
  { label: 'Cook / Chef',           value: 'Cook / Chef',            category: 'Events',      aliases: ['catering','food'] },
  { label: 'Caterer',               value: 'Caterer',                category: 'Events',      aliases: ['party','event food'] },
  { label: 'Event Decorator',       value: 'Event Decorator',        category: 'Events',      aliases: ['decoration','wedding'] },
  { label: 'DJ / MC',               value: 'DJ / MC',                category: 'Events',      aliases: ['music','party'] },
  { label: 'Photographer',          value: 'Photographer',           category: 'Events',      aliases: ['photo','shoot'] },
  { label: 'Videographer',          value: 'Videographer',           category: 'Events',      aliases: ['video','film'] },

  // Logistics
  { label: 'Mover / Relocation',    value: 'Mover',                  category: 'Logistics',   aliases: ['moving','relocate','truck'] },
  { label: 'Dispatch Rider',        value: 'Dispatch Rider',         category: 'Logistics',   aliases: ['delivery','courier'] },

  // Other
  { label: 'Security Guard',        value: 'Security Guard',         category: 'Other',       aliases: ['guard','security'] },
  { label: 'Tutor / Lesson Teacher',value: 'Tutor',                  category: 'Other',       aliases: ['lesson','teacher','class'] },
  { label: 'Gardener / Landscaper', value: 'Gardener',               category: 'Other',       aliases: ['garden','lawn','landscape'] },
  { label: 'Tailor / Fashion Designer', value: 'Tailor',             category: 'Other',       aliases: ['sewing','fashion','clothes'] },
]

export const SERVICE_CATEGORIES_GROUPED = SERVICE_CATALOG.reduce((acc, svc) => {
  acc[svc.category] = acc[svc.category] || []
  acc[svc.category].push(svc)
  return acc
}, {})

export const searchServices = (term) => {
  const q = term.toLowerCase().trim()
  if (!q) return SERVICE_CATALOG
  return SERVICE_CATALOG.filter((s) =>
    s.label.toLowerCase().includes(q) ||
    s.value.toLowerCase().includes(q) ||
    s.category.toLowerCase().includes(q) ||
    s.aliases.some((a) => a.toLowerCase().includes(q))
  )
}