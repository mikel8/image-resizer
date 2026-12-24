(function () {
  const areas = { sync: 'image-resizer-web-sync', local: 'image-resizer-web-local', session: 'image-resizer-web-session' };
  const listeners = [];
  const read = (area) => {
    try { return JSON.parse(localStorage.getItem(areas[area]) || '{}'); } catch { return {}; }
  };
  const write = (area, values) => {
    const previous = read(area);
    const next = { ...previous, ...values };
    localStorage.setItem(areas[area], JSON.stringify(next));
    listeners.forEach((listener) => listener(Object.fromEntries(Object.keys(values).map((key) => [key, { oldValue: previous[key], newValue: next[key] }])), area));
  };
  const storageArea = (area) => ({
    get(keys, callback) {
      const current = read(area);
      if (keys == null) return callback?.(current);
      const names = Array.isArray(keys) ? keys : Object.keys(keys);
      callback?.(Object.fromEntries(names.map((key) => [key, current[key] !== undefined ? current[key] : keys[key]])));
    },
    set(values, callback) { write(area, values); callback?.(); }
  });
  window.chrome = window.chrome || {};
  window.chrome.storage = {
    sync: storageArea('sync'), local: storageArea('local'), session: storageArea('session'),
    onChanged: { addListener(listener) { listeners.push(listener); } }
  };
  window.chrome.runtime = {
    getManifest: () => ({ version: '5.7.0-web' }),
    sendMessage: (_message, callback) => callback?.({ ok: true }),
    onInstalled: { addListener() {} },
    lastError: undefined
  };
  window.chrome.tabs = { create: ({ url }) => window.open(url, '_blank', 'noopener,noreferrer') };
})();
