document.addEventListener('DOMContentLoaded', () => {
  const apiKeyField = document.getElementById('apiKey');
  const explainToggle = document.getElementById('toggleExplanation');
  const status = document.getElementById('status');

  chrome.storage.local.get(['openaiKey'], (result) => {
    apiKeyField.value = result.openaiKey || '';
  });
  chrome.storage.sync.get(['showExplanation'], (result) => {
    explainToggle.checked = result.showExplanation ?? false;
  });

  document.getElementById('save').addEventListener('click', () => {
    chrome.storage.local.set({ openaiKey: apiKeyField.value.trim() });
    chrome.storage.sync.set({ showExplanation: explainToggle.checked });
    status.textContent = 'Saved!';
    setTimeout(() => status.textContent = '', 2000);
  });
});
