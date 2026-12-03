import type { ReactNode } from 'react'
import { ConsentBanner, ConsentSettingsButton, Link, PoweredBy, PreviewBanner, ThemeImage, useCart, useCollections, useLocation, useStorefront, useWishlist } from '@dripfunnel/storefront-core/theme'
import { Announcement } from './Announcement'
import { Icon, useSports } from './catalog'
import { HeaderSearch } from './interactive/HeaderSearch'
import { MenuSearch } from './interactive/MenuSearch'
import { NavDrop } from './interactive/NavDrop'
import { SiteMenu } from './interactive/SiteMenu'
import { useContact } from './site'
import styles from '../styles/site.module.css'

const same = (a: string, b: string) => a.replace(/\/+$/, '') === b.replace(/\/+$/, '')

/**
 * Which page the address shows, so a new page starts afresh (and fades in) while the same one stays put. A product's
 * version address (`/products/{slug}/{version}/`, written when a colour or size is picked) is still that product's
 * page: keying on the whole path would remount it and drop what the shopper chose on it, such as a racquet's grip
 * and stringing.
 */
const pageKey = (path: string) => {
  const product = /^\/products\/[^/]+/.exec(path)
  return product ? product[0] : path
}

export const Layout = ({ children }: { children: ReactNode }) => {
  const { store, t, mode, poweredBy } = useStorefront()
  const contact = useContact()
  const sports = useSports()
  const { path } = useLocation()
  const { count } = useCart()
  const { count: wished } = useWishlist()
  const { collections } = useCollections({ first: 12 })
  const sportsLink = { href: '/shop-by-sport/', label: t('site.nav.shop') }
  const links = [
    { href: '/', label: t('site.nav.home') },
    { href: '/collections/all/', label: t('site.nav.all') },
    sportsLink,
    { href: '/brands/', label: t('site.nav.brands') },
    { href: '/team-orders/', label: t('site.nav.team') },
    { href: '/about/', label: t('site.nav.about') },
    { href: '/contact/', label: t('site.nav.contact') },
  ]
  const quick = links.filter((l) => l.href !== '/')
  const help = [
    { href: '/collections/all/', label: t('site.footer.allProducts') },
    { href: '/account/', label: t('common.tools.account') },
    { href: '/account/orders/', label: t('site.footer.orders') },
    { href: '/cart/', label: t('common.tools.cart') },
    { href: '/policies/terms/', label: t('pages.policy.terms') },
    { href: '/policies/privacy/', label: t('pages.policy.privacy') },
    { href: '/policies/shipping/', label: t('pages.policy.shipping') },
    { href: '/policies/legal/', label: t('pages.policy.legal') },
    { href: '/policies/returns/', label: t('pages.policy.returns') },
  ]
  const mail = contact.mail(t('site.mail.subject', { store: store.name }), '')
  return (
    <div className={styles.shell} id="top">
      {mode === 'live' ? null : <PreviewBanner t={t} className={styles.preview} />}
      <Announcement className={styles.announce} markClassName={styles.announceMark} />
      <div className={styles.topbar}>
        <div className={`${styles.container} ${styles.topInner}`}>
          <div className={styles.topLinks}>
            {contact.call ? (
              <Link href={contact.call} className={styles.topLink}>
                <Icon name="phone" className={styles.topIcon} />
                <span>{contact.phone}</span>
              </Link>
            ) : null}
            {mail ? (
              <Link href={mail} className={`${styles.topLink} ${styles.topHideSm}`}>
                <Icon name="mail" className={styles.topIcon} />
                <span>{contact.email}</span>
              </Link>
            ) : null}
            {contact.instagram ? (
              <Link href={contact.instagram} className={styles.topLink}>
                <Icon name="instagram" className={styles.topIcon} />
                <span className={styles.hidden}>{t('site.top.instagram')}</span>
              </Link>
            ) : null}
          </div>
          <p className={styles.topNote}>{t('site.top.note')}</p>
        </div>
      </div>
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <Link href="/" className={styles.brand}>
            <ThemeImage src="hitesh-crest.webp" alt={t('site.brand.logoAlt', { store: store.name })} ratio={520 / 648} sizes="64px" className={styles.logo} />
            <span className={styles.brandText} aria-hidden="true">
              <span className={styles.brandName}>{store.name}</span>
              <span className={styles.brandTag}>{t('site.brand.tag')}</span>
            </span>
          </Link>
          <SiteMenu label={t('site.nav.menu')} close={t('site.nav.close')}>
            <div className={styles.menuTop}>
              <MenuSearch className={styles.menuSearch} />
              <Link href="/account/wishlist/" className={same(path, '/account/wishlist/') ? `${styles.navLink} ${styles.navActive} ${styles.menuWish}` : `${styles.navLink} ${styles.menuWish}`}>
                <Icon name="heart" className={styles.icon} />
                <span>{t('common.tools.wishlist')}</span>
                {wished > 0 ? <span className={styles.menuCount}>{wished}</span> : null}
              </Link>
            </div>
            <nav className={styles.nav} aria-label={t('site.nav.label')}>
              {links.map((l) =>
                l === sportsLink ? (
                  <NavDrop key={l.href} href={l.href} label={t('site.nav.shop')} active={same(path, l.href)}>
                    <div className={styles.mega}>
                      <div>
                        <p className={styles.megaTitle}>{t('site.mega.sports')}</p>
                        <ul className={styles.megaSports}>
                          {sports.map((s) => (
                            <li key={s.id}>
                              <Link href={`/shop-by-sport/?sport=${s.id}`} className={styles.megaSport}>
                                <span className={styles.megaSportIcon}>
                                  <Icon name={s.id} className={styles.btnIcon} />
                                </span>
                                <span>{s.name}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                        <Link href="/shop-by-sport/" className={styles.megaMore}>
                          <span>{t('site.mega.browse')}</span>
                          <Icon name="arrow" className={styles.megaMoreIcon} />
                        </Link>
                      </div>
                      <div>
                        <p className={styles.megaTitle}>{t('site.mega.collections')}</p>
                        <ul className={styles.megaLinks}>
                          <li>
                            <Link href="/collections/all/" className={styles.megaLink}>
                              {t('site.mega.all')}
                            </Link>
                          </li>
                          {collections.map((c) => (
                            <li key={c.id}>
                              <Link href={c.href} className={styles.megaLink}>
                                {c.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <Link href="/team-orders/" className={styles.megaPromo}>
                        <ThemeImage src="team-kids.webp" alt={t('site.mega.teamAlt')} ratio={4 / 3} sizes="280px" className={styles.megaPromoImg} />
                        <span className={styles.megaPromoShade} />
                        <span className={styles.megaPromoCopy}>
                          <span className={styles.megaPromoEyebrow}>{t('site.mega.teamEyebrow')}</span>
                          <span className={styles.megaPromoTitle}>{t('site.mega.teamTitle')}</span>
                          <span className={styles.megaPromoBody}>{t('site.mega.teamBody')}</span>
                          <span className={styles.megaPromoCta}>
                            <span>{t('site.mega.teamCta')}</span>
                            <Icon name="arrow" className={styles.megaMoreIcon} />
                          </span>
                        </span>
                      </Link>
                    </div>
                  </NavDrop>
                ) : (
                  <Link key={l.href} href={l.href} className={same(path, l.href) ? `${styles.navLink} ${styles.navActive}` : styles.navLink}>
                    {l.label}
                  </Link>
                ),
              )}
            </nav>
          </SiteMenu>
          <div className={styles.headerActions}>
            <span className={styles.hideMobile}>
              <HeaderSearch />
            </span>
            <Link href="/account/" className={styles.iconButton}>
              <Icon name="user" className={styles.icon} />
              <span className={styles.hidden}>{t('common.tools.account')}</span>
            </Link>
            <Link href="/account/wishlist/" className={`${styles.iconButton} ${styles.hideMobile}`}>
              <Icon name="heart" className={styles.icon} />
              <span className={styles.hidden}>{wished > 0 ? t('common.tools.wishlistCount', { count: wished }) : t('common.tools.wishlist')}</span>
              {wished > 0 ? (
                <span key={wished} className={styles.toolCount} aria-hidden="true">
                  {wished}
                </span>
              ) : null}
            </Link>
            <Link href="/cart/" className={styles.iconButton}>
              <Icon name="cart" className={styles.icon} />
              <span className={styles.hidden}>{count > 0 ? t('common.tools.cartCount', { count }) : t('common.tools.cart')}</span>
              {count > 0 ? (
                <span key={count} className={styles.toolCount} aria-hidden="true">
                  {count}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
      </header>
      <main key={pageKey(path)} className={styles.main} id="main">
        {children}
      </main>
      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerGrid}>
            <div className={styles.footerBrand}>
              <span className={styles.footerLogoWrap}>
                <ThemeImage src="hitesh-crest.webp" alt={t('site.brand.logoAlt', { store: store.name })} ratio={520 / 648} sizes="112px" className={styles.footerLogo} />
              </span>
              <p className={styles.footerText}>{t('site.footer.about')}</p>
              <p className={styles.gst}>{t('site.footer.gst')}</p>
              <div className={styles.social}>
                {contact.instagram ? (
                  <Link href={contact.instagram} className={styles.socialLink}>
                    <Icon name="instagram" className={styles.btnIcon} />
                    <span className={styles.hidden}>{t('site.top.instagram')}</span>
                  </Link>
                ) : null}
                <Link href={t('site.links.google')} className={styles.socialLink}>
                  <Icon name="google" className={styles.btnIcon} />
                  <span className={styles.hidden}>{t('site.footer.google')}</span>
                </Link>
                {contact.hello ? (
                  <Link href={contact.hello} className={styles.socialLink}>
                    <Icon name="whatsapp" className={styles.btnIcon} />
                    <span className={styles.hidden}>{t('site.nav.whatsapp')}</span>
                  </Link>
                ) : null}
              </div>
            </div>
            <div className={styles.footerCols}>
              <div>
                <h2 className={styles.footerTitle}>{t('site.footer.quick')}</h2>
                <ul className={styles.footerLinks}>
                  {quick.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={styles.footerLink}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className={styles.footerTitle}>{t('site.footer.sports')}</h2>
                <ul className={styles.footerLinks}>
                  {sports.map((s) => (
                    <li key={s.id}>
                      <Link href={`/shop-by-sport/?sport=${s.id}`} className={styles.footerLink}>
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div>
              <h2 className={styles.footerTitle}>{t('site.footer.help')}</h2>
              <ul className={styles.footerLinks}>
                {help.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={styles.footerLink}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className={styles.footerTitle}>{t('site.footer.contact')}</h2>
              <Link href={t('site.links.map')} className={styles.footerContact}>
                <Icon name="pin" className={styles.footerIcon} />
                <span>{t('site.address')}</span>
              </Link>
              {contact.call ? (
                <Link href={contact.call} className={styles.footerContact}>
                  <Icon name="phone" className={styles.footerIcon} />
                  <span>{contact.phone}</span>
                </Link>
              ) : null}
              {mail ? (
                <Link href={mail} className={styles.footerContact}>
                  <Icon name="mail" className={styles.footerIcon} />
                  <span>{contact.email}</span>
                </Link>
              ) : null}
            </div>
          </div>
        </div>
        <div className={styles.bottomBar}>
          <div className={`${styles.container} ${styles.baseInner}`}>
            <p className={styles.copyright}>{t('site.footer.copyright', { store: store.name })}</p>
            <div className={styles.baseRight}>
              <ConsentSettingsButton t={t} className={styles.cookies} />
              <span className={styles.divider} aria-hidden="true" />
              <span className={styles.poweredGroup}>
                {poweredBy ? <PoweredBy brand={poweredBy} t={t} className={styles.powered} /> : <span className={styles.powered}>{t('common.poweredBy')}</span>}
                <Link href={t('common.poweredUrl')} className={styles.brandLink}>
                  <ThemeImage src="dripfunnel-white-logo.png" alt={t('common.poweredLogo')} ratio={2077 / 369} sizes="104px" className={styles.brandLogo} />
                </Link>
              </span>
            </div>
          </div>
        </div>
      </footer>
      <div className={styles.floatStack}>
        <Link href="#top" className={styles.floatTop}>
          <Icon name="up" className={styles.floatTopIcon} />
          <span className={styles.hidden}>{t('site.float.top')}</span>
        </Link>
        {contact.hello ? (
          <Link href={contact.hello} className={styles.floatWa}>
            <span className={styles.floatWaLabel} aria-hidden="true">
              {t('site.float.chat')}
            </span>
            <Icon name="whatsapp" className={styles.floatIcon} />
            <span className={styles.hidden}>{t('site.float.whatsapp')}</span>
          </Link>
        ) : null}
      </div>
      {contact.call ? (
        <Link href={contact.call} className={styles.floatCall}>
          <Icon name="phone" className={styles.floatIcon} />
          <span className={styles.hidden}>{t('site.float.call')}</span>
        </Link>
      ) : null}
      <ConsentBanner t={t} className={styles.consent} />
    </div>
  )
}
