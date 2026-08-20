export function checkEligibility(student, internship) {
  if (student.cgpa < internship.min_cgpa)
    return { eligible: false, reason: `CGPA ${student.cgpa} below required ${internship.min_cgpa}` }
  if (internship.branch && student.branch !== internship.branch)
    return { eligible: false, reason: `Branch mismatch: requires ${internship.branch}` }
  if (student.backlogs > internship.max_backlogs)
    return { eligible: false, reason: `Backlogs ${student.backlogs} exceed limit ${internship.max_backlogs}` }
  return { eligible: true, reason: 'All criteria met' }
}

export function skillGap(studentSkills, requiredSkills) {
  return (requiredSkills || []).map(r => {
    const s = studentSkills.find(x => x.skill_name === r.name)
    const score = s ? s.score : 0
    return { skill: r.name, required: r.threshold, actual: score, gap: score < r.threshold }
  })
}