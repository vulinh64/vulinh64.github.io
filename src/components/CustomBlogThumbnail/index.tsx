import React from 'react';
import styles from './styles.module.css';
import {getThumbnailSrc} from "../commons/thumbnails";
import Thumbnail from "../Thumbnail";

interface CustomBlogThumbnailProps {
    image?: string;
}

export default function CustomBlogThumbnail({image}: CustomBlogThumbnailProps) {
    return (
        <div className={styles.thumbnailContainer}>
            <Thumbnail src={getThumbnailSrc(image)} isPriority className={styles.thumbnail}/>
        </div>
    );
}
