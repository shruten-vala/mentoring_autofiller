chrome.commands.onCommand.addListener(async (command) => {
  if (command === "random-fill") {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    if (!tab) return;

    // Inject dataset.js and content.js
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      files: ["dataset.js", "content.js"]
    });

    // Send autofill message
    chrome.tabs.sendMessage(tab.id, {
      type: "FILL_FORM"
    });
  }
});
