import json
import pandas as pd
import math

# Mapping between Excel column headers and JSON keys
COLUMN_MAP = {
    'Sr No': 'srNo',
    'Enrollment No': 'enrollmentNo',
    'Name Of Student': 'studentName',
    'Date Of Mentoring': 'dateOfMentoring',
    'Next Mentoring Date': 'nextMentoringDate',
    'Learner Type': 'learnerType',
    'Stress Level': 'stressLevel',
    'Mentoring Meeting Agenda': 'agenda',
    'Issued Discussed': 'issuesDiscussed',
    "Mentee's Opinion": 'menteeOpinion',
    'Parent/Guardian Present?': 'parentPresent',
    'Special Remarks for Mentor Coordinator': 'specialRemarksCoordinator',
    'Special Remarks for Mentor': 'specialRemarksMentor',
    "Mentor's Opinion": 'mentorOpinion',
    'Other Remarks': 'otherRemarks',
    'Q1 Academic Category': 'academicCategory',
    'Q2 Personality Attributes': 'personalityAttributes',
    'Q3 Student Grievances': 'studentGrievances',
    'Q4 Interest in Co-curricular/Extra-curricular activities': 'cocurricularActivities',
    'Q5 Attendance': 'attendance',
    'Q6 Difficulties in Subjects': 'subjectDifficulties',
    'Q7 Study Performance': 'studyPerformance',
    'Q8 Performance in Exams': 'examPerformance',
    'Q9 Communication Problem': 'communicationProblem',
    'Q10 Suggestions to the mentee': 'suggestionsToMentee'
}

def clean_value(val):
    if pd.isna(val) or val is None:
        return ""
    if isinstance(val, float):
        # convert floats that are actually integers to int strings
        if val.is_integer():
            return str(int(val))
    return str(val).strip()

def build():
    excel_file = 'Mentoring_Dataset_156_Students.xlsx'
    print(f"Reading {excel_file}...")
    
    try:
        df = pd.read_excel(excel_file)
    except FileNotFoundError:
        print(f"Error: {excel_file} not found. Please ensure it is in the same directory.")
        return
    except ImportError:
        print("Error: Missing required libraries. Please run: pip install pandas openpyxl")
        return

    dataset = {}
    
    for index, row in df.iterrows():
        # Get enrollment number (must be a valid string)
        enroll_no = clean_value(row.get('Enrollment No'))
        if not enroll_no:
            continue
            
        student_data = {}
        for excel_col, json_key in COLUMN_MAP.items():
            val = row.get(excel_col, "")
            student_data[json_key] = clean_value(val)
            
        # Use enrollment number as the key
        dataset[enroll_no] = student_data

    # 1. Generate dataset.json
    print("Writing dataset.json...")
    with open('dataset.json', 'w', encoding='utf-8') as f:
        json.dump(dataset, f, indent=2)

    # 2. Generate dataset.js (for the extension)
    data_list = list(dataset.values())
    js_code = f"""// Mentoring Dataset ({len(dataset)} Students)
var MENTORING_DATASET = {json.dumps(dataset, indent=2)};

var MENTORING_LIST = {json.dumps(data_list, indent=2)};

if (typeof window !== 'undefined') {{
  window.MENTORING_DATASET = MENTORING_DATASET;
  window.MENTORING_LIST = MENTORING_LIST;
}}
"""
    
    print("Writing dataset.js...")
    with open('dataset.js', 'w', encoding='utf-8') as f:
        f.write(js_code)
        
    print(f"✅ Successfully converted {len(dataset)} records from Excel to dataset.json and dataset.js!")

if __name__ == "__main__":
    build()
