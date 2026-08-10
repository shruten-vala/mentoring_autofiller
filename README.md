# Mentor Autofill Chrome Extension (v2.0)

Chrome Extension designed for Parul University (UMS) Mentoring Portal to automatically map student Enrollment Numbers and fill both mentoring forms (**1. Meeting Details** and **2. Questions Details**) from the dataset.

## ✨ New Features in v2.0
- **156 Student Dataset Integration**: All student records from `Mentoring_Dataset_156_Students.xlsx` pre-loaded.
- **Auto-Detection by Enrollment Number**: Automatically detects the current student's enrollment number displayed on the webpage and matches their dataset record.
- **Full 2-Tab Support**: Maps and fills all 22 fields across **1. Meeting Details** and **2. Questions Details** forms.
- **Searchable Student List**: Filter and select any of the 156 students by Name or Enrollment Number.
- **Smart Select & Radio Matcher**: Intelligently handles dropdowns (`Academic Category`, `Learner Type`, `Exam Performance`, `Stress Level`) and Radio Buttons (`Parent/Guardian Present?`).
- **Shortcut Support**: Press `Ctrl+M` (or `Cmd+M` on Mac) for instant autofill.

## 📂 Project Structure
- `dataset.js`: 156 student dataset parsed and exported for instant lookup.
- `content.js`: Form detection, label matcher, and DOM field populator for ASP.NET WebForms.
- `popup.html` & `popup.js`: Extension popup UI with student auto-detection, search input, and single-click fill buttons.
- `manifest.json`: Web Extension Manifest V3 configuration.

## 🚀 How to Install
1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** (toggle in top-right corner).
3. Click **Load unpacked**.
4. Select the `mentor-autofill-extension` directory.

## 🔄 How to Update the Dataset (From Excel)
If you add new students or change data in the `Mentoring_Dataset_156_Students.xlsx` file, follow these steps to update the extension:

1. **Open your terminal** in the extension folder.
2. **Activate the Python environment** (only needed once per session):
   ```bash
   source venv/bin/activate
   ```
3. **Run the build script**:
   ```bash
   python3 build_dataset.py
   ```
   *This reads your live Excel file and instantly generates the fresh `dataset.json` and `dataset.js` files!*
4. **Reload the Extension in Chrome**:
   - Go to `chrome://extensions/`
   - Find "Mentor Autofill Extension" and click the little **Refresh (↻) icon**.
   - Refresh the UMS Mentoring page. Your new data is now live!

## 💡 How to Use
1. Open the UMS Mentoring Form page (`ums.paruluniversity.ac.in/...`).
2. Open the **Mentor Autofill** extension popup.
3. Click **⚡ Auto-Fill Current Student** (or select a student from the dropdown list).
4. Both **1. Meeting Details** and **2. Questions Details** form fields will be populated instantly!
