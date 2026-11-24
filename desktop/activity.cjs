function activityReport(jobs, version) {
  return JSON.stringify({ application: 'JUST SERVER SERVICE', version, exportedAt: new Date().toISOString(), note: 'Session activity only. Folder paths, server addresses, credentials and error bodies are omitted.', transfers: jobs.map(({ name, state, bytes, total, created }) => ({ name, state, bytes, total, created })) }, null, 2);
}
module.exports = { activityReport };
