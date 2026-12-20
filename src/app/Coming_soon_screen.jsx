import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useApp } from "./_layout";

export default function KitchenOwnerComingSoonScreen() {
  const { isDarkMode } = useApp();

  const palette = isDarkMode
    ? {
        background: "#0F0E0D",
        surface: "#1B1917",
        surfaceAlt: "#24211E",
        text: "#FFF9F3",
        muted: "#B8ADA3",
        border: "#39332E",
        iconBg: "rgba(249,115,22,0.15)",
      }
    : {
        background: "#FFF9F4",
        surface: "#FFFFFF",
        surfaceAlt: "#FFF2E8",
        text: "#211A15",
        muted: "#766B62",
        border: "#F0E4DA",
        iconBg: "rgba(249,115,22,0.12)",
      };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={["top", "left", "right", "bottom"]}
    >
      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
        backgroundColor={palette.background}
      />

      <View style={styles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          activeOpacity={0.75}
          onPress={() => router.back()}
          style={[
            styles.backButton,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
          <Ionicons name="arrow-back" size={21} color={palette.text} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: palette.text }]}>
          Kitchen Owner App
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={
            isDarkMode
              ? ["#382014", "#211712", "#171412"]
              : ["#FFF0E2", "#FFF7EF", "#FFFFFF"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, { borderColor: palette.border }]}
        >
          <View style={styles.heroIconWrap}>
            <View style={styles.heroIconCircle}>
              <Ionicons name="storefront" size={43} color="#F97316" />
            </View>
            <View style={styles.sparkleOne}>
              <Ionicons name="sparkles" size={18} color="#FBBF24" />
            </View>
            <View style={styles.sparkleTwo}>
              <Ionicons name="restaurant" size={17} color="#16A34A" />
            </View>
          </View>

          <View style={styles.statusPill}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>COMING SOON</Text>
          </View>

          <Text style={[styles.heroTitle, { color: palette.text }]}>
            The HomeCookt
          </Text>
          <Text style={styles.heroTitleAccent}>Kitchen Owner App</Text>

          <Text style={[styles.comingSoonText, { color: palette.text }]}>
            Is Coming Soon!
          </Text>

          <View style={styles.launchMessage}>
            <Ionicons name="rocket-outline" size={18} color="#F97316" />
            <Text style={styles.launchMessageText}>
              A new way to grow your kitchen business is on its way.
            </Text>
          </View>
        </LinearGradient>


        <View
          style={[
            styles.noteCard,
            {
              backgroundColor: palette.surfaceAlt,
              borderColor: palette.border,
            },
          ]}
        >
          <Ionicons name="notifications-outline" size={22} color="#F97316" />
          <View style={styles.noteTextWrap}>
            <Text style={[styles.noteTitle, { color: palette.text }]}>
              Stay tuned for the launch
            </Text>
            <Text style={[styles.noteDescription, { color: palette.muted }]}>
              The HomeCookt Kitchen Owner App is currently in preparation.
              Please check back soon for launch updates.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.back()}
          style={styles.primaryButton}
          accessibilityRole="button"
          accessibilityLabel="Return to My Profile"
        >
          <Ionicons name="person-outline" size={19} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>Return to My Profile</Text>
        </TouchableOpacity>

        <Text style={[styles.footerText, { color: palette.muted }]}>
          Made for home kitchens. Powered by HomeCookt.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureRow({ icon, title, description, palette, last = false }) {
  return (
    <View
      style={[
        styles.featureRow,
        !last && {
          borderBottomColor: palette.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View style={[styles.featureIcon, { backgroundColor: palette.iconBg }]}>
        <Ionicons name={icon} size={21} color="#F97316" />
      </View>

      <View style={styles.featureContent}>
        <Text style={[styles.featureTitle, { color: palette.text }]}>
          {title}
        </Text>
        <Text style={[styles.featureDescription, { color: palette.muted }]}>
          {description}
        </Text>
      </View>

      <Ionicons name="checkmark-circle" size={19} color="#16A34A" />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    minHeight: 56,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 32,
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: 25,
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 27,
    alignItems: "center",
    overflow: "hidden",
  },
  heroIconWrap: {
    width: 112,
    height: 105,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
  },
  heroIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 30,
    backgroundColor: "rgba(249,115,22,0.13)",
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-5deg" }],
  },
  sparkleOne: {
    position: "absolute",
    top: 3,
    right: 2,
  },
  sparkleTwo: {
    position: "absolute",
    bottom: 4,
    left: 1,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(249,115,22,0.12)",
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 30,
    marginBottom: 17,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#F97316",
  },
  statusText: {
    color: "#EA580C",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  heroTitle: {
    fontSize: 24,
    lineHeight: 31,
    fontWeight: "900",
    textAlign: "center",
  },
  heroTitleAccent: {
    color: "#F97316",
    fontSize: 25,
    lineHeight: 33,
    fontWeight: "900",
    textAlign: "center",
  },
  comingSoonText: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 4,
  },
  heroDescription: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 13,
    maxWidth: 340,
  },
  launchMessage: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 19,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 13,
    backgroundColor: "rgba(249,115,22,0.10)",
  },
  launchMessageText: {
    flex: 1,
    color: "#EA580C",
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  infoCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 19,
    marginTop: 17,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
  },
  sectionDescription: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 7,
  },
  featureRow: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: "800",
  },
  featureDescription: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  noteCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderWidth: 1,
    borderRadius: 17,
    padding: 15,
    marginTop: 15,
  },
  noteTextWrap: {
    flex: 1,
  },
  noteTitle: {
    fontSize: 13,
    fontWeight: "800",
  },
  noteDescription: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  primaryButton: {
    minHeight: 52,
    backgroundColor: "#F97316",
    borderRadius: 15,
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  footerText: {
    fontSize: 11,
    textAlign: "center",
    marginTop: 19,
  },
});
