function extractId(s) {
  s = (s || '').trim();
  const m = s.match(/(?:[?&#]id=|playlist\/|disstid=)(\d{5,})/);
  if (m) return m[1];
  if (/^\d{5,}$/.test(s)) return s;
  return null;
}
// Keep just the last public playlist in this tab, including across the TXT page.
async function fetchPlaylist(id, onRetry = () => {}) {
  const key = 'music-taste:last-playlist';
  const isTrack = (t) =>
    typeof t?.title === 'string' && typeof t.author === 'string';
  try {
    const cached = JSON.parse(sessionStorage.getItem(key));
    if (
      cached?.id === id &&
      Date.now() - cached.at < 600000 &&
      Array.isArray(cached.tracks) &&
      cached.tracks.length &&
      cached.tracks.every(isTrack)
    ) {
      return cached.tracks;
    }
  } catch {
    /* Private mode and storage limits do not prevent analysis. */
  }

  const url = `https://vercel-meting-api.musifei.org/api?server=tencent&type=playlist&id=${id}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error('歌单服务返回异常');
      const tracks = rows
        .filter(isTrack)
        .map(({ title, author, songmid }) => ({ title, author, songmid }));
      if (tracks.length) {
        try {
          sessionStorage.setItem(
            key,
            JSON.stringify({ id, at: Date.now(), tracks }),
          );
        } catch {}
      }
      return tracks;
    } catch (error) {
      if (attempt) throw error;
      onRetry();
      await new Promise((resolve) => setTimeout(resolve, 650));
    } finally {
      clearTimeout(timer);
    }
  }
}
