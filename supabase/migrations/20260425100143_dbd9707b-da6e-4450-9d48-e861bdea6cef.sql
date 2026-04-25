-- Add engine column to generations
ALTER TABLE public.generations ADD COLUMN IF NOT EXISTS engine TEXT DEFAULT 'standard';

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('generations', 'generations', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('sources', 'sources', true) ON CONFLICT (id) DO NOTHING;

-- Public read policies
CREATE POLICY "Public read generations" ON storage.objects FOR SELECT USING (bucket_id = 'generations');
CREATE POLICY "Public read sources" ON storage.objects FOR SELECT USING (bucket_id = 'sources');

-- User upload/update/delete own files (folder = user id)
CREATE POLICY "Users upload own generations" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'generations' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own generations" ON storage.objects FOR UPDATE USING (bucket_id = 'generations' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own generations" ON storage.objects FOR DELETE USING (bucket_id = 'generations' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users upload own sources" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'sources' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own sources" ON storage.objects FOR UPDATE USING (bucket_id = 'sources' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own sources" ON storage.objects FOR DELETE USING (bucket_id = 'sources' AND auth.uid()::text = (storage.foldername(name))[1]);