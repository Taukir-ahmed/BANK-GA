export function getMaxMarks(sheet) {
  if (Number.isFinite(sheet.maxMarks)) return sheet.maxMarks;
  return sheet.questions.reduce((n, q) => n + (q.marks ?? 1), 0);
}

export function gradeMock(sheet, picks, time, reason = 'submitted') {
  let correct = 0;
  let attempted = 0;
  let positiveMarks = 0;
  let penaltyMarks = 0;
  const negRatio = sheet.negativeRatio ?? sheet.negativeMark ?? 0.25;

  sheet.questions.forEach((q, i) => {
    const w = q.marks ?? 1;
    const valid = Number.isInteger(picks[i]) && picks[i] >= 0 && picks[i] < q.options.length;
    if (!valid) return;
    attempted++;
    if (picks[i] === q.answer) {
      correct++;
      positiveMarks += w;
    } else {
      penaltyMarks += w * negRatio;
    }
  });

  const wrong = attempted - correct;
  const maxMarks = getMaxMarks(sheet);
  const netScore = Number((positiveMarks - penaltyMarks).toFixed(2));
  return {
    score: correct,
    netScore,
    positiveMarks: Number(positiveMarks.toFixed(2)),
    penaltyMarks: Number(penaltyMarks.toFixed(2)),
    maxMarks,
    correct,
    wrong,
    unattempted: sheet.questions.length - attempted,
    total: sheet.questions.length,
    picks,
    time,
    mode: 'mock',
    reason,
    at: Date.now(),
  };
}

export function remainingSeconds(deadline, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
