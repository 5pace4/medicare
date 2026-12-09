import { View } from 'react-native';

import type { LatLon } from '@/domain/workout';

import { RouteMap } from './RouteMap';
import { TileMap } from './TileMap';
import { radius, spacing, useTheme } from './theme';
import { Text } from './ui';

export const SHARE_CARD_WIDTH = 340;
export const SHARE_CARD_HEIGHT = 425;

/**
 * The picture a person posts after a workout: bold colour, the route, one big number and a short
 * line of recognition. Fixed size (4:5) so it looks the same everywhere; it is captured to a PNG.
 */
export function WorkoutShareCard({
  sportName,
  dateText,
  highlight,
  doneLabel,
  distance,
  distanceUnit,
  stats,
  route,
  showMap,
  hideEnds,
  onMapSettled,
  footer,
}: {
  sportName: string;
  dateText: string;
  /** A line such as "Longest run yet" or "5 km done"; null when nothing stands out. */
  highlight: string | null;
  doneLabel: string;
  distance: string;
  distanceUnit: string;
  stats: { label: string; value: string }[];
  route: readonly LatLon[];
  showMap: boolean;
  hideEnds: boolean;
  onMapSettled?: () => void;
  footer: string;
}) {
  const theme = useTheme();
  const mapHeight = 190;
  return (
    <View
      collapsable={false}
      style={{
        width: SHARE_CARD_WIDTH,
        height: SHARE_CARD_HEIGHT,
        backgroundColor: theme.band,
        borderRadius: radius.xl,
        overflow: 'hidden',
        padding: 20,
      }}
    >
      {/* Soft shapes behind the content give the card depth without any picture files. */}
      <View
        style={{
          position: 'absolute',
          right: -70,
          top: -70,
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: theme.bandAvatar,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: -60,
          bottom: -80,
          width: 200,
          height: 200,
          borderRadius: 100,
          backgroundColor: theme.bandAvatar,
        }}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: theme.successSoft,
            borderRadius: radius.pill,
            paddingHorizontal: 12,
            paddingVertical: 5,
          }}
        >
          <Text style={{ color: theme.success, fontWeight: '800', fontSize: 14 }}>
            ✓ {doneLabel}
          </Text>
        </View>
        <Text style={{ color: theme.onBandMuted, fontSize: 13 }}>{dateText}</Text>
      </View>

      <View style={{ marginTop: 14, gap: 2 }}>
        <Text style={{ color: theme.onBand, fontSize: 30, fontWeight: '800' }} numberOfLines={1}>
          {sportName}
        </Text>
        {highlight ? (
          <Text style={{ color: theme.onBand, fontSize: 16, fontWeight: '600' }} numberOfLines={1}>
            {highlight}
          </Text>
        ) : null}
      </View>

      <View style={{ marginTop: 14 }}>
        {showMap ? (
          <TileMap
            route={route}
            height={mapHeight}
            interactive={false}
            showEnds={!hideEnds}
            onSettled={onMapSettled}
          />
        ) : (
          <RouteMap route={route} height={mapHeight} showEnds={!hideEnds} />
        )}
      </View>

      <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
        <Text style={{ color: theme.onBand, fontSize: 54, fontWeight: '800', lineHeight: 60 }}>
          {distance}
        </Text>
        <Text style={{ color: theme.onBand, fontSize: 20, fontWeight: '700', paddingBottom: 8 }}>
          {distanceUnit}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', marginTop: spacing.xs }}>
        {stats.map((s) => (
          <View key={s.label} style={{ flex: 1 }}>
            <Text style={{ color: theme.onBandMuted, fontSize: 12 }}>{s.label}</Text>
            <Text style={{ color: theme.onBand, fontSize: 20, fontWeight: '700' }}>{s.value}</Text>
          </View>
        ))}
      </View>

      <Text
        style={{
          position: 'absolute',
          left: 20,
          bottom: 12,
          color: theme.onBandMuted,
          fontSize: 11,
        }}
      >
        {footer}
      </Text>
    </View>
  );
}
