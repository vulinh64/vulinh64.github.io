import React, {type ReactNode} from 'react';
import BlogAuthorsPostsPage from '@theme-original/Blog/Pages/BlogAuthorsPostsPage';
import type {Props} from '@theme/Blog/Pages/BlogAuthorsPostsPage';

// Post cards need the full width, so hide the "Recent Posts" sidebar
export default function BlogAuthorsPostsPageWrapper(props: Props): ReactNode {
    return <BlogAuthorsPostsPage {...props} sidebar={undefined}/>;
}
