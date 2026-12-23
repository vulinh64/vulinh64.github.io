// Feeds the homepage from blog front matter:
// - `featured: true` puts a post in the carousel (newest first)
// - the latest posts fill the "Recent Blog Posts" grid

const MAX_RECENT_POSTS = 10;

function toHomepagePost({metadata}) {
    const {title, description, permalink, date, frontMatter} = metadata;

    return {
        title,
        description,
        permalink,
        date: new Date(date).toISOString(),
        thumbnail: frontMatter.thumbnail,
    };
}

export default function homepagePostsPlugin() {
    return {
        name: 'homepage-posts',

        async allContentLoaded({allContent, actions}) {
            const {blogPosts} = allContent['docusaurus-plugin-content-blog'].default;

            // Already sorted by the blog plugin, newest first
            const listed = blogPosts.filter(({metadata}) => !metadata.unlisted);

            actions.setGlobalData({
                featured: listed
                    .filter(({metadata}) => metadata.frontMatter.featured === true)
                    .map(toHomepagePost),
                recent: listed.slice(0, MAX_RECENT_POSTS).map(toHomepagePost),
            });
        },
    };
}
