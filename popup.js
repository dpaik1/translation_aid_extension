document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('toggleEnabled');
  chrome.storage.sync.get(['enabled'], (result) => {
    toggle.checked = result.enabled ?? true;
  });
  toggle.addEventListener('change', () => {
    chrome.storage.sync.set({ enabled: toggle.checked });
    if (!toggle.checked) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs.length > 0) {
          chrome.tabs.sendMessage(tabs[0].id, { type: 'clearOverlay' });
        }
      });
    }
  });
});
