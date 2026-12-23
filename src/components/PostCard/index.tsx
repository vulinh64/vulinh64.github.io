import {JSX} from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import Heading from "@theme/Heading";
import {HomepagePost} from "../commons/utils";
import styles from "./styles.module.css";

const dateFormat = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
});

interface PostCardProps {
    post: HomepagePost;
    variant?: "lead" | "normal" | "small";
}

export default function PostCard({post, variant = "normal"}: PostCardProps): JSX.Element {
    const {title, description, permalink, date, tags, thumbnail} = post;
    const isLead = variant === "lead";

    return (
        <article className={clsx(styles.card, styles[variant])}>
            {/* Decorative: the title right below says the same thing */}
            <img
                src={thumbnail}
                alt=""
                width={960}
                height={270}
                loading={isLead ? "eager" : "lazy"}
                fetchPriority={isLead ? "high" : undefined}
                className={styles.artwork}
            />
            <div className={styles.body}>
                <Heading as={isLead ? "h2" : "h3"} className={styles.heading}>
                    <Link to={permalink} className={styles.link}>{title}</Link>
                </Heading>
                <p className={styles.description}>{description}</p>
                {variant !== "small" && (
                    <div className={styles.meta}>
                        <time dateTime={date}>{dateFormat.format(new Date(date))}</time>
                        <ul className={styles.tags} aria-label="Tags">
                            {tags.map((tag) => (
                                <li key={tag.permalink}>
                                    <Link to={tag.permalink}>{tag.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </article>
    );
}
