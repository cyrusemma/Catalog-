import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { DATA_BUNDLES_URL } from '../../lib/externalLinks'
import {
  Storefront,
  InstagramLogo,
  FacebookLogo,
  TiktokLogo,
  WhatsappLogo,
  EnvelopeSimple,
  Phone,
  ArrowUpRight,
} from '@phosphor-icons/react'
import { useStoreSettings } from '../../hooks/useStoreSettings'
import { supabase } from '../../lib/supabase'

function socialUrl(value: string, base: string): string {
  const v = value.trim()
  if (/^https?:\/\//i.test(v)) return v
  return base + v.replace(/^@/, '')
}

export default function Footer() {
  const settings = useStoreSettings()
  const [visitorCount, setVisitorCount] = useState<number | null>(null)

  useEffect(() => {
    if (!settings.show_visitor_count) return

    async function fetchVisitorCount() {
      try {
        const { data, error } = await supabase.rpc('get_visitor_count')
        if (!error && typeof data === 'number') {
          setVisitorCount(data)
        }
      } catch (err) {
        console.error('Error fetching visitor count:', err)
      }
    }

    fetchVisitorCount()
  }, [settings.show_visitor_count])

  const contactLinks = [
    settings.whatsapp_number && {
      label: 'WhatsApp',
      value: settings.whatsapp_number,
      href: `https://wa.me/${settings.whatsapp_number.replace(/\D/g, '')}`,
      Icon: WhatsappLogo,
      iconColor: '#25D366',
    },
    {
      label: 'Email',
      value: 'cyrusadetu@gmail.com',
      href: 'mailto:cyrusadetu@gmail.com',
      Icon: EnvelopeSimple,
      iconColor: '#a0845c',
    },
    {
      label: 'Call us',
      value: '0599399983',
      href: 'tel:+233599399983',
      Icon: Phone,
      iconColor: '#5b82b0',
    },
    settings.social_instagram && {
      label: 'Instagram',
      value: settings.social_instagram,
      href: socialUrl(settings.social_instagram, 'https://instagram.com/'),
      Icon: InstagramLogo,
      iconColor: '#C13584',
    },
    settings.social_tiktok && {
      label: 'TikTok',
      value: settings.social_tiktok,
      href: socialUrl(settings.social_tiktok, 'https://tiktok.com/@'),
      Icon: TiktokLogo,
      iconColor: '#69C9D0',
    },
    settings.social_facebook && {
      label: 'Facebook',
      value: settings.social_facebook,
      href: socialUrl(settings.social_facebook, 'https://facebook.com/'),
      Icon: FacebookLogo,
      iconColor: '#1877F2',
    },
  ].filter(Boolean) as { label: string; value: string; href: string; Icon: React.ElementType; iconColor: string }[]

  // "Explore" = pages of the shop. "Help" = getting answers, reaching us, and the legal pages.
  const exploreLinks = [
    { to: '/shop', label: 'Shop' },
    { to: '/gallery', label: 'Gallery' },
    { to: '/blog', label: 'Blog' },
    { to: '/about', label: 'About us' },
  ]

  const contactHref = settings.whatsapp_number
    ? `https://wa.me/${settings.whatsapp_number.replace(/\D/g, '')}`
    : 'mailto:cyrusadetu@gmail.com'

  const helpLinks = [
    { to: '/faq', label: 'FAQs' },
    { to: '/feedback', label: 'Leave feedback' },
    { to: '/privacy', label: 'Privacy policy' },
    { to: '/terms', label: 'Terms of service' },
  ]

  const linkClass = 'text-[13px] font-medium text-dark-800/60 dark:text-white/55 hover:text-dark-800 dark:hover:text-white transition-colors'

  return (
    <footer className="mt-auto relative border-t border-dark-800/10 dark:border-white/10">

      <div className="relative max-w-5xl mx-auto px-4 pt-14 pb-24 sm:pb-14">

        {/* Main Grid */}
        <div className="flex flex-col sm:flex-row gap-10 sm:gap-8 mb-10">

          {/* Brand Column */}
          <div className="flex flex-col items-center sm:items-start gap-4 sm:max-w-[240px] shrink-0">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-dark-800/[0.05] dark:bg-white/[0.05] border border-dark-800/[0.08] dark:border-white/[0.08] flex items-center justify-center text-dark-800/60 dark:text-white/60 group-hover:border-brand-400/30 group-hover:text-brand-500 dark:group-hover:text-brand-400 transition-all duration-300">
                <Storefront size={20} weight="duotone" />
              </div>
              <div>
                <p className="font-display font-bold text-base text-dark-800 dark:text-white leading-tight">
                  {settings.store_name}
                </p>
              </div>
            </Link>

            <p className="text-[13px] text-dark-800/60 dark:text-white/55 leading-relaxed text-center sm:text-left">
              Products from local sellers, ordered straight on WhatsApp.
            </p>

            {/* Sell CTA */}
            <Link
              to="/sell"
              className="group inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-500 dark:text-brand-400 hover:text-brand-600 dark:hover:text-brand-300 transition-colors"
            >
              <Storefront size={13} weight="fill" />
              Open your free store
              <ArrowUpRight size={12} weight="bold" className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </Link>
          </div>

          {/* Nav Columns */}
          <div className="flex-1 flex flex-wrap justify-center sm:justify-end gap-8 sm:gap-14">

            <div className="flex flex-col gap-2.5">
              <h2 className="text-[13px] font-semibold text-dark-800 dark:text-white mb-0.5">
                Explore
              </h2>
              {exploreLinks.map(({ to, label }) => (
                <Link key={to} to={to} className={linkClass}>
                  {label}
                </Link>
              ))}
              <a
                href={DATA_BUNDLES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={`${linkClass} inline-flex items-center gap-1`}
              >
                Data bundles
                <ArrowUpRight size={11} weight="bold" aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>

            <div className="flex flex-col gap-2.5">
              <h2 className="text-[13px] font-semibold text-dark-800 dark:text-white mb-0.5">
                Help
              </h2>
              <a href={contactHref} {...(contactHref.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={linkClass}>
                Contact us
              </a>
              {helpLinks.map(({ to, label }) => (
                <Link key={to} to={to} className={linkClass}>
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="w-full h-px bg-dark-800/10 dark:bg-white/10 mb-7" />

        {/* Bottom Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-5">

          {/* Social Icons */}
          <div className="flex flex-wrap justify-center items-center gap-2">
            {contactLinks.map(({ label, value, href, Icon, iconColor }) => {
              const external = href.startsWith('http')
              return (
              <div key={label} className="relative group">
                <a
                  href={href}
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  aria-label={`${label}: ${value}`}
                  className="flex items-center justify-center w-10 h-10 rounded-xl bg-dark-800/5 dark:bg-white/5 border border-dark-800/10 dark:border-white/10 text-dark-800/55 dark:text-white/55 transition-colors duration-200 hover:text-[color:var(--c)] hover:border-[color:var(--c)] focus-visible:text-[color:var(--c)]"
                  style={{ '--c': iconColor } as React.CSSProperties}
                >
                  <Icon size={17} weight="duotone" />
                </a>

                {/* Tooltip */}
                <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 bg-dark-800 dark:bg-white text-white dark:text-dark-800 text-[10px] font-semibold rounded-lg opacity-0 translate-y-1 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-150 whitespace-nowrap z-10 shadow-lg">
                  {value}
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-dark-800 dark:bg-white rotate-45" />
                </div>
              </div>
              )
            })}
          </div>

          {/* Copyright + Visitor */}
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
            {settings.show_visitor_count && visitorCount !== null && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-dark-800/5 dark:bg-white/5 border border-dark-800/10 dark:border-white/10 text-[11px] font-medium text-dark-800/60 dark:text-white/55">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-55" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                {visitorCount.toLocaleString()} visits
              </div>
            )}
            <span className="text-[12px] text-dark-800/50 dark:text-white/45">
              &copy; {new Date().getFullYear()} {settings.store_name}. All rights reserved.
            </span>
          </div>
        </div>

      </div>
    </footer>
  )
}
