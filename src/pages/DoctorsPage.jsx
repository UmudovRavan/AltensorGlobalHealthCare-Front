import { Crown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SectionLoader from '../components/common/SectionLoader'
import { useTranslation } from '../hooks/useTranslation'
import { useUI } from '../hooks/useUI'
import { DOCTORS, isFeaturedDirector, sortDoctorsWithDirectorFirst } from '../data/doctors'
import { apiClient, resolveMediaUrl } from '../services/apiClient'

function normalizeDoctor(d, idx, lang = 'en') {
  if (d.slug && d.name) return d
  const fallbackImg = DOCTORS[idx % DOCTORS.length]?.image || DOCTORS[0]?.image
  const expSuffix =
    lang === 'az'
      ? 'il təcrübə'
      : lang === 'ru'
        ? 'лет опыта'
        : 'years experience'
  return {
    id: d.id,
    slug: d.id,
    name: d.fullName,
    title: d.title || '',
    specialty: d.specialization || d.title || 'Medical Specialist',
    clinicName: d.clinicName || 'Partner Clinic',
    clinicSlug: d.clinicId || '',
    experienceYears: d.experienceYears || 0,
    experience: d.experienceYears ? `${d.experienceYears}+ ${expSuffix}` : '',
    shortBio: d.shortBio || d.bio || '',
    bio: d.bio || '',
    languages: Array.isArray(d.languages) ? d.languages : [],
    image: resolveMediaUrl(d.photoUrl) || fallbackImg,
  }
}

export default function DoctorsPage() {
  const { slug } = useParams()
  const { openInquiry, language } = useUI()
  const { t } = useTranslation()
  const [doctorsList, setDoctorsList] = useState(DOCTORS)
  const [specialtyFilter, setSpecialtyFilter] = useState('')
  const [clinicFilter, setClinicFilter] = useState('')
  const [nameFilter, setNameFilter] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let ignore = false
    setLoading(true)

    async function loadDoctors() {
      try {
        try {
          const res = await apiClient.get('/public/doctors')
          if (!ignore && Array.isArray(res?.data) && res.data.length > 0) {
            setDoctorsList(
              sortDoctorsWithDirectorFirst(res.data.map((d, idx) => normalizeDoctor(d, idx, language)))
            )
            return
          }
        } catch {
          // Fallback: aggregate doctors from clinic details when /public/doctors fails
        }

        try {
          const clinicsRes = await apiClient.get('/public/clinics')
          const clinics = clinicsRes?.data || []
          const details = await Promise.all(
            clinics.map((c) => apiClient.get(`/public/clinics/${c.slug}`).catch(() => null))
          )
          const aggregated = details.flatMap((d) =>
            (d?.data?.doctors || []).map((doc) => ({
              ...doc,
              clinicId: doc.clinicId || d?.data?.id || '',
              clinicName: doc.clinicName || d?.data?.name || '',
            }))
          )
          if (!ignore && aggregated.length > 0) {
            setDoctorsList(
              sortDoctorsWithDirectorFirst(aggregated.map((d, idx) => normalizeDoctor(d, idx, language)))
            )
          }
        } catch {
          // Keep static DOCTORS fallback if backend is unreachable
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    loadDoctors()
    return () => {
      ignore = true
    }
  }, [language])

  if (slug) {
    const doc =
      doctorsList.find((d) => d.slug === slug || d.id === slug) || doctorsList[0]
    if (!doc) {
      if (loading) return <SectionLoader fullPage />
      return (
        <div className="zm-container py-20 text-center text-[1.6rem] text-[#666666]">
          {t('home.doctorsEmpty', 'No doctors added yet.')}
        </div>
      )
    }
    const isDirector = isFeaturedDirector(doc)
    return (
      <div className="zm-container py-16">
        <nav className="mb-6 text-[1.3rem] text-[#666666]">
          <Link to="/en" className="text-[#3665f6] hover:underline">{t('about.home', 'Home')}</Link> /{' '}
          <Link to="/en/doctors" className="text-[#3665f6] hover:underline">{t('nav.doctors', 'Doctors')}</Link> /{' '}
          <span>{doc.name}</span>
        </nav>

        <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-3">
          <div
            className={`mx-auto w-full max-w-[340px] overflow-hidden rounded-[12px] p-3 ${
              isDirector
                ? 'border-2 border-[#d4af37] bg-gradient-to-b from-[#fffdf4] via-white to-[#fef8e4] shadow-[0_10px_28px_rgba(212,175,55,0.18)]'
                : 'border border-[#3665f6] bg-white'
            }`}
          >
            <div className={`aspect-[9/16] w-full overflow-hidden rounded-[8px] ${isDirector ? 'bg-[#fdf8e8]' : 'bg-[#f4f7fc]'}`}>
              {doc.image && (
                <img
                  src={doc.image}
                  alt={doc.name}
                  className="h-full w-full object-contain"
                />
              )}
            </div>
          </div>

          <div className="md:col-span-2">
            {isDirector && (
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#b8860b] via-[#d4af37] to-[#b8860b] px-3.5 py-1 text-[1.15rem] font-bold uppercase tracking-wider text-white shadow-sm">
                <Crown className="h-4 w-4" />
                {doc.title}
              </span>
            )}
            <p className={`text-[1.3rem] font-bold uppercase tracking-wider ${isDirector ? 'text-[#9a7209]' : 'text-[#3665f6]'}`}>
              {doc.specialty}
            </p>
            <h1 className="mt-2 text-[4rem] font-bold text-[#0c3a94] md:text-[5.6rem]">
              {doc.name}
            </h1>
            <p className="mt-2 text-[1.5rem] font-semibold text-[#7fbb58]">
              {doc.experience}
            </p>
            <p className="mt-5 text-[1.6rem] leading-[1.7] text-[#555555]">
              {doc.bio}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              {doc.languages.map((lang) => (
                <span
                  key={lang}
                  className="rounded-[6px] bg-[#f0f4ff] px-3.5 py-1.5 text-[1.3rem] font-semibold text-[#0c3a94]"
                >
                  {lang}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => openInquiry(`Consultation with ${doc.name}`)}
                className="zm-btn zm-btn-green"
              >
                <span>
                  {language === 'az'
                    ? 'Sorğu göndər'
                    : language === 'ru'
                      ? 'Отправить запрос'
                      : 'Send inquiry'}
                </span>
              </button>
              <Link
                to={`/en/clinics/${doc.clinicSlug}`}
                className="rounded-[8px] border border-[#3665f6] px-6 py-3.5 text-[1.5rem] font-semibold text-[#3665f6] hover:bg-[#3665f6] hover:text-white"
              >
                {language === 'az' ? 'Klinika' : language === 'ru' ? 'Клиника' : 'Clinic'}: {doc.clinicName}
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const specialties = [...new Set(doctorsList.map((d) => d.specialty))]
  const clinics = [...new Set(doctorsList.map((d) => d.clinicName))]

  const filtered = doctorsList.filter((d) => {
    const matchSpec = !specialtyFilter || d.specialty === specialtyFilter
    const matchClinic = !clinicFilter || d.clinicName === clinicFilter
    const matchName =
      !nameFilter.trim() ||
      d.name.toLowerCase().includes(nameFilter.trim().toLowerCase())
    return matchSpec && matchClinic && matchName
  })

  return (
    <div className="zm-container py-16">
      <nav className="mb-6 text-[1.3rem] text-[#666666]">
        <Link to="/en" className="text-[#3665f6] hover:underline">{t('about.home')}</Link> /{' '}
        <span>{t('nav.doctors')}</span>
      </nav>

      <h1 className="text-[4.8rem] font-semibold leading-[1] text-[#0c3a94] md:text-[8.2rem]">
        {t('nav.doctors')}
      </h1>
      <p className="mt-3 text-[2rem] font-medium text-[#0c3a94] md:text-[2.6rem]">
        {t('home.doctorsSubtitle')}
      </p>

      {/* Filter Bar */}
      <div className="mt-10 grid grid-cols-1 gap-4 rounded-[12px] bg-[#f5f8ff] p-5 md:grid-cols-3">
        <div>
          <label
            htmlFor="filter-specialization"
            className="mb-1.5 block text-[1.15rem] font-bold uppercase text-[#0a295b]"
          >
            {language === 'az' ? 'İXTİSAS' : language === 'ru' ? 'СПЕЦИАЛИЗАЦИЯ' : 'SPECIALIZATION'}
          </label>
          <select
            id="filter-specialization"
            name="specialization"
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            className="w-full rounded-[8px] border border-[#c7c7c7] bg-white px-4 py-2.5 text-[1.45rem] outline-none focus:border-[#3665f6]"
          >
            <option value="">
              {language === 'az'
                ? 'Bütün ixtisaslar'
                : language === 'ru'
                  ? 'Все специализации'
                  : 'All specializations'}
            </option>
            {specialties.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-clinic"
            className="mb-1.5 block text-[1.15rem] font-bold uppercase text-[#0a295b]"
          >
            {language === 'az' ? 'KLİNİKA' : language === 'ru' ? 'КЛИНИКА' : 'CLINIC'}
          </label>
          <select
            id="filter-clinic"
            name="clinic"
            value={clinicFilter}
            onChange={(e) => setClinicFilter(e.target.value)}
            className="w-full rounded-[8px] border border-[#c7c7c7] bg-white px-4 py-2.5 text-[1.45rem] outline-none focus:border-[#3665f6]"
          >
            <option value="">
              {language === 'az' ? 'Bütün klinikalar' : language === 'ru' ? 'Все клиники' : 'All clinics'}
            </option>
            {clinics.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-doctor-name"
            className="mb-1.5 block text-[1.15rem] font-bold uppercase text-[#0a295b]"
          >
            {language === 'az' ? 'AD' : language === 'ru' ? 'ИМЯ' : 'NAME'}
          </label>
          <input
            id="filter-doctor-name"
            name="doctorName"
            type="text"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            placeholder={
              language === 'az'
                ? 'Həkim adını axtar...'
                : language === 'ru'
                  ? 'Поиск по имени врача...'
                  : 'Search doctor name...'
            }
            className="w-full rounded-[8px] border border-[#c7c7c7] bg-white px-4 py-2.5 text-[1.45rem] outline-none focus:border-[#3665f6]"
          />
        </div>
      </div>

      {/* Grid */}
      {loading && doctorsList.length === 0 ? (
        <SectionLoader />
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((doc) => {
            const isDirector = isFeaturedDirector(doc)
            return (
              <div
                key={doc.slug}
                className={`flex flex-col rounded-[12px] p-[20px] transition-shadow hover:shadow-lg ${
                  isDirector
                    ? 'border-2 border-[#d4af37] bg-gradient-to-b from-[#fffdf4] via-white to-[#fef8e4] shadow-[0_10px_28px_rgba(212,175,55,0.18)]'
                    : 'border border-[#3665f6] bg-white'
                }`}
              >
                <Link
                  to={`/en/doctors/${doc.slug}`}
                  className={`relative block aspect-[9/16] w-full overflow-hidden rounded-[8px] ${
                    isDirector ? 'bg-[#fdf8e8]' : 'bg-[#f4f7fc]'
                  }`}
                >
                  {isDirector && (
                    <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#b8860b] via-[#d4af37] to-[#b8860b] px-3 py-1 text-[1.1rem] font-bold uppercase tracking-wider text-white shadow-md">
                      <Crown className="h-3.5 w-3.5" />
                      {doc.title}
                    </span>
                  )}
                  {doc.image && (
                    <img
                      src={doc.image}
                      alt={doc.name}
                      className="h-full w-full object-contain transition-transform duration-300 hover:scale-105"
                    />
                  )}
                </Link>
                <p
                  className={`mt-5 text-[1.2rem] font-bold uppercase tracking-wide ${
                    isDirector ? 'text-[#9a7209]' : 'text-[#3665f6]'
                  }`}
                >
                  {doc.specialty}
                </p>
                <Link
                  to={`/en/doctors/${doc.slug}`}
                  className="mt-2 text-[2.4rem] font-semibold leading-[1.2] text-[#0a295b] hover:text-[#3665f6]"
                >
                  {doc.name}
                </Link>
                {doc.shortBio && (
                  <p className="mt-3 line-clamp-3 text-[1.4rem] leading-relaxed text-[#555555]">
                    {doc.shortBio}
                  </p>
                )}
                <div className="mt-auto pt-6 text-right">
                  <Link
                    to={`/en/doctors/${doc.slug}`}
                    className={`text-[1.2rem] font-bold hover:underline ${
                      isDirector ? 'text-[#9a7209]' : 'text-[#3665f6]'
                    }`}
                  >
                    {t('home.viewDoctor', 'View profile')}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
