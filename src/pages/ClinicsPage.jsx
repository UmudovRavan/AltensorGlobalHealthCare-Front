import { Crown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SectionLoader from '../components/common/SectionLoader'
import { useTranslation } from '../hooks/useTranslation'
import { useUI } from '../hooks/useUI'
import { CLINICS } from '../data/clinics'
import { DOCTORS, isFeaturedDirector, sortDoctorsWithDirectorFirst } from '../data/doctors'
import { apiClient, resolveMediaUrl } from '../services/apiClient'

function normalizeClinic(c, idx) {
  if (!c) return null
  if (c.image && c.specialties && Array.isArray(c.services)) return c
  const fallback = CLINICS[idx % CLINICS.length] || CLINICS[0] || null
  const rawServices = Array.isArray(c.services) && c.services.length > 0
    ? c.services
    : Array.isArray(c.offeredServices) && c.offeredServices.length > 0
      ? c.offeredServices
      : []
  const servicesList = rawServices.length > 0
    ? rawServices.map((s) => (typeof s === 'string' ? s : s?.title || s?.name)).filter(Boolean)
    : Array.isArray(c.specialties) && c.specialties.length > 0
      ? c.specialties
      : fallback?.services || fallback?.specialties || ['Medical Care']

  return {
    id: c.id,
    slug: c.slug || c.id,
    name: c.name || fallback?.name || 'Clinic',
    location: c.city ? `${c.city}, Azerbaijan` : fallback?.location || 'Baku, Azerbaijan',
    address: c.address || (c.city ? `${c.city}, Azerbaijan` : fallback?.address || 'Baku, Azerbaijan'),
    summary: c.shortDescription || c.description || fallback?.summary || fallback?.description || '',
    description: c.description || fallback?.description || '',
    fullDescription: c.description || fallback?.fullDescription || fallback?.description || '',
    image: resolveMediaUrl(c.coverUrl || c.coverImageUrl) || resolveMediaUrl(c.logoUrl) || fallback?.image || '',
    logoUrl: resolveMediaUrl(c.logoUrl) || '',
    specialties: c.specialties || servicesList,
    services: servicesList,
    accreditation: c.certificates || fallback?.accreditation || 'ISO Certified',
    doctors: Array.isArray(c.doctors) ? c.doctors : null,
  }
}

export default function ClinicsPage() {
  const { slug } = useParams()
  const { openInquiry, language } = useUI()
  const { t } = useTranslation()
  const [clinicsList, setClinicsList] = useState(CLINICS)
  const [doctorsList, setDoctorsList] = useState(DOCTORS)
  const [clinicDetail, setClinicDetail] = useState(null)
  const [nameFilter, setNameFilter] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let ignore = false
    setLoading(true)

    const clinicsReq = apiClient
      .get('/public/clinics')
      .then((res) => {
        if (ignore || !Array.isArray(res?.data) || res.data.length === 0) return
        setClinicsList(res.data.map((c, idx) => normalizeClinic(c, idx)))
      })
      .catch(() => {
        // Keep static CLINICS fallback
      })

    const detailReq = slug
      ? apiClient
          .get(`/public/clinics/${slug}`)
          .then((res) => {
            if (ignore || !res?.data) return
            setClinicDetail(normalizeClinic(res.data, 0))
          })
          .catch(() => {
            setClinicDetail(null)
          })
      : Promise.resolve().then(() => {
          if (!ignore) setClinicDetail(null)
        })

    Promise.all([clinicsReq, detailReq]).finally(() => {
      if (!ignore) setLoading(false)
    })

    apiClient
      .get('/public/doctors')
      .then((res) => {
        if (ignore || !Array.isArray(res?.data) || res.data.length === 0) return
        setDoctorsList(
          res.data.map((d, idx) => ({
            slug: d.id,
            name: d.fullName,
            title: d.title || '',
            specialty: d.specialization || d.title || 'Specialist',
            clinicSlug: d.clinicId,
            clinicName: d.clinicName,
            image: resolveMediaUrl(d.photoUrl) || DOCTORS[idx % DOCTORS.length]?.image,
          }))
        )
      })
      .catch(() => {
        // Keep static DOCTORS fallback if /public/doctors returns 500
      })

    return () => {
      ignore = true
    }
  }, [slug, language])

  if (slug) {
    const matched =
      clinicDetail ||
      clinicsList.find((c) => c.slug === slug || c.id === slug) ||
      clinicsList[0]
    const clinic = normalizeClinic(matched || CLINICS[0], 0)
    if (!clinic) {
      if (loading) return <SectionLoader fullPage />
      return (
        <div className="zm-container py-20 text-center text-[1.6rem] text-[#666666]">
          {t('home.clinicsEmpty', 'No clinics added yet.')}
        </div>
      )
    }
    const detailDoctors = Array.isArray(clinic.doctors)
      ? clinic.doctors.map((d, idx) => ({
          slug: d.id,
          name: d.fullName,
          title: d.title || '',
          specialty: d.specialization || d.title || 'Specialist',
          clinicSlug: clinic.id,
          clinicName: clinic.name,
          image: resolveMediaUrl(d.photoUrl) || DOCTORS[idx % DOCTORS.length]?.image,
        }))
      : null
    const clinicDoctors = sortDoctorsWithDirectorFirst(
      detailDoctors && detailDoctors.length > 0
        ? detailDoctors
        : doctorsList.filter(
            (d) =>
              d.clinicSlug === clinic.slug ||
              d.clinicSlug === clinic.id ||
              d.clinicName === clinic.name
          )
    )

    return (
      <div className="zm-container py-16">
        <nav className="mb-6 text-[1.3rem] text-[#666666]">
          <Link to="/en" className="text-[#3665f6] hover:underline">{t('about.home', 'Home')}</Link> /{' '}
          <Link to="/en/clinics" className="text-[#3665f6] hover:underline">{t('nav.clinics', 'Clinics')}</Link> /{' '}
          <span>{clinic.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <div className="overflow-hidden rounded-[12px]">
            <img
              src={clinic.image}
              alt={clinic.name}
              className="h-[360px] w-full object-cover"
            />
          </div>

          <div>
            <p className="text-[1.2rem] font-bold uppercase tracking-wider text-[#3665f6]">
              {clinic.address}
            </p>
            <h1 className="mt-2 text-[4.4rem] font-bold text-[#0c3a94] md:text-[6rem]">
              {clinic.name}
            </h1>
            <p className="mt-4 text-[1.6rem] leading-[1.7] text-[#555555]">
              {clinic.fullDescription}
            </p>

            <div className="mt-6">
              <p className="mb-2 text-[1.2rem] font-bold uppercase text-[#0a295b]">
                {language === 'az'
                  ? 'Tibbi xidmətlər'
                  : language === 'ru'
                    ? 'Медицинские услуги'
                    : 'Medical services'}
              </p>
              <div className="flex flex-wrap gap-2">
                {(clinic.services || clinic.specialties || []).map((srv) => (
                  <span
                    key={srv}
                    className="rounded-[6px] bg-[#f0f4ff] px-3 py-1.5 text-[1.3rem] font-semibold text-[#3665f6]"
                  >
                    {srv}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => openInquiry(`Inquiry for ${clinic.name}`)}
              className="zm-btn zm-btn-green mt-8"
            >
              <span>
                {language === 'az'
                  ? 'Sorğu göndər'
                  : language === 'ru'
                    ? 'Отправить запрос'
                    : 'Send inquiry'}
              </span>
            </button>
          </div>
        </div>

        {clinicDoctors.length > 0 && (
          <div className="mt-16">
            <h2 className="text-[3.4rem] font-bold text-[#0c3a94]">
              {language === 'az'
                ? `${clinic.name} həkimləri`
                : language === 'ru'
                  ? `Врачи клиники ${clinic.name}`
                  : `Doctors at ${clinic.name}`}
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {clinicDoctors.map((doc) => {
                const isDirector = isFeaturedDirector(doc)
                return (
                  <Link
                    key={doc.slug}
                    to={`/en/doctors/${doc.slug}`}
                    className={`flex flex-col rounded-[12px] p-5 hover:shadow-md ${
                      isDirector
                        ? 'border-2 border-[#d4af37] bg-gradient-to-b from-[#fffdf4] via-white to-[#fef8e4] shadow-[0_10px_28px_rgba(212,175,55,0.18)]'
                        : 'border border-[#3665f6] bg-white'
                    }`}
                  >
                    <div className={`relative aspect-[9/16] w-full overflow-hidden rounded-[8px] ${isDirector ? 'bg-[#fdf8e8]' : 'bg-[#f4f7fc]'}`}>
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
                          className="h-full w-full object-contain"
                        />
                      )}
                    </div>
                    <p className={`mt-4 text-[1.15rem] font-bold uppercase ${isDirector ? 'text-[#9a7209]' : 'text-[#3665f6]'}`}>
                      {doc.specialty}
                    </p>
                    <p className="mt-1 text-[2.2rem] font-semibold text-[#0a295b]">
                      {doc.name}
                    </p>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </div>
    )
  }

  const filtered = clinicsList.filter(
    (c) =>
      !nameFilter.trim() ||
      c.name.toLowerCase().includes(nameFilter.trim().toLowerCase()),
  )

  return (
    <div className="zm-container py-16">
      <nav className="mb-6 text-[1.3rem] text-[#666666]">
        <Link to="/en" className="text-[#3665f6] hover:underline">{t('about.home')}</Link> /{' '}
        <span>{t('nav.clinics')}</span>
      </nav>

      <h1 className="text-[4.8rem] font-semibold leading-[1] text-[#0c3a94] md:text-[8.2rem]">
        {t('nav.clinics')}
      </h1>
      <p className="mt-3 text-[2rem] font-medium text-[#0c3a94] md:text-[2.6rem]">
        {t('home.clinicsSubtitle')}
      </p>

      <div className="mt-10 max-w-[420px]">
        <label
          htmlFor="filter-clinic-name"
          className="mb-1.5 block text-[1.15rem] font-bold uppercase text-[#0a295b]"
        >
          {language === 'az' ? 'AD' : language === 'ru' ? 'НАЗВАНИЕ' : 'NAME'}
        </label>
        <input
          id="filter-clinic-name"
          name="clinicName"
          type="text"
          value={nameFilter}
          onChange={(e) => setNameFilter(e.target.value)}
          placeholder={
            language === 'az'
              ? 'Klinika adını axtar...'
              : language === 'ru'
                ? 'Поиск по названию клиники...'
                : 'Search clinic name...'
          }
          className="w-full rounded-[8px] border border-[#c7c7c7] bg-white px-4 py-2.5 text-[1.5rem] outline-none focus:border-[#3665f6]"
        />
      </div>

      {loading && clinicsList.length === 0 ? (
        <SectionLoader />
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
          {filtered.map((clinic) => (
            <div key={clinic.slug} className="flex flex-col items-start">
              <Link
                to={`/en/clinics/${clinic.slug}`}
                className="block h-[256px] w-full overflow-hidden rounded-[8px]"
              >
                <img
                  src={clinic.image}
                  alt={clinic.name}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-110"
                />
              </Link>
              <Link
                to={`/en/clinics/${clinic.slug}`}
                className="mt-5 text-[3.4rem] font-bold text-[#0a295b] hover:text-[#3665f6]"
              >
                {clinic.name}
              </Link>
              <p className="mt-3 text-[1.5rem] leading-[1.6] text-[#555555]">
                {clinic.summary}
              </p>
              <Link
                to={`/en/clinics/${clinic.slug}`}
                className="zm-btn zm-btn-green zm-btn-sm mt-5"
              >
                <span>{t('services.viewProfile')}</span>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
