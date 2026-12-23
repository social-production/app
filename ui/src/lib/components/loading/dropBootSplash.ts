/** Fade away the opening screen of app.html: there is a page to see under it. */
export function dropBootSplash(): void {
  const splash = document.getElementById('boot-splash');
  if (!splash || splash.classList.contains('gone')) return;
  splash.classList.add('gone');
  setTimeout(() => splash.remove(), 300);
}
