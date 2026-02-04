-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Papers table
CREATE TABLE IF NOT EXISTS papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  authors TEXT,
  year INTEGER,
  journal TEXT,
  doi TEXT,
  study_type TEXT,
  focus TEXT,
  file_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Paper chunks table with vector embeddings
CREATE TABLE IF NOT EXISTS paper_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paper_id UUID NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
  section TEXT,
  topic TEXT,
  content TEXT NOT NULL,
  content_hash TEXT NOT NULL UNIQUE,
  metadata JSONB DEFAULT '{}',
  embedding vector(1536),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index on paper_id for faster joins
CREATE INDEX IF NOT EXISTS idx_paper_chunks_paper_id ON paper_chunks(paper_id);

-- Create index on content_hash for idempotent upserts
CREATE INDEX IF NOT EXISTS idx_paper_chunks_content_hash ON paper_chunks(content_hash);

-- Create HNSW index for vector similarity search
-- HNSW provides better query performance than IVFFlat
CREATE INDEX IF NOT EXISTS idx_paper_chunks_embedding
ON paper_chunks
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Function for vector similarity search
CREATE OR REPLACE FUNCTION search_paper_chunks(
  query_embedding vector(1536),
  match_threshold FLOAT DEFAULT 0.65,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  paper_id UUID,
  section TEXT,
  topic TEXT,
  content TEXT,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    pc.id,
    pc.paper_id,
    pc.section,
    pc.topic,
    pc.content,
    pc.metadata,
    1 - (pc.embedding <=> query_embedding) AS similarity
  FROM paper_chunks pc
  WHERE 1 - (pc.embedding <=> query_embedding) > match_threshold
  ORDER BY pc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Function to search with paper info
CREATE OR REPLACE FUNCTION search_paper_chunks_with_paper(
  query_embedding vector(1536),
  match_threshold FLOAT DEFAULT 0.65,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  chunk_id UUID,
  paper_id UUID,
  section TEXT,
  topic TEXT,
  content TEXT,
  metadata JSONB,
  similarity FLOAT,
  paper_title TEXT,
  paper_authors TEXT,
  paper_year INTEGER,
  paper_journal TEXT,
  paper_doi TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    pc.id AS chunk_id,
    pc.paper_id,
    pc.section,
    pc.topic,
    pc.content,
    pc.metadata,
    1 - (pc.embedding <=> query_embedding) AS similarity,
    p.title AS paper_title,
    p.authors AS paper_authors,
    p.year AS paper_year,
    p.journal AS paper_journal,
    p.doi AS paper_doi
  FROM paper_chunks pc
  JOIN papers p ON pc.paper_id = p.id
  WHERE 1 - (pc.embedding <=> query_embedding) > match_threshold
  ORDER BY pc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Trigger to update updated_at on papers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_papers_updated_at
  BEFORE UPDATE ON papers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
