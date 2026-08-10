// content.js - Mentor Autofill Extension v2.5 (High Performance - Zero CPU Overhead)

(function () {
  console.log("⚡ Mentor Autofill content.js initialized on:", window.location.href);

  let isFilling = false;
  let currentActiveStudent = null;

  function getDataset() {
    if (typeof window !== "undefined" && window.MENTORING_DATASET) {
      return window.MENTORING_DATASET;
    }
    if (typeof MENTORING_DATASET !== "undefined") {
      return MENTORING_DATASET;
    }
    return {};
  }

  function normalize(str) {
    if (!str) return "";
    return String(str).toLowerCase().replace(/[^a-z0-9]/g, "").trim();
  }

  function triggerEvents(el) {
    if (!el) return;
    try {
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      if (typeof window.jQuery !== "undefined") {
        window.jQuery(el).trigger("change").trigger("input");
      }
    } catch (e) {}
  }

  function getAllDocs() {
    const docs = [document];
    try {
      const iframes = Array.from(document.querySelectorAll("iframe, frame"));
      for (let i = 0; i < iframes.length; i++) {
        try {
          const fDoc = iframes[i].contentDocument || iframes[i].contentWindow?.document;
          if (fDoc) docs.push(fDoc);
        } catch (e) {}
      }
    } catch (e) {}
    return docs;
  }

  // -------------------------------------------------------------
  // 1. AUTO-DETECT ENROLLMENT NUMBER FROM WEBPAGE
  // -------------------------------------------------------------
  function detectEnrollmentNo() {
    const dataset = getDataset();
    if (!dataset || Object.keys(dataset).length === 0) return null;

    const docs = getAllDocs();
    for (let d = 0; d < docs.length; d++) {
      const doc = docs[d];
      const text = doc.body ? doc.body.innerText : "";
      for (const enrollNo in dataset) {
        if (text.includes(enrollNo)) {
          return enrollNo;
        }
      }
      const html = doc.body ? doc.body.innerHTML : "";
      for (const enrollNo in dataset) {
        if (html.includes(enrollNo)) {
          return enrollNo;
        }
      }
    }
    return null;
  }

  // -------------------------------------------------------------
  // 2. LOCATE FORM CONTROL (PLACEHOLDER, LABEL, ID)
  // -------------------------------------------------------------
  function findControl(labels, placeholders) {
    const docs = getAllDocs();

    for (let d = 0; d < docs.length; d++) {
      const doc = docs[d];

      // 1. Placeholder Search
      if (placeholders && placeholders.length > 0) {
        for (let p = 0; p < placeholders.length; p++) {
          const normPh = normalize(placeholders[p]);
          const inputs = Array.from(doc.querySelectorAll("input:not([type=hidden]), textarea, select"));
          for (let i = 0; i < inputs.length; i++) {
            const input = inputs[i];
            if (input.placeholder && normalize(input.placeholder).includes(normPh)) {
              return input;
            }
          }
        }
      }

      // 2. Label Search
      if (labels && labels.length > 0) {
        const normLabels = labels.map(l => normalize(l));
        const candidates = Array.from(
          doc.querySelectorAll("label, th, td, span, div.form-group, div, strong, b, h4, h5, a, p")
        );

        for (let nl = 0; nl < normLabels.length; nl++) {
          const normL = normLabels[nl];
          for (let c = 0; c < candidates.length; c++) {
            const cand = candidates[c];
            const text = normalize(cand.textContent).replace(/^\d+\s*/, '');
            if (text && text.includes(normL)) {
              if (cand.tagName && cand.tagName.toLowerCase() === "label" && cand.htmlFor) {
                const el = doc.getElementById(cand.htmlFor);
                if (el) return el;
              }

              const inner = cand.querySelector("input:not([type=hidden]), textarea, select");
              if (inner) return inner;

              let sib = cand.nextElementSibling;
              let count = 0;
              while (sib && count < 5) {
                const sibInput = sib.querySelector?.("input:not([type=hidden]), textarea, select") ||
                                 (sib.matches?.("input:not([type=hidden]), textarea, select") ? sib : null);
                if (sibInput) return sibInput;
                sib = sib.nextElementSibling;
                count++;
              }

              const container = cand.closest(".form-group, tr, td, .row, div");
              if (container) {
                const containerInput = container.querySelector("input:not([type=hidden]), textarea, select");
                if (containerInput && containerInput !== cand) return containerInput;
              }
            }
          }
        }
      }
    }

    return null;
  }

  // -------------------------------------------------------------
  // 3. SET CONTROL VALUES
  // -------------------------------------------------------------
  function setSelectValue(selectEl, value, synonymMap) {
    if (!selectEl) return false;

    const opts = selectEl.options ? Array.from(selectEl.options) : Array.from(selectEl.querySelectorAll?.("option") || []);
    if (!opts || opts.length === 0) return false;

    const targetVal = String(value).trim();
    let targetList = [targetVal];
    if (synonymMap && synonymMap[targetVal]) {
      targetList = [...targetList, ...synonymMap[targetVal]];
    }

    const normTargets = targetList.map(t => normalize(t));
    let bestOption = null;

    for (let t = 0; t < normTargets.length; t++) {
      const targetNormItem = normTargets[t];
      for (let i = 0; i < opts.length; i++) {
        const opt = opts[i];
        const optValNorm = normalize(opt.value);
        const optTextNorm = normalize(opt.text || opt.textContent);

        if (optValNorm === targetNormItem || optTextNorm === targetNormItem) {
          bestOption = opt;
          break;
        }

        if (optTextNorm && targetNormItem && (optTextNorm.includes(targetNormItem) || targetNormItem.includes(optTextNorm))) {
          bestOption = opt;
        }
      }
      if (bestOption) break;
    }

    if (!bestOption && opts.length > 1) {
      if (normTargets.some(t => t.includes("advanced") || t.includes("fast") || t.startsWith("a"))) {
        for (let i = 0; i < opts.length; i++) {
          const opt = opts[i];
          const t = normalize(opt.text || opt.textContent);
          if (t.includes("fast") || t.includes("advanced") || t.startsWith("a") || opt.value === "1") { bestOption = opt; break; }
        }
      } else if (normTargets.some(t => t.includes("mediocre") || t.includes("average") || t.startsWith("b"))) {
        for (let i = 0; i < opts.length; i++) {
          const opt = opts[i];
          const t = normalize(opt.text || opt.textContent);
          if (t.includes("mediocre") || t.includes("average") || t.startsWith("b") || opt.value === "2") { bestOption = opt; break; }
        }
      } else if (normTargets.some(t => t.includes("slow") || t.startsWith("c"))) {
        for (let i = 0; i < opts.length; i++) {
          const opt = opts[i];
          const t = normalize(opt.text || opt.textContent);
          if (t.includes("slow") || t.startsWith("c") || opt.value === "3") { bestOption = opt; break; }
        }
      }
    }

    if (bestOption) {
      if (selectEl.value !== bestOption.value) {
        selectEl.value = bestOption.value;
        triggerEvents(selectEl);
      }
      return true;
    }

    return false;
  }

  function setRadioValue(labels, value) {
    if (!value) return false;
    const targetNorm = normalize(value);
    const docs = getAllDocs();

    for (let d = 0; d < docs.length; d++) {
      const doc = docs[d];
      for (let k = 0; k < labels.length; k++) {
        const normKw = normalize(labels[k]);
        const candidates = Array.from(doc.querySelectorAll("label, span, td, div"));
        for (let c = 0; c < candidates.length; c++) {
          const cand = candidates[c];
          if (normalize(cand.textContent).includes(normKw)) {
            const container = cand.closest(".form-group, tr, td, div") || cand.parentElement;
            if (container) {
              const radios = Array.from(container.querySelectorAll("input[type=radio]"));
              for (let r = 0; r < radios.length; r++) {
                const radio = radios[r];
                const rLabel = radio.labels?.[0]?.textContent || radio.nextSibling?.textContent || radio.value;
                const normRLabel = normalize(rLabel);
                if (normRLabel.includes(targetNorm) || (targetNorm === "no" && radio.value === "No") || (targetNorm === "yes" && radio.value === "Yes")) {
                  if (!radio.checked) {
                    radio.checked = true;
                    triggerEvents(radio);
                  }
                  return true;
                }
              }
            }
          }
        }
      }
    }
    return false;
  }

  function setInputValue(el, value) {
    if (!el || !value) return false;
    if (el.value !== value) {
      el.value = value;
      triggerEvents(el);
    }
    return true;
  }

  // -------------------------------------------------------------
  // 4. FIELD DEFINITIONS MATRIX
  // -------------------------------------------------------------
  const FIELD_DEFS = [
    // TAB 1: Meeting Details
    { key: "dateOfMentoring", labels: ["Date Of Mentoring", "Date"], placeholders: ["Date Of Mentoring"] },
    { key: "nextMentoringDate", labels: ["Next Mentoring Date"], placeholders: ["Enter Next Mentoring Date"] },
    {
      key: "learnerType",
      labels: ["Learner Type"],
      placeholders: ["Select Learner Type"],
      isSelect: true,
      synonyms: {
        "Advanced Learner": ["Fast", "Advanced Learner", "Advanced", "A. Advanced Learner", "Fast Learner"],
        "Slow Learner": ["Slow", "Slow Learner", "C. Slow Learner"],
        "Mediocre Learner": ["Mediocre", "Mediocre Learner", "Average", "B. Mediocre Learner"]
      }
    },
    {
      key: "stressLevel",
      labels: ["Stress Level"],
      placeholders: ["Select Stress Level"],
      isSelect: true,
      synonyms: {
        "No Stress": ["No Stress", "No", "None"],
        "Moderate Stress": ["Moderate Stress", "Moderate"],
        "High Stress": ["High Stress", "High"]
      }
    },
    { key: "agenda", labels: ["Mentoring Meeting Agenda", "Agenda"], placeholders: ["Enter Mentoring Meeting Agenda"] },
    { key: "issuesDiscussed", labels: ["Issued Discussed", "Issues Discussed", "Issue Discussed"], placeholders: ["Enter Issued Discussed", "Enter Issues Discussed"] },
    { key: "menteeOpinion", labels: ["Mentee's Opinion", "Mentee Opinion"], placeholders: ["Enter Mentee's Opinion"] },
    { key: "parentPresent", labels: ["Parent/Guardian Present?", "Parent Present"], isRadio: true },
    { key: "specialRemarksCoordinator", labels: ["Special Remarks for Mentor Coordinator"], placeholders: ["Enter Special Remarks for Mentor Coordinator"] },
    { key: "specialRemarksMentor", labels: ["Special Remarks for Mentor"], placeholders: ["Enter Special Remarks for Mentor"] },
    { key: "mentorOpinion", labels: ["Mentor's Opinion", "Mentor Opinion"], placeholders: ["Enter Mentor's Opinion"] },
    { key: "otherRemarks", labels: ["Other Remarks"], placeholders: ["Enter Other Remarks"] },

    // TAB 2: Questions Details
    {
      key: "academicCategory",
      labels: ["Academic Category of a Student", "Academic Category", "1. Academic Category"],
      placeholders: ["Select Option"],
      isSelect: true,
      synonyms: {
        "A. Advanced Learner": ["A. Advanced Learner", "Advanced Learner", "Advanced", "Fast"],
        "B. Mediocre Learner": ["B. Mediocre Learner", "Mediocre Learner", "Mediocre", "Average"],
        "C. Slow Learner": ["C. Slow Learner", "Slow Learner", "Slow"]
      }
    },
    { key: "personalityAttributes", labels: ["Personality Attributes", "2. Personality Attributes"], placeholders: ["Enter Personality Attributes"] },
    { key: "studentGrievances", labels: ["Students Grievances", "Student Grievances", "3. Students Grievances"], placeholders: ["Enter Students Grievances", "Enter Student Grievances"] },
    { key: "cocurricularActivities", labels: ["Interest in Co-curricular", "Extra-curricular", "4. Interest in Co-curricular"], placeholders: ["Enter Interest in Co-curricular"] },
    { key: "attendance", labels: ["Attendance", "5. Attendance"], placeholders: ["Enter Attendance"] },
    { key: "subjectDifficulties", labels: ["Difficulties in Subjects", "6. Difficulties in Subjects"], placeholders: ["Enter Difficulties in Subjects"] },
    { key: "studyPerformance", labels: ["Study Performance", "7. Study Performance"], placeholders: ["Enter Study Performance"] },
    {
      key: "examPerformance",
      labels: ["Performance in Exams", "8. Performance in Exams"],
      placeholders: ["Select Rating"],
      isSelect: true,
      synonyms: {
        "Excellent": ["Excellent", "5"],
        "Very good": ["Very good", "Very Good", "4"],
        "Good": ["Good", "3"],
        "Average": ["Average", "2"],
        "Fair": ["Fair", "Poor", "1"]
      }
    },
    {
      key: "communicationProblem",
      labels: ["Communication Problem", "9. Communication Problem"],
      placeholders: ["Select Yes/No"],
      isSelect: true,
      synonyms: {
        "No": ["No", "0"],
        "Yes": ["Yes", "1"]
      }
    },
    { key: "suggestionsToMentee", labels: ["Suggestions to the mentee", "Suggestions", "10. Suggestions"], placeholders: ["Enter Suggestions to the mentee"] }
  ];

  function fillAllFields(studentData) {
    if (isFilling || !studentData) return { success: false, message: "Busy or student data missing" };
    isFilling = true;

    try {
      currentActiveStudent = studentData;
      let filledCount = 0;

      const now = new Date();
      const dateFormatted = now.toLocaleDateString("en-GB").replace(/\//g, "-") + " " + now.toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit' });
      const dateOfMentoring = studentData.dateOfMentoring || dateFormatted;

      // 1. Primary Locator Fill
      for (let i = 0; i < FIELD_DEFS.length; i++) {
        const def = FIELD_DEFS[i];
        let val = studentData[def.key];
        if (def.key === "dateOfMentoring" && !val) val = dateOfMentoring;

        if (!val && val !== 0) continue;

        if (def.isRadio) {
          if (setRadioValue(def.labels, val)) filledCount++;
        } else {
          const el = findControl(def.labels, def.placeholders);
          if (el) {
            const tag = el.tagName ? el.tagName.toLowerCase() : "";
            if (def.isSelect || tag === "select") {
              if (setSelectValue(el, val, def.synonyms)) filledCount++;
            } else if (tag === "input" && el.type === "radio") {
              if (setRadioValue(def.labels, val)) filledCount++;
            } else {
              if (setInputValue(el, val)) filledCount++;
            }
          } else if (def.isRadio) {
            if (setRadioValue(def.labels, val)) filledCount++;
          }
        }
      }

      // 2. Positional Fallback if zero or partial fields were filled
      if (filledCount < 3) {
        const docs = getAllDocs();
        for (let d = 0; d < docs.length; d++) {
          const doc = docs[d];
          const textareas = Array.from(doc.querySelectorAll("textarea"));
          const selects = Array.from(doc.querySelectorAll("select"));

          const textareaValues = [
            studentData.agenda, studentData.issuesDiscussed, studentData.menteeOpinion,
            studentData.specialRemarksCoordinator, studentData.specialRemarksMentor,
            studentData.mentorOpinion, studentData.otherRemarks,
            studentData.personalityAttributes, studentData.studentGrievances,
            studentData.cocurricularActivities, studentData.attendance,
            studentData.subjectDifficulties, studentData.studyPerformance,
            studentData.suggestionsToMentee
          ].filter(Boolean);

          for (let t = 0; t < textareaValues.length; t++) {
            if (textareas[t]) {
              if (setInputValue(textareas[t], textareaValues[t])) filledCount++;
            }
          }

          const selectValues = [
            { val: studentData.learnerType, syn: FIELD_DEFS[2].synonyms },
            { val: studentData.stressLevel, syn: FIELD_DEFS[3].synonyms },
            { val: studentData.academicCategory, syn: FIELD_DEFS[12].synonyms },
            { val: studentData.examPerformance, syn: FIELD_DEFS[19].synonyms },
            { val: studentData.communicationProblem, syn: FIELD_DEFS[20].synonyms }
          ];

          for (let s = 0; s < selectValues.length; s++) {
            const item = selectValues[s];
            if (selects[s] && item.val) {
              if (setSelectValue(selects[s], item.val, item.syn)) filledCount++;
            }
          }
        }
      }

      return {
        success: true,
        studentName: studentData.studentName,
        enrollmentNo: studentData.enrollmentNo,
        fieldsFilled: filledCount
      };
    } finally {
      isFilling = false;
    }
  }

  // Global function for cross-frame invocation
  window.__mentorAutofillFill = function (msg) {
    const dataset = getDataset();
    let student = null;

    if (msg.enrollmentNo) {
      student = dataset[msg.enrollmentNo];
    } else if (msg.random) {
      const keys = Object.keys(dataset);
      const randomKey = keys[Math.floor(Math.random() * keys.length)];
      student = dataset[randomKey];
    } else {
      const detected = detectEnrollmentNo();
      if (detected) student = dataset[detected];
    }

    if (!student) {
      return { success: false, message: "Student enrollment not found in dataset." };
    }

    return fillAllFields(student);
  };

  // Safe Click Listener for Tab Switches (No infinite MutationObserver loop!)
  document.addEventListener("click", (e) => {
    const target = e.target;
    if (target && target.textContent && (target.textContent.includes("Questions Details") || target.textContent.includes("Meeting Details"))) {
      setTimeout(() => {
        if (currentActiveStudent) {
          fillAllFields(currentActiveStudent);
        }
      }, 300);
    }
  });

  // Runtime listener
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "GET_DETECTED_STUDENT") {
      const dataset = getDataset();
      const detectedEnrollNo = detectEnrollmentNo();
      const student = detectedEnrollNo ? dataset[detectedEnrollNo] : null;
      sendResponse({ detectedEnrollNo, student });
      return true;
    }

    if (msg.type === "FILL_FORM") {
      const res = window.__mentorAutofillFill(msg);
      sendResponse(res);
      return true;
    }
  });

})();
