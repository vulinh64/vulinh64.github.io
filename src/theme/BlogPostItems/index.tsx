import React, {type ReactNode} from 'react';
import type {Props} from '@theme/BlogPostItems';
import PostCard from "../../components/PostCard";
import {getThumbnailSrc} from "../../components/commons/thumbnails";
import styles from './styles.module.css';

// Used by the blog list, tag and author pages
export default function BlogPostItems({items}: Readonly<Props>): ReactNode {
    return (
        <div className={styles.grid}>
            {items.map(({content: {metadata}}) => (
                <PostCard
                    key={metadata.permalink}
                    headingAs="h2"
                    post={{
                        title: metadata.title,
                        description: metadata.description,
                        permalink: metadata.permalink,
                        date: metadata.date,
                        tags: metadata.tags,
                        thumbnail: getThumbnailSrc(metadata.frontMatter.thumbnail as string | undefined),
                        readingTime: metadata.readingTime,
                    }}
                />
            ))}
        </div>
    );
}
