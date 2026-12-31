import { getCurrencyMeta } from "@veil/shared";
import { StyleSheet, Text, View } from "react-native";

export function EyeIcon({
  hidden,
  color,
  size = 18,
}: {
  hidden: boolean;
  color: string;
  size?: number;
}) {
  const height = Math.round(size * 0.62);
  const pupilSize = Math.max(4, Math.round(size * 0.28));

  return (
    <View style={[styles.iconBox, { width: size, height: size }]}>
      <View
        style={[
          styles.eyeOuter,
          {
            width: size,
            height,
            borderRadius: height,
            borderColor: color,
          },
        ]}
      >
        <View
          style={{
            width: pupilSize,
            height: pupilSize,
            borderRadius: pupilSize,
            backgroundColor: color,
          }}
        />
      </View>
      {hidden ? (
        <View
          style={[
            styles.slash,
            {
              width: size + 2,
              backgroundColor: color,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

export function ThemeIcon({
  mode,
  color,
  size = 16,
}: {
  mode: "dark" | "light";
  color: string;
  size?: number;
}) {
  if (mode === "dark") {
    const core = Math.round(size * 0.5);
    return (
      <View style={[styles.iconBox, { width: size, height: size }]}>
        <View
          style={{
            width: core,
            height: core,
            borderRadius: core,
            borderWidth: 1.6,
            borderColor: color,
          }}
        />
        {[0, 45, 90, 135].map((deg) => (
          <View
            key={deg}
            style={{
              position: "absolute",
              width: size,
              height: 1.5,
              transform: [{ rotate: `${deg}deg` }],
              justifyContent: "space-between",
              flexDirection: "row",
            }}
          >
            <View style={{ width: 2.2, height: 1.5, backgroundColor: color, borderRadius: 1 }} />
            <View style={{ width: 2.2, height: 1.5, backgroundColor: color, borderRadius: 1 }} />
          </View>
        ))}
      </View>
    );
  }

  const moonSize = Math.round(size * 0.78);
  return (
    <View style={[styles.iconBox, { width: size, height: size }]}>
      <View
        style={{
          width: moonSize,
          height: moonSize,
          borderRadius: moonSize,
          borderWidth: 1.8,
          borderColor: color,
          borderTopColor: "transparent",
          borderRightColor: "transparent",
          transform: [{ rotate: "-20deg" }],
        }}
      />
    </View>
  );
}

export function CurrencyIcon({
  symbol,
  color,
  backgroundColor,
  size = 26,
}: {
  symbol: string;
  color: string;
  backgroundColor: string;
  size?: number;
}) {
  const { glyph } = getCurrencyMeta(symbol);
  return (
    <View
      style={[
        styles.currencyBadge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
        },
      ]}
    >
      <Text
        style={{
          color,
          fontSize: Math.round(size * 0.52),
          fontWeight: "700",
          lineHeight: Math.round(size * 0.62),
        }}
      >
        {glyph}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  iconBox: {
    alignItems: "center",
    justifyContent: "center",
  },
  eyeOuter: {
    borderWidth: 1.75,
    alignItems: "center",
    justifyContent: "center",
  },
  slash: {
    position: "absolute",
    height: 1.8,
    transform: [{ rotate: "-35deg" }],
  },
  currencyBadge: {
    alignItems: "center",
    justifyContent: "center",
  },
});
