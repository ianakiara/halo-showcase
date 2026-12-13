/* Keep the summary available with or without the Studio demo's React bundle. */
(() => {
  const panel = document.querySelector('.halo-judge');
  const root = document.getElementById('root');
  if (!panel || !root) return;
  let observer;
  const move = () => {
    const main = root.querySelector('main');
    if (!main || !root.querySelector('header')) return false;
    main.prepend(panel);
    observer?.disconnect();
    return true;
  };
  if (!move()) {
    observer = new MutationObserver(move);
    observer.observe(root, {subtree:true, childList:true});
  }
})();
