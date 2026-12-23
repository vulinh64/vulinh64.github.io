import {JSX} from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import Heading from "@theme/Heading";
import {PostSummary} from "../commons/utils";
import styles from "./styles.module.css";

const dateFormat = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
});

interface PostCardProps {
    post: PostSummary;
    variant?: "lead" | "normal" | "small";
    headingAs?: "h2" | "h3";
}

export default function PostCard({post, variant = "normal", headingAs = "h3"}: PostCardProps): JSX.Element {
    const {title, description, permalink, date, tags, thumbnail, readingTime} = post;
    const isLead = variant === "lead";
    const isSmall = variant === "small";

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
            <div className={styles.header}>
                {!isSmall && (
                    <p className={styles.meta}>
                        <time dateTime={date}>{dateFormat.format(new Date(date))}</time>
                        {readingTime !== undefined && ` · ${Math.ceil(readingTime)} min read`}
                    </p>
                )}
                <Heading as={headingAs} className={styles.heading}>
                    <Link to={permalink} className={styles.link}>{title}</Link>
                </Heading>
            </div>
            <p className={styles.description}>{description}</p>
            {!isSmall && tags.length > 0 && (
                <ul className={styles.tags} aria-label="Tags">
                    {tags.map((tag) => (
                        <li key={tag.permalink}>
                            <Link to={tag.permalink} className={styles.tag}>{tag.label}</Link>
                        </li>
                    ))}
                </ul>
            )}
        </article>
    );
}
