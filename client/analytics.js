export const track = (name, params = {}) => {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', name, params);
  }
};

export const pageView = (path) =>
  track('page_view', { page_path: path, page_location: window.location.href, page_title: document.title });