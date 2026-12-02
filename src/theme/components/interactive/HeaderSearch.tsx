'use client'

import { useRef, useState } from 'react'
import { useStorefront } from '@dripfunnel/storefront-core/theme'
import { Icon } from '../catalog'
import { MenuSearch } from './MenuSearch'
import styles from '../../styles/site.module.css'

/** The header's search on wide screens: the magnifier opens a search bar that slides down under the header; Escape closes it. */
export const HeaderSearch = () => {
  const { t } = useStorefront()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return (
    <div
      className={styles.searchWrap}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        setOpen(false)
        toggle.current?.focus()
      }}
    >
      <button ref={toggle} type="button" className={open ? `${styles.iconButton} ${styles.iconButtonOn}` : styles.iconButton} aria-expanded={open} aria-controls="header-search" onClick={() => setOpen(!open)}>
        <Icon name="search" className={styles.icon} />
        <span className={styles.hidden}>{t('site.nav.search')}</span>
      </button>
      {open ? (
        <div id="header-search" className={styles.searchPanel}>
          <div className={styles.searchPanelInner}>
            <MenuSearch className={styles.searchPanelField} />
            <button type="button" className={styles.searchClose} onClick={() => setOpen(false)}>
              <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              <span className={styles.hidden}>{t('site.nav.closeSearch')}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
