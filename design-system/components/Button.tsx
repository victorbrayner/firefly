'use client';

import React from 'react';
import { tokens } from '../tokens';

type ButtonProps = {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: () => void;
};

export function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled = false,
  onClick,
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      style={{
        padding: `${tokens.spacing[2]}px ${tokens.spacing[4]}px`,
        borderRadius: tokens.radius.md,
        border: isPrimary ? 'none' : `1px solid ${tokens.color.accent}`,
        backgroundColor: isPrimary ? tokens.color.accent : 'transparent',
        color: tokens.color.fg,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {children}
    </button>
  );
}
