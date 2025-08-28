// Background service worker for Lyric Translation Aid

// Setup context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'translateSelection',
    title: 'Translate selection to Korean',
    contexts: ['selection'],
  });
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'translateSelection' && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      type: 'translateFromMenu',
      text: info.selectionText,
    });
  }
});

// Listen for messages from content script
chrome.runtime.onMessage.addListener(async (msg, sender, sendResponse) => {
  if (msg.type === 'translate') {
    const apiKey = await getApiKey();
    if (!apiKey) {
      sendResponse({ error: 'API key not set' });
      return;
    }
    const prompt = buildPrompt(msg.text, msg.context, msg.explain);
    try {
      const translation = await callOpenAI(apiKey, prompt);
      sendResponse({ translation: translation.translation, explanation: translation.explanation });
    } catch (error) {
      sendResponse({ error: error.message });
    }
    return true;
  } else if (msg.type === 'followUp') {
    const apiKey = await getApiKey();
    const followPrompt = `You previously translated a lyric and provided suggestions. Now the user asks: ${msg.question}. Answer concisely.`;
    try {
      const answer = await callOpenAI(apiKey, followPrompt);
      sendResponse({ answer: answer.translation });
    } catch (error) {
      sendResponse({ error: error.message });
    }
    return true;
  }
});

function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['openaiKey'], (result) => {
      resolve(result.openaiKey);
    });
  });
}

function buildPrompt(selection, context, explain) {
  let basePrompt = `You are a helpful assistant translating English song lyrics into natural Korean. The user has selected the following text:\n"${selection}". Here is the entire song or surrounding lyrics for context:\n"${context}". Provide a concise Korean translation for the selected text. Only output the Korean translation.`;
  if (explain) {
    basePrompt += ' After the translation, briefly explain why you chose this expression.';
  }
  return basePrompt;
}

async function callOpenAI(apiKey, prompt) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a bilingual assistant that translates English song lyrics into Korean.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.4,
    }),
  });
  const data = await response.json();
  const answer = data.choices[0].message.content.trim();
  let translation = answer;
  let explanation = '';
  const parts = answer.split('Explanation:');
  if (parts.length === 2) {
    translation = parts[0].trim();
    explanation = parts[1].trim();
  }
  return { translation, explanation };
}
