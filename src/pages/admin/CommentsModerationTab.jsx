import { useEffect, useState } from "react";
import { Check, EyeOff, RefreshCw, Trash2 } from "lucide-react";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import { useToast } from "@/context/ToastContext";
import { deleteComment, fetchCommentsForModeration, setCommentVisibility } from "@/services/comments";

const CommentsModerationTab = ({ isSavingCommentsEnabled, onSaveCommentsEnabled }) => {
  const [comments, setComments] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const toast = useToast();
  const { settings } = useSiteSettings();
  const commentsEnabled = settings?.commentsEnabled !== false;

  const loadComments = async () => {
    setIsLoading(true);
    setError("");
    try {
      setComments(await fetchCommentsForModeration());
    } catch (loadError) {
      setError(loadError?.message || "Unable to load public comments.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadComments();
  }, []);

  const updateVisibility = async (comment, isVisible) => {
    setUpdatingId(comment.id);
    try {
      const updated = await setCommentVisibility(comment.id, isVisible);
      setComments((previous) => previous.map((item) => item.id === comment.id ? { ...item, ...updated } : item));
      toast.success(isVisible ? "Comment approved and published." : "Comment hidden from the public site.");
    } catch (updateError) {
      toast.error(updateError?.message || "Unable to update comment visibility.");
    } finally {
      setUpdatingId(null);
    }
  };

  const removeComment = async (comment) => {
    if (!window.confirm("Delete this comment and its reports? This cannot be undone.")) return;
    setUpdatingId(comment.id);
    try {
      const { error: deleteError } = await deleteComment(comment.id);
      if (deleteError) throw deleteError;
      setComments((previous) => previous.filter((item) => item.id !== comment.id));
      toast.success("Comment deleted.");
    } catch (deleteError) {
      toast.error(deleteError?.message || "Unable to delete comment.");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredComments = comments.filter((comment) => (
    filter === "all" || (filter === "pending" ? !comment.is_visible : comment.is_visible)
  ));

  return (
    <section className="space-y-5 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5 sm:p-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--site-brand-primary-text)]">Community</p>
          <h2 className="mt-2 text-2xl font-semibold text-[var(--site-text)]">Public comments</h2>
          <p className="mt-2 text-sm text-[var(--site-text-muted)]">New comments and edits stay hidden until approved.</p>
        </div>
        <button
          type="button"
          onClick={() => void loadComments()}
          disabled={isLoading}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--site-border)] px-4 text-sm font-medium text-[var(--site-text)] transition hover:border-[var(--site-brand-primary)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </header>

      <label className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-4">
        <span>
          <span className="block text-sm font-semibold text-[var(--site-text)]">Public comments</span>
          <span className="mt-1 block text-sm text-[var(--site-text-muted)]">
            {commentsEnabled ? "Comments and the submission form are available sitewide." : "Comments and the submission form are hidden sitewide."}
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={commentsEnabled}
          disabled={isSavingCommentsEnabled}
          onChange={(event) => void onSaveCommentsEnabled(event.target.checked)}
          aria-label="Enable public comments across the website"
          className="h-5 w-5 accent-[var(--site-brand-primary)] disabled:cursor-wait"
        />
      </label>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter comments">
        {[{ id: "pending", label: "Needs review" }, { id: "published", label: "Published" }, { id: "all", label: "All" }].map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={filter === option.id}
            onClick={() => setFilter(option.id)}
            className={`min-h-10 rounded-full border px-4 text-sm font-medium transition ${filter === option.id
              ? "border-[var(--site-brand-primary)] bg-[var(--site-brand-primary)]/15 text-[var(--site-brand-primary-text)]"
              : "border-[var(--site-border)] text-[var(--site-text-muted)] hover:text-[var(--site-text)]"
              }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {error ? <p role="alert" className="rounded-xl border border-[var(--site-brand-accent)]/30 bg-[var(--site-brand-accent)]/10 p-4 text-sm text-[var(--site-brand-accent-text)]">{error}</p> : null}
      {isLoading ? <p role="status" className="text-sm text-[var(--site-text-muted)]">Loading comments...</p> : null}
      {!isLoading && !error && !filteredComments.length ? (
        <p className="rounded-2xl border border-dashed border-[var(--site-border)] p-6 text-sm text-[var(--site-text-muted)]">
          {filter === "pending" ? "No comments are waiting for approval." : "No comments in this view."}
        </p>
      ) : null}

      <div className="space-y-4">
        {filteredComments.map((comment) => (
          <article key={comment.id} className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-[var(--site-text)]">{comment.author_name || "Anonymous"}</p>
                <p className="mt-1 text-xs text-[var(--site-text-muted)]">
                  {comment.page_type} · {comment.page_id}{comment.module_id ? ` · ${comment.module_id}` : ""} · {new Date(comment.created_at).toLocaleString()}
                </p>
                <span className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${comment.is_visible
                  ? "border-[var(--site-brand-primary)]/30 bg-[var(--site-brand-primary)]/10 text-[var(--site-brand-primary-text)]"
                  : "border-[var(--site-brand-accent)]/30 bg-[var(--site-brand-accent)]/10 text-[var(--site-brand-accent-text)]"
                  }`}>
                  {comment.is_visible ? "Published" : "Needs review"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void updateVisibility(comment, !comment.is_visible)}
                  disabled={updatingId === comment.id}
                  className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[var(--site-border)] px-3 text-sm font-medium text-[var(--site-text)] transition hover:border-[var(--site-brand-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {comment.is_visible ? <EyeOff className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                  {comment.is_visible ? "Unpublish" : "Approve"}
                </button>
                <button
                  type="button"
                  onClick={() => void removeComment(comment)}
                  disabled={updatingId === comment.id}
                  aria-label="Delete comment"
                  className="inline-flex min-h-9 w-9 items-center justify-center rounded-full border border-[var(--site-border)] text-[var(--site-text-muted)] transition hover:border-[var(--site-brand-accent)] hover:text-[var(--site-brand-accent-text)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[var(--site-text)]">{comment.content || "[Image comment]"}</p>
            {comment.image_url ? <img src={comment.image_url} alt={comment.image_alt || "Comment attachment"} className="mt-3 max-h-64 rounded-xl object-contain" /> : null}
            {comment.reports?.length ? (
              <div className="mt-4 border-t border-[var(--site-border)] pt-3">
                <p className="text-xs font-semibold text-[var(--site-brand-accent-text)]">{comment.reports.length} report{comment.reports.length === 1 ? "" : "s"}</p>
                {comment.reports.map((report) => (
                  <p key={report.id} className="mt-1 text-sm text-[var(--site-text-muted)]">{report.reason || "No reason provided"}</p>
                ))}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
};

export default CommentsModerationTab;