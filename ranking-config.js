// The online leaderboard (Supabase): Rain Girl's own table of scores, shared - every score from this game carries the label `game`, and this game's
// board is read from `board`, a view of the rows with that label (supabase/schema.sql). Empty url: the board is kept in this browser only.
// The anon key is meant to be public - the table only lets anyone add a score and read the boards.
const RANKING = { url: 'https://pfawwhnuprbeudrbspae.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBmYXd3aG51cHJiZXVkcmJzcGFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUwMjc3MTUsImV4cCI6MjExMDYwMzcxNX0.ufslyFt9es8hxFOAMx4jO0pS6mPUebR2UCXibJ6F1mc', table: 'scores', board: 'wall_scores', game: 'castle-wall' };
