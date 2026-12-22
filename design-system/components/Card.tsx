import React from 'react';
import { tokens } from '../tokens';

type CardProps = {
  children: React.ReactNode;
};

export function Card({ children }: CardProps) {
  return (
    <div
      style={{
        padding: tokens.spacing[4],
        borderRadius: tokens.radius.lg,
        border: `1px solid ${tokens.color.muted}`,
        backgroundColor: tokens.color.bg,
        color: tokens.color.fg,
      }}
    >
      {children}
    </div>
  );
}
