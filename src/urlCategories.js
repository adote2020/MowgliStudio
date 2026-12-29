// Catalogue URL de Skyhigh SSE, dans l’ordre des captures fournies.
// Les groupes servent à la présentation. Seuls les libellés sont des valeurs MOWGLI.
export const categoryGroups = [
  ['A.I & M.L.', ['Artificial Intelligence', 'Generative AI (Image/Audio/Video)', 'Machine Learning']],
  ['Business / Services', ['Business', 'Job Search', 'Finance / Banking', 'Stock Trading']],
  ['Drugs', ['Drugs', 'Alcohol', 'Tobacco']],
  [
    'Entertainment / Culture',
    [
      'Internet Radio / TV',
      'Streaming Media',
      'Media Downloads',
      'Media Sharing',
      'Entertainment',
      'Art / Culture / Heritage',
      'Humor / Comics',
      'Recreation / Hobbies',
    ],
  ],
  ['Games / Gambling', ['Gambling', 'Games', 'Gambling Related']],
  [
    'Information / Communication',
    [
      'Instant Messaging',
      'Chat',
      'Web Mail',
      'Web Phone',
      'Mobile Phone',
      'Messaging',
      'Text / Spoken Only',
      'General News',
      'Public Information',
      'Technical / Business Forums',
      'Portal Sites',
      'Search Engines',
      'Visual Search Engines',
      'Forum / Bulletin Boards',
      'Professional Networking',
      'Moderated',
      'Blogs / Wiki',
      'Digital Postcards',
      'Web Meetings',
    ],
  ],
  [
    'Information Technology',
    [
      'Remote Access',
      'Personal Network Storage',
      'Resource Sharing',
      'Interactive Web Apps',
      'Shareware / Freeware',
      'Software / Hardware',
      'Information Security',
      'Tech Information',
      'Internet Services',
      'Content Server',
      'Web Ads',
      'Text Translators',
    ],
  ],
  [
    'Lifestyle',
    [
      'Dating / Personals',
      'Social Networking',
      'Personal Pages',
      'Sports',
      'Travel',
      'Restaurants',
      'Controversial Opinions',
    ],
  ],
  [
    'Mature / Violent',
    ['Extreme', 'Violence', 'Gruesome Content', 'Game / Cartoon Violence', 'Profanity', 'Weapons'],
  ],
  [
    'Pornography / Nudity',
    ['Pornography', 'Nudity', 'Sexual Materials', 'Provocative Attire', 'Incidental Nudity'],
  ],
  [
    'Purchasing',
    [
      'Online Shopping',
      'Auctions / Classifieds',
      'Marketing / Merchandising',
      'Pharmacy',
      'Fashion / Beauty',
      'Real Estate',
      'Motor Vehicles',
    ],
  ],
  [
    'Risk / Fraud / Crime',
    [
      'Potential Criminal Activities',
      'Malicious Sites',
      'Potential Hacking / Computer Crime',
      'Spyware / Adware / Keyloggers',
      'Phishing',
      'Spam URLs',
      'Parked Domain',
      'Potential Illegal Software',
      'Discrimination',
      'Historical Revisionism',
      'P2P / File Sharing',
      'School Cheating Info',
      'Anonymizers',
      'Anonymizing Utilities',
      'Residential IP Addresses',
      'Malicious Downloads',
      'Browser Exploits',
      'PUPs',
      'Illegal UK',
      'Consumer Protection',
    ],
  ],
  [
    'Society / Education / Religion',
    [
      'Government / Military',
      'Non-Profit / Advocacy / NGO',
      'Politics / Opinion',
      'Education / Reference',
      'Health',
      'Religion / Ideology',
      'Major Global Religions',
      'For Kids',
    ],
  ],
]

export const urlCategories = new Set(categoryGroups.flatMap(([, items]) => items))

// Les projets antérieurs à la sélection multiple ne stockent que urlCategory.
export function simulatedCategories(ctx) {
  const values = ctx.urlCategories ?? [ctx.urlCategory || '']
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))]
}

export function withCategories(ctx, values) {
  return { ...ctx, urlCategories: values, urlCategory: values[0] ?? '' }
}

export function filterCategories(query, groups = categoryGroups, label = String) {
  const search = query.trim().toLowerCase()
  if (!search) return groups
  const matches = (label) => label.toLowerCase().includes(search)
  return groups
    .map(([group, items]) => [group, matches(group) ? items : items.filter((item) => matches(label(item)))])
    .filter(([, items]) => items.length)
}

export function toggleCategories(values, items, checked) {
  const targets = new Set(items)
  if (!checked) return values.filter((value) => !targets.has(value))
  // Ne pas réordonner les entrées existantes, même si elles précèdent le catalogue.
  for (const value of values) targets.delete(value)
  return [...values, ...targets]
}
