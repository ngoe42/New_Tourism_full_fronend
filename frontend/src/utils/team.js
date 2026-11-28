// Default About-page team, used until an admin saves their own list in
// Admin → Settings → Team Members (stored as site_settings.about_team).
export const DEFAULT_TEAM = [
  { name: 'Nelson Mwangi', role: 'Founder & Lead Safari Specialist', bio: 'Born in the foothills of Kilimanjaro, Nelson spent his childhood listening to the roar of the Serengeti wind and the call of the bush. Over two decades as a field guide and destination architect, he has quietly built Nelson Tours and Safaris into one of Tanzania\'s most respected adventure companies — combining deep local wisdom with a fierce passion for extraordinary hospitality.', image: '/images/team/nelson.jpg' },
  { name: 'Amina Rashid', role: 'Safari Operations Manager', bio: 'A graduate of conservation biology with field seasons in the Ngorongoro highlands and the Selous ecosystem, Amina oversees every logistical thread of our safari departures. Her obsessive attention to detail ensures that each trip departs precisely as planned — and that every guest returns home with a story worth telling for life.', image: '/images/team/amina.jpg' },
  { name: 'David Kimaro', role: 'Senior Kilimanjaro Mountain Guide', bio: 'David has summited Kilimanjaro over two hundred and forty times. A UIMLA-certified high-altitude guide, he is trained in wilderness first aid, supplemental oxygen protocols, and altitude acclimatisation strategy. His calm authority on the mountain has turned anxious climbers into confident summiteers for fifteen consecutive years.', image: '/images/team/david.jpg' },
]

/**
 * The team to display: the admin-saved list if there is one, otherwise the
 * defaults with any photos uploaded through the older per-member image fields.
 */
export function resolveTeam(settings) {
  const saved = settings?.about_team
  if (Array.isArray(saved) && saved.length > 0) return saved
  const legacy = [settings?.about_team_1_image, settings?.about_team_2_image, settings?.about_team_3_image]
  return DEFAULT_TEAM.map((m, i) => ({ ...m, image: legacy[i] || m.image }))
}

export function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('')
}
