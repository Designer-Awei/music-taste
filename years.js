// Versioned separately from the old artist-estimate cache.
function yearBatch(mids, timeout = 6500) {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.setAttribute('sandbox', 'allow-scripts');
    function finish(years) {
      clearTimeout(timer);
      window.removeEventListener('message', receive);
      frame.remove();
      resolve(years);
    }
    function receive(event) {
      if (
        event.source === frame.contentWindow &&
        Array.isArray(event.data?.years)
      )
        finish(event.data.years);
    }
    const timer = setTimeout(() => finish([]), timeout);
    window.addEventListener('message', receive);
    frame.src = 'years.html#' + mids.join(',');
    document.body.append(frame);
  });
}

async function enrichYears(songs, current, progress) {
  let cache = {};
  try {
    cache = JSON.parse(localStorage.getItem('release-years-v1')) || {};
  } catch {}
  const valid = (year) =>
    Number.isInteger(year) && year >= 1900 && year <= new Date().getFullYear();
  const groups = new Map();
  for (const song of songs) {
    if (valid(song.year)) continue;
    if (valid(cache[song.songmid])) song.year = cache[song.songmid];
    else if (/^[A-Za-z0-9]{1,32}$/.test(song.songmid || '')) {
      if (!groups.has(song.songmid)) groups.set(song.songmid, []);
      groups.get(song.songmid).push(song);
    }
  }
  const mids = [...groups.keys()];
  let cursor = 0,
    checked =
      songs.length -
      [...groups.values()].reduce((sum, group) => sum + group.length, 0);
  progress(checked);
  async function worker() {
    while (current() && cursor < mids.length) {
      const batch = mids.slice(cursor, cursor + 10);
      cursor += batch.length;
      let years = await yearBatch(batch);
      if (current() && years.length !== batch.length) {
        progress(checked, true);
        years = await yearBatch(batch, 12000);
      }
      if (!current()) return;
      batch.forEach((mid, index) => {
        if (valid(years[index])) {
          cache[mid] = years[index];
          for (const song of groups.get(mid)) song.year = years[index];
        }
        checked += groups.get(mid).length;
      });
      progress(checked);
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (current()) {
    try {
      localStorage.setItem('release-years-v1', JSON.stringify(cache));
    } catch {}
  }
}
