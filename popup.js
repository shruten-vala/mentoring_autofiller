document.addEventListener("DOMContentLoaded", async () => {
  const detectedBox = document.getElementById("detected-box");
  const btnAutofillDetected = document.getElementById("btn-autofill-detected");
  const studentSearch = document.getElementById("student-search");
  const studentSelect = document.getElementById("student-select");
  const btnFillSelected = document.getElementById("btn-fill-selected");
  const btnRandom = document.getElementById("btn-random");
  const statusMsg = document.getElementById("status");

  let detectedEnrollment = null;
  const datasetList = window.MENTORING_LIST || [];

  function showStatus(text, isError = false) {
    statusMsg.textContent = text;
    statusMsg.className = `status-msg ${isError ? "error" : "success"}`;
    setTimeout(() => {
      statusMsg.className = "status-msg";
    }, 6000);
  }

  function renderSelectOptions(filter = "") {
    studentSelect.innerHTML = "";
    const term = filter.toLowerCase().trim();

    const filtered = datasetList.filter(s =>
      (s.studentName && s.studentName.toLowerCase().includes(term)) ||
      (s.enrollmentNo && s.enrollmentNo.includes(term))
    );

    if (filtered.length === 0) {
      const opt = document.createElement("option");
      opt.textContent = "-- No matching student found --";
      opt.disabled = true;
      studentSelect.appendChild(opt);
      return;
    }

    filtered.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.enrollmentNo;
      opt.textContent = `${s.enrollmentNo} - ${s.studentName}`;
      studentSelect.appendChild(opt);
    });

    if (filtered.length > 0) {
      studentSelect.selectedIndex = 0;
    }
  }

  renderSelectOptions();

  studentSearch.addEventListener("input", (e) => {
    renderSelectOptions(e.target.value);
  });

  async function executeFastFill(tabId, payload) {
    // 1. Direct message attempt (lightning fast ~5ms)
    const directRes = await new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, { type: "FILL_FORM", ...payload }, (res) => {
        if (chrome.runtime.lastError || !res) {
          resolve(null);
        } else {
          resolve(res);
        }
      });
    });

    if (directRes && directRes.success && directRes.fieldsFilled > 0) {
      return directRes;
    }

    // 2. Multi-frame script injection fallback if message missed
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tabId, allFrames: true },
        files: ["dataset.js", "content.js"]
      });

      const results = await chrome.scripting.executeScript({
        target: { tabId: tabId, allFrames: true },
        func: (msgData) => {
          if (typeof window.__mentorAutofillFill === "function") {
            return window.__mentorAutofillFill(msgData);
          }
          return null;
        },
        args: [payload]
      });

      let bestResult = null;
      if (results && results.length > 0) {
        for (const frameRes of results) {
          const res = frameRes.result;
          if (res && res.success && res.fieldsFilled > 0) {
            return res;
          }
          if (res && res.success) {
            bestResult = res;
          }
        }
      }
      return bestResult || directRes || { success: false, message: "No form fields found on page." };
    } catch (e) {
      return directRes || { success: false, message: "Error: " + e.message };
    }
  }

  async function handleFill(payload) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) {
      showStatus("No active browser tab found.", true);
      return;
    }

    const res = await executeFastFill(tab.id, payload);

    if (res && res.success && res.fieldsFilled > 0) {
      showStatus(`✅ Filled ${res.fieldsFilled} fields for ${res.studentName} (${res.enrollmentNo})!`);
    } else if (res && res.success) {
      showStatus(`⚠️ Selected ${res.studentName}, but no visible inputs found in active tab.`, true);
    } else {
      showStatus(res?.message || "Failed to fill form.", true);
    }
  }

  // Detect current student on load
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, { type: "GET_DETECTED_STUDENT" }, async (res) => {
        if (res && res.detectedEnrollNo && res.student) {
          detectedEnrollment = res.detectedEnrollNo;
          detectedBox.innerHTML = `🎯 <strong>Detected Student:</strong><br><span class="detected-name">${res.student.studentName}</span><br><span class="detected-enroll">Enrollment: ${res.detectedEnrollNo}</span>`;
          btnAutofillDetected.style.display = "flex";
        } else {
          // Fallback multi-frame detection
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id, allFrames: true },
              files: ["dataset.js", "content.js"]
            });
            chrome.tabs.sendMessage(tab.id, { type: "GET_DETECTED_STUDENT" }, (retryRes) => {
              if (retryRes && retryRes.detectedEnrollNo && retryRes.student) {
                detectedEnrollment = retryRes.detectedEnrollNo;
                detectedBox.innerHTML = `🎯 <strong>Detected Student:</strong><br><span class="detected-name">${retryRes.student.studentName}</span><br><span class="detected-enroll">Enrollment: ${retryRes.detectedEnrollNo}</span>`;
                btnAutofillDetected.style.display = "flex";
              } else {
                detectedBox.innerHTML = `ℹ️ <span>Select student from list below:</span>`;
              }
            });
          } catch (e) {
            detectedBox.innerHTML = `ℹ️ <span>Select student from list below:</span>`;
          }
        }
      });
    }
  } catch (e) {
    detectedBox.innerHTML = `⚠️ <span>Open UMS mentoring page to auto-detect student.</span>`;
  }

  btnAutofillDetected.onclick = () => {
    handleFill({ enrollmentNo: detectedEnrollment });
  };

  btnFillSelected.onclick = () => {
    const selectedVal = studentSelect.value;
    if (!selectedVal) {
      showStatus("Please select a student from the list first.", true);
      return;
    }
    handleFill({ enrollmentNo: selectedVal });
  };

  btnRandom.onclick = () => {
    handleFill({ random: true });
  };
});
