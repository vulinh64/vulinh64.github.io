// A post's thumbnail is the `image` in its front matter, which Docusaurus also uses for
// social media previews and structured data:
//   image: ./thumbnails/2026-01-06-java-is-not-dead.png
//
// - parseFrontMatter checks that image. A post without one gets the image in
//   blog/thumbnails that has the same name as the post, if there is one.
// - The plugin publishes every thumbnail twice: the original for those previews, and
//   a WebP version for the site itself. Output goes to .thumbnails, which
//   docusaurus.config.js lists as a static directory.
//
// A missing or unreadable image only gives a warning, and is replaced by NO_THUMBNAIL.

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {NO_THUMBNAIL} from '../components/commons/thumbnails.js';

const IMAGE_FILE = /\.(png|jpe?g|webp)$/i;

async function listImages(directory) {
    try {
        return (await fs.readdir(directory)).filter((filename) => IMAGE_FILE.test(filename));
    } catch (error) {
        if (error.code === 'ENOENT') {
            return []; // No such directory
        }
        throw error;
    }
}

async function modifiedAt(file) {
    try {
        return (await fs.stat(file)).mtimeMs;
    } catch {
        return 0; // No such file
    }
}

const warnings = new Set();

function warnOnce(message) {
    if (!warnings.has(message)) {
        warnings.add(message);
        console.warn(`[WARNING] ${message}`);
    }
}

function withImage(result, image) {
    return {...result, frontMatter: {...result.frontMatter, image}};
}

/** For `markdown.parseFrontMatter` in docusaurus.config.js. */
export async function parseFrontMatter(params) {
    const result = await params.defaultParseFrontMatter(params);
    const {image} = result.frontMatter;
    const {dir, name} = path.parse(params.filePath);

    if (image) {
        // Docusaurus stops the build on a relative path to a missing file
        if (/^\.\.?\//.test(image) && !await modifiedAt(path.join(dir, image))) {
            warnOnce(`${params.filePath}: image not found: ${image}`);
            return withImage(result, NO_THUMBNAIL);
        }
        // See the plugin below: thumbnails are published under this URL
        return withImage(result, image.replace(/^\.\/thumbnails\//, '/thumbnails/'));
    }

    const thumbnail = (await listImages(path.join(dir, 'thumbnails')))
        .find((filename) => path.parse(filename).name === name);

    // A URL, not a relative path: those are resolved while compiling the post, which a
    // cached build skips when only the thumbnail is new
    return thumbnail ? withImage(result, `/thumbnails/${thumbnail}`) : result;
}

export default function blogThumbnailsPlugin({siteDir}) {
    const sourceDir = path.join(siteDir, 'blog/thumbnails');
    const targetDir = path.join(siteDir, '.thumbnails/thumbnails');
    const placeholder = path.join(siteDir, 'static', NO_THUMBNAIL);

    async function publish(source, webp, original) {
        if (await modifiedAt(webp) < await modifiedAt(source)) {
            await sharp(source).webp({quality: 82}).toFile(webp);
        }
        if (original !== webp) {
            await fs.copyFile(source, original);
        }
    }

    return {
        name: 'blog-thumbnails',

        getPathsToWatch() {
            return [`${siteDir}/blog/thumbnails/*`];
        },

        async loadContent() {
            await fs.mkdir(targetDir, {recursive: true});

            const filenames = await listImages(sourceDir);
            const published = new Set();

            await Promise.all(filenames.map(async (filename) => {
                const source = path.join(sourceDir, filename);
                const webpFilename = `${path.parse(filename).name}.webp`;
                const webp = path.join(targetDir, webpFilename);

                published.add(filename).add(webpFilename);

                const original = path.join(targetDir, filename);

                try {
                    await publish(source, webp, original);
                } catch (error) {
                    warnOnce(`${source}: unreadable image: ${error.message}`);
                    await fs.rm(webp, {force: true});
                    await publish(placeholder, webp, original);
                    await fs.utimes(webp, 0, 0); // Try the real image again next time
                }
            }));

            // Leftovers of renamed or deleted thumbnails would be published too
            await Promise.all((await listImages(targetDir))
                .filter((filename) => !published.has(filename))
                .map((filename) => fs.rm(path.join(targetDir, filename))));
        },
    };
}
