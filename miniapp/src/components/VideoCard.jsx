export default function VideoCard({ video, isFavorite, onFavorite, onWatch, busy }) {
  return (
    <article className="card">
      <img src={video.thumbnail_url} alt={video.title} loading="lazy" />
      <div className="card-body">
        <h3 className="card-title">{video.title}</h3>
        <div className="meta">
          {[video.category, video.year].filter(Boolean).join(' · ')}
        </div>
        <div className="tag-row">
          {(video.tags || []).slice(0, 3).map((tag) => (
            <span key={tag} className="tag">{tag}</span>
          ))}
        </div>
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => onWatch(video)}
          >
            Watch
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={() => onFavorite(video)}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            {isFavorite ? '♥' : '♡'}
          </button>
        </div>
      </div>
    </article>
  );
}
