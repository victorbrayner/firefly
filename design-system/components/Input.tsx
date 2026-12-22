import React from 'react';
import { tokens } from '../tokens';

type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export function Input(props: InputProps) {
  return (
    <input
      {...props}
      style={{
        padding: `${tokens.spacing[2]}px ${tokens.spacing[3]}px`,
        borderRadius: tokens.radius.md,
        border: `1px solid ${tokens.color.muted}`,
        backgroundColor: tokens.color.bg,
        color: tokens.color.fg,
      }}
    />
  );
}
