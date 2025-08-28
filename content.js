// Content script for Lyric Translation Aid

let enabled = false;
let showExplanation = false;
chrome.storage.sync.get(["enabled", "showExplanation"], (result) => {
  enabled = result.enabled ?? true;
  showExplanation = result.showExplanation ?? false;
});
chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled) enabled = changes.enabled.newValue;
  if (changes.showExplanation) showExplanation = changes.showExplanation.newValue;
});

function findContainer(node) {
  while (node) {
    if (node.tagName === 'TEXTAREA' || node.isContentEditable) {
      return node;
    }
    node = node.parentElement;
  }
  return document.body;
}

function showOverlay(text, explanation) {
  const existing = document.getElementById('translation-aid-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'translation-aid-overlay';
  overlay.style.position = 'fixed';
  overlay.style.bottom = '20px';
  overlay.style.right = '20px';
  overlay.style.zIndex = '10000';
  overlay.style.background = 'white';
  overlay.style.border = '1px solid #ccc';
  overlay.style.padding = '10px';
  overlay.style.borderRadius = '8px';
  overlay.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
  overlay.style.maxWidth = '300px';

  const suggestionEl = document.createElement('div');
  suggestionEl.textContent = text;
  suggestionEl.style.fontWeight = 'bold';
  suggestionEl.style.marginBottom = '8px';
  overlay.appendChild(suggestionEl);

  if (explanation) {
    const explanationEl = document.createElement('div');
    explanationEl.textContent = explanation;
    explanationEl.style.fontSize = '0.9em';
    explanationEl.style.color = '#555';
    overlay.appendChild(explanationEl);
  }

  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Ask about this suggestion…';
  input.style.width = '100%';
  input.style.marginTop = '6px';
  overlay.appendChild(input);

  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      chrome.runtime.sendMessage({
        type: 'followUp',
        question: input.value.trim(),
      }, (response) => {
        if (response.answer) {
          suggestionEl.textContent = response.answer;
          input.value = '';
        }
      });
    }
  });

  document.body.appendChild(overlay);
}

// Listen for selection events

document.addEventListener('mouseup', async () => {
  if (!enabled) return;
  const selected = window.getSelection().toString().trim();
  if (!selected) return;

  const selection = window.getSelection();
  let container = findContainer(selection.anchorNode);
  let context = '';
  if (container.tagName === 'TEXTAREA') {
    context = container.value;
  } else {
    context = container.innerText;
  }

  chrome.runtime.sendMessage({
    type: 'translate',
    text: selected,
    context: context,
    explain: showExplanation,
  }, (response) => {
    if (response && response.translation) {
      showOverlay(response.translation, response.explanation);
    }
  });
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'clearOverlay') {
    const existing = document.getElementById('translation-aid-overlay');
    if (existing) existing.remove();
  } else if (msg.type === 'translateFromMenu') {
    const context = document.body.innerText;
    chrome.runtime.sendMessage({
      type: 'translate',
      text: msg.text,
      context: context,
      explain: showExplanation,
    }, (response) => {
      if (response && response.translation) {
        showOverlay(response.translation, response.explanation);
      }
    });
  }
});
