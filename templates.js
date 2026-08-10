// template.js

const BASE = {
  academicCategory: "A. Advanced Learner",
  grievances: "NIL",
  activities: "Sports, Music",
  difficulties: "NIL",
  examPerformance: "Average",
  communication: "No"
};

const SETS = [
  {
    agenda: "Review attendance and placement preparation",
    issues: "Low attendance and inconsistent coding practice",
    opinion: "Needs better time management",
    personality: "Introvert",
    studyPerformance: "Moderate",
    suggestions: "Daily study plan",
    solutionSet: "Weekly progress tracking"
  },
  {
    agenda: "Discuss assignments and project completion",
    issues: "Late submissions",
    opinion: "Must improve consistency",
    personality: "Extrovert",
    studyPerformance: "Average",
    suggestions: "Complete tasks before deadlines",
    solutionSet: "Assignment planner"
  },
  {
    agenda: "Placement skill training",
    issues: "Lack of interview confidence",
    opinion: "Requires mock interviews",
    personality: "Calm and focused",
    studyPerformance: "Satisfactory",
    suggestions: "Practice mock interviews",
    solutionSet: "Weekly mock sessions"
  },
  {
    agenda: "Academic engagement review",
    issues: "Low participation in class",
    opinion: "Should be more active",
    personality: "Reserved",
    studyPerformance: "Moderate",
    suggestions: "Group study participation",
    solutionSet: "Assigned study partner"
  },
  {
    agenda: "Exam strategy discussion",
    issues: "Exam stress",
    opinion: "Needs better revision strategy",
    personality: "Enthusiastic",
    studyPerformance: "Stable",
    suggestions: "Practice previous year papers",
    solutionSet: "Weekly mock tests"
  }
];

export function getRecord(index = null, random = false) {
  let chosen;

  if (random) {
    chosen = SETS[Math.floor(Math.random() * SETS.length)];
  } else {
    chosen = SETS[index] || SETS[0];
  }

  return {
    date: new Date().toLocaleDateString("en-GB"),
    ...BASE,
    ...chosen
  };
}
