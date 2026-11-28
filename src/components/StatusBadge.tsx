import type { RatingStatus } from '../../shared/constants';

const styles: Record<RatingStatus, string> = {
  pending: 'text-bg-warning',
  published: 'text-bg-success',
  hidden: 'text-bg-secondary',
};

export function StatusBadge({ status }: { status: RatingStatus }) {
  return <span className={`badge ${styles[status]}`}>{status}</span>;
}
