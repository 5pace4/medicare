import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * The one icon set: line icons on a 24 grid, 1.8 stroke, round caps and joins, drawn as vector
 * paths so they stay sharp at any size. Add an icon here rather than drawing one from Views.
 */

interface IconProps {
  color: string;
  size?: number;
}

function Icon({
  color,
  size = 24,
  children,
  rotate = 0,
}: IconProps & { children: ReactNode; rotate?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={rotate ? { transform: [{ rotate: `${rotate}deg` }] } : undefined}
    >
      {children}
    </Svg>
  );
}

export function TodayIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Rect x="3" y="5" width="18" height="16" rx="3" />
      <Path d="M8 3v4M16 3v4M3 10h18" />
      <Path d="m9 15 2 2 4-4" />
    </Icon>
  );
}

export function MedicineIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M10.5 20.5 20.5 10.5a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
      <Path d="m8.5 8.5 7 7" />
    </Icon>
  );
}

/** A clipboard with a cross: doctor visits. */
export function VisitIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Rect x="5" y="4" width="14" height="17" rx="3" />
      <Path d="M9 4V3h6v1M12 10v6M9 13h6" />
    </Icon>
  );
}

export function HistoryIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M5 20V10M12 20V4M19 20v-7" />
    </Icon>
  );
}

export function PlusIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function CheckIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  );
}

/** Drawn at twice `size` so callers can keep passing the small sizes they always used. */
export function ChevronIcon({
  color,
  size = 10,
  direction = 'right',
}: IconProps & { direction?: 'right' | 'left' | 'down' | 'up' }) {
  const rotate =
    direction === 'left' ? 180 : direction === 'down' ? 90 : direction === 'up' ? -90 : 0;
  return (
    <Icon color={color} size={size * 2} rotate={rotate}>
      <Path d="m9 5 7 7-7 7" />
    </Icon>
  );
}

export function MinusIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M5 12h14" />
    </Icon>
  );
}

export function BellIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15L6 17Z" />
      <Path d="M10 21h4" />
    </Icon>
  );
}

export function BackupIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
      <Path d="M12 4v11M8 11l4 4 4-4" />
    </Icon>
  );
}

export function GlobeIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </Icon>
  );
}

export function ThemeIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 3a9 9 0 0 1 0 18Z" fill={p.color} />
    </Icon>
  );
}

export function InfoIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 11v5M12 7.5v.01" />
    </Icon>
  );
}

export function TrashIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </Icon>
  );
}

/** A head and shoulders: the profile, for someone without a name yet. */
export function PersonIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4 21a8 8 0 0 1 16 0" />
    </Icon>
  );
}

export function ClockIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 7v5l3 2" />
    </Icon>
  );
}

export function PinIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" />
      <Circle cx="12" cy="9.5" r="2.5" />
    </Icon>
  );
}

export function SearchIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Circle cx="11" cy="11" r="7" />
      <Path d="m20 20-3.5-3.5" />
    </Icon>
  );
}

export function PhoneIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    </Icon>
  );
}

export function ShareIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M12 3v12M8 7l4-4 4 4" />
      <Path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </Icon>
  );
}

export function EditIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Path d="M4 20h4L19 9l-4-4L4 16v4Z" />
    </Icon>
  );
}

export function AlertIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 8v5M12 16.5v.01" />
    </Icon>
  );
}

export function CalendarIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <Rect x="3" y="5" width="18" height="16" rx="3" />
      <Path d="M8 3v4M16 3v4M3 10h18" />
    </Icon>
  );
}

/** Medicine glyphs by form, for the tinted tile (see PillIcon). */
export function FormGlyph({
  form,
  color,
  size,
}: {
  form: 'tablet' | 'capsule' | 'syrup' | 'injection' | 'drops' | 'other' | null | undefined;
  color: string;
  size: number;
}) {
  switch (form) {
    case 'tablet':
      return (
        <Icon color={color} size={size}>
          <Circle cx="12" cy="12" r="8" />
          <Path d="M7.5 12h9" />
        </Icon>
      );
    case 'syrup':
      return (
        <Icon color={color} size={size}>
          <Path d="M9 3h6M10 3v3l-2.5 3.5V19a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2V9.5L14 6V3" />
          <Path d="M7.5 13h9" />
        </Icon>
      );
    case 'injection':
      return (
        <Icon color={color} size={size}>
          <Path d="m18 2 4 4M15 5l4 4M3 21l3-1 10-10-3-3L3 17l0 4Z" />
          <Path d="m9 11 2 2" />
        </Icon>
      );
    case 'drops':
      return (
        <Icon color={color} size={size}>
          <Path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />
        </Icon>
      );
    default:
      return <MedicineIcon color={color} size={size} />;
  }
}
