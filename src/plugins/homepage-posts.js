// Feeds the homepage from blog front matter. No post appears twice:
// - latest:   the newest post
// - recent:   the posts right after it
// - featured: `featured: true` posts not already shown above, newest first

import {getThumbnailSrc} from '../components/commons/thumbnails.js';

const RECENT_POSTS = 6;

function toPostSummary({metadata}) {
    const {title, description, permalink, date, tags, readingTime, frontMatter} = metadata;

    return {
        title,
        description,
        permalink,
        date: new Date(date).toISOString(),
        tags: tags.map(({label, permalink}) => ({label, permalink})),
        thumbnail: getThumbnailSrc(frontMatter.thumbnail),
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
            const [latest, ...recent] = listed.slice(0, RECENT_POSTS + 1).map(toPostSummary);
            const featured = listed
                .slice(RECENT_POSTS + 1)
                .filter(({metadata}) => metadata.frontMatter.featured === true)
                .map(toPostSummary);

            actions.setGlobalData({latest: latest ?? null, recent, featured});
        },
    };
}
