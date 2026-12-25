import {JSX, useEffect, useRef, useState} from "react";
import {NO_THUMBNAIL} from "../commons/thumbnails";

interface ThumbnailProps {
    src: string;
    className?: string;
    /** Loads the image early: for the main picture of a page */
    isPriority?: boolean;
}

/** A post's thumbnail; shows the "no thumbnail" picture if the image can't be loaded. */
export default function Thumbnail({src, className, isPriority = false}: ThumbnailProps): JSX.Element {
    const ref = useRef<HTMLImageElement>(null);
    const [brokenSrc, setBrokenSrc] = useState<string>();

    // The image may have failed before React attached onError
    useEffect(() => {
        const image = ref.current;
        if (image?.complete && image.naturalWidth === 0) {
            setBrokenSrc(src);
        }
    }, [src]);

    return (
        // Decorative: the post's title is always right next to it
        <img
            ref={ref}
            src={brokenSrc === src ? NO_THUMBNAIL : src}
            alt=""
            width={960}
            height={270}
            loading={isPriority ? "eager" : "lazy"}
            fetchPriority={isPriority ? "high" : undefined}
            onError={() => setBrokenSrc(src)}
            className={className}
        />
    );
}
