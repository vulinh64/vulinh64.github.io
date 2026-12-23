import {JSX} from "react";
import Link from "@docusaurus/Link";
import Heading from "@theme/Heading";
import styles from "./styles.module.css";

export interface Tool {
    name: string;
    description: string;
    /** A short example of what the tool gives you */
    sample: string;
    to: string;
    /** Language of the texts, when not English */
    lang?: string;
}

export default function ToolCard({name, description, sample, to, lang}: Tool): JSX.Element {
    return (
        <Link to={to} className={styles.card} lang={lang}>
            <Heading as="h3" className={styles.name}>{name}</Heading>
            <p className={styles.description}>{description}</p>
            <code className={styles.sample}>{sample}</code>
        </Link>
    );
}
