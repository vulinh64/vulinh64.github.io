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

        const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
            const reason = event.reason;

            if (
                reason instanceof Event &&
                reason.target instanceof HTMLScriptElement &&
                reason.target.src === 'https://www.youtube.com/iframe_api'
            ) {
                event.preventDefault();
                setIsUnavailable(true);
            }
        };

        window.addEventListener('unhandledrejection', handleUnhandledRejection);
        return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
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
                <div className={styles.errorContainer} role="alert">
                    <p>⚠️ Unable to load this YouTube video.</p>
                    <p>It may be unavailable or blocked by your network.</p>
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
