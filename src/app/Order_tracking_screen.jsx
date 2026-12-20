
import {
  Image,
  Linking,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import Toast from "react-native-toast-message";

import { useApp } from "./_layout";

// ============================================================
// API
// ============================================================

const BASE_URL = "https://api.homecookt.com";

// ============================================================
// COLORS
// ============================================================

const COLORS = {
  orange: "#FF8A00",
  gold: "#FFC107",
  green: "#22C55E",

  background: "#F8F8F8",
  darkBackground: "#111111",

  card: "#FFFFFF",
  darkCard: "#1E1E1E",

  foreground: "#222222",
  darkForeground: "#FFFFFF",

  mutedForeground: "#888888",
  darkMutedForeground: "#AAAAAA",

  muted: "#EEEEEE",
  darkMuted: "#2A2A2A",

  border: "#EEEEEE",
  darkBorder: "#333333",

  destructive: "#EF4444",
};

// ============================================================
// TOAST HELPER
// ============================================================

const showToast = (type, title, message) => {
  Toast.show({
    type,
    text1: title,
    text2: message,
    position: "top",
    visibilityTime: 3000,
    topOffset: 55,
  });
};

// ============================================================
// ORDER TRACKING SCREEN
// ============================================================

const OrderTrackingScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();

  // ==========================================================
  // GLOBAL THEME
  // ==========================================================

  const { isDarkMode } = useApp();
  const isDark = Boolean(isDarkMode);

  const theme = {
    background: isDark
      ? COLORS.darkBackground
      : COLORS.background,

    card: isDark
      ? COLORS.darkCard
      : COLORS.card,

    foreground: isDark
      ? COLORS.darkForeground
      : COLORS.foreground,

    mutedForeground: isDark
      ? COLORS.darkMutedForeground
      : COLORS.mutedForeground,

    muted: isDark
      ? COLORS.darkMuted
      : COLORS.muted,

    border: isDark
      ? COLORS.darkBorder
      : COLORS.border,

    cardBorder: isDark
      ? "rgba(255,193,7,0.12)"
      : "rgba(255,193,7,0.15)",
  };

  // ==========================================================
  // GET ORDER FROM EXPO ROUTER
  // ==========================================================

  let order = {};

  try {
    if (typeof params?.order === "string") {
      order = JSON.parse(params.order);
    } else if (Array.isArray(params?.order)) {
      order = JSON.parse(params.order[0] || "{}");
    } else if (
      params?.order &&
      typeof params.order === "object"
    ) {
      order = params.order;
    }

    if (
      !order ||
      typeof order !== "object" ||
      Array.isArray(order)
    ) {
      order = {};
    }
  } catch (error) {
    console.log("Order parameter parsing error:", error);
    order = {};
  }

  // ==========================================================
  // BACK NAVIGATION
  // ==========================================================

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/Order_history_screen");
    }
  };

  // ==========================================================
  // STEPS
  // ==========================================================

  const steps = [
    {
      icon: "📋",
      label: "Order Placed",
    },
    {
      icon: "👨‍🍳",
      label: "Preparing",
    },
    {
      icon: "✅",
      label: "Ready",
    },
    {
      icon: "🛵",
      label: "Out for Delivery",
    },
    {
      icon: "🏠",
      label: "Delivered",
    },
  ];

  // ==========================================================
  // GET STATUS
  // ==========================================================

  const getStatus = () => {
    return (
      order?.order_status ??
      order?.status ??
      "pending"
    );
  };

  const status = String(getStatus()).toLowerCase();

  // ==========================================================
  // NORMALIZE STATUS
  // ==========================================================

  const normalizeStatus = (value) => {
    return String(value)
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
  };

  const normalizedStatus = normalizeStatus(status);

  // ==========================================================
  // CANCELLED STATUS
  // ==========================================================

  const isCancelled = [
    "cancelled",
    "canceled",
    "rejected",
  ].includes(normalizedStatus);

  // ==========================================================
  // CURRENT STEP
  // ==========================================================

  const getCurrentStep = () => {
    if (
      order?.step !== undefined &&
      order?.step !== null
    ) {
      const step = Number(order.step);

      if (
        Number.isFinite(step) &&
        Number.isInteger(step)
      ) {
        return Math.max(
          0,
          Math.min(step, steps.length - 1)
        );
      }
    }

    switch (normalizedStatus) {
      case "pending":
      case "placed":
      case "order_placed":
      case "waiting_kitchen_confirmation":
        return 0;

      case "confirmed":
      case "preparing":
        return 1;

      case "ready":
        return 2;

      case "out_for_delivery":
      case "outfordelivery":
        return 3;

      case "delivered":
      case "completed":
        return 4;

      default:
        return 0;
    }
  };

  const currentStep = getCurrentStep();

  // ==========================================================
  // STATUS DISPLAY
  // ==========================================================

  const getStatusTitle = () => {
    switch (normalizedStatus) {
      case "delivered":
      case "completed":
        return "Delivered";

      case "out_for_delivery":
      case "outfordelivery":
        return "Out for Delivery";

      case "ready":
        return "Ready for Pickup";

      case "preparing":
        return "Preparing";

      case "confirmed":
        return "Order Confirmed";

      case "waiting_kitchen_confirmation":
        return "Waiting for Confirmation";

      case "cancelled":
      case "canceled":
      case "rejected":
        return "Order Cancelled";

      default:
        return "Order Placed";
    }
  };

  // ==========================================================
  // STATUS EMOJI
  // ==========================================================

  const getStatusEmoji = () => {
    switch (normalizedStatus) {
      case "delivered":
      case "completed":
        return "🏠";

      case "out_for_delivery":
      case "outfordelivery":
        return "🛵";

      case "ready":
        return "✅";

      case "preparing":
        return "👨‍🍳";

      case "confirmed":
        return "📋";

      case "cancelled":
      case "canceled":
      case "rejected":
        return "❌";

      default:
        return "📋";
    }
  };

  // ==========================================================
  // ORDER ID
  // ==========================================================

  const orderId = String(
    order?.order_id ??
      order?.id ??
      order?._id ??
      ""
  );

  // ==========================================================
  // CHEF
  // ==========================================================

  const chef =
    order?.chef ??
    order?.cook ??
    order?.kitchen_owner ??
    {};

  const chefName =
    order?.chef_name ??
    chef?.name ??
    chef?.full_name ??
    order?.cook_name ??
    "Home Chef";

  const chefImage =
    order?.chef_image ??
    chef?.image ??
    chef?.profile_photo ??
    chef?.profile_image ??
    chef?.photo ??
    "";

  // ==========================================================
  // IMAGE URL
  // ==========================================================

  const getImageUrl = (image) => {
    if (!image || String(image).trim() === "") {
      return null;
    }

    const imageString = String(image).trim();

    if (
      imageString.startsWith("http://") ||
      imageString.startsWith("https://")
    ) {
      return imageString;
    }

    return `${BASE_URL}/${imageString.replace(/^\/+/, "")}`;
  };

  // ==========================================================
  // CHEF PHONE
  // ==========================================================

  const chefPhone =
    order?.chef_phone ??
    order?.contact_number ??
    chef?.phone ??
    chef?.contact_number ??
    "";

  // ==========================================================
  // CALL CHEF
  // ==========================================================

  const callChef = async () => {
    if (!chefPhone || String(chefPhone).trim() === "") {
      showToast(
        "info",
        "Phone Number Unavailable",
        "The chef's phone number is not available."
      );

      return;
    }

    const cleanedPhone = String(chefPhone).trim();
    const phoneUrl = `tel:${cleanedPhone}`;

    try {
      const supported = await Linking.canOpenURL(phoneUrl);

      if (!supported) {
        showToast(
          "error",
          "Unable to Call",
          "Your device cannot make phone calls."
        );

        return;
      }

      await Linking.openURL(phoneUrl);
    } catch (error) {
      console.log("Call error:", error);

      showToast(
        "error",
        "Unable to Call",
        "Could not open the phone application."
      );
    }
  };

  // ==========================================================
  // ESTIMATED DELIVERY
  // ==========================================================

  const estimatedDelivery =
    order?.estimated_delivery ??
    order?.estimatedDelivery ??
    "--";

  // ==========================================================
  // ORDER ITEMS
  // ==========================================================

  const items = Array.isArray(order?.items)
    ? order.items
    : Array.isArray(order?.order_items)
    ? order.order_items
    : Array.isArray(order?.cart_items)
    ? order.cart_items
    : [];

  // ==========================================================
  // ITEM DISH
  // ==========================================================

  const getDish = (item) => {
    return (
      item?.dish ??
      item?.food ??
      item?.food_item ??
      {}
    );
  };

  // ==========================================================
  // ITEM NAME
  // ==========================================================

  const getItemName = (item) => {
    const dish = getDish(item);

    return (
      dish?.name ??
      dish?.food_name ??
      dish?.dish_name ??
      item?.dish_name ??
      item?.food_name ??
      item?.name ??
      "Food Item"
    );
  };

  // ==========================================================
  // ITEM IMAGE
  // ==========================================================

  const getItemImage = (item) => {
    const dish = getDish(item);

    return (
      item?.food_image ??
      item?.image ??
      item?.image_url ??
      dish?.image ??
      dish?.image_url ??
      dish?.food_image ??
      dish?.image_urls?.[0] ??
      null
    );
  };

  // ==========================================================
  // ITEM QUANTITY
  // ==========================================================

  const getQuantity = (item) => {
    const quantity = Number(
      item?.quantity ??
        item?.qty ??
        1
    );

    return Number.isFinite(quantity) && quantity > 0
      ? quantity
      : 1;
  };

  // ==========================================================
  // ITEM PRICE
  // ==========================================================

  const getItemPrice = (item) => {
    const dish = getDish(item);

    const price =
      item?.food_price ??
      item?.price ??
      dish?.price ??
      0;

    const numericPrice = Number(price);

    return Number.isFinite(numericPrice)
      ? numericPrice
      : 0;
  };

  // ==========================================================
  // TOTAL
  // ==========================================================

  const getTotal = () => {
    const total =
      order?.total_amount ??
      order?.total ??
      order?.grand_total ??
      order?.amount ??
      0;

    const numericTotal = Number(total);

    if (!Number.isFinite(numericTotal)) {
      return "0.00";
    }

    return numericTotal.toFixed(2);
  };

  // ==========================================================
  // CURRENCY
  // ==========================================================

  const currency =
    order?.currency ??
    order?.currency_code ??
    order?.payment_currency ??
    "INR";

  const currencySymbols = {
    INR: "₹",
    GBP: "£",
    USD: "$",
    EUR: "€",
  };

  const currencySymbol =
    currencySymbols[String(currency).toUpperCase()] ?? "₹";

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
        },
      ]}
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={theme.card}
      />

      {/* HEADER */}

      <View
        style={[
          styles.header,
          {
            backgroundColor: theme.card,
            borderBottomColor: theme.border,
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={goBack}
          style={styles.headerButton}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={theme.foreground}
          />
        </TouchableOpacity>

        <Text
          style={[
            styles.headerTitle,
            {
              color: theme.foreground,
            },
          ]}
          numberOfLines={1}
        >
          Order #{orderId.toUpperCase()}
        </Text>

        <View style={styles.headerButton} />
      </View>

      {/* CONTENT */}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* STATUS CARD */}

        <LinearGradient
          colors={[COLORS.orange, COLORS.gold]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.statusCard}
        >
          <Text style={styles.statusEmoji}>
            {getStatusEmoji()}
          </Text>

          <Text style={styles.statusTitle}>
            {getStatusTitle()}
          </Text>

          <Text style={styles.statusText}>
            {status
              .replace(/_/g, " ")
              .replace(/\b\w/g, (letter) =>
                letter.toUpperCase()
              )}
          </Text>

          <Text style={styles.estimatedText}>
            {normalizedStatus === "delivered" ||
            normalizedStatus === "completed"
              ? "Your order has been delivered!"
              : isCancelled
              ? "This order has been cancelled."
              : `Estimated: ${estimatedDelivery}`}
          </Text>
        </LinearGradient>

        {/* PROGRESS STEPS */}

        {!isCancelled && (
          <View
            style={[
              styles.progressCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.cardBorder,
              },
            ]}
          >
            {steps.map((step, index) => {
              const isCompleted = index <= currentStep;
              const isActive = index === currentStep;

              return (
                <View key={step.label} style={styles.stepRow}>
                  <View style={styles.stepLeft}>
                    <View
                      style={[
                        styles.stepCircle,
                        {
                          backgroundColor: isCompleted
                            ? "transparent"
                            : theme.muted,
                        },
                        isActive && styles.activeStepShadow,
                      ]}
                    >
                      {isCompleted ? (
                        <LinearGradient
                          colors={[COLORS.orange, COLORS.gold]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.completedCircle}
                        >
                          {index < currentStep ? (
                            <Ionicons
                              name="checkmark"
                              size={20}
                              color="#FFFFFF"
                            />
                          ) : (
                            <Text style={styles.stepEmoji}>
                              {step.icon}
                            </Text>
                          )}
                        </LinearGradient>
                      ) : (
                        <Text style={styles.stepEmoji}>
                          {step.icon}
                        </Text>
                      )}
                    </View>

                    {index < steps.length - 1 && (
                      <View
                        style={[
                          styles.connector,
                          {
                            backgroundColor:
                              index < currentStep
                                ? COLORS.orange
                                : theme.muted,
                          },
                        ]}
                      />
                    )}
                  </View>

                  <View style={styles.stepLabelContainer}>
                    <Text
                      style={[
                        styles.stepLabel,
                        {
                          color: isCompleted
                            ? theme.foreground
                            : theme.mutedForeground,
                          fontWeight: isActive ? "700" : "400",
                        },
                      ]}
                    >
                      {step.label}
                    </Text>

                    {isActive && (
                      <Text style={styles.currentText}>
                        Current status
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* CHEF INFORMATION */}

        <View
          style={[
            styles.chefCard,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          {getImageUrl(chefImage) ? (
            <Image
              source={{ uri: getImageUrl(chefImage) }}
              style={styles.chefImage}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.chefImage,
                styles.chefPlaceholder,
              ]}
            >
              <Ionicons
                name="person"
                size={25}
                color="#888888"
              />
            </View>
          )}

          <View style={styles.chefDetails}>
            <Text
              style={[
                styles.chefSmallLabel,
                { color: theme.mutedForeground },
              ]}
            >
              Your Chef
            </Text>

            <Text
              style={[
                styles.chefName,
                { color: theme.foreground },
              ]}
              numberOfLines={1}
            >
              {chefName}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={callChef}
          >
            <LinearGradient
              colors={[COLORS.orange, COLORS.gold]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.callButton}
            >
              <Ionicons
                name="call"
                size={20}
                color="#FFFFFF"
              />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* ORDER ITEMS */}

        <View
          style={[
            styles.itemsCard,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          <Text
            style={[
              styles.itemsTitle,
              { color: theme.foreground },
            ]}
          >
            Order Items
          </Text>

          {items.length === 0 ? (
            <View style={styles.noItems}>
              <Ionicons
                name="fast-food-outline"
                size={30}
                color={theme.mutedForeground}
              />

              <Text
                style={[
                  styles.noItemsText,
                  { color: theme.mutedForeground },
                ]}
              >
                No items found
              </Text>
            </View>
          ) : (
            items.map((item, index) => {
              const image = getImageUrl(getItemImage(item));
              const quantity = getQuantity(item);
              const price = getItemPrice(item);
              const itemTotal = price * quantity;

              return (
                <View
                  key={`${getItemName(item)}-${index}`}
                  style={[
                    styles.orderItem,
                    index < items.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: theme.border,
                    },
                  ]}
                >
                  {image ? (
                    <Image
                      source={{ uri: image }}
                      style={styles.foodImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.foodImage,
                        styles.foodPlaceholder,
                      ]}
                    >
                      <Ionicons
                        name="fast-food-outline"
                        size={22}
                        color="#888888"
                      />
                    </View>
                  )}

                  <View style={styles.foodDetails}>
                    <Text
                      style={[
                        styles.foodName,
                        { color: theme.foreground },
                      ]}
                      numberOfLines={2}
                    >
                      {getItemName(item)}
                    </Text>

                    <Text
                      style={[
                        styles.quantityText,
                        { color: theme.mutedForeground },
                      ]}
                    >
                      x{quantity}
                    </Text>
                  </View>

                  <Text style={styles.itemPrice}>
                    {currencySymbol}
                    {itemTotal.toFixed(2)}
                  </Text>
                </View>
              );
            })
          )}

          <View
            style={[
              styles.divider,
              { backgroundColor: theme.border },
            ]}
          />

          <View style={styles.totalRow}>
            <Text
              style={[
                styles.totalLabel,
                { color: theme.foreground },
              ]}
            >
              Total
            </Text>

            <Text style={styles.totalAmount}>
              {currencySymbol}
              {getTotal()}
            </Text>
          </View>
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>
    </View>
  );
};

// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  header: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },

  headerButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 19,
    fontWeight: "700",
    marginHorizontal: 5,
  },

  content: {
    padding: 16,
    paddingBottom: 40,
  },

  statusCard: {
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    shadowColor: COLORS.orange,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
  },

  statusEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },

  statusTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 4,
  },

  statusText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    textTransform: "capitalize",
    opacity: 0.95,
    marginBottom: 3,
  },

  estimatedText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 14,
    textAlign: "center",
  },

  progressCard: {
    marginTop: 20,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
  },

  stepRow: {
    flexDirection: "row",
    minHeight: 72,
  },

  stepLeft: {
    width: 40,
    alignItems: "center",
  },

  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "visible",
    alignItems: "center",
    justifyContent: "center",
  },

  completedCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  activeStepShadow: {
    shadowColor: COLORS.orange,
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 5,
  },

  stepEmoji: {
    fontSize: 18,
    textAlign: "center",
  },

  connector: {
    width: 2,
    height: 32,
    marginTop: 0,
  },

  stepLabelContainer: {
    flex: 1,
    paddingTop: 8,
    paddingLeft: 16,
  },

  stepLabel: {
    fontSize: 14,
    lineHeight: 19,
  },

  currentText: {
    color: COLORS.orange,
    fontSize: 11,
    fontWeight: "500",
    marginTop: 3,
  },

  chefCard: {
    marginTop: 16,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
  },

  chefImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },

  chefPlaceholder: {
    backgroundColor: "#E5E5E5",
    alignItems: "center",
    justifyContent: "center",
  },

  chefDetails: {
    flex: 1,
    marginLeft: 12,
    marginRight: 10,
  },

  chefSmallLabel: {
    fontSize: 11,
    marginBottom: 3,
  },

  chefName: {
    fontSize: 15,
    fontWeight: "600",
  },

  callButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  itemsCard: {
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },

  itemsTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 12,
  },

  orderItem: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },

  foodImage: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },

  foodPlaceholder: {
    backgroundColor: "#E5E5E5",
    alignItems: "center",
    justifyContent: "center",
  },

  foodDetails: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
  },

  foodName: {
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },

  quantityText: {
    fontSize: 12,
    marginTop: 3,
  },

  itemPrice: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.orange,
    minWidth: 65,
    textAlign: "right",
  },

  divider: {
    height: 1,
    marginVertical: 12,
  },

  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
  },

  totalAmount: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.orange,
  },

  noItems: {
    alignItems: "center",
    paddingVertical: 20,
  },

  noItemsText: {
    marginTop: 8,
    fontSize: 13,
  },
});

export default OrderTrackingScreen;
