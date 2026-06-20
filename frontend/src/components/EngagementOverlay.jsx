import { motion } from "framer-motion";

/**
 * Vertical stack of action buttons overlaid on the right edge of the
 * video — the standard Reels/Shorts placement. Each icon is a small
 * inline SVG (no icon library dependency, keeps bundle lean).
 */
export default function EngagementOverlay({
  video,
  onLike,
  onComment,
  onBookmark,
}) {
  return (
    <div style={styles.container}>
      <ActionButton
        active={video.liked_by_me}
        onClick={onLike}
        label={formatCount(video.like_count)}
        ariaLabel={video.liked_by_me ? "Unlike video" : "Like video"}
        icon={<HeartIcon filled={video.liked_by_me} />}
        activeColor="var(--color-ember)"
      />
      <ActionButton
        onClick={onComment}
        label="Comment"
        ariaLabel="Open comments"
        icon={<CommentIcon />}
      />
      <ActionButton
        active={video.bookmarked_by_me}
        onClick={onBookmark}
        label={video.bookmarked_by_me ? "Saved" : "Save"}
        ariaLabel={video.bookmarked_by_me ? "Bookmarked" : "Bookmark video"}
        icon={<BookmarkIcon filled={video.bookmarked_by_me} />}
        activeColor="var(--color-ember)"
      />
    </div>
  );
}

function ActionButton({ active, onClick, icon, label, ariaLabel, activeColor }) {
  return (
    <button onClick={onClick} aria-label={ariaLabel} style={styles.button}>
      <motion.div
        whileTap={{ scale: 0.82 }}
        style={{
          ...styles.iconWrap,
          color: active ? activeColor : "var(--color-ink)",
        }}
      >
        {icon}
      </motion.div>
      <span style={styles.label}>{label}</span>
    </button>
  );
}

function formatCount(n) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

function HeartIcon({ filled }) {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function CommentIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.55L3 20l1.05-5.6A8.5 8.5 0 1 1 21 11.5z" />
    </svg>
  );
}

function BookmarkIcon({ filled }) {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

const styles = {
  container: {
    position: "absolute",
    right: 12,
    bottom: 90,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "var(--space-5)",
    zIndex: 5,
  },
  button: {
    background: "none",
    border: "none",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 4,
    padding: 0,
  },
  iconWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    filter: "drop-shadow(0 1px 4px rgba(0,0,0,0.5))",
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: "var(--color-ink)",
    textShadow: "0 1px 4px rgba(0,0,0,0.5)",
  },
};
