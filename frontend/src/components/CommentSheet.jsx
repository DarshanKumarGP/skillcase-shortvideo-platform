import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getCommentsRequest, addCommentRequest } from "../api/videoApi";

/**
 * Slide-up bottom sheet for viewing and posting comments on a video.
 * Mirrors the Instagram/TikTok comment-sheet pattern: tapping the
 * comment icon slides this up from the bottom over the video.
 */
export default function CommentSheet({ videoId, isOpen, onClose }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [newComment, setNewComment] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    getCommentsRequest(videoId)
      .then(({ data }) => {
        if (!cancelled) setComments(data.data.comments);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, videoId]);

  const handlePost = async (e) => {
    e.preventDefault();
    const content = newComment.trim();
    if (!content || posting) return;

    setPosting(true);
    setError(null);
    try {
      const { data } = await addCommentRequest(videoId, content);
      setComments((prev) => [data.data.comment, ...prev]);
      setNewComment("");
    } catch (err) {
      setError(err.message);
    } finally {
      setPosting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            style={styles.backdrop}
            onClick={onClose}
          />
          <motion.div
            key="sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            style={styles.sheet}
            role="dialog"
            aria-label="Comments"
          >
            <div style={styles.handle} />
            <div style={styles.header}>
              <span style={styles.headerTitle}>Comments</span>
              <button style={styles.closeButton} onClick={onClose} aria-label="Close comments">
                ✕
              </button>
            </div>

            <div style={styles.list}>
              {loading && <p style={styles.muted}>Loading comments...</p>}
              {!loading && error && <p style={styles.errorText}>{error}</p>}
              {!loading && !error && comments.length === 0 && (
                <p style={styles.muted}>No comments yet. Be the first to say something.</p>
              )}
              {!loading &&
                !error &&
                comments.map((c) => (
                  <div key={c.id} style={styles.commentRow}>
                    <div style={styles.avatar}>{c.author_name?.[0]?.toUpperCase() || "?"}</div>
                    <div>
                      <p style={styles.commentAuthor}>{c.author_name}</p>
                      <p style={styles.commentText}>{c.content}</p>
                    </div>
                  </div>
                ))}
            </div>

            <form onSubmit={handlePost} style={styles.form}>
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                style={styles.input}
                maxLength={500}
              />
              <button
                type="submit"
                style={styles.postButton}
                disabled={posting || !newComment.trim()}
              >
                {posting ? "..." : "Post"}
              </button>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

const styles = {
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.5)",
    zIndex: 40,
  },
  sheet: {
    position: "fixed",
    left: 0,
    right: 0,
    bottom: 0,
    height: "65vh",
    background: "var(--color-surface)",
    borderTopLeftRadius: "var(--radius-lg)",
    borderTopRightRadius: "var(--radius-lg)",
    zIndex: 41,
    display: "flex",
    flexDirection: "column",
    boxShadow: "0 -8px 32px rgba(0,0,0,0.4)",
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: "var(--radius-pill)",
    background: "var(--color-line)",
    margin: "10px auto 0",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "var(--space-3) var(--space-5)",
    borderBottom: "1px solid var(--color-line)",
  },
  headerTitle: {
    fontWeight: 600,
    fontSize: 15,
  },
  closeButton: {
    background: "none",
    border: "none",
    color: "var(--color-ink-muted)",
    fontSize: 16,
  },
  list: {
    flex: 1,
    overflowY: "auto",
    padding: "var(--space-4) var(--space-5)",
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-4)",
  },
  muted: {
    color: "var(--color-ink-muted)",
    fontSize: 14,
    textAlign: "center",
    marginTop: "var(--space-6)",
  },
  errorText: {
    color: "var(--color-danger)",
    fontSize: 14,
    textAlign: "center",
  },
  commentRow: {
    display: "flex",
    gap: "var(--space-3)",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: "50%",
    background: "var(--color-surface-raised)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    fontWeight: 600,
    flexShrink: 0,
    color: "var(--color-ink-muted)",
  },
  commentAuthor: {
    margin: 0,
    fontSize: 13,
    fontWeight: 600,
    color: "var(--color-ink-muted)",
  },
  commentText: {
    margin: "2px 0 0",
    fontSize: 14,
    lineHeight: 1.4,
  },
  form: {
    display: "flex",
    gap: "var(--space-2)",
    padding: "var(--space-4) var(--space-5)",
    borderTop: "1px solid var(--color-line)",
  },
  input: {
    flex: 1,
    background: "var(--color-surface-raised)",
    border: "1px solid var(--color-line)",
    borderRadius: "var(--radius-pill)",
    padding: "10px 16px",
    color: "var(--color-ink)",
    fontSize: 14,
  },
  postButton: {
    background: "var(--color-ember)",
    color: "#fff",
    border: "none",
    borderRadius: "var(--radius-pill)",
    padding: "10px 18px",
    fontSize: 14,
    fontWeight: 600,
  },
};
