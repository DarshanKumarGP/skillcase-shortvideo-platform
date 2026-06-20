import { useEffect, useRef, useState } from "react";
import { useVideoEngagement } from "../hooks/useVideoEngagement";
import EngagementOverlay from "./EngagementOverlay";
import CommentSheet from "./CommentSheet";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

/**
 * One full-viewport-height video slide.
 * `isActive` is driven by the IntersectionObserver in FeedPage — only the
 * active card's video actually plays; all others stay paused, which is
 * both correct UX and avoids dozens of videos buffering at once.
 */
export default function VideoCard({ video, isActive, registerRef, index }) {
  const videoRef = useRef(null);
  const [isCommentsOpen, setCommentsOpen] = useState(false);
  const [actionError, setActionError] = useState(null);
  const { toggleLike, toggleBookmark } = useVideoEngagement();

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    if (isActive) {
      // Setting muted as a JSX prop isn't always reflected reliably on the
      // underlying element by the time play() is called — browsers can still
      // see it as "unmuted" at that exact instant and silently block
      // autoplay. Setting it imperatively here guarantees the browser sees
      // a muted element before we ever call play().
      el.muted = true;
      el.currentTime = 0;
      const playPromise = el.play();
      if (playPromise?.catch) {
        playPromise.catch(() => {
          // Autoplay can still be blocked before any user gesture on the
          // page in some browsers; this is just a safety net.
        });
      }
    } else {
      el.pause();
    }
  }, [isActive]);

  const handleLike = async () => {
    const result = await toggleLike(video);
    if (!result.success) setActionError(result.message);
  };

  const handleBookmark = async () => {
    if (video.bookmarked_by_me) return; // no unbookmark endpoint per spec
    const result = await toggleBookmark(video);
    if (!result.success) setActionError(result.message);
  };

  // Auto-dismiss the error toast after a few seconds.
  useEffect(() => {
    if (!actionError) return;
    const timer = setTimeout(() => setActionError(null), 3000);
    return () => clearTimeout(timer);
  }, [actionError]);

  const videoSrc = video.file_path?.startsWith("http")
    ? video.file_path
    : `${API_BASE_URL}${video.file_path}`;

  return (
    <div ref={registerRef} data-index={index} style={styles.slide}>
      <div style={styles.frame}>
        <video
          ref={videoRef}
          src={videoSrc}
          style={styles.video}
          loop
          muted
          autoPlay={isActive}
          playsInline
          preload="metadata"
        />

        <div style={styles.gradientBottom} />

        <div style={styles.metaBlock}>
          <h2 style={styles.title}>{video.title}</h2>
          {video.description && <p style={styles.description}>{video.description}</p>}
          <span style={styles.category}>{video.category}</span>
        </div>

        <EngagementOverlay
          video={video}
          onLike={handleLike}
          onComment={() => setCommentsOpen(true)}
          onBookmark={handleBookmark}
        />

        {actionError && <div style={styles.toast}>{actionError}</div>}

        <CommentSheet
          videoId={video.id}
          isOpen={isCommentsOpen}
          onClose={() => setCommentsOpen(false)}
        />
      </div>
    </div>
  );
}

const styles = {
  slide: {
    position: "relative",
    height: "100vh",
    width: "100%",
    scrollSnapAlign: "start",
    background: "#000",
    overflow: "hidden",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  frame: {
    // The portrait "phone screen" box. All overlays (gradient, title,
    // action buttons) are positioned relative to THIS, not the full
    // browser window, so they always sit correctly on the video itself
    // regardless of how wide the desktop window is.
    position: "relative",
    height: "100%",
    width: "100%",
    maxWidth: "calc(100vh * 9 / 16)",
    maxHeight: "100vh",
    margin: "0 auto",
    overflow: "hidden",
    background: "#000",
  },
  video: {
    width: "100%",
    height: "100%",
    objectFit: "contain",
    display: "block",
  },
  gradientBottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "40%",
    background: "linear-gradient(to top, rgba(0,0,0,0.75), transparent)",
    pointerEvents: "none",
  },
  metaBlock: {
    position: "absolute",
    left: 16,
    right: 80,
    bottom: 28,
    zIndex: 5,
  },
  title: {
    margin: 0,
    fontSize: 17,
    fontWeight: 700,
    color: "var(--color-ink)",
    textShadow: "0 1px 6px rgba(0,0,0,0.6)",
  },
  description: {
    margin: "6px 0 0",
    fontSize: 13.5,
    color: "var(--color-ink)",
    opacity: 0.9,
    lineHeight: 1.4,
    textShadow: "0 1px 6px rgba(0,0,0,0.6)",
  },
  category: {
    display: "inline-block",
    marginTop: 10,
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: "var(--color-ink)",
    background: "rgba(255,255,255,0.14)",
    padding: "4px 10px",
    borderRadius: "var(--radius-pill)",
    backdropFilter: "blur(6px)",
  },
  toast: {
    position: "absolute",
    top: 24,
    left: "50%",
    transform: "translateX(-50%)",
    background: "rgba(20,20,24,0.92)",
    color: "var(--color-ink)",
    padding: "8px 16px",
    borderRadius: "var(--radius-pill)",
    fontSize: 13,
    zIndex: 10,
    border: "1px solid var(--color-line)",
  },
};