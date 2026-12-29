import { useState } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { LatLon } from '@/domain/workout';

import { RouteMap } from './RouteMap';
import { MapSnapshot } from './MapSnapshot';
import { radius, useTheme } from './theme';
import { Text } from './ui';

export const SHARE_CARD_WIDTH = 340;
export const SHARE_CARD_HEIGHT = 453;

export interface CardStat {
  label: string;
  value: string;
  /** Small unit after the value, e.g. "/km". */
  unit?: string;
}

/**
 * The picture a person posts after a workout. Fixed size (3:4) so it looks the same everywhere;
 * it is captured to a PNG. Reading order: who (logo, date), what (sport, recognition), where (the
 * route), how far (one big number), how (four figures in a frosted panel).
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
  startLabel,
  endLabel,
  onMapSettled,
  brand,
  photoUri = null,
}: {
  sportName: string;
  dateText: string;
  /** A line such as "Longest run yet" or "5 km done"; null when nothing stands out. */
  highlight: string | null;
  distance: string;
  distanceUnit: string;
  stats: CardStat[];
  route: readonly LatLon[];
  showMap: boolean;
  startLabel: string;
  endLabel: string;
  onMapSettled?: () => void;
  /** The app name next to the logo. */
  brand: string;
  /** A picture from the gallery to use as the whole background; the card then has no map or panel. */
  photoUri?: string | null;
}) {
  const theme = useTheme();
  const hasRoute = route.length > 1;
  // If the map picture cannot be made (no downloaded map and no connection), the plain route shows.
  const [snapFailed, setSnapFailed] = useState(false);
  const mapShown = showMap && !snapFailed;
  const rows = [stats.slice(0, 2), stats.slice(2, 4)];
  if (photoUri) {
    return (
      <PhotoCard
        photoUri={photoUri}
        sportName={sportName}
        dateText={dateText}
        highlight={highlight}
        distance={distance}
        distanceUnit={distanceUnit}
        stats={stats}
        route={route}
        brand={brand}
      />
    );
  }
  return (
    <View
      collapsable={false}
      style={{
        width: SHARE_CARD_WIDTH,
        height: SHARE_CARD_HEIGHT,
        borderRadius: radius.xl,
        overflow: 'hidden',
        padding: 20,
        backgroundColor: theme.band,
      }}
    >
      {/* Depth without picture files: a fade to a deeper blue, a soft disc and two thin rings. */}
      <Svg
        width={SHARE_CARD_WIDTH}
        height={SHARE_CARD_HEIGHT}
        style={{ position: 'absolute', left: 0, top: 0 }}
      >
        <Defs>
          <LinearGradient id="fade" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.band} />
            <Stop offset="1" stopColor={theme.bandShade} />
          </LinearGradient>
        </Defs>
        <Rect width={SHARE_CARD_WIDTH} height={SHARE_CARD_HEIGHT} fill="url(#fade)" />
        <Circle cx={SHARE_CARD_WIDTH - 10} cy={30} r={120} fill={theme.bandPanel} />
        <Circle
          cx={10}
          cy={SHARE_CARD_HEIGHT - 20}
          r={110}
          fill="none"
          stroke={theme.bandPanel}
          strokeWidth={1.5}
        />
        <Circle
          cx={10}
          cy={SHARE_CARD_HEIGHT - 20}
          r={150}
          fill="none"
          stroke={theme.bandPanel}
          strokeWidth={1.5}
        />
      </Svg>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        {/* Brand lockup top-left, where the eye starts and a crop is least likely to cut it. */}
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
        <Text style={{ color: theme.onBandMuted, fontSize: 12, fontWeight: '600' }}>
          {dateText}
        </Text>
      </View>

      <View style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: theme.bandPanel,
            borderRadius: radius.pill,
            paddingHorizontal: 12,
            paddingVertical: 5,
          }}
        >
          <View
            style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.bandAccent }}
          />
          <Text
            numberOfLines={1}
            style={{ color: theme.onBand, fontSize: 13, fontWeight: '800', letterSpacing: 1 }}
          >
            {sportName.toUpperCase()}
          </Text>
        </View>
        {highlight ? (
          <Text
            numberOfLines={1}
            style={{ flex: 1, color: theme.bandAccent, fontSize: 14, fontWeight: '800' }}
          >
            ★ {highlight}
          </Text>
        ) : null}
      </View>

      {hasRoute ? (
        <View
          style={{
            marginTop: 14,
            borderRadius: radius.lg + 2,
            borderWidth: mapShown ? 2 : 0,
            borderColor: theme.bandPanel,
            overflow: 'hidden',
          }}
        >
          {mapShown ? (
            <MapSnapshot
              route={route}
              width={SHARE_CARD_WIDTH - 44}
              height={124}
              onSettled={() => onMapSettled?.()}
              onFailed={() => {
                setSnapFailed(true);
                onMapSettled?.();
              }}
            />
          ) : (
            <RouteMap route={route} height={128} onBand lineWidth={3} />
          )}
          {mapShown ? null : (
            <View
              style={{
                position: 'absolute',
                left: 12,
                bottom: 8,
                flexDirection: 'row',
                gap: 12,
              }}
            >
              <Legend color={theme.bandAccent} label={startLabel} />
              <Legend color={theme.onBand} label={endLabel} />
            </View>
          )}
        </View>
      ) : null}

      {/* The one big number. With no route to show it takes the free space and sits in the middle. */}
      <View
        style={{
          flex: hasRoute ? 0 : 1,
          marginTop: hasRoute ? 10 : 0,
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: hasRoute ? 'flex-start' : 'center',
          paddingBottom: hasRoute ? 0 : 20,
          gap: 6,
        }}
      >
        <Text
          style={{
            color: theme.onBand,
            fontSize: hasRoute ? 52 : 84,
            fontWeight: '800',
            lineHeight: hasRoute ? 58 : 92,
            letterSpacing: -1,
          }}
        >
          {distance}
        </Text>
        <Text
          style={{
            color: theme.bandAccent,
            fontSize: hasRoute ? 20 : 28,
            fontWeight: '800',
            paddingBottom: hasRoute ? 7 : 12,
          }}
        >
          {distanceUnit}
        </Text>
      </View>

      <View
        style={{
          backgroundColor: theme.bandPanel,
          borderRadius: radius.lg,
          paddingVertical: 4,
          marginTop: hasRoute ? 8 : 0,
        }}
      >
        {rows.map((row, r) => (
          <View
            key={r}
            style={{
              flexDirection: 'row',
              paddingVertical: 7,
              borderTopWidth: r === 0 ? 0 : 1,
              borderTopColor: theme.bandAvatar,
            }}
          >
            {row.map((s, c) => (
              <View
                key={s.label}
                style={{
                  flex: 1,
                  paddingHorizontal: 14,
                  borderLeftWidth: c === 0 ? 0 : 1,
                  borderLeftColor: theme.bandAvatar,
                }}
              >
                <Text
                  style={{
                    color: theme.onBandMuted,
                    fontSize: 11,
                    fontWeight: '700',
                    letterSpacing: 0.8,
                  }}
                >
                  {s.label.toUpperCase()}
                </Text>
                <Text style={{ color: theme.onBand, fontSize: 20, fontWeight: '800' }}>
                  {s.value}
                  {s.unit ? (
                    <Text style={{ color: theme.onBandMuted, fontSize: 12, fontWeight: '700' }}>
                      {' '}
                      {s.unit}
                    </Text>
                  ) : null}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const SHADOW = { textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 } as const;

/**
 * The card over the person's own photo (like a fitness-app overlay): the photo fills the card,
 * the brand and date sit top-left, the route is a bare line bottom-left and the figures are
 * stacked on the right. A soft shade top and bottom keeps white text readable on any photo.
 */
function PhotoCard({
  photoUri,
  sportName,
  dateText,
  highlight,
  distance,
  distanceUnit,
  stats,
  route,
  brand,
}: {
  photoUri: string;
  sportName: string;
  dateText: string;
  highlight: string | null;
  distance: string;
  distanceUnit: string;
  stats: CardStat[];
  route: readonly LatLon[];
  brand: string;
}) {
  const theme = useTheme();
  const shadow = { ...SHADOW, textShadowColor: theme.bandShade };
  return (
    <View
      collapsable={false}
      style={{
        width: SHARE_CARD_WIDTH,
        height: SHARE_CARD_HEIGHT,
        borderRadius: radius.xl,
        overflow: 'hidden',
        backgroundColor: theme.bandShade,
      }}
    >
      <Image
        accessibilityIgnoresInvertColors
        source={{ uri: photoUri }}
        resizeMode="cover"
        style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
      />
      <Svg
        width={SHARE_CARD_WIDTH}
        height={SHARE_CARD_HEIGHT}
        style={{ position: 'absolute', left: 0, top: 0 }}
      >
        <Defs>
          <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.bandShade} stopOpacity={0.5} />
            <Stop offset="0.3" stopColor={theme.bandShade} stopOpacity={0.05} />
            <Stop offset="0.6" stopColor={theme.bandShade} stopOpacity={0.05} />
            <Stop offset="1" stopColor={theme.bandShade} stopOpacity={0.6} />
          </LinearGradient>
        </Defs>
        <Rect width={SHARE_CARD_WIDTH} height={SHARE_CARD_HEIGHT} fill="url(#shade)" />
      </Svg>

      <View
        style={{
          position: 'absolute',
          left: 20,
          right: 20,
          top: 20,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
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
          <Text style={[{ color: theme.onBand, fontSize: 17, fontWeight: '800' }, shadow]}>
            {brand}
          </Text>
        </View>
        <Text style={[{ color: theme.onBand, fontSize: 12, fontWeight: '700' }, shadow]}>
          {dateText}
        </Text>
      </View>

      <View style={{ position: 'absolute', left: 20, top: 64, right: 150, gap: 6 }}>
        <Text
          numberOfLines={1}
          style={[
            { color: theme.onBand, fontSize: 15, fontWeight: '800', letterSpacing: 1 },
            shadow,
          ]}
        >
          {sportName.toUpperCase()}
        </Text>
        {highlight ? (
          <Text
            numberOfLines={2}
            style={[{ color: theme.bandAccent, fontSize: 14, fontWeight: '800' }, shadow]}
          >
            ★ {highlight}
          </Text>
        ) : null}
      </View>

      {route.length > 1 ? (
        <View style={{ position: 'absolute', left: 14, bottom: 22, width: 170 }}>
          <RouteMap route={route} height={170} bare showEnds={false} lineWidth={4} />
        </View>
      ) : null}

      <View style={{ position: 'absolute', right: 20, bottom: 24, alignItems: 'flex-end', gap: 8 }}>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[{ color: theme.onBand, fontSize: 40, fontWeight: '800' }, shadow]}>
            {distance}
            <Text style={{ color: theme.bandAccent, fontSize: 16, fontWeight: '800' }}>
              {' '}
              {distanceUnit}
            </Text>
          </Text>
        </View>
        {stats.map((s) => (
          <View key={s.label} style={{ alignItems: 'flex-end' }}>
            <Text style={[{ color: theme.onBandMuted, fontSize: 11, fontWeight: '700' }, shadow]}>
              {s.label.toUpperCase()}
            </Text>
            <Text style={[{ color: theme.onBand, fontSize: 20, fontWeight: '800' }, shadow]}>
              {s.value}
              {s.unit ? (
                <Text style={{ color: theme.onBand, fontSize: 12, fontWeight: '700' }}>
                  {' '}
                  {s.unit}
                </Text>
              ) : null}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** A dot and a word naming the start or end marker on the plain route. */
function Legend({ color, label }: { color: string; label: string }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ color: theme.onBandMuted, fontSize: 11, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}
