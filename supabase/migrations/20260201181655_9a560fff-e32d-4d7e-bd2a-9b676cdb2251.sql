-- Add user_id column to job_predictions table
ALTER TABLE public.job_predictions 
ADD COLUMN user_id UUID REFERENCES auth.users(id);

-- Drop existing RLS policies
DROP POLICY IF EXISTS "Anyone can insert predictions" ON public.job_predictions;
DROP POLICY IF EXISTS "Anyone can read predictions" ON public.job_predictions;

-- Create new RLS policies for authenticated users
CREATE POLICY "Users can insert their own predictions" 
ON public.job_predictions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own predictions" 
ON public.job_predictions 
FOR SELECT 
USING (auth.uid() = user_id);

-- Allow anonymous predictions (user_id is null)
CREATE POLICY "Anonymous users can insert predictions" 
ON public.job_predictions 
FOR INSERT 
WITH CHECK (user_id IS NULL);

CREATE POLICY "Anyone can view anonymous predictions" 
ON public.job_predictions 
FOR SELECT 
USING (user_id IS NULL);