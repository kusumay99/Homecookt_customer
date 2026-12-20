import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { useApp } from "./_layout";

// ============================================================
// API CONFIGURATION
// ============================================================

const BASE_URL = "https://api.homecookt.com";

const ORDERS_ENDPOINT = "/api/v1/myorders";

const LIMIT = 20;

// ============================================================
// AUTH TOKEN
// ============================================================

const getToken = async () => {
  const token =
    (await AsyncStorage.getItem("access_token")) ||
    (await AsyncStorage.getItem("accessToken")) ||
    (await AsyncStorage.getItem("token"));

  return token;
};

// ============================================================
// STATUS HELPERS
// ============================================================

const normalizeStatus = (status) => {
  return String(status || "pending")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
};

const getStatusDetails = (status) => {
  const normalized = normalizeStatus(status);

  const statusMap = {
    pending: {
      label: "Pending",
      color: "#D97706",
      background: "#FEF3C7",
      icon: "time-outline",
    },

    waiting_kitchen_confirmation: {
      label: "Awaiting Confirmation",
      color: "#D97706",
      background: "#FEF3C7",
      icon: "time-outline",
    },

    confirmed: {
      label: "Confirmed",
      color: "#2563EB",
      background: "#DBEAFE",
      icon: "checkmark-circle-outline",
    },

    preparing: {
      label: "Preparing",
      color: "#EA580C",
      background: "#FFEDD5",
      icon: "restaurant-outline",
    },

    ready: {
      label: "Ready",
      color: "#7C3AED",
      background: "#EDE9FE",
      icon: "bag-check-outline",
    },

    out_for_delivery: {
      label: "Out for Delivery",
      color: "#0284C7",
      background: "#E0F2FE",
      icon: "bicycle-outline",
    },

    completed: {
      label: "Completed",
      color: "#16A34A",
      background: "#DCFCE7",
      icon: "checkmark-done-circle-outline",
    },

    delivered: {
      label: "Delivered",
      color: "#16A34A",
      background: "#DCFCE7",
      icon: "checkmark-done-circle-outline",
    },

    cancelled: {
      label: "Cancelled",
      color: "#DC2626",
      background: "#FEE2E2",
      icon: "close-circle-outline",
    },

    canceled: {
      label: "Cancelled",
      color: "#DC2626",
      background: "#FEE2E2",
      icon: "close-circle-outline",
    },

    rejected: {
      label: "Rejected",
      color: "#DC2626",
      background: "#FEE2E2",
      icon: "close-circle-outline",
    },
  };

  return (
    statusMap[normalized] || {
      label: normalized
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase()),
      color: "#64748B",
      background: "#F1F5F9",
      icon: "receipt-outline",
    }
  );
};

const canTrackOrder = (status) => {
  const normalized = normalizeStatus(status);

  return ![
    "cancelled",
    "canceled",
    "rejected",
  ].includes(normalized);
};

// ============================================================
// FORMAT DATE
// ============================================================

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// ============================================================
// FORMAT CURRENCY
// ============================================================

const formatAmount = (value, currency) => {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "—";
  }

  const symbol =
    currency === "GBP"
      ? "£"
      : currency === "USD"
        ? "$"
        : currency === "EUR"
          ? "€"
          : currency === "INR"
            ? "₹"
            : currency
              ? `${currency} `
              : "£";

  return `${symbol}${amount.toFixed(2)}`;
};

// ============================================================
// ORDER HELPERS
// ============================================================

const getOrderStatus = (order) => {
  return (
    order?.order_status ??
    order?.status ??
    "pending"
  );
};

const getOrderItems = (order) => {
  const items =
    order?.items ??
    order?.order_items ??
    order?.food_items ??
    [];

  return Array.isArray(items) ? items : [];
};

const getKitchenName = (order) => {
  return (
    order?.kitchen_name ||
    order?.kitchen?.kitchen_name ||
    order?.kitchen?.name ||
    "HomeCookt Kitchen"
  );
};

const getOrderTotal = (order) => {
  return (
    order?.total_price ??
    order?.total_amount ??
    order?.grand_total ??
    order?.total ??
    0
  );
};

const getItemName = (item) => {
  return (
    item?.food_name ||
    item?.item_name ||
    item?.name ||
    item?.food?.food_name ||
    "Food item"
  );
};

const getItemQuantity = (item) => {
  return item?.quantity ?? item?.qty ?? 1;
};

const getImageUrl = (order) => {
  const image =
    order?.kitchen_photo ||
    order?.kitchen_image ||
    order?.kitchen?.kitchen_photo ||
    order?.kitchen?.image ||
    null;

  if (!image || typeof image !== "string") {
    return null;
  }

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  return `${BASE_URL}/${image.replace(/^\/+/, "")}`;
};

// ============================================================
// MAIN SCREEN
// ============================================================

export default function OrderHistoryScreen() {
  const { isDarkMode } = useApp();

  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [loadingMore, setLoadingMore] = useState(false);

  const [page, setPage] = useState(1);

  const [hasMore, setHasMore] = useState(false);

  const [error, setError] = useState("");

  const [toast, setToast] = useState(null);

  const toastTimer = useRef(null);

  const requestInProgress = useRef(false);

  // ==========================================================
  // THEME
  // ==========================================================

  const theme = {
    background: isDarkMode ? "#0F0E0D" : "#FEF8F3",

    card: isDarkMode ? "#1C1B1A" : "#FFFFFF",

    text: isDarkMode ? "#FFFFFF" : "#1F2937",

    secondary: isDarkMode ? "#B8B8B8" : "#64748B",

    border: isDarkMode ? "#353331" : "#EDE5DD",

    soft: isDarkMode ? "#292725" : "#FFF7ED",

    orange: "#F97316",
  };

  // ==========================================================
  // TOAST MESSAGE
  // ==========================================================

  const showToast = useCallback((message, type = "error") => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    setToast({
      message,
      type,
    });

    toastTimer.current = setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  // ==========================================================
  // FETCH ORDERS
  // ==========================================================

  const fetchOrders = useCallback(
    async (requestedPage = 1, mode = "initial") => {
      if (requestInProgress.current) return;

      requestInProgress.current = true;

      try {
        if (mode === "refresh") {
          setRefreshing(true);
        } else if (mode === "more") {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }

        setError("");

        const token = await getToken();

        if (!token) {
          throw new Error("Please log in to view your orders.");
        }

        const response = await fetch(
          `${BASE_URL}${ORDERS_ENDPOINT}?page=${requestedPage}&limit=${LIMIT}`,
          {
            method: "GET",

            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            typeof result?.detail === "string"
              ? result.detail
              : result?.message ||
                "Unable to fetch order history."
          );
        }

        if (result?.success === false) {
          throw new Error(
            result?.message || "Unable to fetch orders."
          );
        }

        let orderList = [];

        if (Array.isArray(result)) {
          orderList = result;
        } else if (Array.isArray(result?.orders)) {
          orderList = result.orders;
        } else if (Array.isArray(result?.data)) {
          orderList = result.data;
        } else if (Array.isArray(result?.results)) {
          orderList = result.results;
        } else if (Array.isArray(result?.data?.orders)) {
          orderList = result.data.orders;
        } else if (Array.isArray(result?.data?.results)) {
          orderList = result.data.results;
        }

        if (mode === "more") {
          setOrders((previous) => {
            const combined = [...previous, ...orderList];

            const seen = new Set();

            return combined.filter((item) => {
              const id = item?.order_id ?? item?.id;

              if (id == null) return true;

              const key = String(id);

              if (seen.has(key)) return false;

              seen.add(key);

              return true;
            });
          });
        } else {
          setOrders(orderList);
        }

        setPage(requestedPage);

        const total =
          result?.total ??
          result?.data?.total;

        if (typeof result?.has_more === "boolean") {
          setHasMore(result.has_more);
        } else if (
          total != null &&
          Number.isFinite(Number(total))
        ) {
          setHasMore(requestedPage * LIMIT < Number(total));
        } else {
          setHasMore(orderList.length === LIMIT);
        }
      } catch (err) {
        const message =
          err?.message || "Something went wrong.";

        setError(message);

        showToast(message, "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);

        requestInProgress.current = false;
      }
    },
    [showToast]
  );

  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {
    fetchOrders(1, "initial");
  }, [fetchOrders]);

  // ==========================================================
  // REFRESH
  // ==========================================================

  const handleRefresh = () => {
    fetchOrders(1, "refresh");
  };

  // ==========================================================
  // LOAD MORE
  // ==========================================================

  const handleLoadMore = () => {
    if (
      !hasMore ||
      loading ||
      refreshing ||
      loadingMore
    ) {
      return;
    }

    fetchOrders(page + 1, "more");
  };

  // ==========================================================
  // TRACK ORDER
  // ==========================================================

  const handleTrackOrder = (order) => {
    router.push({
      pathname: "/Order_tracking_screen",

      params: {
        order: JSON.stringify(order),
      },
    });
  };

  // ==========================================================
  // STATUS BADGE
  // ==========================================================

  const renderStatusBadge = (status) => {
    const details = getStatusDetails(status);

    return (
      <View
        style={[
          styles.statusBadge,
          {
            backgroundColor: isDarkMode
              ? `${details.color}25`
              : details.background,
          },
        ]}
      >
        <Ionicons
          name={details.icon}
          size={15}
          color={details.color}
        />

        <Text
          style={[
            styles.statusText,
            {
              color: isDarkMode
                ? "#FFFFFF"
                : details.color,
            },
          ]}
        >
          {details.label}
        </Text>
      </View>
    );
  };

  // ==========================================================
  // ORDER CARD
  // ==========================================================

  const renderOrder = ({ item }) => {
    const status = getOrderStatus(item);

    const items = getOrderItems(item);

    const kitchenName = getKitchenName(item);

    const imageUrl = getImageUrl(item);

    const orderDate =
      item?.created_at ??
      item?.order_date ??
      item?.createdAt;

    const total = getOrderTotal(item);

    return (
      <View
        style={[
          styles.orderCard,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        {/* Kitchen information */}

        <View style={styles.kitchenRow}>
          <View
            style={[
              styles.kitchenImageContainer,
              {
                backgroundColor: theme.soft,
              },
            ]}
          >
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                style={styles.kitchenImage}
                resizeMode="cover"
              />
            ) : (
              <Ionicons
                name="restaurant-outline"
                size={28}
                color={theme.orange}
              />
            )}
          </View>

          <View style={styles.kitchenInfo}>
            <Text
              style={[
                styles.kitchenName,
                { color: theme.text },
              ]}
              numberOfLines={2}
            >
              {kitchenName}
            </Text>

            <View style={styles.dateRow}>
              <Ionicons
                name="calendar-outline"
                size={15}
                color={theme.secondary}
              />

              <Text
                style={[
                  styles.dateText,
                  { color: theme.secondary },
                ]}
              >
                {formatDate(orderDate)}
              </Text>
            </View>
          </View>
        </View>

        {/* Status */}

        <View style={styles.statusContainer}>
          {renderStatusBadge(status)}
        </View>

        <View
          style={[
            styles.divider,
            { backgroundColor: theme.border },
          ]}
        />

        {/* Food items */}

        <Text
          style={[
            styles.sectionLabel,
            { color: theme.text },
          ]}
        >
          Ordered Items
        </Text>

        {items.length > 0 ? (
          items.map((food, index) => (
            <View
              key={String(
                food?.order_item_id ??
                  food?.id ??
                  index
              )}
              style={styles.foodRow}
            >
              <View
                style={[
                  styles.quantityBox,
                  {
                    backgroundColor: theme.soft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.quantityText,
                    { color: theme.orange },
                  ]}
                >
                  {getItemQuantity(food)}x
                </Text>
              </View>

              <Text
                style={[
                  styles.foodName,
                  { color: theme.text },
                ]}
                numberOfLines={2}
              >
                {getItemName(food)}
              </Text>
            </View>
          ))
        ) : (
          <Text
            style={[
              styles.noItemsText,
              { color: theme.secondary },
            ]}
          >
            No item details available
          </Text>
        )}

        <View
          style={[
            styles.divider,
            { backgroundColor: theme.border },
          ]}
        />

        {/* Total amount */}

        <View style={styles.totalRow}>
          <Text
            style={[
              styles.totalLabel,
              { color: theme.secondary },
            ]}
          >
            Total Amount
          </Text>

          <Text
            style={[
              styles.totalAmount,
              { color: theme.text },
            ]}
          >
            {formatAmount(total, item?.currency)}
          </Text>
        </View>

        {/* Track Order */}

        {canTrackOrder(status) && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handleTrackOrder(item)}
            style={styles.trackButton}
          >
            <LinearGradient
              colors={["#F97316", "#EA580C"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.trackGradient}
            >
              <Ionicons
                name="navigate-outline"
                size={20}
                color="#FFFFFF"
              />

              <Text style={styles.trackText}>
                Track Order
              </Text>

              <Ionicons
                name="chevron-forward"
                size={19}
                color="#FFFFFF"
              />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // ==========================================================
  // EMPTY STATE
  // ==========================================================

  const renderEmpty = () => {
    if (loading) return null;

    return (
      <View style={styles.emptyContainer}>
        <View
          style={[
            styles.emptyIcon,
            { backgroundColor: theme.soft },
          ]}
        >
          <Ionicons
            name={
              error
                ? "cloud-offline-outline"
                : "receipt-outline"
            }
            size={48}
            color={theme.orange}
          />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: theme.text },
          ]}
        >
          {error
            ? "Unable to load orders"
            : "No Orders Yet"}
        </Text>

        <Text
          style={[
            styles.emptyDescription,
            { color: theme.secondary },
          ]}
        >
          {error ||
            "Your order history will appear here once you place an order."}
        </Text>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => fetchOrders(1, "refresh")}
        >
          <Ionicons
            name="refresh-outline"
            size={18}
            color="#FFFFFF"
          />

          <Text style={styles.retryText}>
            {error ? "Try Again" : "Refresh"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  // ==========================================================
  // MAIN UI
  // ==========================================================

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[
        styles.container,
        { backgroundColor: theme.background },
      ]}
    >
      <StatusBar
        barStyle={
          isDarkMode
            ? "light-content"
            : "dark-content"
        }
        backgroundColor={theme.background}
      />

      {/* Header */}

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
          style={[
            styles.backButton,
            { backgroundColor: theme.soft },
          ]}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={theme.text}
          />
        </TouchableOpacity>

        <Text
          style={[
            styles.headerTitle,
            { color: theme.text },
          ]}
        >
          Order History
        </Text>

        <TouchableOpacity
          style={[
            styles.backButton,
            { backgroundColor: theme.soft },
          ]}
          onPress={handleRefresh}
        >
          <Ionicons
            name="refresh-outline"
            size={23}
            color={theme.orange}
          />
        </TouchableOpacity>
      </View>

      {/* Loading */}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color={theme.orange}
          />

          <Text
            style={[
              styles.loadingText,
              { color: theme.secondary },
            ]}
          >
            Loading your orders...
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrder}
          keyExtractor={(item, index) =>
            String(
              item?.order_id ??
                item?.id ??
                index
            )
          }
          contentContainerStyle={[
            styles.listContent,
            orders.length === 0 &&
              styles.emptyListContent,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={theme.orange}
              colors={[theme.orange]}
            />
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                size="small"
                color={theme.orange}
                style={styles.footerLoader}
              />
            ) : hasMore ? (
              <TouchableOpacity
                style={styles.loadMoreButton}
                onPress={handleLoadMore}
              >
                <Text
                  style={[
                    styles.loadMoreText,
                    { color: theme.orange },
                  ]}
                >
                  Load More Orders
                </Text>
              </TouchableOpacity>
            ) : null
          }
        />
      )}

      {/* Toast - No default Alert */}

      {toast && (
        <View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              backgroundColor:
                toast.type === "success"
                  ? "#16A34A"
                  : "#DC2626",
            },
          ]}
        >
          <Ionicons
            name={
              toast.type === "success"
                ? "checkmark-circle"
                : "alert-circle"
            }
            size={23}
            color="#FFFFFF"
          />

          <Text style={styles.toastText}>
            {toast.message}
          </Text>
        </View>
      )}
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

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
  },

  listContent: {
    padding: 16,
    paddingBottom: 32,
  },

  emptyListContent: {
    flexGrow: 1,
    justifyContent: "center",
  },

  orderCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,

    elevation: 2,

    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },

  kitchenRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  kitchenImageContainer: {
    width: 64,
    height: 64,
    borderRadius: 15,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },

  kitchenImage: {
    width: "100%",
    height: "100%",
  },

  kitchenInfo: {
    flex: 1,
  },

  kitchenName: {
    fontSize: 19,
    fontWeight: "700",
  },

  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 6,
  },

  dateText: {
    fontSize: 13,
  },

  statusContainer: {
    alignItems: "flex-start",
    marginTop: 14,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },

  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },

  divider: {
    height: 1,
    marginVertical: 15,
  },

  sectionLabel: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 8,
  },

  foodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 5,
  },

  quantityBox: {
    minWidth: 32,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 7,
    alignItems: "center",
  },

  quantityText: {
    fontSize: 13,
    fontWeight: "700",
  },

  foodName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
  },

  noItemsText: {
    fontSize: 13,
  },

  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  totalLabel: {
    fontSize: 14,
    fontWeight: "500",
  },

  totalAmount: {
    fontSize: 20,
    fontWeight: "800",
  },

  trackButton: {
    marginTop: 16,
    borderRadius: 13,
    overflow: "hidden",
  },

  trackGradient: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    paddingHorizontal: 15,
  },

  trackText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },

  loadingText: {
    fontSize: 15,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
    paddingVertical: 40,
  },

  emptyIcon: {
    width: 95,
    height: 95,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },

  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
  },

  emptyDescription: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 8,
  },

  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#F97316",
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginTop: 20,
  },

  retryText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },

  footerLoader: {
    marginVertical: 16,
  },

  loadMoreButton: {
    alignItems: "center",
    padding: 15,
  },

  loadMoreText: {
    fontSize: 15,
    fontWeight: "700",
  },

  toast: {
    position: "absolute",
    bottom: 30,
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 15,
    borderRadius: 14,
    elevation: 10,
  },

  toastText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});