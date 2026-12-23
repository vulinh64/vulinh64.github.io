export function getThumbnailSrc(filename?: string): string | null {
    if (!filename) return null;

    try {
        return require(`@site/blog/thumbnails/${filename}`).default as string;
    } catch {
        return null; // File not found -> no thumbnail
    }
}

/** A blog post as provided by src/plugins/homepage-posts.js */
export interface HomepagePost {
    title: string;
    description: string;
    permalink: string;
    date: string;
    tags: { label: string; permalink: string }[];
    thumbnail: string;
}
