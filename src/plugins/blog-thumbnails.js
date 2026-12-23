// Converts every image in blog/thumbnails to WebP. Output goes to .thumbnails,
// which docusaurus.config.js lists as a static directory. The original PNGs
// stay in use for social media previews (`image` in the front matter).

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

async function modifiedAt(file) {
    try {
        return (await fs.stat(file)).mtimeMs;
    } catch {
        return 0; // Not generated yet
    }
}

export default function blogThumbnailsPlugin({siteDir}) {
    const sourceDir = path.join(siteDir, 'blog/thumbnails');
    const targetDir = path.join(siteDir, '.thumbnails/thumbnails');

    return {
        name: 'blog-thumbnails',

        getPathsToWatch() {
            return [`${siteDir}/blog/thumbnails/*`];
        },

        async loadContent() {
            await fs.mkdir(targetDir, {recursive: true});

            const filenames = (await fs.readdir(sourceDir))
                .filter((filename) => /\.(png|jpe?g|webp)$/i.test(filename));

            await Promise.all(filenames.map(async (filename) => {
                const source = path.join(sourceDir, filename);
                const target = path.join(targetDir, `${path.parse(filename).name}.webp`);

                if (await modifiedAt(target) < await modifiedAt(source)) {
                    await sharp(source).webp({quality: 82}).toFile(target);
                }
            }));
        },
    };
}
