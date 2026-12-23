import React, {type ReactNode} from 'react';
import BlogTagsPostsPage from '@theme-original/BlogTagsPostsPage';
import type {Props} from '@theme/BlogTagsPostsPage';

// Post cards need the full width, so hide the "Recent Posts" sidebar
export default function BlogTagsPostsPageWrapper(props: Props): ReactNode {
    return <BlogTagsPostsPage {...props} sidebar={undefined}/>;
}
