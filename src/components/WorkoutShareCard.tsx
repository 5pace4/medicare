import { Image, View } from 'react-native';

import type { LatLon } from '@/domain/workout';

import { RouteMap } from './RouteMap';
import { TileMap } from './TileMap';
import { radius, spacing, useTheme } from './theme';
import { Text } from './ui';

export const SHARE_CARD_WIDTH = 340;
export const SHARE_CARD_HEIGHT = 453;

/**
 * The picture a person posts after a workout: bold colour, the route, one big number and a short
 * line of recognition. Fixed size (3:4) so it looks the same everywhere; it is captured to a PNG.
 */
export function WorkoutShareCard({
  sportName,
  dateText,
  highlight,
  distance,
  distanceUnit,
  stats,
  route,
  showMap,
  hideEnds,
  onMapSettled,
  brand,
}: {
  sportName: string;
  dateText: string;
  /** A line such as "Longest run yet" or "5 km done"; null when nothing stands out. */
  highlight: string | null;
  distance: string;
  distanceUnit: string;
  stats: { label: string; value: string }[];
  route: readonly LatLon[];
  showMap: boolean;
  hideEnds: boolean;
  onMapSettled?: () => void;
  /** The app name next to the logo. */
  brand: string;
}) {
  const theme = useTheme();
  const mapHeight = 140;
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
        {/* Brand lockup: the app logo and name, top-left where the eye starts and a crop is least likely to cut it. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Image
            accessibilityIgnoresInvertColors
            source={require('../../assets/images/icon.png')}
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              borderWidth: 2,
              borderColor: theme.bandAvatar,
            }}
          />
          <Text
            style={{ color: theme.onBand, fontSize: 17, fontWeight: '800', letterSpacing: 0.3 }}
          >
            {brand}
          </Text>
        </View>
        <Text style={{ color: theme.onBandMuted, fontSize: 13, fontWeight: '600' }}>
          {dateText}
        </Text>
      </View>

      <View style={{ marginTop: 16, gap: 2 }}>
        <Text style={{ color: theme.onBand, fontSize: 30, fontWeight: '800' }} numberOfLines={1}>
          {sportName}
        </Text>
        {highlight ? (
          <Text
            style={{ color: theme.onBand, fontSize: 16, fontWeight: '700', marginTop: 2 }}
            numberOfLines={1}
          >
            {highlight}
          </Text>
        ) : null}
      </View>

      {route.length > 1 ? (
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
      ) : (
        <View style={{ flex: 1 }} />
      )}

      <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
        <Text style={{ color: theme.onBand, fontSize: 50, fontWeight: '800', lineHeight: 56 }}>
          {distance}
        </Text>
        <Text style={{ color: theme.onBand, fontSize: 20, fontWeight: '700', paddingBottom: 6 }}>
          {distanceUnit}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.xs, rowGap: 6 }}>
        {stats.map((s) => (
          <View key={s.label} style={{ width: '50%' }}>
            <Text style={{ color: theme.onBandMuted, fontSize: 12 }}>{s.label}</Text>
            <Text style={{ color: theme.onBand, fontSize: 19, fontWeight: '700' }}>{s.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
