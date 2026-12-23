import React, {ReactElement, ReactNode} from "react";
import styles from "./styles.module.css";

interface SlotProps {
    children: ReactNode;
}

const Question = ({children}: SlotProps) => <>{children}</>;

const Answer = ({children}: SlotProps) => <>{children}</>;

interface QuestionAnswerBoxProps {
    children: ReactNode; // One Question and one Answer, in either order
}

/** A collapsible question. Consecutive ones join into a single list. */
const QuestionAnswerBox = ({children}: QuestionAnswerBoxProps) => {
    const slots = React.Children.toArray(children) as ReactElement[];

    return (
        <details className={styles.item}>
            <summary className={styles.question}>
                <span>{slots.find((slot) => slot.type === Question)}</span>
            </summary>
            <div className={styles.answer}>
                {slots.find((slot) => slot.type === Answer)}
            </div>
        </details>
    );
};

export {QuestionAnswerBox, Question, Answer};
