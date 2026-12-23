import {useCallback, useEffect, useState} from "react";

const HIDDEN = "hidden";

/**
 * Hidden state of a side panel, remembered across pages and visits.
 *
 * <html data-{name}="hidden"> drives the CSS. The headTags script in
 * docusaurus.config.js restores it before the first paint, so a hidden panel never
 * flashes. Add new names there too.
 */
export default function useHideable(name: string): [hidden: boolean, toggle: () => void] {
    const attribute = `data-${name}`;
    const [hidden, setHidden] = useState(false);

    useEffect(() => setHidden(document.documentElement.getAttribute(attribute) === HIDDEN), [attribute]);

    const toggle = useCallback(() => {
        const next = !hidden;

        if (next) {
            document.documentElement.setAttribute(attribute, HIDDEN);
        } else {
            document.documentElement.removeAttribute(attribute);
        }

        try {
            localStorage.setItem(name, next ? HIDDEN : "shown");
        } catch {
            // Storage blocked: the choice lasts until the page is reloaded
        }

        setHidden(next);
    }, [name, attribute, hidden]);

    return [hidden, toggle];
}
