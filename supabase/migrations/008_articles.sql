-- ─── Articles table ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS articles (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  slug             TEXT NOT NULL UNIQUE,
  cover_image_url  TEXT,
  content          JSONB NOT NULL DEFAULT '{}',
  excerpt          TEXT,
  article_type     TEXT NOT NULL DEFAULT 'guide'
                     CHECK (article_type IN ('guide','story','technique','gear','conservation','news')),
  species_tags     TEXT[] DEFAULT '{}',
  read_time_mins   INTEGER NOT NULL DEFAULT 1,
  view_count       INTEGER NOT NULL DEFAULT 0,
  like_count       INTEGER NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'draft'
                     CHECK (status IN ('draft','published')),
  seo_title        TEXT,
  seo_description  TEXT,
  published_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Article likes (one per user per article) ────────────────────────────────
CREATE TABLE IF NOT EXISTS article_likes (
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, article_id)
);

-- ─── Article comments ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS article_comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  author_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Auto-update updated_at ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_articles_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_articles_updated_at ON articles;
CREATE TRIGGER trg_articles_updated_at
  BEFORE UPDATE ON articles
  FOR EACH ROW EXECUTE FUNCTION update_articles_updated_at();

-- ─── Keep like_count in sync ─────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION sync_article_like_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE articles SET like_count = like_count + 1 WHERE id = NEW.article_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE articles SET like_count = GREATEST(like_count - 1, 0) WHERE id = OLD.article_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_article_likes ON article_likes;
CREATE TRIGGER trg_article_likes
  AFTER INSERT OR DELETE ON article_likes
  FOR EACH ROW EXECUTE FUNCTION sync_article_like_count();

-- ─── RLS ─────────────────────────────────────────────────────────────────────
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_comments ENABLE ROW LEVEL SECURITY;

-- Articles: anyone can read published; author can see/manage own
CREATE POLICY "articles_select" ON articles
  FOR SELECT USING (status = 'published' OR author_id = auth.uid());

CREATE POLICY "articles_insert" ON articles
  FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "articles_update" ON articles
  FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "articles_delete" ON articles
  FOR DELETE USING (auth.uid() = author_id);

-- Likes: authenticated users can like/unlike
CREATE POLICY "likes_select" ON article_likes FOR SELECT USING (true);
CREATE POLICY "likes_insert" ON article_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "likes_delete" ON article_likes FOR DELETE USING (auth.uid() = user_id);

-- Comments: published articles get comments; author manages own
CREATE POLICY "comments_select" ON article_comments FOR SELECT USING (true);
CREATE POLICY "comments_insert" ON article_comments
  FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "comments_delete" ON article_comments
  FOR DELETE USING (auth.uid() = author_id);
