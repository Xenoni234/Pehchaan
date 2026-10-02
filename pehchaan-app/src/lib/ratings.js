import 'server-only';

/** Adds one rating to the reviewee's running average. Call inside a transaction. */
export async function applyRating(tx, reviewee, rating) {
  const model = reviewee.role === 'WORKER' ? tx.workerProfile : reviewee.role === 'CONTRACTOR' ? tx.contractorProfile : null;
  if (!model) return;
  const profile = await model.findUnique({ where: { userId: reviewee.id } });
  if (!profile) return;
  const count = profile.ratingCount + 1;
  const avg = (profile.ratingAvg * profile.ratingCount + rating) / count;
  await model.update({
    where: { userId: reviewee.id },
    data: { ratingCount: count, ratingAvg: Math.round(avg * 10) / 10 },
  });
}
