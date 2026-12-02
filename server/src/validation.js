export const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];
export function validateApplication(body) {
  const errors = [];
  if (!body.company || typeof body.company !== 'string' || !body.company.trim()) errors.push('Company is required');
  if (!body.title || typeof body.title !== 'string' || !body.title.trim()) errors.push('Job title is required');
  if (body.status && !STATUSES.includes(body.status)) errors.push('Invalid status');
  for (const key of ['company','title','location','salary','job_url','description','notes','applied_date','reminder_date']) {
    if (body[key] !== undefined && typeof body[key] !== 'string') errors.push(`${key} must be text`);
    if (typeof body[key] === 'string' && body[key].length > 12000) errors.push(`${key} is too long`);
  }
  return errors;
}
