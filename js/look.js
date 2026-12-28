// Uses the black and white or colour choice that the visitor made on the landing page.
{
  let saved = null;
  try { saved = localStorage.getItem("look"); } catch { /* storage is blocked */ }
  document.documentElement.dataset.look = saved === "colour" ? "colour" : "mono";
}
