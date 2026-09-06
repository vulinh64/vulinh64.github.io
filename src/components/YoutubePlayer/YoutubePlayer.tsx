import React, {useEffect, useState} from 'react';
import ReactPlayer from 'react-player';
import styles from './styles.module.css';
import clsx from "clsx";
import Link from "@docusaurus/Link";

// Add this to the beginning of MD file (below front matter) if you want to use this component:
// import YoutubePlayer from '@site/src/components/YoutubePlayer/YoutubePlayer';
// Then add this line to the MD file wherever you want to show the youtube video:
// <YoutubePlayer videoId="[[youtube-video-id]]">
// Subtitles go here
// </YoutubePlayer>

interface YoutubePlayerProps {
    videoId: string;
    children?: React.ReactNode;   // ← add this
}

const YoutubePlayer: React.FC<YoutubePlayerProps> = ({videoId, children}) => {
    const [isUnavailable, setIsUnavailable] = useState(false);
    const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;

    useEffect(() => {
        setIsUnavailable(false);

        const isYoutubeApiLoadError = (reason: unknown): boolean =>
            reason instanceof Event &&
            reason.target instanceof HTMLScriptElement &&
            reason.target.src === 'https://www.youtube.com/iframe_api';

        const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
            if (isYoutubeApiLoadError(event.reason)) {
                event.preventDefault();
                event.stopImmediatePropagation();
                setIsUnavailable(true);
            }
        };

        // Script failures are dispatched before the library's rejected promise.
        // Capture this exact external-script failure so the development overlay
        // does not treat a corporate-network block as an application crash.
        const handleScriptError = (event: ErrorEvent) => {
            if (isYoutubeApiLoadError(event)) {
                event.preventDefault();
                event.stopImmediatePropagation();
                setIsUnavailable(true);
            }
        };

        window.addEventListener('error', handleScriptError, true);
        window.addEventListener('unhandledrejection', handleUnhandledRejection, true);
        return () => {
            window.removeEventListener('error', handleScriptError, true);
            window.removeEventListener('unhandledrejection', handleUnhandledRejection, true);
        };
    }, [videoId]);

    if (!videoId || typeof videoId !== 'string' || videoId.length !== 11) {
        return (
            <div className={clsx(styles.errorContainer, "margin-top--lg", "margin-bottom--lg")}>
                <p>⚠️ Error: Invalid YouTube Video ID</p>
                <p>Please provide a valid 11-character video ID.</p>
            </div>
        );
    }

    return (
        <div className="margin-top--lg margin-bottom--lg">
            {isUnavailable ? (
                <div className={styles.unavailableContainer} role="alert">
                    <span className={styles.errorCode}>404</span>
                    <h3>YouTube video unavailable</h3>
                    <p>This video could not be loaded. YouTube may be blocked by your network.</p>
                    <Link
                        to={youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Watch on YouTube
                    </Link>
                </div>
            ) : (
                <ReactPlayer
                    controls={true}
                    style={{
                        width: '100%',
                        height: 'auto',
                        aspectRatio: '16/9'
                    }}
                    src={youtubeUrl}
                    onError={() => setIsUnavailable(true)}
                />
            )}

            {children && (
                <Link
                    to={youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={clsx(
                        styles.subtitle,
                        "text--center",
                        "text--italic",
                        "noLinkDecoration" // optional class if you want to remove underline
                    )}
                >
                    {children}
                </Link>
            )}
        </div>
    );
};

export default YoutubePlayer;
