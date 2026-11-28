import { View } from 'react-native';

/** Tiny icons drawn with Views (no icon library, no SVG dependency). */

export function TodayIcon({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size * 0.9,
        borderWidth: 2,
        borderColor: color,
        borderRadius: 5,
        overflow: 'hidden',
      }}
    >
      <View style={{ height: size * 0.28, backgroundColor: color }} />
      <View
        style={{
          width: size * 0.22,
          height: size * 0.22,
          borderRadius: size * 0.11,
          backgroundColor: color,
          margin: size * 0.1,
        }}
      />
    </View>
  );
}

export function MedicineIcon({ color, size = 24 }: { color: string; size?: number }) {
  const w = size * 1.05;
  const h = size * 0.5;
  return (
    <View
      style={{
        width: w,
        height: h,
        flexDirection: 'row',
        borderRadius: h / 2,
        borderWidth: 2,
        borderColor: color,
        overflow: 'hidden',
        transform: [{ rotate: '-45deg' }],
      }}
    >
      <View style={{ flex: 1, backgroundColor: color }} />
      <View style={{ flex: 1 }} />
    </View>
  );
}

/** A clipboard with a cross: the doctor visits tab. */
export function VisitIcon({ color, size = 24 }: { color: string; size?: number }) {
  const bar = Math.max(2, size * 0.1);
  return (
    <View
      style={{
        width: size * 0.82,
        height: size,
        borderWidth: 2,
        borderColor: color,
        borderRadius: 5,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          position: 'absolute',
          width: size * 0.4,
          height: bar,
          borderRadius: 1,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: bar,
          height: size * 0.4,
          borderRadius: 1,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function HistoryIcon({ color, size = 24 }: { color: string; size?: number }) {
  const bar = size * 0.22;
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'flex-end' }}>
      {[0.5, 0.95, 0.72].map((h, i) => (
        <View
          key={i}
          style={{
            width: bar,
            height: size * h,
            borderRadius: bar / 2,
            backgroundColor: color,
            marginRight: i < 2 ? size * 0.1 : 0,
          }}
        />
      ))}
    </View>
  );
}

export function PlusIcon({ color, size = 24 }: { color: string; size?: number }) {
  const t = 3;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: size,
          height: t,
          borderRadius: t,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: t,
          height: size,
          borderRadius: t,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function CheckIcon({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <View
      style={{
        width: size * 0.55,
        height: size,
        borderRightWidth: 3,
        borderBottomWidth: 3,
        borderColor: color,
        transform: [{ rotate: '45deg' }, { translateY: -size * 0.12 }],
      }}
    />
  );
}

/** A head and shoulders: the profile, for someone without a name yet. */
export function PersonIcon({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center' }}>
      <View
        style={{
          width: size * 0.42,
          height: size * 0.42,
          borderRadius: size * 0.21,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          marginTop: size * 0.08,
          width: size * 0.84,
          height: size * 0.42,
          borderTopLeftRadius: size * 0.42,
          borderTopRightRadius: size * 0.42,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

type IconProps = { color: string; size?: number };

/** Direction the chevron points. */
export function ChevronIcon({
  color,
  size = 10,
  direction = 'right',
}: IconProps & { direction?: 'right' | 'left' | 'down' | 'up' }) {
  const rotate = { right: '45deg', down: '135deg', left: '225deg', up: '-45deg' }[direction];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderTopWidth: 2.5,
        borderRightWidth: 2.5,
        borderColor: color,
        borderTopRightRadius: 2,
        transform: [{ rotate }],
      }}
    />
  );
}

export function BellIcon({ color, size = 24 }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.66,
          height: size * 0.6,
          borderTopLeftRadius: size * 0.33,
          borderTopRightRadius: size * 0.33,
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
          backgroundColor: color,
          marginTop: size * 0.04,
        }}
      />
      <View
        style={{
          width: size * 0.86,
          height: size * 0.12,
          borderRadius: size * 0.06,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          width: size * 0.2,
          height: size * 0.12,
          borderBottomLeftRadius: size * 0.1,
          borderBottomRightRadius: size * 0.1,
          backgroundColor: color,
          marginTop: size * 0.02,
        }}
      />
    </View>
  );
}

/** A tray with an arrow going in: "save a copy". */
export function BackupIcon({ color, size = 24 }: IconProps) {
  const t = Math.max(2, size * 0.1);
  return (
    <View style={{ width: size, height: size, alignItems: 'center' }}>
      <View style={{ width: t, height: size * 0.46, backgroundColor: color, borderRadius: t }} />
      <View
        style={{
          position: 'absolute',
          top: size * 0.18,
          width: size * 0.3,
          height: size * 0.3,
          borderRightWidth: t,
          borderBottomWidth: t,
          borderColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: size * 0.04,
          width: size * 0.9,
          height: size * 0.3,
          borderWidth: t,
          borderTopWidth: 0,
          borderColor: color,
          borderBottomLeftRadius: size * 0.12,
          borderBottomRightRadius: size * 0.12,
        }}
      />
    </View>
  );
}

export function GlobeIcon({ color, size = 24 }: IconProps) {
  const t = Math.max(2, size * 0.09);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: t,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: size * 0.42,
          height: size,
          borderRadius: size,
          borderWidth: t * 0.8,
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: size,
          height: t * 0.8,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

/** Half-filled circle: light and dark. */
export function ThemeIcon({ color, size = 24 }: IconProps) {
  const t = Math.max(2, size * 0.09);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: t,
        borderColor: color,
        flexDirection: 'row',
        overflow: 'hidden',
      }}
    >
      <View style={{ flex: 1, backgroundColor: color }} />
      <View style={{ flex: 1 }} />
    </View>
  );
}

export function InfoIcon({ color, size = 24 }: IconProps) {
  const t = Math.max(2, size * 0.09);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: t,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        gap: size * 0.06,
      }}
    >
      <View
        style={{ width: size * 0.12, height: size * 0.12, borderRadius: 3, backgroundColor: color }}
      />
      <View
        style={{ width: size * 0.12, height: size * 0.28, borderRadius: 2, backgroundColor: color }}
      />
    </View>
  );
}

export function TrashIcon({ color, size = 24 }: IconProps) {
  const t = Math.max(2, size * 0.09);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.2, height: t, backgroundColor: color, borderRadius: t }} />
      <View style={{ width: size * 0.8, height: t, backgroundColor: color, borderRadius: t }} />
      <View
        style={{
          width: size * 0.6,
          height: size * 0.56,
          borderWidth: t,
          borderTopWidth: 0,
          borderColor: color,
          borderBottomLeftRadius: size * 0.1,
          borderBottomRightRadius: size * 0.1,
        }}
      />
    </View>
  );
}
