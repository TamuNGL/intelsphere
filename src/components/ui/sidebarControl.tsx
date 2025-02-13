export function toggleSidebarExternally() {
  window.dispatchEvent(new CustomEvent("toggle-sidebar"));
}
