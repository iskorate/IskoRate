import { Star } from 'lucide-react';

import { cn } from '@/lib/utils';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';

type StarRatingInputProps = {
  value: number;
  onChange: (value: number) => void;
};

export function StarRatingInput({ value, onChange }: StarRatingInputProps) {
  return (
    <div className="flex items-center gap-3">
      <RadioGroup
        className="flex items-center gap-1"
        aria-label="Star rating"
        value={String(value)}
        onValueChange={(next) => onChange(Number(next))}
      >
        {[1, 2, 3, 4, 5].map((stars) => (
          <RadioGroupItem
            key={stars}
            value={String(stars)}
            aria-label={`${stars} ${stars === 1 ? 'star' : 'stars'}`}
            className={cn(
              'size-9 rounded-md border-0 bg-transparent p-0 shadow-none',
              'text-muted-foreground/35 transition-colors hover:text-gold',
              'data-[state=checked]:text-gold',
              'focus-visible:ring-ring/40 focus-visible:ring-[3px]',
              '[&_[data-slot=radio-group-indicator]]:hidden',
            )}
          >
            <Star
              className={cn('size-7', stars <= value ? 'fill-gold text-gold' : 'fill-transparent')}
              aria-hidden="true"
            />
          </RadioGroupItem>
        ))}
      </RadioGroup>
      <span className="text-sm text-muted-foreground">
        {value ? `${value} of 5` : 'Choose a rating'}
      </span>
    </div>
  );
}
