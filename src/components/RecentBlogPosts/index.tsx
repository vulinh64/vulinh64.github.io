import clsx from "clsx";
import Link from "@docusaurus/Link";
import Heading from "@theme/Heading";
import styles from "./styles.module.css";
import CustomBlogThumbnail from "../CustomBlogThumbnail"
import {HomepagePost} from "../commons/utils";

function BlogPostItem({title, date, permalink, thumbnail}: HomepagePost) {
    return (
        <Link to={permalink} className={clsx("text--no-decoration", styles.blogPostItem)}>
            <CustomBlogThumbnail filename={thumbnail} />

            <Heading as="h2" className={clsx(styles.blogPostTitle, "margin-top--md", "margin-bottom--md")}>
                {title}
            </Heading>

            <div className={clsx(styles.blogPostDate)}>
                <time dateTime={date}>{date.split("T")[0]}</time>
            </div>
        </Link>
    );
}

export default function RecentBlogPosts({posts}: {posts: HomepagePost[]}) {
    if (posts.length === 0) {
        return (
            <section className="container margin-vert--lg text--center">
                <Heading as="h1">🚧 No blog posts yet 🚧</Heading>
            </section>
        );
    }

    return (
        <section className="container margin-vert--lg">
            <Heading as="h1" className={clsx("margin-bottom--xl", "margin-top--lg", "text--center")}>
                Recent Blog Posts
            </Heading>
            <div className="row">
                {posts.map((post) => (
                    <div key={post.permalink} className={clsx("col", "col--6", "margin-bottom--lg")}>
                        <BlogPostItem {...post} />
                    </div>
                ))}
            </div>
            <div className="text--center margin-top--lg">
                <Link
                    to="/blog/page/2"
                    className="button button--outline button--primary button--lg"
                >
                    View All Posts (Next Page)
                </Link>
            </div>
        </section>
    );
}
