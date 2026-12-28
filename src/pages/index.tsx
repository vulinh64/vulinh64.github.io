import {JSX} from "react";
import {DocusaurusContext} from "@docusaurus/types";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import {usePluginData} from "@docusaurus/useGlobalData";
import Heading from "@theme/Heading";
import Layout from "@theme/Layout";
import PostCard from "../components/PostCard";
import type {Tool} from "../components/ToolCard";
import {PostSummary} from "../components/commons/utils";
import styles from "./index.module.css";

interface HomepagePosts {
    latest: PostSummary | null;
    followUps: PostSummary[];
    recent: PostSummary[];
    featured: PostSummary[];
}

const TOOLS: Tool[] = [
    {
        name: "Spring cron generator",
        description: "Build a Spring or Quartz cron expression without memorizing the syntax.",
        sample: "0 0 9 * * MON-FRI",
        to: "/spring-cron-generator",
    },
    {
        name: "Tính thuế TNCN",
        description: "Tính lương thực nhận từ lương gross, theo quy định trước và từ năm 2026.",
        sample: "Gross → Net",
        to: "/tax-calculator",
        lang: "vi",
    },
];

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
                    <Link href="https://story.vulinhjava.io.vn">The Stories I Wrote</Link>
                </p>
                <section className={styles.toolbox} aria-label="Tools">
                    <Heading as="h2" className={styles.toolboxHeading}>Tools</Heading>
                    <div className={styles.toolList}>
                        {TOOLS.map((tool) => (
                            <Link key={tool.to} to={tool.to} className={styles.toolChip} lang={tool.lang}>
                                <span aria-hidden="true">🔨🪛</span> {tool.name}
                            </Link>
                        ))}
                    </div>
                </section>
            </div>
        </header>
    );
}

export default function Home(): JSX.Element {
    const {siteConfig}: DocusaurusContext = useDocusaurusContext();
    const {latest, followUps, recent, featured} = usePluginData("homepage-posts") as HomepagePosts;

    return (
        <Layout title={`Hello from ${siteConfig.title}`} description={siteConfig.tagline}>
            <main className={styles.page}>
                <Intro/>

                {latest && (
                    <section className={styles.section}>
                        <Heading as="h2" className={styles.sectionHeading}>Latest posts</Heading>
                        <div className={styles.latest}>
                            <PostCard post={latest} variant="lead"/>
                            {followUps.length > 0 && (
                                <div className={styles.followUps}>
                                    {followUps.map((post) => (
                                        <PostCard key={post.permalink} post={post} variant="compact"/>
                                    ))}
                                </div>
                            )}
                        </div>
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
