// The online leaderboard (Supabase - the same project as Rain Girl's, a table of its own). Empty url: the game keeps its board in this browser only.
// The anon key is meant to be public - the table only lets anyone add a score and read the list (supabase/schema.sql).
const RANKING = { url: 'https://pfawwhnuprbeudrbspae.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBmYXd3aG51cHJiZXVkcmJzcGFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUwMjc3MTUsImV4cCI6MjExMDYwMzcxNX0.ufslyFt9es8hxFOAMx4jO0pS6mPUebR2UCXibJ6F1mc', table: 'wall_scores' };
