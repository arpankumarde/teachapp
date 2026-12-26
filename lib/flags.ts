// Feature switches, off unless the env sets them to "1" or "true".
function on(name: string) {
  const v = process.env[name]?.toLowerCase()
  return v === "1" || v === "true"
}

export const flags = {
  teacherDashboard: on("ENABLE_TEACHER_DASHBOARD"),
  // Sells an item's other access plans, not only its main one.
  extraPlans: on("ENABLE_EXTRA_PLANS"),
  oneOnOne: on("ENABLE_ONE_ON_ONE"),
}
