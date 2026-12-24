import type { ButtonHTMLAttributes } from 'react';
import { AllowedIcon, type AllowedIconName } from './icons.tsx';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger';

type BaseButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> & {
  readonly variant?: ButtonVariant;
  readonly fullWidth?: boolean;
};

/**
 * UX11 discriminated union: a Button must be EITHER text-only OR icon-only, never both.
 */
export type TextOnlyButtonProps = BaseButtonProps & {
  readonly content: 'text';
  readonly label: string;
  readonly icon?: never;
  readonly accessibleName?: never;
};

export type IconOnlyButtonProps = BaseButtonProps & {
  readonly content: 'icon';
  readonly icon: AllowedIconName;
  readonly accessibleName: string;
  readonly label?: never;
};

export type ButtonProps = TextOnlyButtonProps | IconOnlyButtonProps;

export function Button(props: ButtonProps) {
  const { variant = 'primary', fullWidth = false, className, type = 'button' } = props;

  const classes = [
    'tic-btn',
    `tic-btn--${variant}`,
    props.content === 'icon' ? 'tic-btn--icon' : '',
    fullWidth ? 'tic-btn--full' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  if (props.content === 'icon') {
    const {
      content: iconContent,
      icon,
      accessibleName,
      variant: iconVariant,
      fullWidth: iconFullWidth,
      className: iconClassName,
      type: iconType,
      ...buttonAttrs
    } = props;
    void iconContent;
    void iconVariant;
    void iconFullWidth;
    void iconClassName;
    void iconType;
    return (
      <button {...buttonAttrs} type={type} className={classes} aria-label={accessibleName}>
        <AllowedIcon name={icon} size={18} />
      </button>
    );
  }

  const {
    content: textContent,
    label,
    variant: textVariant,
    fullWidth: textFullWidth,
    className: textClassName,
    type: textType,
    ...buttonAttrs
  } = props;
  void textContent;
  void textVariant;
  void textFullWidth;
  void textClassName;
  void textType;

  return (
    <button {...buttonAttrs} type={type} className={classes}>
      {label}
    </button>
  );
}
