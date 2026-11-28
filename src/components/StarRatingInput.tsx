import { Fragment, useId } from 'react';

type StarRatingInputProps = {
  value: number;
  onChange: (value: number) => void;
};

export function StarRatingInput({ value, onChange }: StarRatingInputProps) {
  const name = useId();

  return (
    <div className="star-input" role="radiogroup" aria-label="Star rating">
      {[5, 4, 3, 2, 1].map((stars) => (
        <Fragment key={stars}>
          <input
            type="radio"
            id={`${name}-${stars}`}
            name={name}
            value={stars}
            checked={value === stars}
            onChange={() => onChange(stars)}
          />
          <label htmlFor={`${name}-${stars}`} aria-label={`${stars} ${stars === 1 ? 'star' : 'stars'}`}>
            <i className="bi bi-star-fill" aria-hidden="true" />
          </label>
        </Fragment>
      ))}
    </div>
  );
}
