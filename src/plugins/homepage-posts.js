// Feeds the homepage from blog front matter. No post appears twice:
// - latest:    the newest post
// - followUps: the posts right after it, shown beside it
// - recent:    the posts right after those
// - featured:  `featured: true` posts not already shown above, newest first

import {getThumbnailSrc} from '../components/commons/thumbnails.js';

const FOLLOW_UP_POSTS = 2;
const RECENT_POSTS = 6;
const NEWEST_POSTS = 1 + FOLLOW_UP_POSTS + RECENT_POSTS;

function toPostSummary({metadata}) {
    const {title, description, permalink, date, tags, readingTime, frontMatter} = metadata;

    return {
        title,
        description,
        permalink,
        date: new Date(date).toISOString(),
        tags: tags.map(({label, permalink}) => ({label, permalink})),
        thumbnail: getThumbnailSrc(frontMatter.image),
        readingTime,
    };
}

export default function homepagePostsPlugin() {
    return {
        name: 'homepage-posts',

        async allContentLoaded({allContent, actions}) {
            const {blogPosts} = allContent['docusaurus-plugin-content-blog'].default;

            // Already sorted by the blog plugin, newest first
            const listed = blogPosts.filter(({metadata}) => !metadata.unlisted);
            const [latest, ...others] = listed.slice(0, NEWEST_POSTS).map(toPostSummary);
            const followUps = others.slice(0, FOLLOW_UP_POSTS);
            const recent = others.slice(FOLLOW_UP_POSTS);
            const featured = listed
                .slice(NEWEST_POSTS)
                .filter(({metadata}) => metadata.frontMatter.featured === true)
                .map(toPostSummary);

            actions.setGlobalData({latest: latest ?? null, followUps, recent, featured});
        },
    };
}
