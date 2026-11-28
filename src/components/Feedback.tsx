import type { FeedbackState } from '../types';

type FeedbackProps = {
  feedback: FeedbackState;
  className?: string;
};

export function Feedback({ feedback, className = '' }: FeedbackProps) {
  if (!feedback) return null;

  return (
    <div className={`alert alert-${feedback.type} py-2 small mb-3 ${className}`.trim()} role="status">
      {feedback.message}
    </div>
  );
}
