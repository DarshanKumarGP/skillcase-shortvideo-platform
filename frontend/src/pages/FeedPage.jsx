import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchVideos } from "../redux/slices/videosSlice";
import { useActiveIndexObserver } from "../hooks/useActiveIndexObserver";
import { useAuth } from "../hooks/useAuth";
import VideoCard from "../components/VideoCard";

export default function FeedPage() {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector((state) => state.videos);
  const { user, logout } = useAuth();
  const { containerRef, setItemRef, activeIndex } = useActiveIndexObserver(items.length);

  useEffect(() => {
    dispatch(fetchVideos());
  }, [dispatch]);

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <span style={styles.logo}>Loopline</span>
        <button style={styles.logoutButton} onClick={logout} aria-label="Log out">
          {user?.name ? `${user.name.split(" ")[0]} · Log out` : "Log out"}
        </button>
      </header>

      {status === "loading" && items.length === 0 && (
        <div style={styles.centerState}>
          <div style={styles.spinner} />
          <p style={styles.centerText}>Loading shorts...</p>
        </div>
      )}

      {status === "failed" && items.length === 0 && (
        <div style={styles.centerState}>
          <p style={styles.centerText}>Couldn't load the feed.</p>
          <p style={styles.centerSubtext}>{error}</p>
          <button style={styles.retryButton} onClick={() => dispatch(fetchVideos())}>
            Retry
          </button>
        </div>
      )}

      {status === "succeeded" && items.length === 0 && (
        <div style={styles.centerState}>
          <p style={styles.centerText}>No shorts yet.</p>
          <p style={styles.centerSubtext}>Check back once some are uploaded.</p>
        </div>
      )}

      {items.length > 0 && (
        <div ref={containerRef} style={styles.feed}>
          {items.map((video, index) => (
            <VideoCard
              key={video.id}
              video={video}
              index={index}
              isActive={index === activeIndex}
              registerRef={setItemRef(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    position: "relative",
    height: "100vh",
    width: "100%",
    background: "var(--color-stage)",
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 16px 0",
    pointerEvents: "none",
  },
  logo: {
    fontFamily: "var(--font-display)",
    fontSize: 18,
    fontWeight: 600,
    color: "var(--color-ink)",
    textShadow: "0 1px 6px rgba(0,0,0,0.6)",
    pointerEvents: "auto",
  },
  logoutButton: {
    background: "rgba(0,0,0,0.35)",
    border: "1px solid rgba(255,255,255,0.18)",
    color: "var(--color-ink)",
    fontSize: 12,
    padding: "6px 12px",
    borderRadius: "var(--radius-pill)",
    backdropFilter: "blur(6px)",
    pointerEvents: "auto",
  },
  feed: {
    height: "100vh",
    width: "100%",
    overflowY: "scroll",
    scrollSnapType: "y mandatory",
    scrollBehavior: "smooth",
  },
  centerState: {
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: "0 32px",
    textAlign: "center",
  },
  centerText: {
    color: "var(--color-ink)",
    fontSize: 15,
    fontWeight: 600,
    margin: 0,
  },
  centerSubtext: {
    color: "var(--color-ink-muted)",
    fontSize: 13,
    margin: 0,
  },
  spinner: {
    width: 28,
    height: 28,
    border: "3px solid var(--color-line)",
    borderTopColor: "var(--color-ember)",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  retryButton: {
    marginTop: 10,
    background: "var(--color-ember)",
    color: "#fff",
    border: "none",
    borderRadius: "var(--radius-pill)",
    padding: "10px 20px",
    fontSize: 14,
    fontWeight: 600,
  },
};
