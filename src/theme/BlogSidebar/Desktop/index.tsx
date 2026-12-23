import React, {memo, type ReactNode} from 'react';
import clsx from 'clsx';
import {BlogSidebarItemList, useVisibleBlogSidebarItems} from '@docusaurus/plugin-content-blog/client';
import BlogSidebarContent from '@theme/BlogSidebar/Content';
import type {Props as ContentProps} from '@theme/BlogSidebar/Content';
import type {Props} from '@theme/BlogSidebar/Desktop';
import PanelToggle from '../../../components/PanelToggle';
import useHideable from '../../../components/PanelToggle/useHideable';
import styles from './styles.module.css';

const PANEL_ID = 'recent-posts';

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
    const [hidden, toggle] = useHideable('recent-posts');

    return (
        <aside className={clsx('col col--3', styles.aside)}>
            <div className={styles.sticky}>
                <PanelToggle
                    subject="recent posts"
                    panelId={PANEL_ID}
                    hidden={hidden}
                    onToggle={toggle}
                    side="left"
                    className={styles.toggle}
                />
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
