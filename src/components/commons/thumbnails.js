/** Shown for posts without a thumbnail, or with a broken one. */
export const NO_THUMBNAIL = "/img/no-thumbnail.png";

/**
 * URL of the picture to show for a blog post, given `image` from its front matter.
 * Images in blog/thumbnails have a WebP version, made by src/plugins/blog-thumbnails.js.
 *
 * Plain JS because the plugins, which run in Node, import it too.
 *
 * @param {string} [image]
 * @returns {string}
 */
export function getThumbnailSrc(image) {
    const name = image?.match(/^\.?\/thumbnails\/(.+)\.[^.]+$/)?.[1];

    if (name) {
        return `/thumbnails/${name}.webp`;
    }

    // Already a URL
    return image && /^(https?:\/)?\//.test(image) ? image : NO_THUMBNAIL;
}
