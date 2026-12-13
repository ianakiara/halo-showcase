/* Render links in Studio's React header; leave the static copy usable without JS. */
(() => {
  const prelude = document.getElementById('halo-study-prelude');
  const links = prelude?.querySelector('.halo-track-links');
  const root = document.getElementById('root');
  if (!links || !root) return;
  let observer;
  function attach() {
    const header = root.querySelector('header.masthead');
    if (!header) return false;
    header.append(links);
    prelude.remove();
    observer?.disconnect();
    return true;
  }
  if (attach()) return;
  observer = new MutationObserver(attach);
  observer.observe(root, {childList:true, subtree:true});
})();
