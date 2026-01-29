-- Create table for storing job prediction results
CREATE TABLE public.job_predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_description TEXT NOT NULL,
  prediction TEXT NOT NULL,
  confidence DECIMAL(5,4) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.job_predictions ENABLE ROW LEVEL SECURITY;

-- Create policy to allow anyone to insert predictions (public feature)
CREATE POLICY "Anyone can insert predictions"
  ON public.job_predictions
  FOR INSERT
  WITH CHECK (true);

-- Create policy to allow anyone to read predictions (for demo purposes)
CREATE POLICY "Anyone can read predictions"
  ON public.job_predictions
  FOR SELECT
  USING (true);