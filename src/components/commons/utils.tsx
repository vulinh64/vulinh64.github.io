/** What a post card shows. The homepage gets these from src/plugins/homepage-posts.js */
export interface PostSummary {
    title: string;
    description: string;
    permalink: string;
    date: string;
    tags: { label: string; permalink: string }[];
    thumbnail: string;
    readingTime?: number;
}
