import {JSX} from "react";
import {DocusaurusContext} from "@docusaurus/types";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import {usePluginData} from "@docusaurus/useGlobalData";
import Heading from "@theme/Heading";
import Layout from "@theme/Layout";
import PostCard from "../components/PostCard";
import {PostSummary} from "../components/commons/utils";
import styles from "./index.module.css";

interface HomepagePosts {
    latest: PostSummary | null;
    recent: PostSummary[];
    featured: PostSummary[];
}

function Intro(): JSX.Element {
    const {siteConfig}: DocusaurusContext = useDocusaurusContext();

    return (
        <header className={styles.intro}>
            <img src="/img/icon.png" alt="" width={96} height={96} className={styles.cup}/>
            <div>
                <Heading as="h1" className={styles.name}>{siteConfig.title}</Heading>
                <p className={styles.tagline}>{siteConfig.tagline}</p>
                <p className={styles.profiles}>
                    <Link href="https://github.com/vulinh64">GitHub</Link>
                    <Link href="https://linkedin.com/in/vulinh64">LinkedIn</Link>
                </p>
            </div>
        </header>
    );
}

export default function Home(): JSX.Element {
    const {siteConfig}: DocusaurusContext = useDocusaurusContext();
    const {latest, recent, featured} = usePluginData("homepage-posts") as HomepagePosts;

    return (
        <Layout title={`Hello from ${siteConfig.title}`} description={siteConfig.tagline}>
            <main className={styles.page}>
                <Intro/>

                {latest && (
                    <section className={styles.section}>
                        <Heading as="h2" className={styles.sectionHeading}>Latest post</Heading>
                        <PostCard post={latest} variant="lead"/>
                    </section>
                )}

                {featured.length > 0 && (
                    <section className={styles.section}>
                        <Heading as="h2" className={styles.sectionHeading}>Featured posts</Heading>
                        <div className={styles.featured}>
                            {featured.map((post) => (
                                <PostCard key={post.permalink} post={post} variant="small"/>
                            ))}
                        </div>
                    </section>
                )}

                {recent.length > 0 && (
                    <section className={styles.section}>
                        <Heading as="h2" className={styles.sectionHeading}>Recent posts</Heading>
                        <div className={styles.recent}>
                            {recent.map((post) => <PostCard key={post.permalink} post={post}/>)}
                        </div>
                        <Link to="/blog" className="button button--outline button--primary button--lg">
                            View all posts
                        </Link>
                    </section>
                )}
            </main>
        </Layout>
    );
}
