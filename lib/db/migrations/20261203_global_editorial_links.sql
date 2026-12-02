-- New article defaults. Existing bylines, credits and authored links stay intact.
ALTER TABLE blog_posts
  ALTER COLUMN primary_author_url SET DEFAULT '/about',
  ALTER COLUMN legal_reviewer_url SET DEFAULT '/about',
  ALTER COLUMN correction_url SET DEFAULT '/contact?subject=article-correction';
