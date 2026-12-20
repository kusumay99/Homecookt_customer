import { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import { useApp } from "./_layout";

const BASE_URL = "https://api.homecookt.com";

// ============================================================
// TOAST HELPER
// ============================================================

const showToast = (type, title, message, visibilityTime = 3000) => {
  Toast.show({
    type,
    text1: title,
    text2: message,
    position: "top",
    visibilityTime,
    autoHide: true,
    topOffset: 55,
  });
};

// ============================================================
// AUTHENTICATION HELPERS
// ============================================================

const getStoredToken = async () => {
  const keys = ["access_token", "accessToken", "token"];

  for (const key of keys) {
    const value = await AsyncStorage.getItem(key);
    if (value) return value;
  }

  return null;
};

const clearAuthStorage = async () => {
  const keys = [
    "access_token",
    "accessToken",
    "token",
    "refresh_token",
    "refreshToken",
    "user_id",
    "userid",
    "userId",
    "email",
    "name",
    "image",
    "user",
    "profile",
    "profile_completed",
    "onboarding_step",
  ];

  try {
    await AsyncStorage.multiRemove(keys);
  } catch (error) {
    console.log("AUTH STORAGE CLEAR ERROR:", error);
  }
};

const goToLogin = () => {
  router.replace("/Login_screen");
};

// ============================================================
// PROFILE IMAGE
// ============================================================

const getProfileImage = (profileUser) => {
  if (!profileUser) return null;

  const imageValue =
    profileUser.profile_photo ||
    profileUser.profilePhoto ||
    profileUser.image ||
    profileUser.photo ||
    null;

  if (!imageValue || typeof imageValue !== "string") {
    return null;
  }

  if (
    imageValue.startsWith("http://") ||
    imageValue.startsWith("https://")
  ) {
    return imageValue;
  }

  return `${BASE_URL}/${imageValue.replace(/^\/+/, "")}`;
};

// ============================================================
// PROFILE NORMALIZATION
// ============================================================

const normalizeProfile = (profileData) => {
  if (!profileData || typeof profileData !== "object") {
    return null;
  }

  const profileUser =
    profileData.profile ||
    profileData.data?.profile ||
    profileData.data?.user ||
    profileData.data ||
    profileData.user ||
    profileData;

  if (!profileUser || typeof profileUser !== "object") {
    return null;
  }

  const rolesValue =
    profileUser.roles ||
    profileUser.role ||
    profileUser.primary_role ||
    "";

  let roleText = Array.isArray(rolesValue)
    ? rolesValue.map(String).filter(Boolean).join(", ")
    : String(rolesValue || "");

  roleText = roleText
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1).toLowerCase()
    )
    .join(" ");

  const verifiedValue =
    profileUser.is_verified ??
    profileUser.verified ??
    false;

  const isVerified =
    verifiedValue === true ||
    verifiedValue === 1 ||
    verifiedValue === "1" ||
    verifiedValue === "true";

  const addressInfo =
    profileUser.address_info ||
    profileUser.addressInfo ||
    profileUser.address ||
    {};

  const orderStats =
    profileUser.order_stats ||
    profileUser.orderStats ||
    {};

  return {
    ...profileUser,

    id:
      profileUser.user_id ||
      profileUser.id ||
      profileUser._id ||
      null,

    name:
      profileUser.name ||
      profileUser.full_name ||
      profileUser.fullName ||
      profileUser.username ||
      "",

    email: profileUser.email || "",

    phone:
      profileUser.phone_number ||
      profileUser.phone ||
      profileUser.contact_number ||
      profileUser.mobile ||
      "",

    role: roleText || "Customer",

    image: getProfileImage(profileUser),

    isVerified,

    dob:
      profileUser.dob ||
      profileUser.date_of_birth ||
      profileUser.dateOfBirth ||
      "",

    gender: profileUser.gender || "",

    country:
      profileUser.country ||
      addressInfo.country ||
      "",

    address: {
      address:
        addressInfo.address ||
        addressInfo.street ||
        addressInfo.address_line ||
        "",

      city: addressInfo.city || "",
      state: addressInfo.state || "",
      country: addressInfo.country || "",

      pincode:
        addressInfo.pincode ||
        addressInfo.zipcode ||
        addressInfo.zip_code ||
        addressInfo.postal_code ||
        "",
    },

    orderStats: {
      totalOrders:
        Number(
          orderStats.total_orders ??
          orderStats.totalOrders ??
          0
        ) || 0,

      completedOrders:
        Number(
          orderStats.completed_orders ??
          orderStats.completedOrders ??
          0
        ) || 0,

      cancelledOrders:
        Number(
          orderStats.cancelled_orders ??
          orderStats.cancelledOrders ??
          0
        ) || 0,

      totalSpent:
        Number(
          orderStats.total_spent ??
          orderStats.totalSpent ??
          0
        ) || 0,
    },
  };
};

// ============================================================
// COUNTRY AND CURRENCY
// ============================================================

const getCountryCode = (country) => {
  if (!country) return "IN";

  const value = String(country).trim().toLowerCase();

  const countryMap = {
    india: "IN",
    "united states": "US",
    usa: "US",
    "united states of america": "US",
    "united kingdom": "GB",
    uk: "GB",
    canada: "CA",
    australia: "AU",
    germany: "DE",
    france: "FR",
    italy: "IT",
    spain: "ES",
    japan: "JP",
    china: "CN",
    singapore: "SG",
    "united arab emirates": "AE",
    uae: "AE",
    "saudi arabia": "SA",
  };

  return countryMap[value] || "IN";
};

const getCurrencyCode = (countryCode) => {
  const currencyMap = {
    IN: "INR",
    US: "USD",
    GB: "GBP",
    CA: "CAD",
    AU: "AUD",
    DE: "EUR",
    FR: "EUR",
    IT: "EUR",
    ES: "EUR",
    JP: "JPY",
    CN: "CNY",
    SG: "SGD",
    AE: "AED",
    SA: "SAR",
  };

  return currencyMap[countryCode] || "INR";
};

const formatGender = (gender) => {
  if (!gender) return "";

  return String(gender)
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1).toLowerCase()
    )
    .join(" ");
};

// ============================================================
// PROFILE SCREEN
// ============================================================

export default function ProfileScreen() {
  const { isDarkMode, colors } = useApp();

  const [user, setUser] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Custom confirmation dialog state:
  // null | "logout" | "delete"
  const [confirmAction, setConfirmAction] = useState(null);

  const theme = {
    background: colors.background,
    card: colors.card,
    foreground: colors.foreground,
    bodyText: colors.textSecondary,
    muted: colors.mutedForeground,
    border: colors.border,
  };

  // ==========================================================
  // GET PROFILE
  // ==========================================================

  const getProfile = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setProfileLoading(true);
      }

      setError("");

      const token = await getStoredToken();

      if (!token) {
        setUser(null);
        goToLogin();
        return;
      }

      const response = await fetch(
        `${BASE_URL}/api/v1/users/profile`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401 || response.status === 403) {
        await clearAuthStorage();
        setUser(null);

        showToast(
          "error",
          "Session Expired",
          "Please login again to continue."
        );

        goToLogin();
        return;
      }

      const rawText = await response.text();

      let decoded = null;

      try {
        decoded = rawText ? JSON.parse(rawText) : null;
      } catch (parseError) {
        console.log("PROFILE JSON PARSE ERROR:", parseError);
      }

      if (!response.ok) {
        throw new Error(
          decoded?.message ||
          decoded?.error ||
          `Failed to load profile (${response.status})`
        );
      }

      const normalized = normalizeProfile(decoded);

      if (!normalized) {
        throw new Error(
          "Profile information could not be loaded."
        );
      }

      setUser(normalized);
    } catch (requestError) {
      console.log("GET PROFILE ERROR:", requestError);

      setError(
        requestError?.message ||
        "Unable to load profile. Please try again."
      );
    } finally {
      setProfileLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      getProfile(false);
    }, [getProfile])
  );

  // ==========================================================
  // REFRESH
  // ==========================================================

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await getProfile(false);
  }, [getProfile]);

  // ==========================================================
  // NAVIGATION
  // ==========================================================

  const navigateTo = useCallback(
    (screen, params = {}) => {
      try {
        router.push({
          pathname: `/${screen}`,
          params: {
            ...params,
            user: JSON.stringify(params?.user || user || {}),
          },
        });
      } catch (navigationError) {
        console.log("NAVIGATION ERROR:", navigationError);
        router.push(`/${screen}`);
      }
    },
    [user]
  );

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout = () => {
    if (deleting) return;
    setConfirmAction("logout");
  };

  const performLogout = async () => {
    if (deleting) return;

    setConfirmAction(null);

    try {
      await clearAuthStorage();

      showToast(
        "success",
        "Logged Out",
        "You have been logged out successfully.",
        2000
      );

      setTimeout(() => {
        goToLogin();
      }, 1500);
    } catch (logoutError) {
      console.log("LOGOUT ERROR:", logoutError);

      showToast(
        "error",
        "Logout Failed",
        "Unable to logout. Please try again."
      );
    }
  };

  // ==========================================================
  // DELETE ACCOUNT
  // ==========================================================

  const performDeleteAccount = async () => {
    if (deleting) return;

    try {
      setConfirmAction(null);
      setDeleting(true);

      const token = await getStoredToken();

      if (!token) {
        await clearAuthStorage();

        showToast(
          "error",
          "Session Expired",
          "Please login again."
        );

        goToLogin();
        return;
      }

      const storedUserId =
        (await AsyncStorage.getItem("user_id")) ||
        (await AsyncStorage.getItem("userid")) ||
        (await AsyncStorage.getItem("userId"));

      const userId =
        user?.id ||
        user?.user_id ||
        user?._id ||
        storedUserId;

      if (!userId) {
        showToast(
          "error",
          "Unable to Delete",
          "User ID was not found. Please logout and login again."
        );

        return;
      }

      const response = await fetch(
        `${BASE_URL}/api/v1/users/deleteuser`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            user_id: userId,
          }),
        }
      );

      const rawText = await response.text();

      let decoded = null;

      try {
        decoded = rawText ? JSON.parse(rawText) : null;
      } catch (parseError) {
        console.log("DELETE JSON PARSE ERROR:", parseError);
      }

      if (response.status === 401 || response.status === 403) {
        await clearAuthStorage();

        showToast(
          "error",
          "Session Expired",
          "Your session has expired. Please login again."
        );

        setTimeout(() => {
          goToLogin();
        }, 1800);

        return;
      }

      if (!response.ok) {
        throw new Error(
          decoded?.message ||
          decoded?.error ||
          rawText ||
          `Delete account failed (${response.status})`
        );
      }

      await clearAuthStorage();

      setUser(null);

      showToast(
        "success",
        "Account Deleted",
        "Your HomeCookt account has been deleted successfully.",
        2500
      );

      setTimeout(() => {
        goToLogin();
      }, 2000);
    } catch (deleteError) {
      console.log("DELETE ACCOUNT ERROR:", deleteError);

      showToast(
        "error",
        "Delete Failed",
        deleteError?.message ||
        "Unable to delete your account. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteAccount = () => {
    if (deleting) return;
    setConfirmAction("delete");
  };

  // ==========================================================
  // CONFIRMATION ACTION
  // ==========================================================

  const handleConfirmAction = () => {
    if (confirmAction === "logout") {
      performLogout();
      return;
    }

    if (confirmAction === "delete") {
      performDeleteAccount();
    }
  };

  // ==========================================================
  // KITCHEN PARTNER
  // ==========================================================

  const handleBecomeKitchenOwner = () => {
    navigateTo("Coming_soon_screen", { user });
  };

  // ==========================================================
  // DISPLAY HELPERS
  // ==========================================================

  const getAddressText = () => {
    const address = user?.address;

    if (!address) return "";

    return [
      address.address,
      address.city,
      address.state,
      address.country,
      address.pincode,
    ]
      .filter(Boolean)
      .join(", ");
  };

  const formatCurrency = (value) => {
    const numericValue = Number(value || 0);

    const country =
      user?.country ||
      user?.address?.country ||
      "India";

    const countryCode = getCountryCode(country);
    const currencyCode = getCurrencyCode(countryCode);

    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currencyCode,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(numericValue);
    } catch {
      return `${currencyCode} ${numericValue.toFixed(2)}`;
    }
  };

  // ==========================================================
  // LOADING SCREEN
  // ==========================================================

  if (profileLoading) {
    return (
      <SafeAreaView
        style={[
          styles.loadingContainer,
          { backgroundColor: theme.background },
        ]}
        edges={["top", "bottom"]}
      >
        <StatusBar
          barStyle={isDarkMode ? "light-content" : "dark-content"}
          backgroundColor={theme.background}
        />

        <ActivityIndicator
          size="large"
          color={colors.orange}
        />

        <Text
          style={[
            styles.loadingText,
            { color: theme.foreground },
          ]}
        >
          Loading profile...
        </Text>
      </SafeAreaView>
    );
  }

  // ==========================================================
  // ERROR SCREEN
  // ==========================================================

  if (error && !user) {
    return (
      <SafeAreaView
        style={[
          styles.errorContainer,
          { backgroundColor: theme.background },
        ]}
        edges={["top", "bottom"]}
      >
        <StatusBar
          barStyle={isDarkMode ? "light-content" : "dark-content"}
          backgroundColor={theme.background}
        />

        <View
          style={[
            styles.errorIconContainer,
            { backgroundColor: colors.backgroundSelected },
          ]}
        >
          <Ionicons
            name="person-outline"
            size={48}
            color={colors.orange}
          />
        </View>

        <Text
          style={[
            styles.errorTitle,
            { color: theme.foreground },
          ]}
        >
          Unable to Load Profile
        </Text>

        <Text
          style={[
            styles.errorMessage,
            { color: theme.muted },
          ]}
        >
          {error}
        </Text>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[
            styles.retryButton,
            { backgroundColor: colors.orange },
          ]}
          onPress={() => getProfile(true)}
        >
          <Ionicons
            name="refresh"
            size={19}
            color={colors.white}
          />

          <Text
            style={[
              styles.retryButtonText,
              { color: colors.white },
            ]}
          >
            Retry
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.loginButton}
          onPress={goToLogin}
        >
          <Text
            style={[
              styles.loginButtonText,
              { color: colors.orange },
            ]}
          >
            Go to Login
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // ==========================================================
  // REUSABLE UI COMPONENTS
  // ==========================================================

  const StatCard = ({ icon, label, value, iconColor }) => (
    <View
      style={[
        styles.statCard,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
          shadowColor: colors.shadowColor,
        },
      ]}
    >
      <View
        style={[
          styles.statIconContainer,
          { backgroundColor: colors.backgroundSelected },
        ]}
      >
        <Ionicons
          name={icon}
          size={20}
          color={iconColor || colors.orange}
        />
      </View>

      <Text
        style={[
          styles.statValue,
          { color: theme.foreground },
        ]}
      >
        {value}
      </Text>

      <Text
        style={[
          styles.statLabel,
          { color: theme.muted },
        ]}
      >
        {label}
      </Text>
    </View>
  );

  const MenuCard = ({
    icon,
    title,
    subtitle,
    onPress,
    color,
    danger = false,
  }) => {
    const itemColor =
      color ||
      (danger ? colors.destructive : colors.orange);

    return (
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={onPress}
        style={[
          styles.menuCard,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
            shadowColor: colors.shadowColor,
          },
        ]}
      >
        <View
          style={[
            styles.menuIconContainer,
            {
              backgroundColor: danger
                ? "rgba(239,68,68,0.10)"
                : "rgba(249,115,22,0.10)",
            },
          ]}
        >
          <Ionicons
            name={icon}
            size={21}
            color={itemColor}
          />
        </View>

        <View style={styles.menuTextContainer}>
          <Text
            style={[
              styles.menuTitle,
              {
                color: danger
                  ? colors.destructive
                  : theme.foreground,
              },
            ]}
          >
            {title}
          </Text>

          {subtitle ? (
            <Text
              style={[
                styles.menuSubtitle,
                { color: theme.muted },
              ]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        <Ionicons
          name="chevron-forward"
          size={20}
          color={colors.mutedForeground}
        />
      </TouchableOpacity>
    );
  };

  const MenuTile = ({
    icon,
    title,
    subtitle,
    onPress,
    color,
  }) => (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={onPress}
      style={[
        styles.menuTile,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
          shadowColor: colors.shadowColor,
        },
      ]}
    >
      <View
        style={[
          styles.menuTileIcon,
          { backgroundColor: colors.backgroundSelected },
        ]}
      >
        <Ionicons
          name={icon}
          size={21}
          color={color || colors.orange}
        />
      </View>

      <Text
        style={[
          styles.menuTileTitle,
          { color: theme.foreground },
        ]}
        numberOfLines={1}
      >
        {title}
      </Text>

      {subtitle ? (
        <Text
          style={[
            styles.menuTileSubtitle,
            { color: theme.muted },
          ]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      ) : null}
    </TouchableOpacity>
  );

  const SectionTitle = ({ title, icon }) => (
    <View style={styles.sectionTitleContainer}>
      {icon ? (
        <Ionicons
          name={icon}
          size={18}
          color={colors.orange}
          style={styles.sectionTitleIcon}
        />
      ) : null}

      <Text
        style={[
          styles.sectionTitle,
          { color: theme.foreground },
        ]}
      >
        {title}
      </Text>
    </View>
  );

  const InfoRow = ({ icon, label, value, placeholder }) => {
    const hasValue =
      value !== null &&
      value !== undefined &&
      String(value).trim().length > 0;

    return (
      <View
        style={[
          styles.infoRow,
          { borderBottomColor: theme.border },
        ]}
      >
        <View
          style={[
            styles.infoIconContainer,
            { backgroundColor: colors.backgroundSelected },
          ]}
        >
          <Ionicons
            name={icon}
            size={18}
            color={colors.orange}
          />
        </View>

        <View style={styles.infoContent}>
          <Text
            style={[
              styles.infoLabel,
              { color: theme.muted },
            ]}
          >
            {label}
          </Text>

          <Text
            style={[
              styles.infoValue,
              {
                color: hasValue
                  ? theme.foreground
                  : theme.muted,
                fontStyle: hasValue ? "normal" : "italic",
              },
            ]}
          >
            {hasValue ? String(value) : placeholder}
          </Text>
        </View>

        {!hasValue ? (
          <Ionicons
            name="alert-circle-outline"
            size={17}
            color={colors.orange}
          />
        ) : null}
      </View>
    );
  };

  // ==========================================================
  // MAIN PROFILE UI
  // ==========================================================

  const screenWidth = Dimensions.get("window").width;

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: theme.background },
      ]}
      edges={["top"]}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor={colors.orange}
      />

      <ScrollView
        style={[
          styles.scrollView,
          { backgroundColor: theme.background },
        ]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.orange}
            colors={[colors.orange]}
          />
        }
      >
        {/* HEADER */}

        <LinearGradient
          colors={[colors.orange, colors.gold]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerTop}>
            <View style={styles.headerTitleContainer}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: colors.white },
                ]}
              >
                Profile
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigateTo("Settings_screen")}
              style={[
                styles.settingsButton,
                { backgroundColor: "rgba(255,255,255,0.20)" },
              ]}
            >
              <Ionicons
                name="settings-outline"
                size={22}
                color={colors.white}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.profileHeader}>
            <View
              style={[
                styles.profileImageWrapper,
                { borderColor: "rgba(255,255,255,0.75)" },
              ]}
            >
              {user?.image ? (
                <Image
                  source={{ uri: user.image }}
                  style={styles.profileImage}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={[
                    styles.profileImagePlaceholder,
                    { backgroundColor: colors.white },
                  ]}
                >
                  <Ionicons
                    name="person"
                    size={52}
                    color={colors.foreground}
                  />
                </View>
              )}
            </View>

            <View
              style={[
                styles.profileNameContainer,
                { maxWidth: screenWidth - 120 },
              ]}
            >
              <View style={styles.nameRow}>
                <Text
                  style={[
                    styles.profileName,
                    { color: colors.white },
                  ]}
                  numberOfLines={1}
                >
                  {user?.name || "Enter your name"}
                </Text>

                {user?.isVerified ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={colors.white}
                    style={styles.verifiedIcon}
                  />
                ) : null}
              </View>

              <Text
                style={[
                  styles.profileEmail,
                  { color: "rgba(255,255,255,0.90)" },
                ]}
                numberOfLines={1}
              >
                {user?.email || "Enter email address"}
              </Text>

              <View
                style={[
                  styles.roleBadge,
                  { backgroundColor: "rgba(255,255,255,0.92)" },
                ]}
              >
                <Text
                  style={[
                    styles.roleBadgeText,
                    { color: colors.orange },
                  ]}
                >
                  {user?.role || "Customer"}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.editProfileButton,
              { backgroundColor: colors.white },
            ]}
            onPress={() =>
              navigateTo("Update_profile_screen", { user })
            }
          >
            <Ionicons
              name="create-outline"
              size={18}
              color={colors.orange}
            />

            <Text
              style={[
                styles.editProfileText,
                { color: colors.orange },
              ]}
            >
              Edit Profile
            </Text>
          </TouchableOpacity>
        </LinearGradient>

        {/* QUICK STATS */}

        <View style={styles.statsContainer}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={{ flex: 1 }}
            onPress={() => router.push("/Order_history_screen")}
          >
            <StatCard
              icon="bag-check-outline"
              label="Orders"
              value={user?.orderStats?.totalOrders ?? 0}
              iconColor={colors.orange}
            />
          </TouchableOpacity>

          <StatCard
            icon="checkmark-circle-outline"
            label="Completed"
            value={user?.orderStats?.completedOrders ?? 0}
            iconColor={colors.greenDot}
          />

          <StatCard
            icon="close-circle-outline"
            label="Cancelled"
            value={user?.orderStats?.cancelledOrders ?? 0}
            iconColor={colors.destructive}
          />
        </View>

        {/* ACCOUNT INFORMATION */}

        <View style={styles.section}>
          <SectionTitle
            title="Account Information"
            icon="person-outline"
          />

          <View
            style={[
              styles.infoCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                shadowColor: colors.shadowColor,
              },
            ]}
          >
            <InfoRow
              icon="mail-outline"
              label="Email"
              value={user?.email}
              placeholder="Enter email address"
            />

            <InfoRow
              icon="call-outline"
              label="Contact Number"
              value={user?.phone}
              placeholder="Enter contact number"
            />

            <InfoRow
              icon="calendar-outline"
              label="Date of Birth"
              value={user?.dob}
              placeholder="Enter date of birth"
            />

            <InfoRow
              icon="person-outline"
              label="Gender"
              value={formatGender(user?.gender)}
              placeholder="Select gender"
            />

            <InfoRow
              icon="location-outline"
              label="Address"
              value={getAddressText()}
              placeholder="Enter address details"
            />
          </View>
        </View>

        {/* ORDER SUMMARY */}

        <View style={styles.section}>
          <SectionTitle
            title="Order Summary"
            icon="receipt-outline"
          />

          <View
            style={[
              styles.spendingCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                shadowColor: colors.shadowColor,
              },
            ]}
          >
            <View style={styles.spendingIcon}>
              <Ionicons
                name="wallet-outline"
                size={25}
                color={colors.orange}
              />
            </View>

            <View style={styles.spendingContent}>
              <Text
                style={[
                  styles.spendingLabel,
                  { color: theme.muted },
                ]}
              >
                Total Spent
              </Text>

              <Text
                style={[
                  styles.spendingValue,
                  { color: theme.foreground },
                ]}
              >
                {formatCurrency(user?.orderStats?.totalSpent)}
              </Text>
            </View>

            <Ionicons
              name="trending-up-outline"
              size={24}
              color={colors.greenDot}
            />
          </View>
        </View>


        {/* ACCOUNT AND SUPPORT */}

        <View style={styles.section}>
          <SectionTitle
            title="Account & Support"
            icon="grid-outline"
          />

          <View style={styles.menuGrid}>
            <MenuTile
              icon="help-circle-outline"
              title="Help & Support"
              subtitle="Get assistance"
              onPress={() => navigateTo("Help_support_screen")}
              color={colors.orange}
            />

            <MenuTile
              icon="shield-checkmark-outline"
              title="Privacy"
              subtitle="Privacy policy"
              onPress={() => navigateTo("Privacy_policy_screen")}
              color={colors.greenDot}
            />
          </View>
        </View>

        {/* KITCHEN PARTNER */}

        <View
          style={[
            styles.kitchenPartnerCard,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
              shadowColor: colors.shadowColor,
            },
          ]}
        >
          <View style={styles.kitchenPartnerTopRow}>
            <View
              style={[
                styles.kitchenPartnerIcon,
                { backgroundColor: colors.backgroundSelected },
              ]}
            >
              <Ionicons
                name="restaurant-outline"
                size={25}
                color={colors.orange}
              />
            </View>

            <View style={styles.kitchenPartnerBadge}>
              <Text style={styles.kitchenPartnerBadgeText}>
                COMING SOON
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.kitchenPartnerTitle,
              { color: theme.foreground },
            ]}
          >
            Want to Become a Kitchen Owner?
          </Text>

          <Text
            style={[
              styles.kitchenPartnerDescription,
              { color: theme.muted },
            ]}
          >
            Turn your passion for cooking into an opportunity.
            Join HomeCookt as a kitchen partner and start serving
            customers.
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleBecomeKitchenOwner}
            style={styles.kitchenPartnerButton}
          >
            <Text style={styles.kitchenPartnerButtonText}>
              Become a Kitchen Partner
            </Text>

            <Ionicons
              name="arrow-forward"
              size={18}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </View>

        {/* LOGOUT */}

        <View style={styles.section}>
          <MenuCard
            icon="log-out-outline"
            title="Logout"
            subtitle="Sign out of your account"
            color={colors.orange}
            onPress={handleLogout}
          />
        </View>

        {/* DELETE ACCOUNT */}

        <View
          style={[
            styles.deleteSection,
            { borderTopColor: theme.border },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleDeleteAccount}
            disabled={deleting}
            style={[
              styles.deleteButton,
              {
                backgroundColor: theme.card,
                borderColor: "rgba(239,68,68,0.30)",
                opacity: deleting ? 0.6 : 1,
              },
            ]}
          >
            {deleting ? (
              <ActivityIndicator
                size="small"
                color={colors.destructive}
              />
            ) : (
              <Ionicons
                name="trash-outline"
                size={19}
                color={colors.destructive}
              />
            )}

            <Text
              style={[
                styles.deleteButtonText,
                { color: colors.destructive },
              ]}
            >
              {deleting ? "Deleting Account..." : "Delete Account"}
            </Text>
          </TouchableOpacity>

          <Text
            style={[
              styles.deleteWarning,
              { color: theme.muted },
            ]}
          >
            Deleting your account is permanent and cannot be undone.
          </Text>
        </View>

        {/* FOOTER */}

        <View style={styles.footer}>
          <Text
            style={[
              styles.footerText,
              { color: theme.muted },
            ]}
          >
            HomeCookt
          </Text>

          <Text
            style={[
              styles.footerVersion,
              { color: theme.muted },
            ]}
          >
            Your favorite home-cooked meals
          </Text>
        </View>
      </ScrollView>

      {/* ======================================================
          CUSTOM CONFIRMATION DIALOG
      ====================================================== */}

      <Modal
        visible={!!confirmAction}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setConfirmAction(null)}
      >
        <View style={styles.confirmOverlay}>
          <View
            style={[
              styles.confirmCard,
              { backgroundColor: theme.card },
            ]}
          >
            <View
              style={[
                styles.confirmIcon,
                {
                  backgroundColor:
                    confirmAction === "delete"
                      ? "rgba(239,68,68,0.12)"
                      : "rgba(249,115,22,0.12)",
                },
              ]}
            >
              <Ionicons
                name={
                  confirmAction === "delete"
                    ? "trash-outline"
                    : "log-out-outline"
                }
                size={30}
                color={
                  confirmAction === "delete"
                    ? colors.destructive
                    : colors.orange
                }
              />
            </View>

            <Text
              style={[
                styles.confirmTitle,
                { color: theme.foreground },
              ]}
            >
              {confirmAction === "delete"
                ? "Delete Account?"
                : "Logout?"}
            </Text>

            <Text
              style={[
                styles.confirmMessage,
                { color: theme.muted },
              ]}
            >
              {confirmAction === "delete"
                ? "Are you sure you want to permanently delete your account? This action cannot be undone."
                : "Are you sure you want to logout of your HomeCookt account?"}
            </Text>

            <View style={styles.confirmButtons}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setConfirmAction(null)}
                style={[
                  styles.confirmCancelButton,
                  { borderColor: theme.border },
                ]}
              >
                <Text
                  style={[
                    styles.confirmCancelText,
                    { color: theme.foreground },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={deleting}
                onPress={handleConfirmAction}
                style={[
                  styles.confirmActionButton,
                  {
                    backgroundColor:
                      confirmAction === "delete"
                        ? colors.destructive
                        : colors.orange,
                  },
                ]}
              >
                <Text style={styles.confirmActionText}>
                  {confirmAction === "delete"
                    ? "Delete"
                    : "Logout"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: 40,
  },

  // LOADING

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  loadingText: {
    marginTop: 14,
    fontSize: 15,
    fontWeight: "600",
  },

  // ERROR

  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },

  errorIconContainer: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },

  errorTitle: {
    fontSize: 21,
    fontWeight: "800",
    textAlign: "center",
  },

  errorMessage: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 9,
    marginBottom: 24,
  },

  retryButton: {
    minWidth: 130,
    height: 46,
    borderRadius: 23,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  retryButtonText: {
    fontSize: 15,
    fontWeight: "700",
  },

  loginButton: {
    marginTop: 15,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },

  loginButtonText: {
    fontSize: 15,
    fontWeight: "700",
  },

  // HEADER

  header: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },

  headerTop: {
    minHeight: 55,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  headerTitleContainer: {
    flex: 1,
    paddingRight: 12,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 0.2,
  },

  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },

  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
  },

  profileImageWrapper: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
  },

  profileImage: {
    width: "100%",
    height: "100%",
  },

  profileImagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  profileNameContainer: {
    marginLeft: 16,
    flex: 1,
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  profileName: {
    fontSize: 22,
    fontWeight: "800",
    flexShrink: 1,
  },

  verifiedIcon: {
    marginLeft: 6,
  },

  profileEmail: {
    marginTop: 5,
    fontSize: 13,
    fontWeight: "500",
  },

  roleBadge: {
    alignSelf: "flex-start",
    marginTop: 9,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
  },

  roleBadgeText: {
    fontSize: 11,
    fontWeight: "800",
  },

  editProfileButton: {
    height: 45,
    borderRadius: 23,
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  editProfileText: {
    fontSize: 14,
    fontWeight: "800",
  },

  // STATS

  statsContainer: {
    flexDirection: "row",
    paddingHorizontal: 14,
    marginTop: 16,
    gap: 10,
  },

  statCard: {
    flex: 1,
    minHeight: 116,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },

  statIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 7,
  },

  statValue: {
    fontSize: 20,
    fontWeight: "800",
  },

  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
    textAlign: "center",
  },

  // SECTIONS

  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },

  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 11,
  },

  sectionTitleIcon: {
    marginRight: 7,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
  },

  // INFORMATION CARD

  infoCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 7,
    elevation: 2,
  },

  infoRow: {
    minHeight: 66,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
  },

  infoIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 3,
  },

  infoValue: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },

  // SPENDING

  spendingCard: {
    minHeight: 82,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 7,
    elevation: 2,
  },

  spendingIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(249,115,22,0.10)",
  },

  spendingContent: {
    flex: 1,
    marginLeft: 13,
  },

  spendingLabel: {
    fontSize: 12,
    fontWeight: "600",
  },

  spendingValue: {
    fontSize: 21,
    fontWeight: "800",
    marginTop: 2,
  },

  // MENU GRID

  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  menuTile: {
    flex: 1,
    minWidth: 0,
    minHeight: 118,
    borderRadius: 17,
    borderWidth: 1,
    padding: 13,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 7,
    elevation: 2,
  },

  menuTileIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },

  menuTileTitle: {
    fontSize: 14,
    fontWeight: "800",
    marginTop: 11,
  },

  menuTileSubtitle: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 3,
  },

  // MENU CARD

  menuCard: {
    minHeight: 72,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 7,
    elevation: 2,
  },

  menuIconContainer: {
    width: 43,
    height: 43,
    borderRadius: 21.5,
    alignItems: "center",
    justifyContent: "center",
  },

  menuTextContainer: {
    flex: 1,
    marginLeft: 13,
    marginRight: 8,
  },

  menuTitle: {
    fontSize: 14,
    fontWeight: "800",
  },

  menuSubtitle: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 3,
  },

  // DELETE ACCOUNT

  deleteSection: {
    marginTop: 30,
    marginHorizontal: 16,
    paddingTop: 20,
    borderTopWidth: 1,
    alignItems: "center",
  },

  deleteButton: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 23,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  deleteButtonText: {
    fontSize: 13,
    fontWeight: "800",
  },

  deleteWarning: {
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
    marginTop: 9,
  },

  // KITCHEN PARTNER

  kitchenPartnerCard: {
    marginTop: 24,
    marginHorizontal: 16,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },

  kitchenPartnerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  kitchenPartnerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },

  kitchenPartnerBadge: {
    backgroundColor: "rgba(249,115,22,0.10)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },

  kitchenPartnerBadgeText: {
    color: "#F97316",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
  },

  kitchenPartnerTitle: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: "800",
  },

  kitchenPartnerDescription: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },

  kitchenPartnerButton: {
    minHeight: 48,
    marginTop: 17,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: "#F97316",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  kitchenPartnerButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },

  // FOOTER

  footer: {
    alignItems: "center",
    paddingTop: 30,
    paddingBottom: 8,
  },

  footerText: {
    fontSize: 14,
    fontWeight: "800",
  },

  footerVersion: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 4,
  },

  // CUSTOM CONFIRMATION DIALOG

  confirmOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
  },

  confirmCard: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.2,
    shadowRadius: 15,
  },

  confirmIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
  },

  confirmTitle: {
    fontSize: 21,
    fontWeight: "800",
    textAlign: "center",
  },

  confirmMessage: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 10,
  },

  confirmButtons: {
    flexDirection: "row",
    width: "100%",
    gap: 12,
    marginTop: 24,
  },

  confirmCancelButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  confirmCancelText: {
    fontSize: 14,
    fontWeight: "700",
  },

  confirmActionButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  confirmActionText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});