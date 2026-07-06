import { useEffect, useMemo, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { api } from './api';
import VideoCard from './components/VideoCard';

const TABS = [
  { id: 'feed', label: 'Feed' },
  { id: 'favorites', label: 'Favorites' },
];

export default function App() {
  const [tab, setTab] = useState('feed');
  const [videos, setVideos] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [categories, setCategories] = useState([]);
  const [models, setModels] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [model, setModel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busyId, setBusyId] = useState(null);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((video) => video.id)),
    [favorites]
  );

  useEffect(() => {
    WebApp.ready();
    WebApp.expand();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadMeta() {
      try {
        const [categoryList, modelList] = await Promise.all([
          api.getCategories(),
          api.getModels(),
        ]);
        if (!cancelled) {
          setCategories(categoryList);
          setModels(modelList);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }

    loadMeta();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadVideos() {
      setLoading(true);
      setError('');
      try {
        if (tab === 'favorites') {
          const data = await api.getFavorites();
          if (!cancelled) setFavorites(data.items);
        } else {
          const data = await api.getVideos({
            search: search || undefined,
            category: category || undefined,
            model: model || undefined,
          });
          if (!cancelled) setVideos(data.items);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadVideos();
    return () => {
      cancelled = true;
    };
  }, [tab, search, category, model]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function refreshFavorites() {
    const data = await api.getFavorites();
    setFavorites(data.items);
  }

  async function handleFavorite(video) {
    setBusyId(video.id);
    try {
      if (favoriteIds.has(video.id)) {
        await api.removeFavorite(video.id);
        setToast('Removed from favorites');
      } else {
        await api.addFavorite(video.id);
        setToast('Added to favorites');
      }
      await refreshFavorites();
    } catch (err) {
      setToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleWatch(video) {
    setBusyId(video.id);
    try {
      await api.watch(video.id);
      setToast('Video sent to your Telegram chat');
      WebApp.HapticFeedback?.notificationOccurred('success');
    } catch (err) {
      setToast(err.message);
      WebApp.HapticFeedback?.notificationOccurred('error');
    } finally {
      setBusyId(null);
    }
  }

  const visibleVideos = tab === 'favorites' ? favorites : videos;

  return (
    <div className="app">
      <header className="header">
        <h1>Video Gallery</h1>
        <p>Browse, filter, favorite, and watch in Telegram.</p>
      </header>

      <div className="tabs">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`tab ${tab === item.id ? 'active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'feed' && (
        <>
          <div className="search-row">
            <input
              type="search"
              placeholder="Search title, tags, models..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="chips">
            <button
              type="button"
              className={`chip ${!category ? 'active' : ''}`}
              onClick={() => setCategory('')}
            >
              All categories
            </button>
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip ${category === item ? 'active' : ''}`}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="chips">
            <button
              type="button"
              className={`chip ${!model ? 'active' : ''}`}
              onClick={() => setModel('')}
            >
              All models
            </button>
            {models.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip ${model === item ? 'active' : ''}`}
                onClick={() => setModel(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </>
      )}

      {loading && <div className="loading">Loading...</div>}
      {!loading && error && <div className="error">{error}</div>}
      {!loading && !error && visibleVideos.length === 0 && (
        <div className="empty">No videos found.</div>
      )}

      {!loading && !error && visibleVideos.length > 0 && (
        <div className="grid">
          {visibleVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              isFavorite={favoriteIds.has(video.id)}
              onFavorite={handleFavorite}
              onWatch={handleWatch}
              busy={busyId === video.id}
            />
          ))}
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
