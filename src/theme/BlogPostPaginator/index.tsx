import React, {type ReactNode, useEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import {useLocation} from '@docusaurus/router';
import {useHideableNavbar} from '@docusaurus/theme-common/internal';
import BlogPostPaginator from '@theme-original/BlogPostPaginator';
import type {Props} from '@theme/BlogPostPaginator';

import styles from './styles.module.css';

/**
 * Floats at the bottom of the screen, and hides and shows together with the navbar
 * (navbar.hideOnScroll), but starts hidden: it first appears when the reader scrolls
 * back up after scrolling down. At the end of the article it rests in its normal place and
 * stays visible, otherwise scrolling down to it would hide it.
 */
function FloatingPaginator(props: Props): ReactNode {
    const {isNavbarVisible} = useHideableNavbar(true);
    const [hasScrolledDown, setHasScrolledDown] = useState(false);
    const endRef = useRef<HTMLDivElement>(null);
    const [isResting, setIsResting] = useState(false);

    useEffect(() => {
        // The navbar only hides when the reader scrolls down
        if (!isNavbarVisible) {
            setHasScrolledDown(true);
        }
    }, [isNavbarVisible]);

    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            const {isIntersecting, boundingClientRect} = entries[entries.length - 1];
            setIsResting(isIntersecting || boundingClientRect.top < 0);
        });

        observer.observe(endRef.current!);

        return () => observer.disconnect();
    }, []);

    const isShown = isResting || (hasScrolledDown && isNavbarVisible);

    return (
        <>
            <div className={clsx(styles.floating, !isShown && styles.hidden)}>
                <BlogPostPaginator {...props}/>
            </div>
            <div ref={endRef} className={styles.end} aria-hidden="true"/>
        </>
    );
}

export default function BlogPostPaginatorWrapper(props: Props): ReactNode {
    const {pathname} = useLocation();

    // The key makes every post start hidden, also when coming from another post
    return <FloatingPaginator key={pathname} {...props}/>;
}
