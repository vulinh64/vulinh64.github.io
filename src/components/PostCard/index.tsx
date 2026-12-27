import {JSX} from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import Heading from "@theme/Heading";
import {PostSummary} from "../commons/utils";
import TagList from "../TagList";
import Thumbnail from "../Thumbnail";
import styles from "./styles.module.css";

const dateFormat = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
});

interface PostCardProps {
    post: PostSummary;
    variant?: "lead" | "normal" | "small" | "compact";
    headingAs?: "h2" | "h3";
}

export default function PostCard({post, variant = "normal", headingAs = "h3"}: PostCardProps): JSX.Element {
    const {title, description, permalink, date, tags, thumbnail, readingTime} = post;
    const isLead = variant === "lead";
    const isSmall = variant === "small";
    const isCompact = variant === "compact"; // Artwork, date and title only

    return (
        <article className={clsx(styles.card, styles[variant])}>
            <Thumbnail src={thumbnail} isPriority={isLead} className={styles.artwork}/>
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
            {!isCompact && <p className={styles.description}>{description}</p>}
            {!isSmall && !isCompact && tags.length > 0 && <TagList tags={tags} className={styles.footer}/>}
        </article>
    );
}
