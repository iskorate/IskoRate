import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';

import { Alert } from './ui/alert';
import type { FeedbackState } from '../types';

type FeedbackProps = {
  feedback: FeedbackState;
  className?: string;
};

const variants = {
  success: { variant: 'success' as const, Icon: CircleCheck },
  danger: { variant: 'destructive' as const, Icon: CircleAlert },
  warning: { variant: 'warning' as const, Icon: TriangleAlert },
};

export function Feedback({ feedback, className }: FeedbackProps) {
  if (!feedback) return null;

  const { variant, Icon } = variants[feedback.type];

  return (
    <Alert variant={variant} role="status" className={className}>
      <Icon aria-hidden="true" />
      <span className="col-start-2">{feedback.message}</span>
    </Alert>
  );
}
