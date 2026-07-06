CREATE TABLE IF NOT EXISTS videos (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  year INT,
  thumbnail_url TEXT,
  video_url TEXT,
  telegram_file_id TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  models TEXT[] NOT NULL DEFAULT '{}',
  category TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_videos_category ON videos (category);
CREATE INDEX IF NOT EXISTS idx_videos_year ON videos (year);
CREATE INDEX IF NOT EXISTS idx_videos_tags ON videos USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_videos_models ON videos USING GIN (models);

CREATE TABLE IF NOT EXISTS favorites (
  user_id BIGINT NOT NULL,
  video_id INT NOT NULL REFERENCES videos (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, video_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites (user_id);

-- Demo catalog (replace with your own media URLs / telegram file IDs)
INSERT INTO videos (title, year, thumbnail_url, video_url, tags, models, category, featured)
VALUES
  (
    'Sunset Collection Vol. 1',
    2025,
    'https://picsum.photos/seed/vid1/640/360',
    'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    ARRAY['romantic', 'outdoor'],
    ARRAY['Model A'],
    'Romantic',
    true
  ),
  (
    'Midnight Studio Session',
    2024,
    'https://picsum.photos/seed/vid2/640/360',
    'https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    ARRAY['studio', 'premium'],
    ARRAY['Model B', 'Model C'],
    'Studio',
    true
  ),
  (
    'Beach Day Highlights',
    2025,
    'https://picsum.photos/seed/vid3/640/360',
    'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    ARRAY['outdoor', 'summer'],
    ARRAY['Model A', 'Model D'],
    'Outdoor',
    false
  ),
  (
    'Classic Archive 2023',
    2023,
    'https://picsum.photos/seed/vid4/640/360',
    'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    ARRAY['archive', 'classic'],
    ARRAY['Model C'],
    'Archive',
    false
  )
;
