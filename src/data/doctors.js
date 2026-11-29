export const DOCTORS = []

const DIRECTOR_TITLE_PATTERN =
  /(director|head|chief|founder|lead|müdir|mudir|rəhbər|rehber|baş|bas|директор|руководитель|глав)/i

export function isFeaturedDirector(doc) {
  const title = doc?.title || doc?.academicTitle || ''
  return DIRECTOR_TITLE_PATTERN.test(title)
}

export function sortDoctorsWithDirectorFirst(list) {
  if (!Array.isArray(list)) return []
  return [...list].sort((a, b) => Number(isFeaturedDirector(b)) - Number(isFeaturedDirector(a)))
}
