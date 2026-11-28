import type { RatingStatus } from '../../shared/constants';
import { Badge } from './ui/badge';

const variants: Record<RatingStatus, 'warning' | 'success' | 'secondary'> = {
  pending: 'warning',
  published: 'success',
  hidden: 'secondary',
};

export function StatusBadge({ status }: { status: RatingStatus }) {
  return <Badge variant={variants[status]}>{status}</Badge>;
}
