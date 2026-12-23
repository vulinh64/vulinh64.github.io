import React, {type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {type MultiColumnFooter, useThemeConfig} from '@docusaurus/theme-common';
import styles from './styles.module.css';

const ISSUES_URL = 'https://github.com/vulinh64/vulinh64.github.io/issues';

/** Site footer. The link columns come from themeConfig.footer in docusaurus.config.js */
export default function Footer(): ReactNode {
    const {siteConfig: {title, tagline}} = useDocusaurusContext();
    const {links, copyright} = useThemeConfig().footer as MultiColumnFooter;

    return (
        <footer className={styles.footer}>
            <div className={styles.inner}>
                <div className={styles.brand}>
                    <Link to="/" className={styles.name}>
                        <img src="/img/icon.png" alt="" width={32} height={32} loading="lazy"/>
                        {title}
                    </Link>
                    <p className={styles.tagline}>{tagline}</p>
                </div>

                {links.map((column) => (
                    <nav key={column.title} aria-label={column.title ?? undefined}>
                        <p className={styles.columnTitle}>{column.title}</p>
                        <ul className={styles.links}>
                            {column.items.map(({label, to, href}) => (
                                <li key={label}>
                                    <Link {...(href ? {href} : {to})}>{label}</Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                ))}

                <div className={styles.bottom}>
                    <span>{copyright}</span>
                    <Link href={ISSUES_URL}>Found a mistake? Tell me</Link>
                </div>
            </div>
        </footer>
    );
}
