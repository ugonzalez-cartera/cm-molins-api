// Councils are held in Madrid: every server-side date (council year/month, "today") means Madrid time,
// whatever timezone the host machine runs in. Imported first in index.js, before any module touches dates.
process.env.TZ = 'Europe/Madrid'
