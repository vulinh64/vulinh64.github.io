import {JSX} from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import styles from "./styles.module.css";

interface TagListProps {
    tags: readonly { label: string; permalink: string }[];
    className?: string;
}

export default function TagList({tags, className}: TagListProps): JSX.Element {
    return (
        <ul className={clsx(styles.tags, className)} aria-label="Tags">
            {tags.map(({label, permalink}) => (
                <li key={permalink}>
                    <Link to={permalink} className={styles.tag}>{label}</Link>
                </li>
            ))}
        </ul>
    );
}
