'use client'

import { useEffect, useState } from 'react'
import { Link, ThemeImage, useReducedMotion, useStorefront } from '@dripfunnel/storefront-core/theme'
import { Icon } from '../catalog'
import styles from '../../styles/site.module.css'

const everyMs = 6000

/** The home page's three slides, turning every few seconds unless paused or the shopper prefers less motion. */
export const HeroSlider = () => {
  const { t } = useStorefront()
  const still = useReducedMotion()
  const [shown, setShown] = useState(0)
  const [paused, setPaused] = useState(false)
  const slides = [
    { image: 'sport-badminton.webp', ratio: 800 / 600, frame: styles.frameBadminton, tag: t('home.hero.one.tag'), title: t('home.hero.one.title'), lead: t('home.hero.one.lead'), alt: t('home.hero.one.alt'), position: t('home.hero.one.position'), goTo: t('home.hero.one.goTo'), shop: { href: '/collections/badminton-racquets/', label: t('home.hero.racquets') }, more: { href: '/shop-by-sport/', label: t('home.hero.allSports'), icon: 'arrow' } },
    { image: 'hero-sports-balls.webp', ratio: 643 / 360, frame: styles.frameBalls, tag: t('home.hero.two.tag'), title: t('home.hero.two.title'), lead: t('home.hero.two.lead'), alt: t('home.hero.two.alt'), position: t('home.hero.two.position'), goTo: t('home.hero.two.goTo'), shop: { href: '/collections/all/', label: t('home.hero.explore') }, more: { href: '/#categories', label: t('home.hero.findGame'), icon: 'arrow' } },
    { image: 'hero-team.webp', ratio: 1600 / 900, frame: styles.frameTeam, tag: t('home.hero.three.tag'), title: t('home.hero.three.title'), lead: t('home.hero.three.lead'), alt: t('home.hero.three.alt'), position: t('home.hero.three.position'), goTo: t('home.hero.three.goTo'), shop: { href: '/collections/all/', label: t('home.hero.explore') }, more: { href: '/team-orders/', label: t('home.hero.team'), icon: 'team' } },
  ] as const
  const count = slides.length
  useEffect(() => {
    if (still || paused) return
    const timer = setInterval(() => setShown((n) => (n + 1) % count), everyMs)
    return () => clearInterval(timer)
  }, [still, paused, count])
  const go = (n: number) => setShown((n + count) % count)
  return (
    <section className={styles.hero} aria-roledescription={t('home.hero.carousel')} aria-label={t('home.hero.label')} onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {slides.map((s, i) => (
        <div key={s.image} className={i === shown ? styles.slideActive : styles.slide} aria-hidden={i === shown ? undefined : true} role="group" aria-roledescription={t('home.hero.slide')} aria-label={s.position}>
          {/* Each photo keeps its own shape and focal point (frame), so nothing important is cropped or stretched. */}
          <div className={`${styles.slideMedia} ${s.frame}`}>
            <ThemeImage src={s.image} alt={s.alt} ratio={s.ratio} sizes="(min-width: 900px) 70vw, 100vw" className={styles.slideImg} />
            <div className={styles.slideShade} />
          </div>
          <div className={styles.slideContent}>
            <div className={styles.container}>
              <div className={styles.slideCopy}>
                <span className={styles.slideTag}>{s.tag}</span>
                {i === 0 ? <h1 className={styles.slideTitle}>{s.title}</h1> : <h2 className={styles.slideTitle}>{s.title}</h2>}
                <p className={styles.slideLead}>{s.lead}</p>
                <div className={styles.actions}>
                  <Link href={s.shop.href} className={`${styles.btn} ${styles.btnOrange}`}>
                    <Icon name="cart" className={styles.btnIcon} />
                    <span>{s.shop.label}</span>
                  </Link>
                  <Link href={s.more.href} className={`${styles.btn} ${styles.btnLight}`}>
                    <span>{s.more.label}</span>
                    <Icon name={s.more.icon} className={styles.btnIcon} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
      <div className={styles.heroControls}>
        <div className={`${styles.container} ${styles.heroControlsInner}`}>
          <div className={styles.dots}>
            {slides.map((s, i) => (
              <button key={s.image} type="button" className={styles.dot} aria-current={i === shown ? true : undefined} onClick={() => go(i)}>
                <span className={i === shown ? styles.dotMarkActive : styles.dotMark} />
                <span className={styles.hidden}>{s.goTo}</span>
              </button>
            ))}
          </div>
          <div className={styles.arrows}>
            <button type="button" className={styles.arrowButton} onClick={() => go(shown - 1)}>
              <Icon name="arrow" className={`${styles.btnIcon} ${styles.flip}`} />
              <span className={styles.hidden}>{t('home.hero.previous')}</span>
            </button>
            <button type="button" className={styles.arrowButton} onClick={() => go(shown + 1)}>
              <Icon name="arrow" className={styles.btnIcon} />
              <span className={styles.hidden}>{t('home.hero.next')}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
