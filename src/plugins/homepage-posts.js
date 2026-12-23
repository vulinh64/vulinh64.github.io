// Feeds the homepage from blog front matter. No post appears twice:
// - latest:   the newest post
// - recent:   the posts right after it
// - featured: `featured: true` posts not already shown above, newest first
//
// Thumbnails shown on the homepage are converted to WebP into THUMBNAIL_ROOT,
// which docusaurus.config.js lists as a static directory. The original PNGs
// stay in use for social media previews (`image` in the front matter).

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const RECENT_POSTS = 6;
const THUMBNAIL_SOURCE = 'blog/thumbnails';
const THUMBNAIL_ROOT = '.thumbnails';
const THUMBNAIL_URL = '/thumbnails';
const NO_THUMBNAIL = '/img/no-thumbnail.png';

async function modifiedAt(file) {
    try {
        return (await fs.stat(file)).mtimeMs;
    } catch {
        return null; // File not found
    }
}

async function toWebp(siteDir, filename) {
    if (!filename) return NO_THUMBNAIL;

    const source = path.join(siteDir, THUMBNAIL_SOURCE, filename);
    const sourceTime = await modifiedAt(source);

    if (sourceTime === null) {
        console.warn(`[homepage-posts] Thumbnail not found: ${source}`);
        return NO_THUMBNAIL;
    }

    const webpName = `${path.parse(filename).name}.webp`;
    const target = path.join(siteDir, THUMBNAIL_ROOT, THUMBNAIL_URL, webpName);
    const targetTime = await modifiedAt(target);

    if (targetTime === null || targetTime < sourceTime) {
        await fs.mkdir(path.dirname(target), {recursive: true});
        await sharp(source).webp({quality: 82}).toFile(target);
    }

    return `${THUMBNAIL_URL}/${webpName}`;
}

async function toHomepagePost(siteDir, {metadata}) {
    const {title, description, permalink, date, tags, frontMatter} = metadata;

    return {
        title,
        description,
        permalink,
        date: new Date(date).toISOString(),
        tags: tags.map(({label, permalink}) => ({label, permalink})),
        thumbnail: await toWebp(siteDir, frontMatter.thumbnail),
    };
}

export default function homepagePostsPlugin({siteDir}) {
    return {
        name: 'homepage-posts',

        getPathsToWatch() {
            return [`${siteDir}/${THUMBNAIL_SOURCE}/*`];
        },

        async allContentLoaded({allContent, actions}) {
            const {blogPosts} = allContent['docusaurus-plugin-content-blog'].default;

            // Already sorted by the blog plugin, newest first
            const listed = blogPosts.filter(({metadata}) => !metadata.unlisted);
            const convert = (posts) =>
                Promise.all(posts.map((post) => toHomepagePost(siteDir, post)));

            const [latest, ...recent] = await convert(listed.slice(0, RECENT_POSTS + 1));
            const featured = await convert(
                listed
                    .slice(RECENT_POSTS + 1)
                    .filter(({metadata}) => metadata.frontMatter.featured === true)
            );

            actions.setGlobalData({latest: latest ?? null, recent, featured});
        },
    };
}
