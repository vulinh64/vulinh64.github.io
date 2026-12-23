import React, {type ReactNode} from 'react';
import clsx from 'clsx';
import {HtmlClassNameProvider, PageMetadata, ThemeClassNames} from '@docusaurus/theme-common';
import BlogLayout from '@theme/BlogLayout';
import BlogListPaginator from '@theme/BlogListPaginator';
import BlogListPageStructuredData from '@theme/BlogListPage/StructuredData';
import BlogPostItems from '@theme/BlogPostItems';
import Heading from '@theme/Heading';
import SearchMetadata from '@theme/SearchMetadata';
import type {Props} from '@theme/BlogListPage';

// Differs from the original: page heading added, "Recent Posts" sidebar removed
export default function BlogListPage(props: Props): ReactNode {
    const {metadata, items} = props;
    const {blogTitle, blogDescription, page, totalPages} = metadata;

    return (
        <HtmlClassNameProvider
            className={clsx(ThemeClassNames.wrapper.blogPages, ThemeClassNames.page.blogListPage)}>
            <PageMetadata title={blogTitle} description={blogDescription}/>
            <SearchMetadata tag="blog_posts_list"/>
            <BlogListPageStructuredData {...props}/>
            <BlogLayout>
                <header className="margin-bottom--lg">
                    <Heading as="h1" className="margin-bottom--none">All posts</Heading>
                    {totalPages > 1 && <p className="margin-bottom--none">Page {page} of {totalPages}</p>}
                </header>
                <BlogPostItems items={items}/>
                <BlogListPaginator metadata={metadata}/>
            </BlogLayout>
        </HtmlClassNameProvider>
    );
}
