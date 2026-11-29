import { Crown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { isFeaturedDirector, sortDoctorsWithDirectorFirst } from '../../data/doctors'
import { useTranslation } from '../../hooks/useTranslation'
import { useUI } from '../../hooks/useUI'
import { apiClient, resolveMediaUrl } from '../../services/apiClient'
import SectionLoader from '../common/SectionLoader'
import { SwiperArrowIcon } from '../common/ZagrebIcons'

export default function DoctorsSection() {
  const { language } = useUI()
  const { t } = useTranslation()
  const [featured, setFeatured] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    apiClient
      .get('/public/doctors')
      .then((res) => {
        if (ignore) return
        const items = Array.isArray(res?.data) ? res.data : []
        const mapped = items.map((d) => ({
          slug: d.slug || d.id,
          name: d.fullName || d.name,
          title: d.title || '',
          specialty: d.specialization || d.title || '',
          shortBio: d.shortBio || d.bio || '',
          image: resolveMediaUrl(d.photoUrl) || d.image || '',
        }))
        setFeatured(sortDoctorsWithDirectorFirst(mapped).slice(0, 4))
      })
      .catch(() => {
        if (!ignore) setFeatured([])
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [language])

  return (
    <section className="mt-[130px] md:mt-[200px]">
      <div className="zm-container">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2 className="text-[4.8rem] font-semibold leading-[1] text-[#0c3a94] md:text-[8.2rem]">
              {t('nav.doctors', 'Doctors')}
            </h2>
            <p className="mt-3 text-[2rem] font-medium text-[#0c3a94] md:text-[2.6rem]">
              {t('home.doctorsSubtitle')}
            </p>
          </div>

          <Link
            to="/en/doctors"
            className="zm-btn zm-btn-green zm-btn-sm shrink-0 self-start md:self-auto"
          >
            <span>{t('common.viewAll', 'View all')}</span>
            <SwiperArrowIcon className="zm-btn-arrow h-[12px] w-[8px]" />
          </Link>
        </div>

        {loading ? (
          <SectionLoader />
        ) : featured.length === 0 ? (
          <div className="mt-12 rounded-[12px] border border-dashed border-[#dce4f5] bg-[#fafcff] p-10 text-center text-[1.55rem] text-[#666666]">
            {t('home.doctorsEmpty', 'No doctors added yet.')}
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((doc) => {
              const isDirector = isFeaturedDirector(doc)
              return (
                <div
                  key={doc.slug}
                  className={`group relative flex flex-col rounded-[12px] p-[20px] transition-shadow duration-300 hover:shadow-lg ${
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
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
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
                    className="mt-2 text-[2.4rem] font-semibold leading-[1.2] text-[#0a295b] transition-colors duration-[400ms] group-hover:text-[#3665f6] md:text-[2.6rem]"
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
                      className={`inline-flex items-center justify-end text-[1.2rem] font-bold ${
                        isDirector ? 'text-[#9a7209]' : 'text-[#3665f6]'
                      }`}
                    >
                      <span>{t('home.viewDoctor', 'View profile')}</span>
                      <SwiperArrowIcon className="h-[13px] w-0 overflow-hidden pl-0 transition-all duration-[400ms] group-hover:w-[16px] group-hover:pl-[6px]" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
