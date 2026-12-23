import {JSX} from "react";
import clsx from "clsx";
import styles from "./styles.module.css";

interface PanelToggleProps {
    /** What the panel holds, e.g. "recent posts" */
    subject: string;
    panelId: string;
    hidden: boolean;
    onToggle: () => void;
    /** The side the panel leaves through */
    side: "left" | "top";
    className?: string;
}

export default function PanelToggle(
    {subject, panelId, hidden, onToggle, side, className}: PanelToggleProps
): JSX.Element {
    const label = `${hidden ? "Show" : "Hide"} ${subject}`;

    return (
        <button
            type="button"
            className={clsx(styles.toggle, className)}
            onClick={onToggle}
            title={label}
            aria-label={label}
            aria-expanded={!hidden}
            aria-controls={panelId}
        >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="3"/>
                {side === "left"
                    ? <line x1="9.5" y1="4" x2="9.5" y2="20"/>
                    : <line x1="3" y1="9.5" x2="21" y2="9.5"/>}
            </svg>
        </button>
    );
}
