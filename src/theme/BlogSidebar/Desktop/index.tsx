import React, {memo, type ReactNode, useEffect, useState} from 'react';
import clsx from 'clsx';
import {BlogSidebarItemList, useVisibleBlogSidebarItems} from '@docusaurus/plugin-content-blog/client';
import BlogSidebarContent from '@theme/BlogSidebar/Content';
import type {Props as ContentProps} from '@theme/BlogSidebar/Content';
import type {Props} from '@theme/BlogSidebar/Desktop';
import styles from './styles.module.css';

const PANEL_ID = 'recent-posts';

// <html data-recent-posts="hidden"> drives the CSS. A script in docusaurus.config.js
// (headTags) restores it before the first paint, so a hidden list never flashes.
const STORAGE_KEY = 'recent-posts';
const HIDDEN = 'hidden';

function setHiddenOnPage(hidden: boolean) {
    if (hidden) {
        document.documentElement.dataset.recentPosts = HIDDEN;
    } else {
        delete document.documentElement.dataset.recentPosts;
    }

    try {
        localStorage.setItem(STORAGE_KEY, hidden ? HIDDEN : 'shown');
    } catch {
        // Storage blocked: the choice lasts until the page is reloaded
    }
}

const ListComponent: ContentProps['ListComponent'] = ({items}) => (
    <BlogSidebarItemList
        items={items}
        ulClassName={clsx(styles.list, 'clean-list')}
        liClassName={styles.item}
        linkClassName={styles.link}
        linkActiveClassName={styles.linkActive}
    />
);

function BlogSidebarDesktop({sidebar}: Props): ReactNode {
    const items = useVisibleBlogSidebarItems(sidebar.items);
    const [hidden, setHidden] = useState(false);

    useEffect(() => setHidden(document.documentElement.dataset.recentPosts === HIDDEN), []);

    const toggle = () => {
        setHiddenOnPage(!hidden);
        setHidden(!hidden);
    };

    const label = hidden ? 'Show recent posts' : 'Hide recent posts';

    return (
        <aside className={clsx('col col--3', styles.aside)}>
            <div className={styles.sticky}>
                <button
                    type="button"
                    className={styles.toggle}
                    onClick={toggle}
                    title={label}
                    aria-label={label}
                    aria-expanded={!hidden}
                    aria-controls={PANEL_ID}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                         strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="4" width="18" height="16" rx="3"/>
                        <line x1="9.5" y1="4" x2="9.5" y2="20"/>
                    </svg>
                </button>
                <nav id={PANEL_ID} className={clsx(styles.panel, 'thin-scrollbar')} aria-label="Recent posts">
                    <div className={styles.title}>{sidebar.title}</div>
                    <BlogSidebarContent
                        items={items}
                        ListComponent={ListComponent}
                        yearGroupHeadingClassName={styles.year}
                    />
                </nav>
            </div>
        </aside>
    );
}

export default memo(BlogSidebarDesktop);
